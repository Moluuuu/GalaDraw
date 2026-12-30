import {activeScene} from '../scenes/index.ts'
import {openStore} from '../services/storage.js'
import {openSample,showcase} from '../shared/sample.js'
import {stagePort} from '../services/live.js'
import {player,setMixer} from '../services/audio.js'
import {quality} from '../engine/quality.ts'
import {mountStage,fail} from './stage.js'

async function start(){
  const store=await openStore()
  const id=new URLSearchParams(location.search).get('event')
  const example=new URLSearchParams(location.search).get('example')
  const event=id?await store.load(id):await openSample(store,example==='gallery'?showcase:undefined)
  if(!event)throw Error('此浏览器中没有该活动')
  if(navigator.locks){
    await new Promise((resolve,reject)=>{
      navigator.locks.request('GalaDraw.stage.'+event.id,{ifAvailable:true},lock=>{
        if(!lock)return reject(Error('该活动的大屏已在其他窗口打开'))
        resolve()
        return new Promise(done=>window.addEventListener('pagehide',done,{once:true}))
      }).catch(reject)
    })
  }
  await mountStage({
    definition:activeScene,
    event,asset:key=>store.asset(event.id,key),
    commit:store.commit,stagePort,player,setMixer,quality
  })
}
start().catch(fail)
