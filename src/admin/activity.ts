import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { type DrawEvent, type EventConfig, checkReady, groups, results, screen } from '../core'
import type { Phase } from '../engine/scene'
import { openStore } from '../services/storage.js'
import { openStarlight, starlightId } from './starlight'
import { sample, openSample, showcase } from '../shared/sample.js'
import { deskPort } from '../services/live.js'
import { mixer, setMixer } from '../services/audio.js'

export const pages = {
  home: '活动概览',
  people: '参与人员',
  prizes: '奖品管理',
  plan: '开奖编排',
  audio: '音乐音效',
  desk: '现场控制',
  wins: '中奖名单',
}
export type Page = keyof typeof pages
type Mix = ReturnType<typeof mixer>
type Live = {
  session: string
  phase: Phase | 'error'
  revision: number
  busy: boolean
  paused: boolean
  sound?: Mix & { blocked: boolean; warning: string }
}
export type Files = Map<string, Blob>
export type Stored = EventConfig & Partial<Pick<DrawEvent, 'history' | 'showing' | 'revision'>>
export interface Repository {
  initialize(event: EventConfig, files: Files): Promise<DrawEvent>
  load(id: string): Promise<DrawEvent | undefined>
  list(): Promise<DrawEvent[]>
  save(event: Stored, files: Files, fresh?: boolean): Promise<DrawEvent>
  asset(id: string, key: string): Promise<Blob | undefined>
}
export function status(e: DrawEvent) {
  if (!e.history.length) return '筹备中'
  const view = screen(e)
  return view.phase === 'result' && view.complete ? '已结束' : '开奖中'
}
export function totals(e: DrawEvent) {
  return groups(e.prizes).reduce(
    (a, b) => ({ count: a.count + b.quantity, times: a.times + b.times }),
    { count: 0, times: 0 },
  )
}
export function message(err: unknown) {
  return err instanceof Error ? err.message : '操作未完成'
}

export const useActivity = defineStore('activity', () => {
  // 提交后整体替换快照。深层 Proxy 不能由 IndexedDB 结构化克隆。
  const event = shallowRef<DrawEvent>(undefined!)
  const live = shallowRef<Live | null>(null)
  const volume = shallowRef<Mix>(undefined!)
  const tab = ref<Page>('home')
  const dirty = ref(false)
  function canLeave() {
    return !dirty.value || window.confirm('放弃未保存的奖品修改？')
  }
  const busy = ref(false),
    toast = ref(''),
    showDept = ref(false)
  const locked = computed(() => event.value.history.length > 0)
  const counts = computed(() => totals(event.value))
  const wins = computed(() => results(event.value))
  let db: Repository, port: ReturnType<typeof deskPort>, timer: number

  function notify(text: string) {
    toast.value = text
    window.clearTimeout(timer)
    timer = window.setTimeout(() => (toast.value = ''), 3700)
  }
  async function run(action: () => unknown) {
    if (busy.value) return
    busy.value = true
    try {
      await action()
    } catch (error) {
      notify(message(error))
    } finally {
      busy.value = false
    }
  }
  function select(next: DrawEvent) {
    port?.close()
    event.value = next
    tab.value = 'home'
    history.replaceState(null, '', '?event=' + encodeURIComponent(next.id))
    localStorage.setItem('GalaDraw.selection', next.id)
    live.value = null
    volume.value = mixer(next.id)
    port = deskPort(next.id, (state: Live | null) => {
      if (event.value.id !== next.id) return
      live.value = state
      if (state?.sound) volume.value = { muted: state.sound.muted, volume: state.sound.volume }
      if (state && state.revision > event.value.revision) void refresh()
    })
  }
  async function start() {
    db = (await openStore()) as Repository
    const id =
      new URLSearchParams(location.search).get('event') ||
      localStorage.getItem('GalaDraw.selection')
    const saved = await db.load(id || sample.id)
    select(
      saved ??
        (!id || id === starlightId
          ? await openStarlight(db)
          : await openSample(db, id === showcase.id ? showcase : undefined)),
    )
  }
  async function refresh() {
    const editing = () => dirty.value || busy.value || document.querySelector('dialog[open]')
    if (editing()) return
    const old = event.value
    try {
      const saved = await db.load(old.id)
      if (saved && old === event.value && !editing() && saved.revision !== old.revision)
        event.value = saved
    } catch (error) {
      notify(message(error))
    }
  }
  async function save(changes: Partial<EventConfig>, files: Files = new Map()) {
    event.value = await db.save({ ...event.value, ...changes }, files)
    notify('已保存')
  }
  async function create(input: Stored, files: Files) {
    select(await db.save(input, files, true))
  }
  function launch() {
    checkReady(event.value)
    if (live.value) return
    const url = new URL('./?event=' + encodeURIComponent(event.value.id), location.href)
    const stage = window.open(url, '_blank', 'popup,width=1280,height=720')
    if (!stage) throw Error('请允许浏览器打开大屏窗口')
    stage.opener = null
    tab.value = 'desk'
  }
  function mix(next: Mix) {
    setMixer(event.value.id, next)
    volume.value = next
    port.mix(next)
  }
  return {
    event,
    live,
    tab,
    locked,
    busy,
    dirty,
    canLeave,
    counts,
    wins,
    volume,
    toast,
    showDept,
    notify,
    run,
    start,
    refresh,
    select,
    save,
    create,
    launch,
    mix,
    command: (key: 'next' | 'replay') => port.command(key),
    repository: () => db,
    asset: (key: string) => db.asset(event.value.id, key),
  }
})
