import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const backendTarget = process.env.VITE_API_PROXY_TARGET ?? 'http://192.168.1.76:8000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0', // Allow access from network (mobile devices)
    port: 5173,
    proxy: {
      '/api': {
        target: backendTarget,
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      '/chatbot-api': {
        target: 'http://192.168.1.71:8000',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/chatbot-api/, ''),
      },
    },
  },
})
