import type { Batch, DrawEvent, Prize } from './model'

interface PrizeGroup {
  group?: string | null
  items: Prize[]
  quantity: number
  size: number
  times: number
}

// 组内奖品按排列顺序一次抽取。普通奖品保留原来的分批规则。
export function groups(prizes: Prize[]): PrizeGroup[] {
  const result: PrizeGroup[] = []
  for (const prize of prizes) {
    let block = result.at(-1)
    if (!prize.group || block?.group !== prize.group) {
      block = { group: prize.group, items: [], quantity: 0, size: 0, times: 0 }
      result.push(block)
    }
    block.items.push(prize)
    block.quantity += prize.quantity
  }
  for (const block of result) {
    block.size = block.group ? block.quantity : Math.min(block.quantity, block.items[0].batchSize)
    block.times = Math.ceil(block.quantity / block.size)
  }
  return result
}

export function nextBatch(event: DrawEvent): Batch | null {
  let consumed = event.history.reduce((n, b) => n + b.winnerIds.length, 0)
  for (const block of groups(event.prizes)) {
    if (consumed < block.quantity)
      return {
        prize: block.items[0],
        count: Math.min(block.size, block.quantity - consumed),
        items: block.items,
      }
    consumed -= block.quantity
  }
  return null
}

export function prizeSlots(batch: Batch): string[] | undefined {
  if (batch.items.length === 1) return undefined
  return batch.items.flatMap((item) => Array<string>(item.quantity).fill(item.id))
}
