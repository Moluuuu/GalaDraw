import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const port = Number(process.argv[2] ?? 18236)
const types = { '.css': 'text/css; charset=utf-8', '.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png' }
createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  if (path === '/favicon.ico') return res.writeHead(204).end()
  if (req.method !== 'GET' || !/^\/(?:index\.html|admin\.html|admin\.css|participants\.xlsx|src\/[\w-]+\.js|assets\/[\w-]+\.(?:webp|png))?$/.test(path))
    return res.writeHead(404).end()
  const file = path === '/' ? 'index.html' : path.slice(1)
  try {
    const data = await readFile(new URL(file, import.meta.url))
    res.writeHead(200, { 'Content-Type': types[extname(file)], 'Cache-Control': 'no-cache' }).end(data)
  } catch { res.writeHead(404).end() }
}).listen(port, '127.0.0.1', () => console.log('GalaDraw http://127.0.0.1:' + port))
