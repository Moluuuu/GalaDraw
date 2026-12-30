import {test} from 'vitest'
import assert from 'node:assert/strict'
import {createDraft,createEvent,groups,results,screen,transition} from '../../src/core/index.ts'
import {backup,restore} from '../../src/services/backup.js'
import {readPeople,combinePeople} from '../../src/services/people.js'

function activity(){
  return {
    id:'gala',title:'年会',headline:'好运连连',logo:'logo',
    people:['001','002','003','004'].map(id=>({id,name:'周宁'})),
    prizes:[
      {id:'bag',name:'背包',quantity:2,group:'a'},
      {id:'cup',name:'保温杯',quantity:1,group:'a'},
      {id:'pen',name:'钢笔',quantity:1}
    ]
  }
}

test('草稿可分步编辑，未准备好时不能启动',()=>{
  const e=createDraft({...activity(),prizes:[],people:[]})
  assert.throws(()=>transition(e,'draw'),/参与人员/)
})

test('合并奖品一次抽出，同屏显示、记录与下一批对应',()=>{
  let e=transition(createEvent(activity()),'draw')
  assert.equal(groups(e.prizes).length,2)
  const shown=screen(e).cards.map(({person,prize})=>[person.id,prize.id])
  e=transition(e,'advance')
  assert.deepEqual(shown.map(a=>a[1]),['bag','bag','cup'])
  assert.deepEqual(shown,results(e).map(r=>[r.person.id,r.prize.id]))
  assert.equal(screen(e).prize.id,'pen')
  assert.equal(screen(transition(e,'draw')).complete,true)
})

test('允许跨批重复时，合并组仍必须有足够多人',()=>{
  const config=activity()
  assert.throws(()=>createEvent({...config,people:config.people.slice(0,2),allowRepeat:true}),/人数不足/)
})

test('CSV 保留编号前导零和引号内容，同编号更新保留头像',async()=>{
  const file=new File(['\uFEFF员工编号,姓名,部门\r\n001,周宁,"营销,一部"\r\n002,周宁,后勤部'],'people.csv')
  const list=await readPeople(file)
  const merged=combinePeople([{id:'001',avatar:'portrait'}],list)
  assert.equal(merged.added,1)
  assert.equal(merged.people[0].avatar,'portrait')
  assert.equal(merged.people[0].department,'营销,一部')
  assert.equal(merged.people[1].id,'002')
  await assert.rejects(readPeople(new File(['编号,姓名\n001,甲\n001,乙'],'dup.csv')),/重复编号/)
})

test('活动备份恢复为独立副本，保留图片、进度及奖品对应，拒绝截断和错配',async()=>{
  const e=transition(createEvent(activity()),'draw')
  const db={asset:async()=>new Blob(['PNG'],{type:'image/png'})}
  const blob=await backup(db,e)
  const copy=await restore(blob)
  assert.notEqual(copy.event.id,e.id)
  assert.deepEqual(screen(copy.event),screen(e))
  assert.equal(await copy.files.get('logo').text(),'PNG')
  await assert.rejects(restore(blob.slice(0,-1)),/图片无效/)
  e.history[0].prizeIds.reverse()
  await assert.rejects(restore(await backup(db,e)),/记录与活动配置不一致/)
})
