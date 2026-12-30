// 在仓库根目录执行 npm run build:demo。Node 22+，无参数。发现包外文件或缺少依赖时中止。
import {readFile,writeFile,mkdir,copyFile,readdir,lstat} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join,dirname} from 'node:path'

const out='dist/demo'
const files=new Map([
  ['demo.css','demo/demo.css'],['src/demo.js','demo/demo.js'],
  ...['LICENSE','THIRD_PARTY_NOTICES.md','UPSTREAM-LICENSE'].map(f=>[f,f])
])
for(const f of ['canvas','gpu','stage','silk-gift','art','choreography','gallery','core','quality','sample','export']){
  const path='src/'+f+'.js'
  files.set(path,path)
}
const notice=await readFile('THIRD_PARTY_NOTICES.md','utf8')
for(const f of ['portrait.png','camera.png','gift.webp','theatre.png']){
  const path='assets/'+f
  const hash=createHash('sha256').update(await readFile(path)).digest('hex')
  if(!notice.split('\n').some(line=>line.includes(path)&&line.includes(hash)))throw Error('请核对素材来源与摘要 '+path)
  files.set(path,path)
}
const source=await readFile('index.html','utf8')
const frame=await readFile('demo/frame.html','utf8')
const head=source.split('<body>')[0]
const stage=source.match(/<body>\s*([\s\S]+?)\s*<script type="module"/)?.[1]
if(!stage||!frame.includes('<!-- stage -->'))throw Error('舞台页面结构已变更')
const html=head.replace('</head>','<link rel="stylesheet" href="./demo.css">\n</head>')+
  '<body>\n'+frame.replace('<!-- stage -->',stage)+'</body>\n</html>\n'

for(const dir of ['dist',out]){
  await mkdir(dir,{recursive:true})
  if((await lstat(dir)).isSymbolicLink())throw Error('拒绝写入链接目录 '+dir)
}
async function check(dir=''){
  for(const entry of await readdir(join(out,dir),{withFileTypes:true})){
    const key=dir+entry.name
    if(entry.isDirectory()&&['src','assets'].includes(key))await check(key+'/')
    else if(!entry.isFile()||(!files.has(key)&&key!=='index.html'))throw Error('请移走体验包内的额外文件 '+key)
  }
}
await check()
for(const [key,path] of files){
  if(key.endsWith('.js')){
    const text=await readFile(path,'utf8')
    for(const [,name] of text.matchAll(/from ['"]\.\/([^'"]+)['"]/g)){
      if(!files.has('src/'+name))throw Error('缺少模块 '+name)
    }
  }
  await mkdir(dirname(join(out,key)),{recursive:true})
  await copyFile(path,join(out,key))
}
await writeFile(join(out,'index.html'),html)
console.log(out+' · '+(files.size+1)+' files')
