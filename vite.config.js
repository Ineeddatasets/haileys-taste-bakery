import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// `npm run preview` serves a production build the way deploy/nginx.conf
// does: the site and the API on one address, with /api forwarded to FastAPI.
// Build it with VITE_API_BASE_URL=/api to try that locally.
const api = {
  '/api': {
    target: 'http://localhost:8000',
    rewrite: (path) => path.replace(/^\/api/, ''),
  },
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5178 },
  preview: { port: 4178, proxy: api },
})
