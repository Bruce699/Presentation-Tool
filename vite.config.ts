import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { library } from './server/library.js'

export default defineConfig({
  plugins: [react(), library()],
  server: { port: 5174 },
})
