// 只在同源窗口之间传递控制指令和进度。名单与中奖结果由后台从已提交的活动读取。
export const channel=id=>new BroadcastChannel('GalaDraw.live.'+id)

export function accepts(state,command){
  return command.session===state.session&&command.step===state.step&&
    command.revision===state.revision&&!state.busy
}

export function stagePort(id,getState,execute){
  const bus=channel(id)
  const session=crypto.randomUUID()
  let step=0,requested=false,encoding=false,buffer,closed=false,lastCapture=-Infinity
  // 按需采样，每秒最多四帧。编码失败只影响预览。
  function preview(canvas,now){
    if(!requested||encoding||now-lastCapture<250)return
    requested=false
    lastCapture=now
    try{
      if(!buffer){
        buffer=document.createElement('canvas')
        buffer.width=640
        buffer.height=360
      }
      buffer.getContext('2d').drawImage(canvas,0,0,640,360)
      encoding=true
      const {phase,revision}=getState()
      buffer.toBlob(blob=>{
        encoding=false
        if(!closed&&blob)bus.postMessage({type:'preview',session,phase,revision,blob})
      },'image/jpeg',0.82)
    }catch(error){
      encoding=false
      console.warn('大屏预览不可用',error)
    }
  }
  const state=()=>({type:'state',session,step,...getState()})
  const send=()=>bus.postMessage(state())
  bus.onmessage=({data})=>{
    if(data.type==='preview-request'&&data.session===session){requested=true;return}
    if(data.type==='hello')return send()
    if(data.type==='mix')return execute('mix',data.value)
    if(data.type!=='command')return
    if(accepts(state(),data))execute(data.command)
    else send()
  }
  const timer=setInterval(send,1800)
  window.addEventListener('pagehide',()=>{
    closed=true
    clearInterval(timer)
    bus.postMessage({type:'bye',session})
    bus.close()
  },{once:true})
  return Object.assign(()=>{step++;send()},{preview})
}

export function deskPort(id,update){
  const bus=channel(id)
  let latest,timer
  bus.onmessage=({data})=>{
    if(data.type==='bye'&&latest?.session===data.session){
      clearTimeout(timer)
      update(latest=null)
    }
    if(data.type!=='state')return
    clearTimeout(timer)
    latest=data
    update(data)
    timer=setTimeout(()=>update(latest=null),6500)
  }
  bus.postMessage({type:'hello'})
  return {
    command(command){
      if(!latest||latest.busy)return
      const {session,step,revision}=latest
      bus.postMessage({type:'command',session,step,revision,command})
    },
    mix(value){bus.postMessage({type:'mix',value})},
    close(){clearTimeout(timer);bus.close()}
  }
}
