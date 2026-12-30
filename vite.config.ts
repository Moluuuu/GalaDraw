import { readFileSync } from 'node:fs'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { demoPage } from './scripts/demo.ts'

export default defineConfig(({ mode }) => {
  const demo = mode === 'demo'
  return {
    base: './',
    publicDir: false,
    server: { host: '127.0.0.1', port: 18336, strictPort: true },
    build: {
      outDir: demo ? 'dist/v1/demo' : 'dist/v1/app',
      target: 'es2022',
      assetsInlineLimit: 0,
      license: !demo && { fileName: 'THIRD_PARTY_LICENSES.md' },
      rolldownOptions: { input: demo ? 'index.html' : ['index.html', 'admin.html'] },
    },
    plugins: [
      demo && demoPage(),
      !demo && vue(),
      {
        name: 'galadraw-public-files',
        generateBundle() {
          const files = ['LICENSE', 'UPSTREAM-LICENSE', 'THIRD_PARTY_NOTICES.md']
          if (!demo) files.push('participants.xlsx')
          for (const fileName of files) {
            this.emitFile({ type: 'asset', fileName, source: readFileSync(fileName) })
          }
        },
      },
    ],
  }
})
