export const cues={idle:'暖场',spin:'飞签滚动',stop:'喊停',win:'中奖揭晓',end:'谢幕'}
export const formats=['audio/mpeg','audio/wav','audio/x-wav','audio/mp4','audio/x-m4a','audio/ogg','audio/flac','audio/x-flac','audio/webm','audio/aac']

export function mixer(id){
  const volume=Number(localStorage.getItem('GalaDraw.volume.'+id)??0.5)
  return {volume:volume>=0&&volume<=1?volume:.5,muted:localStorage.getItem('GalaDraw.mute.'+id)==='1'}
}

export function setMixer(id,{volume,muted}){
  localStorage.setItem('GalaDraw.volume.'+id,String(volume))
  localStorage.setItem('GalaDraw.mute.'+id,muted?'1':'0')
}

// 上传前让当前浏览器验证格式，不在导入时转码。
export async function inspectTrack(file){
  if(!file.size||!formats.includes(file.type))throw Error('请选择浏览器可播放的音频文件')
  const audio=new Audio()
  const url=URL.createObjectURL(file)
  try{
    await new Promise((ok,fail)=>{
      audio.oncanplay=ok
      audio.onerror=()=>fail(Error('无法播放 '+file.name))
      audio.src=url
      audio.load()
    })
  }finally{
    audio.removeAttribute('src')
    audio.load()
    URL.revokeObjectURL(url)
  }
}

export async function player(event,asset,changed){
  const tracks=new Map()
  let current,warning='',blocked=false,paused=false
  let settings=mixer(event.id)
  function apply(){
    for(const {audio,level} of tracks.values()){
      audio.muted=settings.muted
      audio.volume=settings.volume*level
    }
  }
  function fail(message){
    warning=message
    changed()
  }
  await Promise.all(Object.entries(event.tracks??{}).map(async ([cue,track])=>{
    try{
      const url=URL.createObjectURL(await asset(track.key))
      const audio=new Audio(url)
      audio.preload='auto'
      audio.loop=cue==='idle'||cue==='spin'
      audio.onerror=()=>fail(cues[cue]+'音频加载失败')
      tracks.set(cue,{audio,url,level:0})
    }catch{fail(cues[cue]+'音频缺失')}
  }))
  function fade(track,to,ms){
    cancelAnimationFrame(track.frame)
    const start=performance.now(),from=track.level
    function tick(now){
      const k=Math.min(1,Math.max(0,(now-start)/ms))
      track.level=from+(to-from)*k
      apply()
      if(k<1)track.frame=requestAnimationFrame(tick)
      else if(!to)track.audio.pause()
    }
    tick(start)
  }
  function play(track){
    track.audio.play().then(()=>{
      if(current===track&&blocked){blocked=false;changed()}
    }).catch(err=>{
      if(track!==current||err.name==='AbortError')return
      if(err.name==='NotAllowedError'){blocked=true;changed()}
      else fail('音频播放失败')
    })
  }
  function cue(key){
    const next=tracks.get(key)
    if(current)fade(current,0,key==='stop'?120:350)
    current=next
    blocked=false
    if(!next)return
    next.audio.currentTime=0
    fade(next,1,key==='spin'||key==='idle'?450:45)
    if(!paused)play(next)
  }
  return {
    cue,
    info:()=>({warning,blocked,...settings}),
    enable(){if(current&&blocked&&!paused)play(current)},
    mix(value){
      settings=value
      apply()
      if(!value.muted)this.enable()
      changed()
    },
    pause(value){
      paused=value
      if(!current)return
      if(paused)current.audio.pause()
      else if(!current.audio.ended)play(current)
    },
    close(){
      for(const track of tracks.values()){
        cancelAnimationFrame(track.frame)
        track.audio.pause()
        URL.revokeObjectURL(track.url)
      }
    }
  }
}
