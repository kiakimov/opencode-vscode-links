import { defineConfig } from "vite"
import { gui } from "@opencode/plugin/gui/vite"

export default defineConfig({
  plugins: [
    gui(),
    {
      name: "clean-gui-output",
      // The GUI preset disables output cleanup; this standalone package owns its entire dist directory.
      config: () => ({ build: { emptyOutDir: true } }),
    },
  ],
})
