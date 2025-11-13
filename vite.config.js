import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import dotenv from 'dotenv'

// Load .env into process.env so we can inject values at build time
dotenv.config()

export default defineConfig({
  plugins: [react()],
  esbuild: {
    // ensure JSX parsing is enabled (global loader)
    loader: 'jsx'
  },
  define: {
    // provide a minimal process.env during define-time replacements so CRA-style code doesn't crash
    'process.env': {},
    // Inject CRA-style REACT_APP_API_URL into the client bundle at build time
    'process.env.REACT_APP_API_URL': JSON.stringify(process.env.REACT_APP_API_URL || 'http://localhost:3003/api')
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react/jsx-runtime', 'framer-motion'],
    exclude: []
  },
  server: {
    host: '0.0.0.0',
    port: process.env.PORT ? parseInt(process.env.PORT) : 5173,
    allowedHosts: [
      'ankfin.com',
      'www.ankfin.com',
      'localhost',
      '127.0.0.1'
    ]
  }
})
