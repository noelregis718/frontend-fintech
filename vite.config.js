import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  esbuild: {
  // ensure JSX parsing is enabled (global loader)
  loader: 'jsx'
  },
  define: {
    // provide a minimal process.env during define-time replacements so CRA-style code doesn't crash
    'process.env': {}
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  server: {
    port: 5173
  }
})
