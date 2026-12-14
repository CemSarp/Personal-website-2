import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  worker: {
    rollupOptions: {
      output: { entryFileNames: 'assets/portfolio-model-worker-[hash].js' },
    },
  },
})
