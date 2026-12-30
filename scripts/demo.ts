// pnpm build:demo 从同一个舞台入口构建静态体验版。缺少舞台插槽或素材摘要不一致时中止。
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import type { Plugin } from 'vite'

export function demoPage(): Plugin {
  return {
    name: 'galadraw-demo',
    buildStart() {
      const notice = readFileSync('THIRD_PARTY_NOTICES.md', 'utf8')
      for (const name of ['portrait.png', 'camera.png', 'gift.webp', 'theatre.png']) {
        const path = 'assets/' + name
        const digest = createHash('sha256').update(readFileSync(path)).digest('hex')
        if (!notice.split('\n').some((line) => line.includes(path) && line.includes(digest))) {
          this.error('请核对素材来源与摘要 ' + path)
        }
      }
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const [before, stage, after] = html.split('<!-- stage -->')
        const frame = readFileSync('demo/frame.html', 'utf8')
        if (!stage || !after || !frame.includes('<!-- stage -->')) throw Error('舞台插槽缺失')
        const head = before.replace(
          '</head>',
          '<link rel="stylesheet" href="./demo/demo.css"></head>',
        )
        return (
          head +
          frame.replace('<!-- stage -->', stage) +
          after.replace('./src/main.js', './demo/demo.js')
        )
      },
    },
    generateBundle() {
      for (const id of this.getModuleIds()) {
        if (/[/\\]src[/\\](admin|main|storage|backup|people|live)\.js$/.test(id)) {
          this.error('体验版包含本地管理模块 ' + id)
        }
      }
    },
  }
}
