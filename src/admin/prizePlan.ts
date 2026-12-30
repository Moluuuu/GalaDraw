import { groups, type Prize } from '../core'

export function mergePrizes(prizes: Prize[], indices: number[]) {
  const blocks = groups(prizes)
  const chosen = blocks.filter((_, i) => indices.includes(i))
  if (chosen.length < 2) throw Error('请至少勾选两组奖品')
  const group = crypto.randomUUID()
  const merged = chosen.flatMap((block) => block.items.map((p) => ({ ...p, group })))
  const first = Math.min(...indices)
  return blocks.flatMap((b, i) => (i === first ? merged : indices.includes(i) ? [] : b.items))
}

export function removePrize(prizes: Prize[], item: Prize) {
  const list = prizes.filter((p) => p !== item)
  if (item.group) {
    const rest = list.filter((p) => p.group === item.group)
    if (rest.length === 1) list[list.indexOf(rest[0])] = { ...rest[0], group: null }
  }
  return list
}
