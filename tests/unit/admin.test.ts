import { expect, it } from 'vitest'
import { matchAvatars } from '../../src/admin/avatars'
import { detach, mergePrizes, removePrize } from '../../src/admin/prizePlan'
import { groups } from '../../src/core'

it('重新合并时保留已有组合内部顺序和未选奖品的相对位置', () => {
  const prizes = ['a', 'b', 'c', 'd', 'e'].map((id) => ({
    id,
    name: id,
    quantity: 1,
    batchSize: 1,
    group: ['b', 'c'].includes(id) ? 'pair' : null,
  }))
  const blocks = groups(mergePrizes(prizes, [3, 1]))
  expect(blocks.map((block) => block.items.map((p) => p.id))).toEqual([
    ['a'],
    ['b', 'c', 'e'],
    ['d'],
  ])
})
it('二选一删除后，剩余奖品按自己的分批数量开奖', () => {
  const prizes = ['a', 'b'].map((id) => ({
    id,
    name: id,
    quantity: 5,
    batchSize: 2,
    group: 'pair',
  }))
  expect(groups(removePrize(prizes, prizes[0]))[0].times).toBe(3)
})
it('头像文件名优先于编号，同名人员仍按各自文件匹配', () => {
  const avatar = new File([], '合照.png'),
    byId = new File([], '002.png')
  const result = matchAvatars(
    [
      { id: '001', name: '小雨', photo: '合照.png' },
      { id: '002', name: '小雨' },
    ],
    [byId, avatar, new File([], '001.png')],
  )
  expect(result.people.map((p) => (result.assets.get(p.avatar!) as File).name)).toEqual([
    '合照.png',
    '002.png',
  ])
})
it('从组合中移出奖品后保留其分批设置，最后两件各自独立', () => {
  const prizes = ['a', 'b', 'c', 'd'].map((id, i) => ({
    id,
    name: id,
    quantity: 5,
    batchSize: 2,
    ...(i < 3 ? { group: 'first', groupName: '组合' } : {}),
  }))
  const next = detach(prizes, prizes[1])
  expect(
    groups(detach(next, next[0])).map((b) => [b.items[0].id, b.items[0].groupName, b.times]),
  ).toEqual(['c', 'a', 'b', 'd'].map((id) => [id, undefined, 3]))
})
