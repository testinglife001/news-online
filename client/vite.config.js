import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("jodit")) {
            return "vendor-jodit";
          }
          if (id.includes("@editorjs") || id.includes("editorjs")) {
            return "vendor-editorjs";
          }
          if (id.includes("lucide-react")) {
            return "vendor-icons";
          }
          if (id.includes("axios") || id.includes("jwt-decode")) {
            return "vendor-utils";
          }
          return undefined;
        },
      },
    },
  },
})
