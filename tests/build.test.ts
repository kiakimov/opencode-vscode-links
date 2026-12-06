import assert from "node:assert/strict"
import { test } from "node:test"
import { resolveConfig } from "vite"

test("the GUI preset cannot leave stale output in this standalone package", async () => {
  const config = await resolveConfig({}, "build")
  assert.equal(config.build.outDir, "dist")
  assert.equal(config.build.emptyOutDir, true)
})
