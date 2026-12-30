// 构建后运行 node scripts/preview.mjs app|demo [端口]。目录缺失、端口占用时非零退出。
import { access } from 'node:fs/promises'
import { serve } from './serve.mjs'

const [target, port = target === 'app' ? '18236' : '18237'] = process.argv.slice(2)
if (!['app', 'demo'].includes(target) || !/^[1-9]\d{0,4}$/.test(port)) {
  throw Error('用法：node scripts/preview.mjs app|demo [端口]')
}
await access(new URL('../dist/v1/' + target + '/index.html', import.meta.url))
serve(target, Number(port)).on('listening', () => console.log('http://127.0.0.1:' + port + '/'))
