import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { demoPage } from './demo.ts'

const noticePath = 'licenses/THIRD_PARTY_NOTICES.md'
const rosterPath = 'templates/participants.xlsx'

export default defineConfig(({ mode }) => {
  const demo = mode === 'demo'
  const files = ['LICENSE', 'licenses/UPSTREAM-LICENSE', noticePath]
  if (!demo) files.push(rosterPath)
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
      demo && demoPage(noticePath),
      !demo && vue(),
      {
        name: 'galadraw-public-files',
        configureServer(server) {
          // 开发模式和离线包共用后台下载地址。
          server.middlewares.use((req, _res, next) => {
            if (!demo && req.url === '/participants.xlsx') req.url = '/' + rosterPath
            next()
          })
        },
        generateBundle() {
          for (const path of files) {
            // 分发时许可与来源说明在同一级目录。
            const source =
              path === noticePath
                ? readFileSync(path, 'utf8').replaceAll('](../LICENSE)', '](LICENSE)')
                : readFileSync(path)
            this.emitFile({ type: 'asset', fileName: basename(path), source })
          }
        },
      },
    ],
  }
})
