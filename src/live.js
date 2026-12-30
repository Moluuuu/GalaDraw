// 只在同源窗口之间传递控制指令和进度。名单与中奖结果由后台从已提交的活动读取。
const channel=id=>new BroadcastChannel('GalaDraw.live.'+id)

export function accepts(state,command){
  return command.session===state.session&&command.step===state.step&&
    command.revision===state.revision&&!state.busy
}

export function stagePort(id,getState,execute){
  const bus=channel(id)
  const session=crypto.randomUUID()
  let step=0
  const state=()=>({type:'state',session,step,...getState()})
  const send=()=>bus.postMessage(state())
  bus.onmessage=({data})=>{
    if(data.type==='hello')return send()
    if(data.type==='mix')return execute('mix',data.value)
    if(data.type!=='command')return
    if(accepts(state(),data))execute(data.command)
    else send()
  }
  const timer=setInterval(send,1800)
  window.addEventListener('pagehide',()=>{
    clearInterval(timer)
    bus.postMessage({type:'bye',session})
    bus.close()
  },{once:true})
  return ()=>{step++;send()}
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
