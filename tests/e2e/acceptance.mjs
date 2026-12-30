// 现场验收。安装依赖和 Chrome 或 Edge 后运行，默认使用自动关闭的本地临时服务。
// pnpm test:browser [端口] [chrome|msedge] [--software] [--crash]
// 只使用新建的临时浏览器资料目录。输出各项结果，断言失败时以非零状态退出。
import {chromium} from '@playwright/test'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {createServer as createVite} from 'vite'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import assert from 'node:assert/strict'
const [port='0',channel='chrome',...flags]=process.argv.slice(2)
if(!/^\d+$/.test(port)||!['chrome','msedge'].includes(channel))throw Error('请使用本地端口及 chrome 或 msedge')
const software=flags.includes('--software')
let server,vite,url
async function openServer(){
  if(port!=='0')return 'http://127.0.0.1:'+port+'/'
  vite=await createVite({configFile:'config/vite.config.ts',server:{middlewareMode:true,hmr:false,watch:null},logLevel:'error'})
  server=createServer(vite.middlewares).listen(0,'127.0.0.1')
  await once(server,'listening')
  return 'http://127.0.0.1:'+server.address().port+'/'
}
const root=tmpdir()
const profile=await mkdtemp(join(root,'GalaDraw-qa-'))
const errors=[]
let ctx,browser
async function launch(){
  const options={channel,headless:true,args:software?['--disable-gpu','--disable-webgl']:[]}
  const viewport={width:1920,height:1080}
  if(flags.includes('--crash')){
    ctx=await chromium.launchPersistentContext(profile,{...options,viewport})
  }else{
    browser=await chromium.launch(options)
    ctx=await browser.newContext({viewport})
  }
  ctx.setDefaultTimeout(20000)
  ctx.setDefaultNavigationTimeout(30000)
  ctx.on('weberror',e=>errors.push(e.error().message))
  ctx.on('request',req=>{
    if(/^https?:/.test(req.url())&&!req.url().startsWith(url))errors.push('意外外部请求')
  })
}

async function volume(a){
  const loadResults=await a.evaluate(async()=>{
   const {openStore}=await import('./src/services/storage.js')
   const {results,screen}=await import('./src/core/index.ts')
   const {financial,posterPages}=await import('./src/shared/export.js')
   const {readPeople}=await import('./src/services/people.js')
   const store=await openStore(),report=[]
   for(const n of [500,2000,10000]){
     const time=performance.now()
     const people=await readPeople(new File(['员工编号,姓名,部门\n',Array.from({length:n},(_,i)=>String(i+1).padStart(6,'0')+',虚构'+(i%47)+',部门'+(i%6)).join('\n')],'import.csv'))
     const prizes=Array.from({length:10},(_,i)=>({name:'奖品'+i,id:String(i),quantity:50,batchSize:10}))
     let ev=await store.save({id:crypto.randomUUID(),title:'验收',people,prizes},new Map(),true)
     const setup=Math.round(performance.now()-time)
     const samples=[]
     for(let i=0;i<50;i++){
       const s=performance.now()
       ev=await store.commit(ev,'draw')
       const v=screen(ev)
       if(v.cards.length!==10||v.cards.some(c=>c.prize.id!==String(Math.floor(i/5))))throw Error('画面错配')
       samples.push(performance.now()-s)
       if(i<49)ev=await store.commit(ev,'advance')
     }
     const rows=results(await store.load(ev.id))
     const csv=(await financial(rows).text()).trimEnd().split('\r\n').slice(1)
     const pages=posterPages(rows)
     const poster=pages.flatMap(p=>p.blocks.flatMap(b=>b.items))
     if(rows.length!==500||csv.length!==500||poster.length!==500||new Set(rows.map(r=>r.person.id)).size!==500||rows.some((r,i)=>poster[i]!==r||!csv[i].startsWith([r.person.id,r.person.name,r.person.department,r.prize.name].map(s=>'"'+s+'"').join(','))))throw Error('导出错配')
     samples.sort((a,b)=>a-b)
     report.push({n,setup,elapsed:Math.round(performance.now()-time),drawMs:[25,47,49].map(i=>Math.round(samples[i])),rows:rows.length})
   }
   store.close()
   return report
  })
  console.log(JSON.stringify(loadResults))
}

async function verify(){
  const a=ctx.pages()[0]??await ctx.newPage()
  const id='silk-gallery-01'
  await a.goto(url+'admin.html?event='+id,{waitUntil:'domcontentloaded'})
  await a.waitForSelector('.poster')
  await a.click('nav [data-do=desk]')
  let s=await ctx.newPage()
  const address=url+'?event='+id
  const phase=name=>s.waitForSelector('canvas[data-phase='+name+']')
  const step=()=>s.keyboard.press('Space')
  const snapshot=()=>s.evaluate(async id=>{
    const {openStore}=await import('./src/services/storage.js')
    const db=await openStore()
    const {history,showing}=await db.load(id)
    db.close()
    return {history,showing}
  },id)
  await s.goto(address)
  await phase('idle')
  const engine=await s.locator('canvas').getAttribute('data-renderer')
  if(software)assert.equal(engine,'2d')
  console.log(channel,engine)
  for(const [width,height] of [[1920,1080],[2560,1440],[3840,2160],[1024,768],[2560,1080],[390,844]]){
    await s.setViewportSize({width,height})
    for(const mode of ['hd','smooth','auto']){
      await a.selectOption('#quality',mode)
      const cap=engine==='2d'?{auto:1280,hd:1920,smooth:960}:{auto:1920,hd:3840,smooth:1280}
      const wanted=Math.min(cap[mode],Math.round(Math.min(width,height*16/9)))
      await s.waitForFunction(([q,w])=>{
        const c=document.querySelector('canvas')
        return c.dataset.quality===q&&Math.abs(c.width-w)<=1
      },[mode,wanted])
      const bounds=await s.locator('canvas').boundingBox()
      assert.ok(bounds.x>=-1&&bounds.y>=-1&&Math.abs(bounds.width-bounds.height*16/9)<1)
    }
  }
  console.log('画质和投影比例通过')
  await s.setViewportSize({width:1366,height:768})
  // 所有候选人使用同一张故意损坏的头像，确保覆盖任一抽取结果。
  await s.evaluate(async id=>{
    const {openStore}=await import('./src/services/storage.js')
    const db=await openStore()
    const event=await db.load(id)
    await db.save({...event,people:event.people.map(p=>({...p,avatar:'bad'}))},
      new Map([['bad',new Blob(['broken'],{type:'image/png'})]]))
    db.close()
  },id)
  await s.reload()
  await phase('idle')
  // 故障只注入这个页面，刷新后原生方法自动恢复。
  await step()
  await phase('spin')
  await s.evaluate(()=>{
    IDBObjectStore.prototype.put=()=>{throw new DOMException('模拟容量耗尽','QuotaExceededError')}
  })
  await s.waitForTimeout(400)
  await step()
  await phase('error')
  assert.deepEqual(await snapshot(),{history:[],showing:null})
  await s.reload()
  await phase('idle')
  console.log('本地写入失败后未开奖，刷新恢复待机')
  await a.waitForSelector('#signal')
  await ctx.setOffline(true)
  await step()
  await phase('spin')
  await step()
  assert.equal((await snapshot()).history.length,0)
  await s.waitForTimeout(400)
  for(let n=0;n<10;n++)await step()
  await phase('reveal')
  const drawn=await snapshot()
  assert.equal(drawn.history.length,1)
  if(engine==='webgl2'){
    await s.evaluate(()=>{
      const gl=document.querySelector('canvas').getContext('webgl2')
      gl.getExtension('WEBGL_lose_context').loseContext()
    })
    await s.waitForSelector('canvas[data-renderer="2d"][data-phase=result]')
    assert.deepEqual(await snapshot(),drawn)
    await s.waitForTimeout(350)
    await step()
    await phase('spin')
    await s.waitForTimeout(420)
    await step()
    await phase('reveal')
    await phase('result')
    await step()
    await phase('turn')
    await phase('result')
    assert.equal((await snapshot()).showing,16)
    console.log('离线丢失 WebGL 后继续开奖、翻页通过')
  }else await phase('result')
  await a.click('nav [data-do=wins]')
  await a.waitForFunction(n=>document.querySelectorAll('#winRows tbody tr').length===n,engine==='webgl2'?26:6)
  await a.click('[data-do=poster]')
  const [png]=await Promise.all([a.waitForEvent('download'),a.click('form button[type=submit]')])
  assert.equal(await png.failure(),null)
  await ctx.setOffline(false)
  console.log('连按、坏头像、离线海报通过')
  if(engine==='2d'){
    await step()
    await phase('spin')
    await s.waitForTimeout(420)
    await step()
    await phase('reveal')
  }else{
    await s.keyboard.press('r')
    await phase('reveal')
  }
  const before=await snapshot()
  await s.reload()
  await phase('result')
  assert.deepEqual(await snapshot(),before)
  console.log('揭晓期间刷新通过')
  if(!software){
    await s.keyboard.press('r')
    await phase('reveal')
    const target=await ctx.newCDPSession(s)
    const crashed=s.waitForEvent('crash')
    const request=target.send('Page.crash').catch(err=>{
      if(!/crash|closed/i.test(err.message))throw err
    })
    await crashed
    await s.close()
    await request
    s=await ctx.newPage()
    await s.goto(address)
    await phase('result')
    assert.deepEqual(await snapshot(),before)
    console.log('渲染进程崩溃后重开，记录和页码一致')
  }
  await s.close()
  if(!software)await volume(a)
  if(!flags.includes('--crash'))await a.close()
}

async function crash(){
  const s=await ctx.newPage()
  const address=url+'?example=gallery'
  await s.goto(address)
  await s.waitForSelector('canvas[data-phase=result]')
  if(await s.evaluate(async()=>{
    const {openStore}=await import('./src/services/storage.js')
    const db=await openStore()
    const e=await db.load('silk-gallery-01')
    db.close()
    return e.showing===0
  })){
    await s.keyboard.press('Space')
    await s.waitForSelector('canvas[data-phase=turn]')
    await s.waitForSelector('canvas[data-phase=result]')
  }
  await s.keyboard.press('Space')
  await s.waitForSelector('canvas[data-phase=spin]')
  await s.waitForTimeout(450)
  await s.keyboard.press('Space')
  await s.waitForSelector('canvas[data-phase=reveal]')
  async function record(page){
    return page.evaluate(async()=>{
      const {openStore}=await import('./src/services/storage.js')
      const db=await openStore()
      const e=await db.load('silk-gallery-01')
      db.close()
      return {history:e.history,showing:e.showing,revision:e.revision}
    })
  }
  const before=await record(s)
  assert.equal(before.history.length,3)
  const client=await ctx.newCDPSession(s)
  // 仅在显式选择 --crash 时终止本脚本启动的隔离浏览器。
  const stopped=ctx.waitForEvent('close',{timeout:12000})
  await client.send('Browser.crash').catch(err=>{
    if(!/closed|crashed|disconnected/i.test(err.message))throw err
  })
  await stopped
  await launch()
  const recovered=ctx.pages()[0]??await ctx.newPage()
  await recovered.goto(address)
  await recovered.waitForSelector('canvas[data-phase=result]')
  assert.deepEqual(await record(recovered),before)
  console.log('隔离浏览器异常退出后重开，全部结果和进度一致')
}

try{
  url=await openServer()
  assert.equal((await fetch(url+'admin.html')).status,200)
  await launch()
  await verify()
  if(flags.includes('--crash'))await crash()
  assert.deepEqual(errors,[])
}finally{
  await ctx?.close()
  await browser?.close()
  server?.close()
  await vite?.close()
  if(dirname(profile)===root)await rm(profile,{recursive:true,maxRetries:5,retryDelay:250})
}
