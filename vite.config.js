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
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // React core
          'react-vendor': ['react', 'react-dom', 'react/jsx-runtime'],
          // React Router
          'router-vendor': ['react-router-dom'],
          // UI Libraries
          'ui-vendor': ['framer-motion', 'lucide-react'],
          // Charts
          'charts-vendor': ['recharts'],
          // Forms & Validation
          'forms-vendor': ['zod', 'class-variance-authority', 'clsx', 'tailwind-merge'],
          // Date handling
          'date-vendor': ['date-fns'],
          // Payment
          'stripe-vendor': ['@stripe/react-stripe-js', '@stripe/stripe-js'],
          // Plaid
          'plaid-vendor': ['react-plaid-link'],
          // State Management
          'state-vendor': ['@reduxjs/toolkit', 'react-redux', '@tanstack/react-query'],
          // Utilities
          'utils-vendor': ['axios', 'lodash-es'],
          // Markdown & Content
          'content-vendor': ['react-markdown', 'remark-gfm', 'rehype-highlight'],
          // OCR
          'ocr-vendor': ['tesseract.js'],
          // Other large libraries
          'other-vendor': ['react-window', 'socket.io-client', 'react-hot-toast']
        }
      }
    },
    chunkSizeWarningLimit: 1000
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
