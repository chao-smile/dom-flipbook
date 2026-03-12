import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'node:path'

export default defineConfig({
  plugins: [vue()],
  root: __dirname,
  build: {
    outDir: resolve(__dirname, 'dist'),
    emptyOutDir: true,
    lib: {
      entry: resolve(__dirname, 'src/index.js'),
      name: 'DomFlipbook',
      cssFileName: 'dom-flipbook',
      fileName: (format) => (format === 'es' ? 'dom-flipbook.js' : 'dom-flipbook.umd.cjs'),
      formats: ['es', 'umd']
    },
    rollupOptions: {
      external: ['vue', 'rematrix'],
      output: {
        exports: 'named',
        globals: {
          vue: 'Vue',
          rematrix: 'Rematrix'
        }
      }
    }
  }
})
