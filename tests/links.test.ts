import assert from "node:assert/strict"
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises"
import { readFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, test } from "node:test"
import { pathToFileURL } from "node:url"
import { runInNewContext } from "node:vm"
import type { LinkHandler, Plugin } from "@opencode/plugin/gui"
import { localTarget, parseLink } from "../src/link.ts"

const directory = (await mkdtemp(join(tmpdir(), "opencode-vscode-links-"))).replaceAll("\\", "/")
const file = join(directory, "My Projects", "Мой %20 #file.java").replaceAll("\\", "/")
await mkdir(join(directory, "My Projects"))
await writeFile(file, "class Main {}\n")
after(() => rm(directory, { recursive: true, force: true }))

test("absolute links preserve paths, line and column without double decoding", () => {
  for (const [href, path, uri] of [
    ["file:///Users/user/repo/", "/Users/user/repo/", "vscode://file/Users/user/repo/"],
    ["/Users/user/repo/", "/Users/user/repo/", "vscode://file/Users/user/repo/"],
    ["file:///Users/user/Main.java#L42", "/Users/user/Main.java", "vscode://file/Users/user/Main.java:42"],
    ["/Users/user/Main.java#L42C10", "/Users/user/Main.java", "vscode://file/Users/user/Main.java:42:10"],
    ["file://localhost/Users/user/Main.java#L42C10", "/Users/user/Main.java", "vscode://file/Users/user/Main.java:42:10"],
    ["file:///C:/project/Main.java#L42C10", "C:/project/Main.java", "vscode://file/C:/project/Main.java:42:10"],
    ["C:/project/Main.java#L42C10", "C:/project/Main.java", "vscode://file/C:/project/Main.java:42:10"],
    ["file:///Users/My%20Projects/%D0%9C%D0%BE%D0%B9.java", "/Users/My Projects/Мой.java", "vscode://file/Users/My%20Projects/%D0%9C%D0%BE%D0%B9.java"],
    ["file:///Users/literal%2520.java", "/Users/literal%20.java", "vscode://file/Users/literal%2520.java"],
    ["/Users/literal%20.java", "/Users/literal%20.java", "vscode://file/Users/literal%2520.java"],
    ["/Users/Мой #file?.java", "/Users/Мой #file?.java", "vscode://file/Users/%D0%9C%D0%BE%D0%B9%20%23file%3F.java"],
    ["/", "/", "vscode://file/"],
  ]) {
    const target = parseLink(href!)
    assert.ok(target, href)
    assert.equal(target.path, path)
    assert.equal(target.uri, uri)
  }
})

test("unrelated schemes, relative paths, network paths and invalid positions are declined", () => {
  for (const href of [
    "", "src/Main.java", "#L42", "?line=42", "https://example.com/a", "http://example.com/a",
    "vscode://file/Users/user/Main.java", "vscode://settings/editor.fontSize", "javascript:alert(1)",
    "mailto:user@example.com", "file://server/share/Main.java", "//server/share/Main.java",
    "\\\\server\\share\\Main.java", "C:\\project\\Main.java", "file:///Users/Main.java?command=run",
    "file:///Users/Main.java#other", "/Users/Main.java#L0", "/Users/Main.java#L42C0",
    "/Users/Main.java#L-1", "/Users/Main.java#L42-L50", "/Users/Main.java#L9007199254740992",
    "file:///Users/%ZZ.java", "file:///Users/%00.java", "/Users/line\nbreak.java", "/Users/\u0085.java",
    "file:///Users/line\nbreak.java", "file:///C:\\project\\Main.java", "file:///Users/%5CMain.java",
    "file:///Users/a%2Fb.java", "file:///Users/a%2fb.java",
  ]) {
    assert.equal(parseLink(href), undefined, href)
  }
})

test("client filesystem validation accepts files and directories but rejects missing targets and directory positions", async () => {
  assert.equal((await localTarget(pathToFileURL(file).href + "#L42C10")).path, file)
  assert.equal((await localTarget(file + "#L42C10")).uri.endsWith(":42:10"), true)
  assert.equal((await localTarget(directory)).path, directory)
  await assert.rejects(localTarget(directory + "#L42"), /directory cannot have a line/)
  await assert.rejects(localTarget(join(directory, "remote-only-file.java")), /ENOENT/)
  await assert.rejects(localTarget("https://example.com"), /Invalid absolute file link/)
})

type Setup = Parameters<NonNullable<Plugin.Definition["setup"]>>[0]
type Main = Parameters<NonNullable<Plugin.Definition["main"]>>[0]
type Methods = { exists(href: string): Promise<boolean>; open(href: string): Promise<void> }

function loadPlugin(openExternal: (uri: string) => Promise<void> = async () => {}) {
  const exports: { default?: Plugin.Definition } = {}
  const modules: Record<string, unknown> = {
    "@opencode/plugin/gui": {
      Plugin: { define: (definition: unknown) => definition },
      Ipc: { define: (spec: unknown) => spec },
      LinkHandler: Symbol("LinkHandler"),
    },
    effect: { Schema: { String: "string", Boolean: "boolean" } },
    electron: { shell: { openExternal } },
    "node:fs/promises": { stat: async (path: string) => (await import("node:fs/promises")).stat(path) },
  }
  runInNewContext(readFileSync(new URL("../dist/gui-experimental.cjs", import.meta.url), "utf8"), {
    exports,
    URL,
    require(id: string) {
      assert.ok(Object.hasOwn(modules, id), `Unexpected bundled import: ${id}`)
      return modules[id]
    },
  })
  assert.ok(exports.default)
  return exports.default
}

test("bundle evaluation and existence checks never open an editor; main validates before opening", async () => {
  const opened: string[] = []
  const plugin = loadPlugin(async (uri) => { opened.push(uri) })
  assert.deepEqual(opened, [])
  let methods: Methods | undefined
  plugin.main!({
    provide(token: { id: string }, value: Methods) {
      assert.equal(token.id, "opencode-vscode-links.open")
      methods = value
    },
  } as unknown as Main)
  assert.ok(methods)
  assert.equal(await methods.exists(file), true)
  assert.equal(await methods.exists(join(directory, "missing")), false)
  assert.equal(await methods.exists("vscode://settings/editor.fontSize"), false)
  assert.deepEqual(opened, [])

  await assert.rejects(methods.open("https://example.com"), /Invalid absolute file link/)
  await assert.rejects(methods.open(directory + "#L42"), /directory cannot have a line/)
  await assert.rejects(methods.open(join(directory, "missing")), /ENOENT/)
  assert.deepEqual(opened, [])
  await methods.open(pathToFileURL(file).href + "#L42C10")
  await methods.open(directory)
  assert.deepEqual(opened, [parseLink(file + "#L42C10")!.uri, parseLink(directory)!.uri])
})

test("GUI registers only on Desktop and reports rejected opening operations", async () => {
  const plugin = loadPlugin()
  plugin.setup!({
    app: { platform: "web" },
    main() { assert.fail("Web must not create IPC clients") },
    add() { assert.fail("Web must not register the handler") },
  } as unknown as Setup)

  let handler: LinkHandler | undefined
  let finish: (toast: { variant: string; title: string; description: string }) => void = () => {}
  const toast = new Promise<{ variant: string; title: string; description: string }>((resolve) => { finish = resolve })
  const calls: string[] = []
  plugin.setup!({
    app: { platform: "desktop" },
    options: {},
    main: () => ({
      exists: async () => { throw new Error("IPC unavailable") },
      open: async (href: string) => { calls.push(href); throw new Error("VS Code is not installed") },
    }),
    add(_token: unknown, value: LinkHandler) { handler = value },
    toast: { show: finish },
  } as unknown as Setup)
  assert.ok(handler)
  assert.equal(handler.priority, 100)
  assert.equal(handler.match({ href: file + "#L42C10" }), true)
  assert.equal(handler.match({ href: "https://example.com" }), false)
  assert.equal(handler.match({ href: "src/Main.java" }), false)
  assert.equal(await handler.exists!({ href: file }), false)
  assert.deepEqual(calls, [])
  handler.open({ href: file + "#L42C10" })
  const shown = await toast
  assert.equal(shown.variant, "error")
  assert.equal(shown.title, "Could not open VS Code")
  assert.match(shown.description, /VS Code is not installed/)
  assert.deepEqual(calls, [file + "#L42C10"])
})

test("file link preference defaults to VS Code and can leave files with OpenCode", () => {
  for (const value of [undefined, true, false]) {
    const plugin = loadPlugin()
    let handler: LinkHandler | undefined
    plugin.setup!({
      app: { platform: "desktop" },
      options: value === undefined ? {} : { openFilesInVSCode: value },
      main: () => ({}),
      add(_token: unknown, registered: LinkHandler) { handler = registered },
    } as unknown as Setup)
    assert.ok(handler)
    for (const href of ["/Users/user/repo/", "file:///Users/user/repo/", "file:///C:/project/"]) {
      assert.equal(handler.match({ href }), true, href)
    }
    for (const href of [file, file + "#L42", file + "#L42C10", pathToFileURL(file).href, "/Users/user/repo"]) {
      assert.equal(handler.match({ href }), value !== false, href)
    }
    assert.equal(handler.match({ href: "/Users/user/repo/#L42" }), value !== false)
    assert.equal(handler.match({ href: "https://example.com/" }), false)
    assert.equal(handler.match({ href: "src/Main.java" }), false)
  }
})

test("file link preference rejects non-boolean configuration before registering a handler", () => {
  for (const value of ["false", 0, null, [], {}]) {
    const plugin = loadPlugin()
    assert.throws(() => plugin.setup!({
      app: { platform: "desktop" },
      options: { openFilesInVSCode: value },
      main() { assert.fail("Invalid configuration must not create an IPC client") },
      add() { assert.fail("Invalid configuration must not register the handler") },
    } as unknown as Setup), /openFilesInVSCode must be a boolean/)
  }
})

test("main propagates native opening failures to the IPC caller", async () => {
  const plugin = loadPlugin(async () => { throw new Error("Native opening failed") })
  let methods: Methods | undefined
  plugin.main!({
    provide(_token: unknown, value: Methods) { methods = value },
  } as unknown as Main)
  assert.ok(methods)
  await assert.rejects(methods.open(file), /Native opening failed/)
})
