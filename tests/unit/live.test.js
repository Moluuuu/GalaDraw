import {test} from 'vitest'
import assert from 'node:assert/strict'
import {createEvent,transition,results} from '../../src/core/index.ts'
import {accepts} from '../../src/services/live.js'
import {financial,matching,posterPages} from '../../src/shared/export.js'
import {backup,restore} from '../../src/services/backup.js'

test('窗口、画面或活动版本变化后过期控制指令失效',()=>{
  const command={session:'stage1',step:4,revision:8}
  assert.ok(accepts(command,command))
  for(const change of [{session:'stage2'},{step:5},{revision:9},{busy:true}]){
    assert.equal(accepts({...command,...change},command),false)
  }
})

test('五批合并开奖共 100 份，财务表和海报逐项对应，同名可通过工号定位',async()=>{
  const people=Array.from({length:500},(_,i)=>({id:String(i).padStart(5,'0'),name:'同名',department:'运营'}))
  const counts=[[1,1,1,2,1,1,1,1,2,1,2],[4,3,3],[5,10],[13],[48]]
  const prizes=counts.flatMap((sizes,i)=>sizes.map((quantity,j)=>({
    id:i+'-'+j,name:'礼物'+i+'-'+j,quantity,batchSize:quantity,group:sizes.length>1?'g'+i:null
  })))
  let e=createEvent({id:'local',title:'盛典',people,prizes})
  for(let i=0;i<counts.length;i++){
    e=transition(e,'draw')
    if(i<counts.length-1)while(e.showing!==null)e=transition(e,'advance')
  }
  const rows=results(e)
  assert.equal(new Set(rows.map(r=>r.person.id)).size,100)
  const expected=prizes.flatMap(p=>Array(p.quantity).fill(p.name))
  const pages=posterPages(rows)
  assert.equal(pages.length,1)
  assert.deepEqual(pages[0].blocks.flatMap(b=>b.items),rows)
  const lines=(await financial(rows).text()).trim().split('\r\n').slice(1)
  assert.equal(lines.length,100)
  rows.forEach(({person},i)=>assert.ok(lines[i].startsWith('"'+person.id+'","同名","运营","'+expected[i]+'",')))
  assert.deepEqual(matching(rows,rows[4].person.id,rows[4].prize.id),[rows[4]])
})

test('财务表转义引号与公式前缀，超长名单分页无遗漏',async()=>{
  const row={person:{name:' +1, "甲"',id:'0001'},prize:{name:'杯',id:'cup'},drawnAt:0}
  const csv=await financial([row]).text()
  assert.ok(csv.includes(`"0001","' +1, ""甲"""`))
  const pages=posterPages(Array(550).fill(row))
  assert.ok(pages.every(p=>p.height<=12000))
  assert.equal(pages.flatMap(p=>p.blocks.flatMap(b=>b.items)).length,550)
})

test('音频随活动备份恢复，拒绝把其他类型当音频导入',async()=>{
  const event=createEvent({id:'test',title:'聚会',people:[{id:'1',name:'小林'}],
    prizes:[{id:'1',name:'背包',quantity:1}],tracks:{win:{key:'track',name:'揭晓.mp3'}}})
  const pack=type=>backup({asset:async()=>new Blob(['sample'],{type})},event)
  const copy=await restore(await pack('audio/mpeg'))
  assert.equal(copy.files.get(copy.event.tracks.win.key).type,'audio/mpeg')
  await assert.rejects(restore(await pack('image/png')),/音频无效/)
})
