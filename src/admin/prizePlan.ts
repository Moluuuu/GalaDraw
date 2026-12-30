import { groups, type Prize } from '../core'

export function mergePrizes(prizes: Prize[], indices: number[]) {
  const blocks = groups(prizes)
  const chosen = blocks.filter((_, i) => indices.includes(i))
  if (chosen.length < 2) throw Error('请至少勾选两组奖品')
  const group = crypto.randomUUID()
  const merged = chosen.flatMap((block) =>
    block.items.map((p) => ({ ...p, group, groupName: chosen[0].items[0].groupName })),
  )
  const first = Math.min(...indices)
  return blocks.flatMap((b, i) => (i === first ? merged : indices.includes(i) ? [] : b.items))
}

export function removePrize(prizes: Prize[], item: Prize) {
  const list = prizes.filter((p) => p !== item)
  if (item.group) {
    const rest = list.filter((p) => p.group === item.group)
    if (rest.length === 1) list[list.indexOf(rest[0])] = standalone(rest[0])
  }
  return list
}
export function standalone(p: Prize): Prize {
  const result = { ...p, group: null }
  delete result.groupName
  return result
}
export function detach(prizes: Prize[], item: Prize) {
  const list = removePrize(prizes, item)
  const last = prizes.map((p) => p.group).lastIndexOf(item.group)
  list.splice(last, 0, standalone(item))
  return list
}
export type Block = ReturnType<typeof groups>[number]
export function label(block: Block) {
  const first = block.items[0]
  return block.group ? first.groupName || '组合奖项' : first.name
}
