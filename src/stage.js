import {qualityKey,renderWidth,budget} from './quality.js'
import {createCanvasRenderer} from './canvas.js'
import {createRenderer} from './gpu.js'
import {createScene} from './silk-gift.js'
import {turnDuration} from './gallery.js'
import {checkReady,eligible,screen} from './core/index.ts'

let canvas=document.querySelector('canvas')
const label=document.querySelector('output')

let lost=false
function fallback(){
  // WebGL 画布无法直接切换到 2D。换画布时保留当前文档、活动和已解锁的音频。
  const next=canvas.cloneNode(false)
  canvas.replaceWith(next)
  canvas=next
  canvas.dataset.renderer='2d'
  return createCanvasRenderer(canvas)
}

function renderer(){
  if(new URLSearchParams(location.search).get('render')!=='2d'){
    try{
      const g=createRenderer(canvas)
      canvas.dataset.renderer='webgl2'
      canvas.addEventListener('webglcontextlost',e=>{
        e.preventDefault()
        lost=true
      },{once:true})
      return g
    }catch(error){
      console.warn('WebGL 2 初始化失败，切换 Canvas 2D',error)
    }
  }
  return fallback()
}

export function fail(error){
  console.error(error)
  document.querySelector('#curtain').hidden=true
  canvas.dataset.phase='error'
  label.textContent=error.message||'活动读取失败，请刷新'
  label.hidden=false
}

// 本地应用和静态演示注入各自的数据来源；只有提交成功才能开始揭晓。
export async function mountStage({event,asset,commit,stagePort,player,setMixer,quality=()=>'auto',onChange}){
  checkReady(event)
  document.title=event.title+' · GalaDraw'
  let g=renderer()
  let scene
  let clock=0,stop=null,turnAt=null,last=null,slow=false,paused=false,busy=false
  let mode=quality(),ceiling=Infinity,measure=budget(),dirty=true
  function size(){
    const w=renderWidth(mode,canvas.dataset.renderer==='2d',canvas.clientWidth*devicePixelRatio,ceiling)
    if(canvas.width!==w||canvas.height!==Math.round(w*9/16)){
      canvas.width=w
      canvas.height=Math.round(w*9/16)
      dirty=true
    }
    canvas.dataset.quality=mode
  }
  function resetSize(){
    mode=quality()
    ceiling=Infinity
    measure=budget()
    last=null
    size()
  }
  size()
  scene=await createScene(g,asset,event)
  window.addEventListener('resize',resetSize)
  window.addEventListener('storage',e=>{if(e.key===qualityKey)resetSize()})

  let view=screen(event)
  // 重播沿用该批开奖前的人员池，已中奖人员不会再出现在后续批次。
  let pool=eligible(view.phase==='spin'?event:{...event,history:event.history.slice(0,-1)})
  const curtain=document.querySelector('#curtain')
  let publish=()=>{},celebrated=false
  const sound=await player?.(event,asset,()=>publish())
  window.addEventListener('pagehide',()=>sound?.close(),{once:true})
  function state(){
    const phase=canvas.dataset.phase
    return {phase,revision:event.revision,busy:busy||phase==='error',paused,sound:sound?.info()}
  }
  function phase(value){
    dirty=true
    last=null
    measure=budget()
    canvas.dataset.phase=value
    const messages={idle:'开始抽奖',spin:'飞签滚动，按空格或点击喊停',reveal:'好运揭晓',turn:'正在翻页',end:'开奖结束'}
    const message=value==='result'
      ? '第'+(view.page+1)+'页，共'+view.pages+'页，'+view.cards.map(c=>c.person.name+'获得'+c.prize.name).join('，')
      : messages[value]
    canvas.setAttribute('aria-label',message)
    curtain.hidden=value!=='idle'&&value!=='end'
    if(!curtain.hidden){
      const end=value==='end'
      const title=end?'恭喜获奖同事':event.headline||event.title
      const heading=curtain.querySelector('strong')
      heading.style.fontSize=Math.min(7,75/Array.from(title).length)+'cqw'
      heading.textContent=title
      curtain.querySelector('span').textContent=end
        ? '共送出 '+event.prizes.reduce((n,p)=>n+p.quantity,0)+' 份好礼'
        : event.people.length+' 人参与　·　'+event.prizes.length+' 种好礼'
      curtain.querySelector('em').hidden=end
    }
    if(value!=='result'&&value!=='turn')sound?.cue(value==='reveal'?'stop':value)
    publish()
    onChange?.(value,event,view)
  }
  function showResult(){
    stop=0
    clock=scene.duration
    phase('result')
  }
  function reveal(){
    stop=clock
    celebrated=false
    phase('reveal')
  }
  function resume(){
    if(paused){paused=false;sound?.pause(false)}
  }
  function command(key,value){
    if(key==='mix'){sound?.mix(value);return}
    if(busy)return
    if(key==='next')return action()
    if(key==='replay'&&canvas.dataset.phase==='result'){
      resume()
      clock=0
      reveal()
    }
  }

  await scene.prepare(view,pool)
  label.hidden=true
  if(stagePort)publish=stagePort(event.id,state,command)
  if(view.phase==='result')showResult()
  else phase(event.history.length?'spin':'idle')

  let inputAfter=0
  async function action(){
    const current=canvas.dataset.phase
    if(busy||lost||current==='reveal'||current==='turn'||current==='end'||performance.now()<inputAfter)return
    inputAfter=performance.now()+320
    resume()
    if(current==='idle'){last=null;phase('spin');return}
    if(view.complete){phase('end');return}
    busy=true
    publish()
    const draw=view.phase==='spin'
    try{
      event=await commit(event,draw?'draw':'advance')
      view=screen(event)
      if(view.phase==='spin')pool=eligible(event)
      await scene.prepare(view,pool)
      last=null
      busy=false
      if(draw)reveal()
      else if(view.phase==='result'){
        turnAt=clock
        phase('turn')
      }else{
        stop=null
        clock=0
        inputAfter=performance.now()+320
        phase('spin')
      }
    }catch(error){fail(error);publish()}
  }
  document.addEventListener('click',e=>{if(e.target===canvas){sound?.enable();action()}})
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented||document.querySelector('dialog[open]')||e.repeat||e.altKey||e.metaKey||e.ctrlKey||busy)return
    if(sound&&e.code==='KeyM'){
      const {muted,volume,blocked}=sound.info()
      const value={muted:blocked?false:!muted,volume}
      setMixer(event.id,value)
      sound.mix(value)
      return
    }
    sound?.enable()
    if(e.code==='Space'||e.code==='Enter'){e.preventDefault();action()}
    if(e.code==='KeyR')command('replay')
    if(e.code==='KeyP'){paused=!paused;sound?.pause(paused);publish()}
    if(e.code==='KeyS')slow=!slow
    if(e.code==='KeyF'){
      if(document.fullscreenElement)document.exitFullscreen()
      else document.documentElement.requestFullscreen()
    }
  })
  let timer
  function cursor(){
    canvas.classList.remove('quiet')
    clearTimeout(timer)
    timer=setTimeout(()=>canvas.classList.add('quiet'),1600)
  }
  cursor()
  window.addEventListener('pointermove',cursor)
  document.addEventListener('visibilitychange',()=>{last=null;measure=budget();dirty=true})
  async function recover(){
    busy=true
    publish()
    try{
      g=fallback()
      resetSize()
      scene=await createScene(g,asset,event)
      await scene.prepare(view,pool)
      turnAt=null
      lost=busy=false
      if(view.phase==='result'&&canvas.dataset.phase!=='end')showResult()
      else publish()
    }catch(error){fail(error);publish()}
  }
  function frame(now){
    if(canvas.dataset.phase==='error')return
    if(lost&&!busy){recover();requestAnimationFrame(frame);return}
    const current=canvas.dataset.phase
    if(busy||(!dirty&&(paused||(current==='result'&&last!==null&&now-last<32)))){
      requestAnimationFrame(frame)
      return
    }
    dirty=false
    if(!curtain.hidden){
      if(current==='idle'&&(last===null||now-last>=32)){
        if(!paused&&last!==null)clock+=Math.min(.1,(now-last)/1000)
        last=now
        try{scene.welcome(clock)}catch(error){busy=true;fail(error);publish();return}
      }
      requestAnimationFrame(frame)
      return
    }
    const elapsed=last===null?0:now-last
    const dt=Math.min(.1,elapsed/1000)
    last=now
    if(current==='spin'&&mode==='auto'&&!paused){
      const target=measure(elapsed,canvas.width)
      if(target<canvas.width){ceiling=target;size()}
    }
    if(!paused)clock+=dt*(slow ? .33:1)
    if(canvas.dataset.phase==='reveal'&&!celebrated&&clock-stop>=2.15){
      celebrated=true
      sound?.cue('win')
    }
    if(turnAt!==null&&clock-turnAt>=turnDuration){
      turnAt=null
      scene.finishTurn()
      phase('result')
    }
    try{scene.render(clock,stop,turnAt===null?null:clock-turnAt)}catch(error){busy=true;fail(error);publish();return}
    if(canvas.dataset.phase==='reveal'&&clock-stop>=scene.duration)phase('result')
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  return command
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
