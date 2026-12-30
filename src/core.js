export const cueKeys=['idle','spin','stop','win','end']
function tracksOf(input={}){
  const value={}
  for(const key of cueKeys){
    const track=input[key]
    if(!track)continue
    if(typeof track.key!=='string'||!track.key||typeof track.name!=='string')throw Error('音频配置无效')
    value[key]={key:track.key,name:track.name}
  }
  return value
}

// 引擎只认识活动和操作。随机选择在喊停时发生，播放、翻页和恢复都不会抽取。
function entries(list, label){
  if(!Array.isArray(list))throw Error(label+'格式无效')
  const ids=new Set()
  return list.map(row=>{
    const id=typeof row?.id==='string' ? row.id.trim() : ''
    if(!id||typeof row.name!=='string'||!row.name.trim())throw Error(label+'缺少编号或名称')
    if(ids.has(id))throw Error(label+'编号重复：'+id)
    ids.add(id)
    return {...row,id,name:row.name.trim()}
  })
}

// 组内奖品按排列顺序一次抽取。普通奖品保留原来的分批规则。
export function groups(prizes){
  const result=[]
  for(const prize of prizes){
    let block=result.at(-1)
    if(!prize.group||block?.group!==prize.group){
      block={group:prize.group,items:[],quantity:0}
      result.push(block)
    }
    block.items.push(prize)
    block.quantity+=prize.quantity
  }
  for(const block of result){
    block.size=block.group?block.quantity:Math.min(block.quantity,block.items[0].batchSize)
    block.times=Math.ceil(block.quantity/block.size)
  }
  return result
}

export function createDraft(config){
  const {id,title,allowRepeat=false,headline='',logo=null}=config
  if(typeof id!=='string'||!id.trim()||typeof title!=='string'||!title.trim())
    throw Error('活动需要编号和名称')
  if(typeof allowRepeat!=='boolean'||typeof headline!=='string')throw Error('活动配置无效')
  const people=entries(config.people,'人员')
  const prizes=entries(config.prizes,'奖品')
  for(const prize of prizes){
    const {quantity,batchSize=1,scale=100,x=0,y=0}=prize
    if(!Number.isSafeInteger(quantity)||quantity<1||!Number.isSafeInteger(batchSize)||batchSize<1)
      throw Error('奖品数量和每批人数必须是正整数')
    if(![scale,x,y].every(Number.isFinite)||scale<10||scale>250||Math.abs(x)>100||Math.abs(y)>100)
      throw Error('奖品图片位置无效')
    prize.batchSize=batchSize
  }
  const merged=new Set()
  for(const block of groups(prizes)){
    if(!block.group)continue
    if(block.items.length<2||merged.has(block.group))throw Error('合并奖品必须连续排列')
    merged.add(block.group)
  }
  return {id,title:title.trim(),headline:headline.trim(),logo,allowRepeat,people,prizes,tracks:tracksOf(config.tracks),
    history:[],revision:0,showing:null}
}

export function checkReady(event){
  if(!event.people.length)throw Error('请先添加参与人员')
  if(!event.prizes.length)throw Error('请先添加奖品')
  const blocks=groups(event.prizes)
  const needed=event.allowRepeat?Math.max(...blocks.map(b=>b.size)):blocks.reduce((sum,b)=>sum+b.quantity,0)
  if(needed>event.people.length)throw Error('可参与人数不足，还需 '+(needed-event.people.length)+' 人')
}

export function createEvent(config){
  const event=createDraft(config)
  checkReady(event)
  return event
}

export function eligible(event){
  if(event.allowRepeat)return event.people
  const used=new Set(event.history.flatMap(batch=>batch.winnerIds))
  return event.people.filter(person=>!used.has(person.id))
}

export function nextBatch(event){
  let consumed=event.history.reduce((n,b)=>n+b.winnerIds.length,0)
  for(const block of groups(event.prizes)){
    if(consumed<block.quantity)
      return {prize:block.items[0],count:Math.min(block.size,block.quantity-consumed),items:block.items}
    consumed-=block.quantity
  }
  return null
}

export const pageSize=16

function prizeFor(batch,index){
  return batch.prizeIds?.[index]??batch.prizeId
}

export function screen(event){
  if(event.showing===null)return {phase:'spin',...nextBatch(event)}
  const batch=event.history.at(-1)
  // 沿用旧存档中的人员偏移，旧版逐人揭晓的记录恢复到所在页。
  const page=Math.floor(event.showing/pageSize)
  const index=page*pageSize
  const count=batch.winnerIds.length
  const pages=Math.ceil(count/pageSize)
  const cards=batch.winnerIds.slice(index,index+pageSize).map((id,i)=>({
    person:event.people.find(p=>p.id===id),
    prize:event.prizes.find(p=>p.id===prizeFor(batch,index+i))
  }))
  return {phase:'result',cards,count,index,page,pages,
    winner:count===1?cards[0].person:undefined,prize:cards[0].prize,
    complete:page+1===pages&&!nextBatch(event)}
}

// 仅接受能等分成 n 份的取值区间，避免直接取模偏差。
function randomIndex(n){
  const range=2**32
  const limit=range-range%n
  const value=new Uint32Array(1)
  do{globalThis.crypto.getRandomValues(value)}while(value[0]>=limit)
  return value[0]%n
}

export function transition(event,command){
  const revision=event.revision+1
  if(command==='advance'){
    const view=screen(event)
    if(view.phase!=='result'||view.complete)throw Error('当前没有下一页')
    const showing=view.page+1<view.pages ? view.index+pageSize : null
    return {...event,showing,revision}
  }
  if(command!=='draw'||event.showing!==null)throw Error('当前不能开奖')
  checkReady(event)
  const batch=nextBatch(event)
  if(!batch)throw Error('奖品已全部抽完')
  const pool=eligible(event).slice()
  if(pool.length<batch.count)throw Error('可参与人数不足')
  const winnerIds=[]
  for(let i=0;i<batch.count;i++){
    const index=randomIndex(pool.length)
    winnerIds.push(pool[index].id)
    pool[index]=pool.at(-1)
    pool.pop()
  }
  const result={prizeId:batch.prize.id,winnerIds,drawnAt:Date.now()}
  if(batch.items.length>1){
    result.prizeIds=batch.items.flatMap(item=>Array(item.quantity).fill(item.id))
  }
  return {...event,revision,showing:0,history:[...event.history,result]}
}

export function results(event){
  const people=new Map(event.people.map(p=>[p.id,p]))
  const prizes=new Map(event.prizes.map(p=>[p.id,p]))
  return event.history.flatMap(batch=>batch.winnerIds.map((id,i)=>({
    person:people.get(id),prize:prizes.get(prizeFor(batch,i)),drawnAt:batch.drawnAt
  })))
}

export function assetKeys(event){
  return new Set([event.logo,...Object.values(event.tracks??{}).map(t=>t.key),...event.prizes.map(p=>p.image),...event.people.map(p=>p.avatar)].filter(Boolean))
}
