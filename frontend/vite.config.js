import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Zelfde origin voor de browser: cookie gaat mee en er is geen CORS nodig
    proxy: {
      '/api': 'http://localhost:5188',
    },
  },
})
