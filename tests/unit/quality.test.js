import {test} from 'vitest'
import assert from 'node:assert/strict'
import {quality,renderWidth,budget} from '../../src/engine/quality.ts'

test('画质限制内部像素数，不放大小尺寸投影，高清 WebGL 支持 4K',()=>{
  assert.equal(quality('unexpected'),'auto')
  assert.equal(renderWidth('hd',false,3840),3840)
  assert.equal(renderWidth('hd',true,3840),1920)
  assert.equal(renderWidth('smooth',true,2048),960)
  assert.equal(renderWidth('auto',false,800),800)
})

test('自动画质忽略单次长停顿，仅持续掉帧时降档且保留最低宽度',()=>{
  const measure=budget()
  let width=1920
  for(const ms of [...Array(60).fill(16),530,...Array(65).fill(17)])width=measure(ms,width)
  assert.equal(width,1920)
  for(let n=0;n<500;n++)width=measure(31,width)
  assert.equal(width,960)
})
