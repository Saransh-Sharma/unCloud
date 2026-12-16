import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { resolve } from 'node:path'
export default defineConfig({
  plugins: [react(), tailwind()],
  resolve: { alias: { '@': resolve('src') } },
  optimizeDeps: { include: ['@huggingface/diffusers'] },
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
})
