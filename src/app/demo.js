import {activeScene} from '../scenes/index.ts'
import {mountStage,fail} from './stage.js'
import {showcase} from '../shared/sample.js'
import {createEvent,results,transition} from '../core/index.ts'
import {financial,poster,posterPages} from '../shared/export.js'

import {portrait,portraitKey} from '../demo/portraits.ts'
import {assetUrl} from '../shared/asset-url.js'

const $=s=>document.querySelector(s)
const button=$('#advance'),summary=$('#summary'),list=$('#list')
// 只为线上体验重排奖品，本机示例和历史场次仍沿用原有顺序。
const sections=[
  {name:'solo',ids:['camera']},
  {name:'merge',ids:['bag','cup','speaker']},
  {name:'pages',ids:['gift']}
]
const requested=new URLSearchParams(location.search).get('scene')
const start=Math.max(0,sections.findIndex(section=>section.name===requested))
const prizes=sections.slice(start).flatMap(({ids})=>showcase.prizes.filter(p=>ids.includes(p.id)))
const people=showcase.people.map(person=>({...person,avatar:person.avatar??portraitKey(person.id)}))
const event=createEvent({...showcase,prizes,people})
const files=new Map()
async function loadAsset(key){
  if(key.startsWith('demo-'))return portrait(key.slice(5))
  const response=await fetch(assetUrl(key))
  if(!response.ok)throw Error('示例素材读取失败，请刷新重试')
  return response.blob()
}
function asset(key){
  if(!files.has(key))files.set(key,loadAsset(key))
  return files.get(key)
}

let command,rows=[],phase
function update(value,saved,view){
  if(phase==='idle' && value==='spin' && autoFullscreen && !document.fullscreenElement)toggleFullscreen()
  phase=value
  document.body.dataset.phase=value
  const index=start+saved.history.length-(view.phase==='result'?1:0)
  document.querySelectorAll('nav a').forEach((el,i)=>{
    if(i===index)el.setAttribute('aria-current','step')
    else el.removeAttribute('aria-current')
  })
  const captions={idle:'开始抽奖',spin:'喊停揭晓',reveal:'正在揭晓',turn:'正在翻页',end:'重新体验',
    result:view.complete?'结束谢幕':view.page+1<view.pages?'下一页':'下一批'}
  button.disabled=['turn','reveal'].includes(value)
  $('#caption').textContent=captions[value]
  $('#hotkey').hidden=button.disabled||value==='end'
  rows=results(saved)
  $('#total').textContent=rows.length
  list.disabled=rows.length===0||button.disabled
  $('#status').textContent=value==='end'?'已送出 '+rows.length+' 份好礼':view.count+' 位'+(view.pages>1?' · 第 '+(view.page+1)+' / '+view.pages+' 页':'')
}

function download(blob,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),15000)
}
$('#csv').onclick=()=>download(financial(rows),'GalaDraw-示例名单.csv')
// 打开名单时准备当前批次的海报，下载时保留浏览器的点击授权。
const png=$('#png')
let pendingPoster
async function preparePoster(){
  const task=poster(event,posterPages(rows)[0],asset,false)
  pendingPoster=task
  png.disabled=true
  png.textContent='生成海报中…'
  $('#error').textContent=''
  try{
    const blob=await task
    if(task!==pendingPoster)return
    png.onclick=()=>download(blob,'GalaDraw-示例海报.png')
    png.textContent='下载海报'
  }catch(error){
    if(task!==pendingPoster)return
    $('#error').textContent=error.message
    png.textContent='重新生成'
    png.onclick=preparePoster
  }finally{
    if(task===pendingPoster)png.disabled=false
  }
}
list.onclick=()=>{
  const body=$('#winners')
  body.replaceChildren()
  for(const {person,prize} of rows){
    const row=document.createElement('li')
    const name=document.createElement('strong')
    name.textContent=person.name
    const award=document.createElement('span')
    award.textContent=prize.name
    row.append(name,award)
    body.append(row)
  }
  $('#count').textContent=rows.length+' 份'
  summary.showModal()
  preparePoster()
}
$('#close').onclick=()=>summary.close()
$('#reset').onclick=()=>location.reload()
// 首次启动由用户操作触发；退出全屏后，同一场内不再自动进入。
let autoFullscreen=document.fullscreenEnabled
async function toggleFullscreen(){
  autoFullscreen=false
  if(!document.fullscreenEnabled)return
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen({navigationUI:'hide'})
  }catch(error){
    console.warn('全屏不可用，继续使用窗口舞台',error)
  }
}
$('#expand').onclick=toggleFullscreen
if(!document.fullscreenEnabled)$('#expand').hidden=true
button.onclick=()=>phase==='end'?location.assign('./'):command?.('next')
window.addEventListener('keydown',e=>{
  if(summary.open||e.repeat||e.altKey||e.metaKey||e.ctrlKey)return
  if(e.code==='KeyF'){
    e.preventDefault()
    toggleFullscreen()
  }else if(e.code==='Space'&&phase==='end'){
    e.preventDefault()
    location.assign('./')
  }else if(e.code==='Enter'&&e.target.closest('button,a'))e.stopImmediatePropagation()
})
// 本页只使用虚构活动，URL 中的 event 参数不参与加载。
mountStage({definition:activeScene,event,asset,commit:transition,onChange:update}).then(handler=>{
  command=handler
}).catch(fail)
