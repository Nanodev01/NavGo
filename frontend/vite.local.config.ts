// vite.config.ts
// Configuracion de Vite.
// El "proxy" hace que cuando el frontend pide /api/... Vite le pase el pedido
// al backend de FastAPI (puerto 8000). Asi no tenemos que escribir la URL completa
// del backend en cada fetch.
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8001',
    },
  },
})
