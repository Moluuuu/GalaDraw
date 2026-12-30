import {formats} from './audio.js'
import {assetKeys,createDraft,restoreHistory} from '../core/index.ts'

export async function collectFiles(store,event){
  const files=new Map()
  await Promise.all([...assetKeys(event)].map(async key=>{
    const blob=await store.asset(event.id,key)
    if(!blob)throw Error('缺少素材 '+key)
    files.set(key,blob)
  }))
  return files
}

// 长度前缀、UTF-8 清单和原始素材依次写入，避免把所有头像转为 Base64。
export async function backup(store,event){
  const files=await collectFiles(store,event)
  const assets=[...files].map(([key,blob])=>[key,blob.type,blob.size])
  const manifest=new TextEncoder().encode(JSON.stringify({format:'GalaDraw/1',event,assets}))
  const prefix=new DataView(new ArrayBuffer(4))
  prefix.setUint32(0,manifest.length)
  return new Blob([prefix,manifest,...files.values()],{type:'application/octet-stream'})
}

export async function restore(file){
  const length=new DataView(await file.slice(0,4).arrayBuffer()).getUint32(0)
  if(length>file.size-4||length>32*1024*1024)throw Error('备份文件无效')
  const {format,event,assets}=JSON.parse(await file.slice(4,4+length).text())
  if(format!=='GalaDraw/1'||!Array.isArray(assets))throw Error('无法识别此备份')
  const draft=createDraft({...event,id:crypto.randomUUID(),title:event.title+' · 恢复'})
  const restored=restoreHistory(draft,event.history,event.showing)
  const files=new Map()
  const sounds=new Set(Object.values(restored.tracks).map(t=>t.key))
  const expected=assetKeys(restored)
  let pos=4+length
  for(const [key,type,size] of assets){
    const audio=sounds.has(key)
    const types=audio?formats:['image/png','image/webp','image/jpeg']
    if(!expected.has(key)||files.has(key)||!types.includes(type)||
      !Number.isSafeInteger(size)||size<=0||pos+size>file.size)throw Error(audio?'备份音频无效':'备份图片无效')
    files.set(key,file.slice(pos,pos+size,type))
    pos+=size
  }
  if(pos!==file.size||files.size!==expected.size)throw Error('备份素材不完整')
  return {event:restored,files}
}
