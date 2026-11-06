import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
  // Tauri expects a fixed port; fail instead of silently switching
  server: {
    port: 5173,
    strictPort: true,
  },
})
