import {qualityKey,quality} from './quality.js'
import {deskPort} from './live.js'
import {cues,formats,inspectTrack,mixer,setMixer} from './audio.js'
import {matching,financial,poster,posterPages} from './export.js'
import {openStore} from './storage.js'
import {openSample,showcase} from './sample.js'
import {groups,checkReady,results,screen} from './core/index.ts'
import {readPeople,combinePeople} from './people.js'
import {backup,restore,collectFiles} from './backup.js'
import {artwork} from './art.js'
import {previewPrize} from './silk-gift.js'
import {createCanvasRenderer} from './canvas.js'

const $=selector=>document.querySelector(selector)
const content=$('#content'),modal=$('#modal'),form=$('#editor')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const uuid=()=>crypto.randomUUID()
const paths={
  desk:'M2 4h20v13H2zM8 21h8M12 17v4M10 8l5 2.5-5 2.5z',
  wins:'M7 3h10v7a5 5 0 0 1-10 0zM7 5H3q0 6 4 6M17 5h4q0 6-4 6M12 15v6M8 21h8',
  audio:'M8 17V6l12-3v12M8 17a3 3 0 1 1-3-3h3M20 15a3 3 0 1 1-3-3h3',
  home:'M3 3h7v8H3zM14 3h7v5h-7zM3 15h7v6H3zM14 12h7v9h-7z',
  people:'M15 21v-2a6 6 0 0 0-12 0v2M9 3a4 4 0 1 0 .01 0M16 4q6 3 0 7M17 14q5 1 5 7',
  prizes:'M2 8h20v4H2zM4 12v9h16v-9M12 8v13M12 8Q1 8 6 3q3-2 6 5Q23 8 18 3q-3-2-6 5',
  plan:'M3 3h6v6H3zM15 15h6v6h-6zM6 9v7q0 2 2 2h7M18 4v6m-3-3h6',
  down:'M6 9l6 6 6-6',folder:'M3 5h7l2 3h9v12H3z',
  drag:'M8 5h.1M15 5h.1M8 12h.1M15 12h.1M8 19h.1M15 19h.1'
}
const icon=k=>'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(k==='drag'?3:1.7)+'"><path d="'+paths[k]+'"/></svg>'
const pages={home:'活动概览',people:'参与人员',prizes:'奖品管理',plan:'开奖编排',audio:'音乐音效',desk:'现场控制',wins:'中奖名单'}
const btn=(action,text,cls='',index='',disabled=false)=>`<button type="button" data-do="${action}" class="${cls}" data-i="${index}" ${disabled?'disabled':''}>${text}</button>`
const field=(text,name,value='',attrs='')=>`<label class="field"><span>${text}</span><input name="${name}" value="${esc(value)}" ${attrs}></label>`
const imageType='image/png,image/jpeg,image/webp'
const upload=(label,name)=>field(label,name,'','type="file" accept="'+imageType+'"')
const img=(key,name,cls='')=>key?`<img class="av ${cls}" data-key="${esc(key)}" alt="">`:`<span class="av ${cls}">${esc(Array.from(name)[0])}</span>`
const table=(heads,rows)=>`<div class="scroll"><table><thead><tr>${heads.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
const empty=(text,action,label)=>'<div class="empty">'+text+(action?'<br>'+btn(action,label):'')+'</div>'
let store,event,events=[],tab='home',page=0,search='',timer,busy=false
const limit=15
const locked=()=>event.history.length>0
const status=e=>e.history.length?(screen(e).complete?'已结束':'开奖中'):'筹备中'
const totals=e=>groups(e.prizes).reduce((a,b)=>({count:a.count+b.quantity,times:a.times+b.times}),{count:0,times:0})
const stageLink=()=>new URL('./?event='+encodeURIComponent(event.id),location.href)
function notify(message){
  const toast=$('#toast')
  toast.textContent=message
  toast.hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>toast.hidden=true,3700)
}
function error(e){
  const message=e.message||'操作未完成'
  if(modal.open&&form.querySelector('.notice'))form.querySelector('.notice').textContent=message
  else notify(message)
}
function dialog(title,html,ok,submit,wide=false){
  modal.classList.toggle('wide',wide)
  form.innerHTML='<div class="tagline"><h2>'+title+'</h2>'+btn('close','✕','link dim')+'</div>'+html+
    '<div class="notice" role="alert"></div>'+(ok?'<div class="footer">'+btn('close','取消')+'<button class="primary" type="submit">'+ok+'</button></div>':'')
  form.onsubmit=async e=>{
    e.preventDefault()
    if(!submit||busy)return
    busy=true
    const button=form.querySelector('[type=submit]')
    button.disabled=true
    try{
      await submit(new FormData(form))
      modal.close()
    }catch(err){error(err)}
    finally{busy=false;button.disabled=false}
  }
  if(!modal.open)modal.showModal()
}
function confirmAction(title,message,action,fn){
  dialog(title,'<p style="margin-top:18px">'+esc(message)+'</p>',action,fn)
}
function download(blob,name){
  const url=URL.createObjectURL(blob)
  const link=document.createElement('a')
  link.href=url
  link.download=name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
async function imageFile(file){
  if(!file?.size||!imageType.split(',').includes(file.type))throw Error('请选择 PNG、JPG 或 WebP 图片')
  const bitmap=await createImageBitmap(file)
  bitmap.close()
  return file
}
async function setImage(data,key,old,files){
  const file=data.get(key)
  if(!file?.size)return data.has('clear')?null:old
  const id=uuid()
  files.set(id,await imageFile(file))
  return id
}
function displayImages(root){
  const id=event.id
  for(const el of root.querySelectorAll('img[data-key]')){
    store.asset(id,el.dataset.key).then(file=>{
      if(!el.isConnected||!file)return
      const url=URL.createObjectURL(file)
      el.onload=el.onerror=()=>URL.revokeObjectURL(url)
      el.src=url
    }).catch(error)
  }
}
function changeTab(key){
  prizeFilter=''
  tab=key
  page=0
  search=''
  render()
}
function select(e){
  event=e
  history.replaceState(null,'','?event='+encodeURIComponent(e.id))
  localStorage.setItem('GalaDraw.selection',e.id)
  connect()
  changeTab('home')
}
async function save(changes,files=new Map()){
  event=await store.save({...event,...changes},files)
  render()
  notify('已保存')
}
async function newEvent(input,files){
  select(await store.save(input,files,true))
}
function render(){
  $('#switch').innerHTML=icon('folder')+'<span>'+esc(event.title)+'</span>'+icon('down')
  $('#nav').innerHTML=Object.entries(pages).map(([key,title])=>btn(key,icon(key)+title,tab===key?'active':'')).join('')
  const title='<div class="row"><h1>'+pages[tab]+'</h1>'+(tab!=='home'&&locked()?'<span class="tag">'+status(event)+'</span>':'')+'</div>'
  let actions=''
  if(tab==='home')actions=btn('history','历史活动')+btn('config','编辑活动','', '',locked())
  if(tab==='people'&&!locked())actions='<a class="btn" href="./participants.xlsx" download>下载模板</a>'+btn('import','导入名单')+btn('avatars','批量头像')+btn('person','＋ 添加人员','primary')
  if(tab==='prizes'&&!locked())actions=btn('prize','＋ 添加奖品','primary')
  if(tab==='plan'&&!locked())actions=btn('merge','合并所选奖品','primary')
  if(tab==='desk')actions='<label class="row">画质<select id="quality" style="width:auto"><option value="auto">自动</option><option value="smooth">流畅</option><option value="hd">高清</option></select></label>'
  if(tab==='wins')actions=btn('csv','导出 CSV')+btn('poster','中奖海报','primary')
  content.innerHTML='<div class="section">'+title+'<div class="tools">'+actions+'</div></div>'+
    ({home:overview,people:roster,prizes:prizesView,plan:planView,desk,wins:winners,audio:tracks})[tab]()
  if(tab==='people'){
    const input=$('#query')
    input.value=search
    input.oninput=()=>{search=input.value;page=0;$('#rows').innerHTML=personRows();displayImages($('#rows'))}
  }
  if(tab==='plan')bindDrag()
  if(tab==='desk'){
    const q=$('#quality')
    q.value=quality()
    q.onchange=()=>localStorage.setItem(qualityKey,q.value)
  }
  if(tab==='wins')bindWinners()
  else displayImages(content)
  if(tab==='audio'||tab==='desk')bindMixer()
  updateStage()
}
function overview(){
  const {count,times}=totals(event)
  const wins=results(event)
  const stat=(title,n,unit,to)=>`<div class="stat"><span>${title}</span><div class="row"><span><b>${n}</b><small>${unit}</small></span>${btn(to,'→','link')}</div></div>`
  const list=wins.slice(-5).reverse().map(({person,prize,drawnAt})=>`<tr><td>${esc(person.id)}</td><td>${esc(person.name)}</td><td>${esc(prize.name)}</td><td>${new Date(drawnAt).toLocaleString('zh-CN')}</td></tr>`)
  return `<div class="hero"><div class="poster">${event.logo?'<img alt="" data-key="'+esc(event.logo)+'">':''}<strong>${esc(event.headline||event.title)}</strong><div class="rule">GALA DRAW</div></div>
  <section class="panel pad stats"><div class="tagline"><h2>活动数据</h2><span class="tag green">${status(event)}</span></div>
  ${stat('参与人员',event.people.length,'人','people')}${stat('奖品总数',count,'份','prizes')}${stat('开奖次数',times,'次','plan')}</section></div>
  <section class="panel"><div class="pad tagline"><h2>开奖流程</h2>${btn('plan','查看编排 →','link')}</div>
  ${planRows(false)}</section>
  ${wins.length?'<section class="panel"><div class="pad tagline"><h2>最近中奖</h2>'+btn('wins','全部 '+wins.length+' 份 →','link')+'</div>'+table(['员工编号','姓名','奖品','开奖时间'],list)+'</section>':''}
  <div class="tools">${btn('backup','备份活动')}${btn('restore','恢复备份')}${btn('reset','重置为新场次','link')}</div>`
}
function roster(){
  return '<section class="panel"><div class="pad row wrap"><input id="query" type="search" class="search" placeholder="搜索编号、姓名、部门" aria-label="搜索人员"><span class="muted">共 '+event.people.length+' 人</span></div><div id="rows">'+personRows()+'</div></section>'
}
function personRows(){
  const query=search.trim().toLowerCase()
  const found=[]
  event.people.forEach((p,i)=>{
    if([p.id,p.name,p.department].join(' ').toLowerCase().includes(query))found.push(i)
  })
  const max=Math.max(0,Math.ceil(found.length/limit)-1)
  page=Math.min(max,page)
  const rows=found.slice(page*limit,(page+1)*limit).map(i=>{
    const p=event.people[i]
    return `<tr><td><div class="row">${img(p.avatar,p.name)}<strong>${esc(p.name)}</strong></div></td><td>${esc(p.id)}</td><td>${esc(p.department||'—')}</td><td>${locked()?'':btn('person','编辑','link',i)+btn('delPerson','删除','link dim',i)}</td></tr>`
  })
  if(!rows.length)return empty(query?'未找到匹配人员':'尚未添加人员',query?null:'import','导入名单')
  return table(['姓名','员工编号','部门',locked()?'':'操作'],rows)+(max?'<div class="footer pager">'+btn('prev','上一页','', '',!page)+'<span>'+(page+1)+' / '+(max+1)+'</span>'+btn('next','下一页','', '',page===max)+'</div>':'')
}
function prizesView(){
  const rows=event.prizes.map((p,i)=>`<tr><td><div class="row">${img(p.image,p.name,'prize')}<strong>${esc(p.name)}</strong></div></td><td>${p.quantity} 份</td><td>${p.group?'合并开奖':p.batchSize+' 人'}</td><td>${locked()?'':btn('prize','编辑','link',i)+btn('delPrize','删除','link dim',i)}</td></tr>`)
  return '<div class="panel">'+(rows.length?table(['奖品','数量','每次抽取',locked()?'':'操作'],rows):empty('尚未添加奖品','prize','添加奖品'))+'</div>'
}
function planRows(edit){
  const blocks=groups(event.prizes)
  const canEdit=edit&&!locked()
  return blocks.map((block,i)=>{
    const items=block.items.map(p=>`<div class="row">${img(p.image,p.name,'prize')}<strong>${esc(p.name)}</strong><small>× ${p.quantity}</small></div>`).join('')
    const note=block.group?'合并开奖 · 共 '+block.quantity+' 人':'每次 '+block.size+' 人'+(block.quantity%block.size?'，最后一次 '+(block.quantity%block.size)+' 人':'')
    const buttons=canEdit?(block.group?btn('split','拆分','link',i):btn('prize','调整','link',event.prizes.indexOf(block.items[0])))+btn('up','↑','icon',i,i===0)+btn('down','↓','icon',i,i===blocks.length-1):''
    return `<div class="flow" data-block="${i}" draggable="${canEdit}">${canEdit?icon('drag')+'<input type="checkbox" name="group" aria-label="选择第 '+(i+1)+' 组" value="'+i+'">':''}
    <span class="no">${String(i+1).padStart(2,'0')}</span><div class="grow"><div class="row">${items}</div><div class="muted">${note}</div></div>
    <div class="tools"><span class="tag">${block.times} 次</span>${buttons}</div></div>`
  }).join('')||empty('请先设置奖品','prizes','奖品管理')
}
function planView(){
  const {count,times}=totals(event)
  const n=event.people.length
  let warning=''
  try{checkReady(event)}catch(e){warning=esc(e.message)}
  return `<section class="panel pad"><div class="tagline row wrap"><strong>${n} 人参与　·　${count} 份奖品　·　${times} 次开奖</strong><label class="row"><input type="checkbox" id="repeat" ${event.allowRepeat?'checked':''} ${locked()?'disabled':''}>允许跨批重复中奖</label></div>${warning?'<p style="color:var(--wine)">'+warning+'</p>':''}</section><section class="panel">${planRows(true)}</section>`
}
function eventForm(current){
  const e=current||{}
  dialog(current?'编辑活动':'新建活动',field('活动名称','title',e.title,'required maxlength="60"')+
    field('大屏主标题','headline',e.headline,'placeholder="留空时显示正在抽取的人数" maxlength="36"')+upload('企业 Logo','logo')+
    (e.logo?'<label class="row"><input name="clear" type="checkbox">移除现有 Logo</label>':''),'保存',async data=>{
      const files=new Map()
      const values={title:data.get('title'),headline:data.get('headline'),logo:await setImage(data,'logo',e.logo,files)}
      if(current)await save(values,files)
      else await newEvent({...values,id:uuid(),people:[],prizes:[]},files)
    })
}
function personForm(i){
  const person=event.people[i]||{}
  dialog(person.id?'编辑人员':'添加人员',field('员工编号','id',person.id,'required')+field('姓名','name',person.name,'required')+
    field('部门','department',person.department)+upload('头像','avatar')+
    (person.avatar?'<label class="row"><input type="checkbox" name="clear">移除头像</label>':''),'保存',async data=>{
      const people=event.people.slice()
      const files=new Map()
      const item={...person,id:data.get('id'),name:data.get('name'),department:data.get('department').trim(),
        avatar:await setImage(data,'avatar',person.avatar,files)}
      if(person.id)people[i]=item
      else people.push(item)
      await save({people},files)
    })
}
function pick(accept,multiple,fn){
  const input=$('#file')
  input.accept=accept
  input.multiple=multiple
  input.value=''
  input.onchange=()=>{if(input.files.length)fn([...input.files]).catch(error)}
  input.click()
}
async function importPeople([file]){
  const incoming=await readPeople(file)
  const {added,updated,people}=combinePeople(event.people,incoming)
  const preview=incoming.slice(0,8).map(p=>'<tr><td>'+esc(p.id)+'</td><td>'+esc(p.name)+'</td><td>'+esc(p.department||'—')+'</td></tr>')
  dialog('导入名单','<p style="margin:14px 0">新增 '+added+' 人，按编号更新 '+updated+' 人。导入后共 '+people.length+' 人。</p>'+
    table(['员工编号','姓名','部门'],preview)+(incoming.length>8?'<small>仅预览前 8 行</small>':''),'确认导入',async()=>{
      search='';page=0
      await save({people})
    })
}
async function avatars(files){
  const lookup=new Map()
  for(const file of files){
    for(const key of [file.name,file.name.replace(/\.[^.]+$/,'')]){
      if(lookup.has(key)&&lookup.get(key)!==file)throw Error('图片编号重复：'+key)
      lookup.set(key,file)
    }
  }
  const matches=new Map()
  const assets=new Map()
  const people=event.people.map(p=>{
    const file=(p.photo&&lookup.get(p.photo))||lookup.get(p.id)
    if(!file)return p
    if(!matches.has(file))matches.set(file,uuid())
    const avatar=matches.get(file)
    assets.set(avatar,file)
    return {...p,avatar}
  })
  if(!matches.size)throw Error('未匹配到头像，请用员工编号或名单中的头像文件名命名')
  confirmAction('批量头像','匹配 '+matches.size+' 张，未匹配 '+(files.length-matches.size)+' 张。已匹配人员的头像将更新。','确认导入',async()=>{
    for(const file of matches.keys())await imageFile(file)
    await save({people},assets)
  })
}
function range(label,name,value,min,max){
  return field(label,name,value,'type="range" min="'+min+'" max="'+max+'"')
}
let previewArt
function prizeForm(i){
  const p=event.prizes[i]||{quantity:1,batchSize:1}
  const html='<div class="prize-editor"><div>'+field('奖品名称','name',p.name,'required maxlength="48"')+
    '<div class="two">'+field('奖品数量','quantity',p.quantity,'required type="number" min="1"')+
    field('每次抽取人数','batchSize',p.batchSize,'required type="number" min="1"')+'</div>'+
    upload('奖品图片','image')+(p.image?'<label class="row"><input name="clear" type="checkbox">移除图片</label>':'')+
    '</div><div><canvas class="preview" width="810" height="660"></canvas>'+
    range('图片大小','scale',p.scale??100,10,250)+'<div class="two">'+range('水平位置','x',p.x??0,-100,100)+range('垂直位置','y',p.y??0,-100,100)+'</div></div></div>'
  const placement=()=>({scale:+form.elements.scale.value,x:+form.elements.x.value,y:+form.elements.y.value})
  dialog(p.id?'编辑奖品':'添加奖品',html,'保存',async data=>{
    const files=new Map()
    const prizes=event.prizes.slice()
    const item={...p,id:p.id||uuid(),name:data.get('name'),quantity:+data.get('quantity'),batchSize:+data.get('batchSize'),
      image:await setImage(data,'image',p.image,files),...placement()}
    if(item.batchSize>item.quantity)throw Error('每次抽取人数不能超过奖品数量')
    if(p.id)prizes[i]=item
    else prizes.push(item)
    await save({prizes},files)
  },true)
  const canvas=form.querySelector('canvas')
  const renderer=createCanvasRenderer(canvas)
  const c=canvas.getContext('2d')
  if(!previewArt)previewArt=artwork({texture:img=>img},null,{})
  let art,picture,version=0
  function paint(){
    if(!art||!canvas.isConnected)return
    c.setTransform(1,0,0,1,-790,-198)
    previewPrize(renderer,art,picture,placement())
  }
  async function update(){
    const seq=++version
    const file=form.elements.image.files[0]||(p.image&&!form.elements.clear?.checked?await store.asset(event.id,p.image):null)
    art=await previewArt
    const next=file?await createImageBitmap(file):null
    if(version===seq&&canvas.isConnected){
      picture=art.productTexture(next)
      paint()
    }
    next?.close()
  }
  for(const input of form.querySelectorAll('[type=range]'))input.oninput=paint
  for(const input of form.querySelectorAll('[type=file],[type=checkbox]'))input.onchange=()=>update().catch(error)
  modal.addEventListener('close',()=>{version++},{once:true})
  update().catch(error)
}
function move(from,to){
  const blocks=groups(event.prizes)
  if(from===to||!blocks[from]||!blocks[to])return
  blocks.splice(to,0,...blocks.splice(from,1))
  return save({prizes:blocks.flatMap(block=>block.items)})
}
function bindDrag(){
  let source
  for(const row of content.querySelectorAll('.flow[draggable=true]')){
    row.ondragstart=e=>{
      source=Number(row.dataset.block)
      e.dataTransfer.setData('text/plain',String(source))
    }
    row.ondragover=e=>{e.preventDefault();row.classList.add('over')}
    row.ondragleave=()=>row.classList.remove('over')
    row.ondrop=e=>{
      e.preventDefault()
      row.classList.remove('over')
      if(source!==undefined)Promise.resolve(move(source,Number(row.dataset.block))).catch(error)
    }
    row.ondragend=()=>{source=undefined;content.querySelectorAll('.over').forEach(el=>el.classList.remove('over'))}
  }
  $('#repeat').onchange=async e=>{
    try{await save({allowRepeat:e.target.checked})}
    catch(err){e.target.checked=event.allowRepeat;error(err)}
  }
}
async function merge(){
  const selected=[...content.querySelectorAll('[name=group]:checked')].map(el=>+el.value)
  if(selected.length<2)throw Error('请至少勾选两组奖品')
  const blocks=groups(event.prizes)
  const group=uuid()
  const items=selected.flatMap(i=>blocks[i].items.map(p=>({...p,group})))
  const prizes=blocks.flatMap((b,i)=>i===selected[0]?items:selected.includes(i)?[]:b.items)
  await save({prizes})
}
function removeItem(type,i){
  const item=event[type][i]
  confirmAction(type==='people'?'删除人员':'删除奖品','确定删除「'+item.name+'」？','删除',async()=>{
    const list=event[type].filter((_,n)=>n!==i)
    if(item.group){
      const rest=list.filter(p=>p.group===item.group)
      if(rest.length===1)list[list.indexOf(rest[0])]={...rest[0],group:null}
    }
    await save({[type]:list})
  })
}
async function historyList(){
  events=(await store.list()).sort((a,b)=>(b.created||0)-(a.created||0))
  const list=events.map((e,i)=>btn('choose','<div class="grow"><strong>'+esc(e.title)+'</strong><br><small>'+
    (e.created?new Date(e.created).toLocaleDateString('zh-CN')+' · ':'')+e.people.length+' 人 · '+totals(e).count+' 份奖品</small></div><span class="tag">'+status(e)+'</span>','',i)).join('')
  dialog('全部活动','<div class="history">'+list+'</div>')
}
let port,live,prizeFilter='',showDept=false,previewAudio
function connect(){
  port?.close()
  live=null
  const id=event.id
  port=deskPort(id,state=>{
    if(event.id!==id)return
    live=state
    updateStage()
    if(state&&state.revision>event.revision)refresh().catch(error)
  })
}
async function refresh(){
  if(busy||modal.open)return
  const old=event
  const saved=await store.load(old.id)
  if(event!==old||busy||modal.open||saved?.revision===old.revision)return
  event=saved
  if(tab==='desk'||tab==='wins'){
    if(tab==='wins'&&!event.prizes.some(p=>p.id===prizeFilter))prizeFilter=''
    const focused=document.activeElement?.id==='winnerQuery'
    const pos=focused?$('#winnerQuery').selectionStart:0
    render()
    if(focused){$('#winnerQuery').focus();$('#winnerQuery').setSelectionRange(pos,pos)}
  }else render()
}
function mixerRow(){
  const {volume,muted}=live?.sound??mixer(event.id)
  return '<div class="mix row">'+btn('mute',muted?'开启声音':'静音','link')+
    '<input id="volume" type="range" min="0" max="100" value="'+Math.round(volume*100)+'" aria-label="播放音量"><small id="level">'+Math.round(volume*100)+'%</small></div>'
}
function setSound(value){
  setMixer(event.id,value)
  port.mix(value)
  updateMixer(value)
}
function updateMixer(value){
  if(!$('#volume'))return
  const n=Math.round(value.volume*100)
  if(document.activeElement!==$('#volume'))$('#volume').value=n
  $('#level').textContent=n+'%'
  $('[data-do=mute]').textContent=value.muted?'开启声音':'静音'
}
function bindMixer(){
  $('#volume').oninput=e=>setSound({volume:+e.target.value/100,muted:false})
}
const phaseTitles={idle:'待机',spin:'飞签滚动',reveal:'正在揭晓',turn:'正在翻页',result:'中奖定格',end:'已谢幕',error:'大屏异常'}
function updateStage(){
  const state=live
  const launch=$('#launch')
  const stale=state&&state.revision<event.revision
  launch.textContent=state&&!stale?'大屏已连接':'进入大屏 ↗'
  launch.disabled=!!state
  if(state?.sound)updateMixer(state.sound)
  if(tab!=='desk')return
  const phase=state?.phase
  const view=screen(event)
  const nextText=phase==='idle'?'开始抽奖':phase==='spin'?'喊停揭晓':phase==='result'?
    (view.complete?'结束谢幕':view.page+1<view.pages?'下一页':'下一批'):phase==='end'?'已结束':'请稍候'
  const ready=state&&!state.busy&&state.revision===event.revision
  const next=$('[data-do=advance]')
  next.textContent=state?nextText:'等待连接'
  next.disabled=!ready||!['idle','spin','result'].includes(phase)
  $('[data-do=replay]').disabled=!ready||phase!=='result'
  $('#signal').textContent=state?(state.paused?'已暂停':phaseTitles[phase]):'大屏未连接'
  $('#message').textContent=stale?'活动配置已更新，请刷新大屏':phase==='error'?'请检查大屏提示并刷新':state?.sound.warning||
    (state?.sound.blocked?'浏览器限制自动播放，请在大屏按 M 开启声音':'')
  const name=phase==='end'?'恭喜获奖同事':view.phase==='spin'?
    (view.items?.map(p=>p.name).join(' · ')||'请先配置奖品'):
    [...new Set(view.cards.map(c=>c.prize.name))].join(' · ')
  $('#headline').textContent=name
  $('#detail').textContent=view.phase==='spin'?'本批 '+(view.count||0)+' 位':phase==='end'?'全部奖品已送出':
    view.count===1?view.winner.name:
    '第 '+(view.page+1)+' / '+view.pages+' 页　·　本页 '+view.cards.length+' 位　·　本批 '+view.count+' 位'
}
function desk(){
  const count=results(event).length
  const {times,count:total}=totals(event)
  return `<div class="panel live-card"><div class="tagline wrap"><span id="signal"></span>
    <span>已抽 ${event.history.length} / ${times} 批　·　${count} / ${total} 份</span></div>
    <h2 id="headline"></h2><p id="detail"></p>
    <div class="row">${btn('advance','等待连接','gold','',true)}${btn('replay','重播','ghost','',true)}</div></div>
    <div class="panel pad tagline wrap"><span>空格推进　·　R 重播</span>${mixerRow()}</div>
    <p class="alert" id="message" role="status"></p>
    <section class="panel"><div class="pad tagline"><h2>最近中奖</h2>${btn('wins','全部名单 →','link')}</div>
    ${winnerTable(results(event).slice(-5).reverse())}</section>`
}

function winnerTable(rows){
  return rows.length?table(['姓名','员工编号','部门','实际奖品','开奖时间'],rows.map(({person,prize,drawnAt})=>
    `<tr><td><div class="row">${img(person.avatar,person.name)}<strong>${esc(person.name)}</strong></div></td><td>${esc(person.id)}</td><td>${esc(person.department||'—')}</td><td>${esc(prize.name)}</td><td>${new Date(drawnAt).toLocaleString('zh-CN')}</td></tr>`)):empty('暂无中奖记录')
}
const filtered=()=>matching(results(event),search,prizeFilter)
function winners(){
  const options=event.prizes.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('')
  return `<section class="panel"><div class="row pad wrap"><input type="search" class="search" id="winnerQuery" placeholder="姓名、编号、部门或奖品" aria-label="搜索中奖名单">
    <select id="award" aria-label="筛选奖品"><option value="">所有奖品</option>${options}</select>
    <span class="muted" id="matchCount"></span></div><div id="winRows"></div></section>`
}
function bindWinners(){
  const q=$('#winnerQuery'),prize=$('#award')
  q.value=search
  prize.value=prizeFilter
  const update=()=>{
    search=q.value
    prizeFilter=prize.value
    const rows=filtered()
    $('#matchCount').textContent=rows.length+' 份'
    $('#winRows').innerHTML=winnerTable(rows)
    for(const button of content.querySelectorAll('[data-do=csv],[data-do=poster]'))button.disabled=!rows.length
    displayImages($('#winRows'))
  }
  q.oninput=prize.onchange=update
  update()
}
function exportPoster(){
  const saved=event
  const pages=posterPages(filtered())
  const options=pages.map((p,i)=>'<option value="'+i+'">第 '+(i+1)+' 张 · '+p.blocks.reduce((n,b)=>n+b.items.length,0)+' 份</option>').join('')
  dialog('中奖海报','<div class="row pad wrap"><label class="row"><input type="checkbox" name="department" '+(showDept?'checked':'')+'>展示部门</label></div>'+
    (pages.length>1?'<select name="part">'+options+'</select>':'')+'<p class="muted">按当前筛选导出 '+filtered().length+' 份，不含员工编号</p>','下载 PNG',async data=>{
      const index=Number(data.get('part'))
      showDept=data.has('department')
      const file=await poster(saved,pages[index],key=>store.asset(saved.id,key),showDept)
      download(file,saved.title+'-中奖海报'+(pages.length>1?'-'+(index+1):'')+'.png')
    })
}
function tracks(){
  const rows=Object.entries(cues).map(([key,title],i)=>{
    const track=event.tracks?.[key]
    return '<div class="flow"><span class="no">0'+(i+1)+'</span><div class="grow"><strong>'+title+'</strong><div class="muted">'+esc(track?.name||'未设置')+
      (['idle','spin'].includes(key)?' · 循环':'')+'</div></div><div class="tools">'+(track?btn('listen','试听','',i):'')+
      (!locked()?btn('track',track?'替换':'选择音频','',i)+(track?btn('removeTrack','移除','link dim',i):''):'')+'</div></div>'
  }).join('')
  return '<div class="panel pad tagline wrap"><strong>播放音量</strong>'+mixerRow()+'</div><section class="panel">'+rows+'</section>'
}
async function editTrack(i,file){
  const key=Object.keys(cues)[i]
  const tracks={...event.tracks}
  const files=new Map()
  if(file){
    await inspectTrack(file)
    const id=uuid()
    tracks[key]={key:id,name:file.name}
    files.set(id,file)
  }else delete tracks[key]
  await save({tracks},files)
}
async function audition(i){
  const key=Object.keys(cues)[i]
  const track=event.tracks[key]
  const url=URL.createObjectURL(await store.asset(event.id,track.key))
  dialog(cues[key]+' · 试听','<p class="audition">'+esc(track.name)+'</p><audio controls></audio>')
  previewAudio=form.querySelector('audio')
  previewAudio.src=url
  previewAudio.volume=mixer(event.id).volume
  modal.addEventListener('close',()=>{
    previewAudio.pause()
    URL.revokeObjectURL(url)
  },{once:true})
  await previewAudio.play()
}
async function handle(key,i){
  if(Object.hasOwn(pages,key))return changeTab(key)
  switch(key){
    case 'close':return modal.close()
    case 'history':return historyList()
    case 'choose':modal.close();return select(events[i])
    case 'launch':{
      checkReady(event)
      if(live)return
      const stage=window.open(stageLink(),'_blank','popup,width=1280,height=720')
      if(!stage)throw Error('请允许浏览器打开大屏窗口')
      stage.opener=null
      return changeTab('desk')
    }
    case 'advance':return port.command('next')
    case 'replay':return port.command('replay')
    case 'mute':{
      const {muted,volume}=live?.sound??mixer(event.id)
      return setSound({volume,muted:!muted})
    }
    case 'csv':return download(financial(filtered()),event.title+'-中奖名单.csv')
    case 'poster':return exportPoster()
    case 'listen':return audition(i)
    case 'track':return pick(formats.join(','),false,([file])=>editTrack(i,file))
    case 'removeTrack':return editTrack(i)
    case 'new':return eventForm()
    case 'config':return eventForm(event)
    case 'person':return personForm(i)
    case 'prize':return prizeForm(i)
    case 'delPerson':return removeItem('people',i)
    case 'delPrize':return removeItem('prizes',i)
    case 'next':page++;return render()
    case 'prev':page--;return render()
    case 'import':return pick('.xlsx,.csv',false,importPeople)
    case 'avatars':return pick(imageType,true,avatars)
    case 'backup':{
      const saved=await store.load(event.id)
      return download(await backup(store,saved),saved.title+'.gala')
    }
    case 'restore':return pick('.gala',false,async ([file])=>{
      const data=await restore(file)
      confirmAction('恢复备份',data.event.title+'，将作为独立活动保存。','恢复',()=>newEvent(data.event,data.files))
    })
    case 'reset':return confirmAction('重置为新场次','沿用名单、奖品和编排，清空新场次的中奖记录。原场次保留。','新建场次',async()=>{
      const saved=await store.load(event.id)
      const files=await collectFiles(store,saved)
      await newEvent({...saved,id:uuid(),title:saved.title+' · 新场次',history:[],showing:null},files)
    })
    case 'up':return move(i,i-1)
    case 'down':return move(i,i+1)
    case 'merge':return merge()
    case 'split':{
      const group=groups(event.prizes)[i].group
      return save({prizes:event.prizes.map(p=>p.group===group?{...p,group:null}:p)})
    }
  }
}

async function start(){
  store=await openStore()
  const id=new URLSearchParams(location.search).get('event')||localStorage.getItem('GalaDraw.selection')
  select((id&&await store.load(id))||await openSample(store,id===showcase.id?showcase:undefined))
  document.addEventListener('click',async e=>{
    const button=e.target.closest('[data-do]')
    if(!button||busy)return
    busy=true
    try{await handle(button.dataset.do,button.dataset.i?Number(button.dataset.i):-1)}
    catch(err){error(err)}
    finally{busy=false}
  })
  modal.oncancel=e=>{if(busy)e.preventDefault()}
  window.addEventListener('focus',()=>refresh().catch(error))
  window.addEventListener('keydown',e=>{
    if(tab!=='desk'||modal.open||busy||e.repeat||e.altKey||e.metaKey||e.ctrlKey||
      e.target.closest('input,textarea,select'))return
    if(e.code==='Space'||e.code==='KeyR'){
      e.preventDefault()
      const action=e.code==='Space'?'advance':'replay'
      const button=$('[data-do='+action+']')
      if(!button.disabled)button.click()
    }
  })
}
start().catch(e=>{content.textContent=e.message})
