import { checkReady } from './event'
import { nextBatch, prizeSlots } from './plan'
import type { DrawEvent, DrawRecord } from './model'

function invalid(): never {
  throw Error('备份中奖记录与活动配置不一致')
}

// 只在导入时校验完整历史，不在翻页或重播时重复校验。
export function restoreHistory(draft: DrawEvent, history: unknown, showing: unknown): DrawEvent {
  if (!Array.isArray(history)) throw Error('缺少开奖记录')
  if (history.length) checkReady(draft)
  const event: DrawEvent = { ...draft, history: [] }
  const ids = new Set(event.people.map((p) => p.id))
  const seen = new Set<string>()
  for (const record of history as Partial<DrawRecord>[]) {
    const batch = nextBatch(event)
    const winners = record?.winnerIds
    if (
      !batch ||
      !Array.isArray(winners) ||
      batch.count !== winners.length ||
      record.prizeId !== batch.prize.id ||
      typeof record.drawnAt !== 'number' ||
      !Number.isFinite(record.drawnAt)
    )
      invalid()
    const slots = prizeSlots(batch)
    const actual = record.prizeIds
    if (actual != null && (!Array.isArray(actual) || actual.length !== winners.length)) invalid()
    if (event.allowRepeat) seen.clear()
    winners.forEach((id, i) => {
      if (
        seen.has(id) ||
        !ids.has(id) ||
        (actual?.[i] ?? record.prizeId) !== (slots?.[i] ?? batch.prize.id)
      )
        invalid()
      seen.add(id)
    })
    event.history.push({
      ...record,
      prizeId: record.prizeId,
      drawnAt: record.drawnAt,
      winnerIds: winners,
    })
  }
  if (showing === null) {
    if (history.length && !nextBatch(event)) invalid()
  } else if (
    typeof showing !== 'number' ||
    !Number.isInteger(showing) ||
    showing < 0 ||
    showing >= (event.history.at(-1)?.winnerIds.length ?? 0)
  )
    invalid()
  event.showing = showing
  return event
}
