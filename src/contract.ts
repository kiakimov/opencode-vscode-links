import { Ipc } from "@opencode/plugin/gui"
import { Schema } from "effect"

export const VSCode = Ipc.define({
  id: "opencode-vscode-links.open",
  methods: {
    exists: { input: Schema.String, output: Schema.Boolean },
    open: { input: Schema.String },
  },
})
