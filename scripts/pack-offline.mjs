// 从仓库根目录运行 pnpm pack:offline。需要 tar，失败时以非零状态退出。
// 只收录全新构建的本地应用、启动器及离线说明。静态 Demo 单独部署。
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'

const root = 'dist/v1/app'
const files = [
  'docs/OFFLINE.md', 'scripts/preview.mjs', 'scripts/serve.mjs',
  ...['index.html', 'admin.html', 'participants.xlsx', 'LICENSE', 'UPSTREAM-LICENSE',
    'THIRD_PARTY_NOTICES.md', 'THIRD_PARTY_LICENSES.md'].map(name => root + '/' + name),
]
const licenses = readFileSync(root + '/THIRD_PARTY_LICENSES.md', 'utf8')
if (!licenses.includes('@vue/runtime-dom') || !licenses.includes('pinia')) {
  throw Error('请复核本地应用的依赖许可清单')
}

for (const entry of readdirSync(root + '/assets', { withFileTypes: true })) {
  if (!entry.isFile() || !/^[\w-]+\.(css|js|png|webp)$/.test(entry.name)) {
    throw Error('请复核构建素材 ' + entry.name)
  }
  files.push(root + '/assets/' + entry.name)
}

mkdirSync('dist/release', { recursive: true })
const archive = 'dist/release/GalaDraw-offline.tar.gz'
execFileSync('tar', ['-czf', archive, ...files])
const packed = execFileSync('tar', ['-tzf', archive], { encoding: 'utf8' }).trim().split(/\r?\n/)
if (packed.sort().join('\n') !== files.sort().join('\n')) throw Error('压缩包文件清单不一致')
const hash = createHash('sha256').update(readFileSync(archive)).digest('hex')
writeFileSync(archive + '.sha256', hash + '  ' + basename(archive) + '\n')
console.log(archive, hash)
