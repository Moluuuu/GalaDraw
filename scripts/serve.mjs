// 用 Node 内置 HTTP 模块提供构建产物，现场运行不需要安装开发依赖。
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.webp': 'image/webp',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
}

export function serve(target, port) {
  const root = new URL('../dist/v1/' + target + '/', import.meta.url)
  return createServer(async (req, res) => {
    if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end()
    let path = req.url.split('?')[0]
    if (path === '/favicon.ico') return res.writeHead(204).end()
    if (target === 'demo') {
      if (path === '/GalaDraw') return res.writeHead(302, { Location: '/GalaDraw/' }).end()
      path = path.replace(/^\/GalaDraw\//, '/')
    }
    const key = path.slice(1) || 'index.html'
    if (!/^(assets\/)?[\w-]+(\.[\w-]+)*$/.test(key)) return res.writeHead(404).end()
    try {
      const file = await readFile(new URL(key, root))
      res.writeHead(200, {
        'Content-Type': types[extname(key)] || 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      }).end(file)
    } catch (error) {
      res.writeHead(['ENOENT', 'EISDIR'].includes(error.code) ? 404 : 500).end()
    }
  }).listen(port, '127.0.0.1')
}
