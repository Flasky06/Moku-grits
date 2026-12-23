import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Oldest browsers the shop supports (early 2022, e.g. iPhones on iOS 15.4). Newer CSS
  // and JavaScript is rewritten so these understand it; without this, the screen-size
  // rules only work from iOS 16.4.
  build: {
    // Not the default 'assets': some browsers still hold wrong copies saved under that folder.
    assetsDir: 'app',
    target: ['chrome99', 'edge99', 'firefox97', 'safari15.4', 'ios15.4'],
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
