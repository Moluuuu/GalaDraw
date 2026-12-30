// npm run preview 在本机预览静态包，参数为可选端口。构建失败或端口已占用时命令非零退出。
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'

const port=Number(process.argv[2]||18237)
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png',
  '.jpg':'image/jpeg','.webp':'image/webp','.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}
createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname
  const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
  if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end()
  if(path==='/GalaDraw'||path==='/readme')return res.writeHead(302,{Location:path+'/'}).end()
  const review=path.startsWith('/readme/')
  const key=path.replace(/^\/(?:GalaDraw\/|readme\/)?/,'')||'index.html'
  if(!/^[\w-]+(?:\/[\w-]+)*([.][\w-]+)*$/.test(key))return res.writeHead(404).end()
  const file=(review?'dist/review/':'dist/demo/')+key
  try{
    const data=await readFile(file)
    const type=types[extname(key)]||(review&&key.endsWith('.md')?'text/html':'text/plain')
    res.writeHead(200,{...headers,'Content-Type':type+'; charset=utf-8'}).end(data)
  }catch(error){
    res.writeHead(error.code==='ENOENT'||error.code==='EISDIR'?404:500).end()
  }
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'))
