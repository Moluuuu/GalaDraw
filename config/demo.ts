// pnpm build:demo 从同一个舞台入口构建静态体验版。缺少舞台插槽或素材摘要不一致时中止。
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import type { Plugin } from 'vite'

export function demoPage(noticePath: string): Plugin {
  return {
    name: 'galadraw-demo',
    buildStart() {
      const notice = readFileSync(noticePath, 'utf8')
      const entries = new Map(
        Array.from(
          notice.matchAll(/^\| (assets\/[^|]+?) \|.*?`([a-f0-9]{64})`/gm),
          ([, path, digest]) => [path, digest],
        ),
      )
      for (const name of readdirSync('assets', { recursive: true, withFileTypes: true })) {
        if (!name.isFile()) continue
        const path = (name.parentPath + '/' + name.name).replaceAll('\\', '/')
        const digest = createHash('sha256').update(readFileSync(path)).digest('hex')
        if (entries.get(path) !== digest) {
          this.error('请核对素材来源与摘要 ' + path)
        }
        entries.delete(path)
      }
      if (entries.size) this.error('缺少已登记素材 ' + [...entries.keys()].join(', '))
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const [before, stage, after] = html.split('<!-- stage -->')
        const frame = readFileSync('src/demo/frame.html', 'utf8')
        if (!stage || !after?.includes('./src/app/main.js') || !frame.includes('<!-- stage -->'))
          throw Error('舞台插槽或入口缺失')
        const head = before.replace(
          '</head>',
          '<link rel="icon" type="image/svg+xml" href="./src/demo/icon.svg?inline"><link rel="stylesheet" href="./src/demo/demo.css"></head>',
        )
        return (
          head +
          frame.replace('<!-- stage -->', stage) +
          after.replace('./src/app/main.js', './src/app/demo.js')
        )
      },
    },
    generateBundle() {
      for (const id of this.getModuleIds()) {
        const path = id.replaceAll('\\', '/')
        if (
          /\/src\/((admin|services)\/|app\/(admin|main)\.)/.test(path) ||
          /\/node_modules\/(vue|@vue|pinia)\//.test(path)
        ) {
          this.error('体验版包含本地管理模块 ' + id)
        }
      }
    },
  }
}
