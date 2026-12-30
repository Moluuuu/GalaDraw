import { cueKeys, type EventConfig, type DrawEvent, type Tracks, type Prize } from './model'
import { groups } from './plan'

function tracksOf(input: Tracks = {}): Tracks {
  const value: Tracks = {}
  for (const key of cueKeys) {
    const track = input[key]
    if (!track) continue
    if (typeof track.key !== 'string' || !track.key || typeof track.name !== 'string')
      throw Error('音频配置无效')
    value[key] = { key: track.key, name: track.name }
  }
  return value
}

function entries<T extends { id: string; name: string }>(list: T[], label: string): T[] {
  if (!Array.isArray(list)) throw Error(label + '格式无效')
  const ids = new Set()
  return list.map((row) => {
    const id = typeof row?.id === 'string' ? row.id.trim() : ''
    if (!id || typeof row.name !== 'string' || !row.name.trim())
      throw Error(label + '缺少编号或名称')
    if (ids.has(id)) throw Error(label + '编号重复：' + id)
    ids.add(id)
    return { ...row, id, name: row.name.trim() }
  })
}

export function createDraft(config: EventConfig): DrawEvent {
  const { id, title, allowRepeat = false, headline = '', logo = null } = config
  if (typeof id !== 'string' || !id.trim() || typeof title !== 'string' || !title.trim())
    throw Error('活动需要编号和名称')
  if (typeof allowRepeat !== 'boolean' || typeof headline !== 'string') throw Error('活动配置无效')
  const people = entries(config.people, '人员')
  const prizes: Prize[] = entries(config.prizes, '奖品').map((prize) => {
    const { quantity, batchSize = 1, scale = 100, x = 0, y = 0 } = prize
    if (
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      !Number.isSafeInteger(batchSize) ||
      batchSize < 1
    )
      throw Error('奖品数量和每批人数必须是正整数')
    if (
      ![scale, x, y].every(Number.isFinite) ||
      scale < 10 ||
      scale > 250 ||
      Math.abs(x) > 100 ||
      Math.abs(y) > 100
    )
      throw Error('奖品图片位置无效')
    if (prize.groupName !== undefined && typeof prize.groupName !== 'string')
      throw Error('组合名称无效')
    return { ...prize, batchSize }
  })
  const merged = new Set()
  for (const block of groups(prizes)) {
    if (!block.group) continue
    if (block.items.length < 2 || merged.has(block.group)) throw Error('合并奖品必须连续排列')
    merged.add(block.group)
  }
  return {
    id,
    title: title.trim(),
    headline: headline.trim(),
    logo,
    allowRepeat,
    people,
    prizes,
    tracks: tracksOf(config.tracks),
    history: [],
    revision: 0,
    showing: null,
  }
}

export function checkReady(event: DrawEvent) {
  if (!event.people.length) throw Error('请先添加参与人员')
  if (!event.prizes.length) throw Error('请先添加奖品')
  const blocks = groups(event.prizes)
  const needed = event.allowRepeat
    ? Math.max(...blocks.map((b) => b.size))
    : blocks.reduce((sum, b) => sum + b.quantity, 0)
  if (needed > event.people.length)
    throw Error('可参与人数不足，还需 ' + (needed - event.people.length) + ' 人')
}

export function createEvent(config: EventConfig): DrawEvent {
  const event = createDraft(config)
  checkReady(event)
  return event
}

export function assetKeys(event: DrawEvent): Set<string> {
  return new Set(
    [
      event.logo,
      ...Object.values(event.tracks ?? {}).map((t) => t.key),
      ...event.prizes.map((p) => p.image),
      ...event.people.map((p) => p.avatar),
    ].filter((key): key is string => !!key),
  )
}
