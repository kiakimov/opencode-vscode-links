import { LinkHandler, Plugin } from "@opencode/plugin/gui"
import { shell } from "electron"
import { VSCode } from "./contract"
import { localTarget, parseLink } from "./link"

export default Plugin.define({
  setup(ctx) {
    if (ctx.app.platform !== "desktop") return
    const { openFilesInVSCode = true } = ctx.options
    if (typeof openFilesInVSCode !== "boolean") throw new Error("openFilesInVSCode must be a boolean.")
    const vscode = ctx.main(VSCode)
    ctx.add(LinkHandler, {
      priority: 100,
      match: (link) => {
        const target = parseLink(link.href)
        // Matching is synchronous, so a trailing slash distinguishes repository links.
        return target !== undefined && (openFilesInVSCode || (target.path.endsWith("/") && target.line === undefined))
      },
      exists: (link) => vscode.exists(link.href).catch(() => false),
      open: (link) => {
        void vscode.open(link.href).catch((error: unknown) => {
          ctx.toast.show({
            variant: "error",
            title: "Could not open VS Code",
            description: error instanceof Error ? error.message : String(error),
          })
        })
      },
    })
  },
  main(ctx) {
    ctx.provide(VSCode, {
      async exists(href) {
        try {
          await localTarget(href)
          return true
        } catch {
          return false
        }
      },
      async open(href) {
        const target = await localTarget(href)
        await shell.openExternal(target.uri)
      },
    })
  },
})
