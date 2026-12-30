import type { DrawEvent, DrawCommand, DrawRecord } from './model'
import { checkReady } from './event'
import { nextBatch, prizeSlots } from './plan'
import { pageSize, screen } from './view'

export function eligible(event: DrawEvent) {
  if (event.allowRepeat) return event.people
  const used = new Set(event.history.flatMap((batch) => batch.winnerIds))
  return event.people.filter((person) => !used.has(person.id))
}

// 仅接受能等分成 n 份的取值区间，避免直接取模偏差。
function randomIndex(n: number) {
  const range = 2 ** 32
  const limit = range - (range % n)
  const value = new Uint32Array(1)
  do {
    globalThis.crypto.getRandomValues(value)
  } while (value[0] >= limit)
  return value[0] % n
}

export function transition(event: DrawEvent, command: DrawCommand): DrawEvent {
  const revision = event.revision + 1
  if (command === 'advance') {
    const view = screen(event)
    if (view.phase !== 'result' || view.complete) throw Error('当前没有下一页')
    const showing = view.page + 1 < view.pages ? view.index + pageSize : null
    return { ...event, showing, revision }
  }
  if (command !== 'draw' || event.showing !== null) throw Error('当前不能开奖')
  checkReady(event)
  const batch = nextBatch(event)
  if (!batch) throw Error('奖品已全部抽完')
  const pool = eligible(event).slice()
  if (pool.length < batch.count) throw Error('可参与人数不足')
  const winnerIds: string[] = []
  for (let i = 0; i < batch.count; i++) {
    const index = randomIndex(pool.length)
    winnerIds.push(pool[index].id)
    pool[index] = pool[pool.length - 1]
    pool.pop()
  }
  const result: DrawRecord = { prizeId: batch.prize.id, winnerIds, drawnAt: Date.now() }
  const slots = prizeSlots(batch)
  if (slots) result.prizeIds = slots
  return { ...event, revision, showing: 0, history: [...event.history, result] }
}
