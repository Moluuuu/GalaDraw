import type { DrawEvent, DrawRecord, Screen, Card } from './model'
import { nextBatch } from './plan'

export const pageSize = 16

function prizeFor(batch: DrawRecord, index: number) {
  return batch.prizeIds?.[index] ?? batch.prizeId
}

export function screen(event: DrawEvent): Screen {
  if (event.showing === null) return { phase: 'spin', ...nextBatch(event) }
  const batch = event.history.at(-1)!
  // 沿用旧存档中的人员偏移，旧版逐人揭晓的记录恢复到所在页。
  const page = Math.floor(event.showing / pageSize)
  const index = page * pageSize
  const count = batch.winnerIds.length
  const pages = Math.ceil(count / pageSize)
  const cards = batch.winnerIds.slice(index, index + pageSize).map((id, i) => ({
    person: event.people.find((p) => p.id === id)!,
    prize: event.prizes.find((p) => p.id === prizeFor(batch, index + i))!,
  }))
  return {
    phase: 'result',
    cards,
    count,
    index,
    page,
    pages,
    winner: count === 1 ? cards[0].person : undefined,
    prize: cards[0].prize,
    complete: page + 1 === pages && !nextBatch(event),
  }
}

export function results(event: DrawEvent): (Card & { drawnAt: number })[] {
  const people = new Map(event.people.map((p) => [p.id, p]))
  const prizes = new Map(event.prizes.map((p) => [p.id, p]))
  return event.history.flatMap((batch) =>
    batch.winnerIds.map((id, i) => ({
      person: people.get(id)!,
      prize: prizes.get(prizeFor(batch, i))!,
      drawnAt: batch.drawnAt,
    })),
  )
}
