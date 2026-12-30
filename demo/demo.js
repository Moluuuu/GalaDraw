import {activeScene} from '../src/scenes/index.ts'
import {mountStage,fail} from '../src/stage.js'
import {showcase} from '../src/sample.js'
import {createEvent,results,transition} from '../src/core/index.ts'
import {financial,poster,posterPages} from '../src/export.js'

import {assetUrl} from '../src/asset-url.js'

const $=s=>document.querySelector(s)
const button=$('#advance'),summary=$('#summary'),list=$('#list')
const sections=['merge','pages','solo']
const requested=new URLSearchParams(location.search).get('scene')
const start=Math.max(0,sections.indexOf(requested))
const prizes=showcase.prizes.slice(showcase.prizes.findIndex(p=>p.id===['bag','gift','camera'][start]))
const event=createEvent({...showcase,prizes})
const files=new Map()
function asset(key){
  if(!files.has(key)){
    const url=assetUrl(key)
    files.set(key,fetch(url).then(r=>{
      if(!r.ok)throw Error('示例素材读取失败，请刷新重试')
      return r.blob()
    }))
  }
  return files.get(key)
}

let command,rows=[],phase
function update(value,saved,view){
  phase=value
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
$('#png').onclick=async e=>{
  const target=e.currentTarget
  target.disabled=true
  try{
    download(await poster(event,posterPages(rows)[0],asset,false),'GalaDraw-示例海报.png')
  }catch(error){$('#error').textContent=error.message}
  finally{target.disabled=false}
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
}
$('#close').onclick=()=>summary.close()
$('#reset').onclick=()=>location.reload()
$('#expand').onclick=async()=>{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
if(!document.fullscreenEnabled)$('#expand').hidden=true
button.onclick=()=>phase==='end'?location.assign('./'):command?.('next')
window.addEventListener('keydown',e=>{
  if(summary.open||e.repeat||e.altKey||e.metaKey||e.ctrlKey)return
  if(e.code==='Space'&&phase==='end'){
    e.preventDefault()
    location.assign('./')
  }else if(e.code==='Enter'&&e.target.closest('button,a'))e.stopImmediatePropagation()
})
// 本页只使用虚构活动，URL 中的 event 参数不参与加载。
mountStage({definition:activeScene,event,asset,commit:transition,onChange:update}).then(handler=>{
  command=handler
}).catch(fail)
