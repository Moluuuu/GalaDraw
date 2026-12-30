import {test} from 'vitest'
import assert from 'node:assert/strict'
import {createEvent,eligible,nextBatch,screen,transition} from '../../src/core/index.ts'

function config(){
  return {
    id:'a',title:'抽奖',
    people:Array.from({length:5},(_,i)=>({id:String(i),name:'同名'})),
    prizes:[{id:'a',name:'相机',quantity:3,batchSize:2},{id:'b',name:'台灯',quantity:2}]
  }
}

test('同名按编号区分，分批、余数和跨奖品的逐人对应保持一致',()=>{
  let event=createEvent(config())
  const shown=[]
  while(true){
    const view=screen(event)
    if(view.phase==='result'){
      shown.push(...view.cards.map(({prize,person})=>[prize.id,person.id]))
      if(view.complete)break
    }
    event=transition(event,view.phase==='spin'?'draw':'advance')
  }
  assert.deepEqual(event.history.map(b=>b.winnerIds.length),[2,1,1,1])
  assert.deepEqual(shown.map(([id])=>id),['a','a','a','b','b'])
  assert.deepEqual(shown,event.history.flatMap(b=>b.winnerIds.map(id=>[b.prizeId,id])))
  assert.equal(new Set(shown.map(([,id])=>id)).size,5)
  assert.equal(eligible(event).length,0)
  assert.equal(nextBatch(event),null)
  assert.throws(()=>transition(event,'advance'),/没有下一页/)
})

test('拒绝重复编号和无法完成的活动',()=>{
  const input=config()
  input.people[1].id=' 0 '
  assert.throws(()=>createEvent(input),/编号重复/)
  assert.throws(()=>createEvent({...config(),people:config().people.slice(0,4)}),/不足/)
})

test('允许跨批重复时，同一批内仍不重复',()=>{
  const input={...config(),allowRepeat:true,people:config().people.slice(0,2)}
  let event=transition(createEvent(input),'draw')
  assert.equal(new Set(event.history[0].winnerIds).size,2)
  assert.equal(eligible(event).length,2)
  event=transition(event,'advance')
  assert.equal(transition(event,'draw').history.length,2)
})

test('16 人同屏，跨页恢复保留同批中奖记录和每人的具体奖品',()=>{
  const people=Array.from({length:33},(_,i)=>({id:String(i),name:'同名'}))
  const start=createEvent({id:'many',title:'年会',people,prizes:[
    {id:'a',name:'相机',quantity:15,group:'g'},
    {id:'b',name:'台灯',quantity:18,group:'g'}
  ]})
  const drawn=transition(start,'draw')
  assert.throws(()=>transition(drawn,'draw'),/不能开奖/)
  const restored=structuredClone(transition(drawn,'advance'))
  const last=transition(restored,'advance')
  const pages=[drawn,restored,last].map(screen)
  assert.deepEqual(pages.map(v=>[v.cards.length,v.complete]),[[16,false],[16,false],[1,true]])
  assert.deepEqual(pages.flatMap(v=>v.cards.map(c=>c.person.id)),drawn.history[0].winnerIds)
  assert.deepEqual(pages.flatMap(v=>v.cards.map(c=>c.prize.id)),drawn.history[0].prizeIds)
  assert.deepEqual(last.history,drawn.history)
  assert.equal(screen({...drawn,showing:19}).page,1)
})

test('恰好 16 人无需翻页，17 人只翻一次',()=>{
  for(const n of [16,17]){
    const e=createEvent({id:'one',title:'年会',people:Array.from({length:n},(_,i)=>({id:String(i),name:'甲'})),
      prizes:[{id:'a',name:'礼盒',quantity:n,batchSize:n}]})
    const drawn=transition(e,'draw')
    assert.equal(screen(drawn).complete,n===16)
    if(n===17)assert.equal(screen(transition(drawn,'advance')).complete,true)
  }
})
