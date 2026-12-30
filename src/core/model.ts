// 保持活动和备份中的字段名，运行时只保存可结构化克隆的数据。
export const cueKeys = ['idle', 'spin', 'stop', 'win', 'end'] as const
export type Tracks = Partial<Record<(typeof cueKeys)[number], { key: string; name: string }>>

export interface Person {
  id: string
  name: string
  department?: string
  photo?: string
  avatar?: string | null
}

export interface Prize {
  id: string
  name: string
  quantity: number
  batchSize: number
  group?: string | null
  groupName?: string
  image?: string | null
  scale?: number
  x?: number
  y?: number
}

export interface EventConfig {
  id: string
  title: string
  headline?: string
  logo?: string | null
  allowRepeat?: boolean
  people: Person[]
  prizes: (Omit<Prize, 'batchSize'> & { batchSize?: number })[]
  tracks?: Tracks
}

export interface DrawRecord {
  prizeId: string
  // 合并批次按中奖顺序保存奖品，旧单奖记录只带 prizeId。
  prizeIds?: string[]
  winnerIds: string[]
  drawnAt: number
}

export interface DrawEvent extends Required<EventConfig> {
  prizes: Prize[]
  created?: number
  history: DrawRecord[]
  revision: number
  // 最后一次开奖中正展示的人员偏移。null 表示等待抽下一批。
  showing: number | null
}

export interface Batch {
  prize: Prize
  items: Prize[]
  count: number
}
export interface Card {
  prize: Prize
  person: Person
}
export type DrawCommand = 'draw' | 'advance'
export type Screen =
  | ({ phase: 'spin' } & Partial<Batch>)
  | {
      phase: 'result'
      cards: Card[]
      count: number
      page: number
      pages: number
      index: number
      complete: boolean
      winner?: Person
      prize: Prize
    }
