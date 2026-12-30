import {seats} from '../../src/scenes/silk-gift/gallery.js'
import {test} from 'vitest'
import assert from 'node:assert/strict'
import {flight,chosen,catchPoint,giftPose,silkPath,sash,hero,ticket} from '../../src/scenes/silk-gift/choreography.js'
import {names} from '../../src/shared/sample.js'

test('从两条可读轨道喊停，保留当帧位置和弧度，翻到背面后抵达同一托签位置',()=>{
  const lanes=new Set()
  for(let frame=0;frame<360;frame++){
    const p=flight(frame/30,names.length).sort((a,b)=>a.score-b.score)[0]
    lanes.add(p.lane)
    assert.deepEqual(chosen(p,0),p)
    const at=chosen(p,1.2)
    assert.equal(at.x,catchPoint(1.2).x)
    assert.ok(Math.cos(at.flip)<0)
  }
  assert.deepEqual([...lanes].sort(),[0,1])
})

test('红绸由礼盒向左延伸，定格时保持开放曲线',()=>{
  for(let i=0;i<=255;i++){
    const t=i/60
    const box=giftPose(1,t)
    const line=silkPath(box,1,t)
    assert.deepEqual(line[0].slice(0,2),[box.x,box.rim])
    assert.ok(line.flat().every(Number.isFinite))
    if(t>=hero.landedAt)assert.ok(line.slice(1).every(([x],j)=>x<line[j][0]))
  }
})

test('金签翻过侧面后先显示金箔，再与定格的方形获奖照对齐',()=>{
  const p=flight(1,names.length)[0]
  const art={foil:'金箔',face:'方形获奖照'}
  const frames=[]
  const g={verts:new Float32Array(264),sprite(...args){frames.push(args)}}
  for(const t of [2.28,hero.landedAt])ticket(g,art,chosen(p,t),t)
  assert.equal(frames[0][0],art.foil)
  const [image,x,y,w,h,opacity,angle]=frames.at(-1)
  assert.deepEqual([image,x,y,w,h,opacity],[art.face,hero.x,hero.y,hero.size,hero.size,1])
  assert.ok(Math.abs(angle)<1e-6)
})

test('红绸定格后从方形卡片下方掠过，不遮住人脸',()=>{
  const g={verts:new Float32Array(776),draw(){}}
  for(let i=0;i<60;i++){
    sash(g,i/10,4.25)
    for(let k=0;k<g.verts.length;k+=8){
      if(Math.abs(g.verts[k]-hero.x)<hero.size/2)
        assert.ok(g.verts[k+1]>hero.y+hero.size*.4)
    }
  }
})

test('每页 1 到 16 张卡片均在标题和礼盒之间，互不遮挡',()=>{
  for(let n=1;n<=16;n++){
    const cards=seats(n)
    cards.forEach(({x,y,w,h},i)=>{
      assert.ok(x-w/2>=50&&x+w/2<=1550&&y-h/2>=130&&y+h/2<=790)
      for(const other of cards.slice(0,i)){
        assert.ok(Math.abs(x-other.x)>=(w+other.w)/2||Math.abs(y-other.y)>=(h+other.h)/2)
      }
    })
  }
})
