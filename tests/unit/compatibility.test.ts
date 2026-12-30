import { describe, expect, it } from 'vitest'
import {
  createDraft,
  restoreHistory,
  screen,
  results,
  transition,
  type EventConfig,
} from '../../src/core/index'

const people = Array.from({ length: 19 }, (_, i) => ({
  id: String(i + 1).padStart(3, '0'),
  name: '同名',
}))
const config: EventConfig = {
  id: 'legacy',
  title: '旧活动',
  people,
  prizes: [
    { id: 'cup', name: '杯子', quantity: 17, batchSize: 17 },
    { id: 'bag', name: '背包', quantity: 1, group: 'last' },
    { id: 'lamp', name: '台灯', quantity: 1, group: 'last' },
  ],
}
const record = {
  prizeId: 'cup',
  winnerIds: people.slice(0, 17).map((p) => p.id),
  drawnAt: 1710000000000,
}

describe('0.1 记录兼容', () => {
  it('旧偏移落在第一页，推进时保留原批次并继续抽取未中奖编号', () => {
    const restored = restoreHistory(createDraft(config), [record], 7)
    const next = transition(restored, 'advance')
    expect(next.showing).toBe(16)
    expect(next.history).toEqual([record])
    const page = screen(next)
    if (page.phase !== 'result') throw Error('未恢复中奖页')
    expect(page.cards.map((c) => [c.person.id, c.prize.id])).toEqual([['017', 'cup']])
    const final = transition(transition(next, 'advance'), 'draw')
    const rows = results(final).slice(17)
    expect(rows.map((r) => r.person.id).sort()).toEqual(['018', '019'])
    expect(rows.map((r) => r.prize.id)).toEqual(['bag', 'lamp'])
    expect(restored.showing).toBe(7)
  })
  it('旧版合并记录按保存的奖品和人员顺序恢复，保留领奖时间', () => {
    const merged = {
      prizeId: 'bag',
      prizeIds: ['bag', 'lamp'],
      winnerIds: ['019', '018'],
      drawnAt: 1710000001000,
    }
    const restored = restoreHistory(createDraft(config), [record, merged], 0)
    expect(
      results(restored)
        .slice(-2)
        .map((r) => [r.person.id, r.prize.id, r.drawnAt]),
    ).toEqual([
      ['019', 'bag', merged.drawnAt],
      ['018', 'lamp', merged.drawnAt],
    ])
  })
  it('中途校验失败后草稿仍然为空', () => {
    const draft = createDraft(config)
    expect(() => restoreHistory(draft, [record, record], 0)).toThrow(/配置不一致/)
    expect(draft.history).toEqual([])
  })
})
