import {createEvent,createDraft,assetKeys,transition} from '../core/index.ts'

export function openStore(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('GalaDraw',1)
    request.onupgradeneeded=()=>{
      request.result.createObjectStore('events',{keyPath:'id'})
      request.result.createObjectStore('assets')
    }
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>{
      const db=request.result
      db.onversionchange=()=>db.close()
      resolve(repository(db))
    }
  })
}

function repository(db){
  // 读版本、计算、写回均在同一个读写事务里。只向舞台交付已提交的状态。
  function transact(stores,mode,run){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(stores,mode,mode==='readwrite'?{durability:'strict'}:{})
      let result,failure
      tx.oncomplete=()=>resolve(result)
      tx.onabort=()=>reject(failure??tx.error??Error('本地存储事务中断'))
      function read(store,key,fn){
        const request=tx.objectStore(store).get(key)
        request.onsuccess=()=>{
          try{result=fn(request.result)}
          catch(error){failure=error;tx.abort()}
        }
      }
      run(tx,read)
    })
  }
  function load(id){
    return transact(['events'],'readonly',(_,read)=>read('events',id,event=>event))
  }
  function initialize(config,assets=new Map()){
    const event=createEvent(config)
    return transact(['events','assets'],'readwrite',(tx,read)=>{
      read('events',event.id,existing=>{
        if(existing)return existing
        for(const [key,blob] of assets){
          if(!(blob instanceof Blob))throw Error('素材必须为 Blob')
          tx.objectStore('assets').add(blob,[event.id,key])
        }
        tx.objectStore('events').add(event)
        return event
      })
    })
  }
  function asset(id,key){
    return transact(['assets'],'readonly',(_,read)=>read('assets',[id,key],blob=>blob))
  }
  function commit(snapshot,command){
    return transact(['events'],'readwrite',(tx,read)=>{
      read('events',snapshot.id,current=>{
        if(!current)throw Error('本地活动不存在，请刷新')
        if(current.revision!==snapshot.revision)throw Error('活动已在其他窗口更新，请刷新')
        const next=transition(current,command)
        tx.objectStore('events').put(next)
        return next
      })
    })
  }
  function list(){
    return new Promise((resolve,reject)=>{
      const req=db.transaction('events').objectStore('events').getAll()
      req.onsuccess=()=>resolve(req.result)
      req.onerror=()=>reject(req.error)
    })
  }
  // 新建和恢复均使用新编号。修改配置时，素材增删和版本更新同时提交。
  function save(input,files=new Map(),fresh=false){
    const draft=createDraft(input)
    return transact(['events','assets'],'readwrite',(tx,read)=>{
      read('events',draft.id,current=>{
        if(fresh){
          if(current)throw Error('活动编号已存在')
          draft.history=input.history??[]
          draft.showing=input.showing??null
          draft.created=Date.now()
        }else{
          if(!current||current.revision!==input.revision)throw Error('活动已更新，请刷新')
          if(current.history.length)throw Error('已开奖，请重置为新场次后编辑')
          draft.revision=current.revision+1
          draft.created=current.created??Date.now()
        }
        const assets=tx.objectStore('assets')
        const old=current?assetKeys(current):new Set()
        const keep=assetKeys(draft)
        for(const key of keep){
          if(files.has(key))assets.put(files.get(key),[draft.id,key])
          else if(!old.has(key))throw Error('缺少素材 '+key)
        }
        for(const key of old)if(!keep.has(key))assets.delete([draft.id,key])
        tx.objectStore('events').put(draft)
        return draft
      })
    })
  }
  return {load,list,initialize,save,asset,commit,close:()=>db.close()}
}
