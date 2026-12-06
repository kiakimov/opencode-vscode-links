import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"

test("public package metadata and distribution are ready for a matching stable release", () => {
  const root = new URL("../", import.meta.url)
  const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"))
  const lock = JSON.parse(readFileSync(new URL("package-lock.json", root), "utf8"))
  assert.equal(pkg.name, "opencode-vscode-links")
  assert.match(pkg.version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/)
  assert.equal(lock.version, pkg.version)
  assert.equal(lock.packages[""].version, pkg.version)
  assert.equal(pkg.private, undefined)
  assert.equal(pkg.license, "MIT")
  assert.equal(pkg.publishConfig.access, "public")
  assert.equal(pkg.repository.url, "git+https://github.com/kiakimov/opencode-vscode-links.git")
  assert.equal(pkg.exports["./gui-experimental"], "./dist/gui-experimental.cjs")
  assert.equal(pkg.dependencies, undefined)
  // These names make npm install development dependencies while preparing Git packages.
  for (const script of ["build", "prepack", "prepare", "preinstall", "install", "postinstall"]) {
    assert.equal(pkg.scripts[script], undefined, script)
  }
  assert.equal(pkg.scripts.bundle, "vite build")
  assert.equal(pkg.keywords.includes("opencode-plugin"), false)
  assert.deepEqual(pkg.files, ["dist/gui-experimental.cjs", "README.md", "LICENSE"])
  for (const file of pkg.files) {
    assert.ok(readFileSync(new URL(file, root)).length, file)
  }
  for (const file of ["README.md", "RELEASING.md", "CATALOG.md"]) {
    assert.doesNotMatch(readFileSync(new URL(file, root), "utf8"), /kyakimov|\/Projects\/|rollo|rsm-backend/)
  }
})
