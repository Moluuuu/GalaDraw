import { qualityKey } from '../engine/quality.ts'
import { createSurface } from '../engine/surface.ts'
import { Timeline } from '../engine/timeline.ts'
import { checkReady, eligible, screen } from '../core/index.ts'

export function fail(error) {
  console.error(error)
  document.querySelector('#curtain').hidden = true
  document.querySelector('canvas').dataset.phase = 'error'
  const label = document.querySelector('output')
  label.textContent = error.message || '活动读取失败，请刷新'
  label.hidden = false
}

// 只有提交成功才能把新结果交给场景。场景没有写库、抽取或读取完整活动的入口。
export async function mountStage({
  definition,
  event,
  asset,
  commit,
  stagePort,
  player,
  setMixer,
  quality = () => 'auto',
  onChange,
}) {
  checkReady(event)
  document.title = event.title + ' · GalaDraw'
  const { title, headline, logo } = event
  const surface = createSurface(
    document.querySelector('canvas'),
    definition,
    { asset, event: { title, headline, logo } },
    quality,
  )
  let scene = await surface.open(new URLSearchParams(location.search).get('render') === '2d')
  let busy = false
  const timeline = new Timeline(phase, (key) => sound?.cue(key))
  function resize() {
    surface.resize()
    timeline.resetFrame()
  }
  window.addEventListener('resize', resize)
  window.addEventListener('storage', (e) => {
    if (e.key === qualityKey) resize()
  })

  let view = screen(event)
  // 重播沿用该批开奖前的人员池，已中奖人员不会再出现在后续批次。
  let pool = eligible(
    view.phase === 'spin' ? event : { ...event, history: event.history.slice(0, -1) },
  )
  const curtain = document.querySelector('#curtain')
  if (definition.backdrop)
    curtain.style.setProperty('--stage-backdrop', 'url("' + definition.backdrop.href + '")')
  let publish = () => {}
  const sound = await player?.(event, asset, () => publish())
  window.addEventListener(
    'pagehide',
    () => {
      sound?.close()
      scene.dispose?.()
    },
    { once: true },
  )
  function state() {
    const phase = surface.canvas.dataset.phase
    return {
      phase,
      revision: event.revision,
      busy: busy || phase === 'error',
      paused: timeline.paused,
      sound: sound?.info(),
    }
  }
  function phase(value) {
    surface.resetBudget()
    const canvas = surface.canvas
    canvas.dataset.phase = value
    const messages = {
      idle: '开始抽奖',
      spin: definition.spinTitle ? definition.spinTitle + '，按空格或点击喊停' : '按空格或点击喊停',
      reveal: '好运揭晓',
      turn: '正在翻页',
      end: '开奖结束',
    }
    const message =
      value === 'result'
        ? '第' +
          (view.page + 1) +
          '页，共' +
          view.pages +
          '页，' +
          view.cards.map((c) => c.person.name + '获得' + c.prize.name).join('，')
        : messages[value]
    canvas.setAttribute('aria-label', message)
    curtain.hidden = value !== 'idle' && value !== 'end'
    if (!curtain.hidden) {
      const end = value === 'end'
      const title = end ? '恭喜获奖同事' : event.headline || event.title
      const heading = curtain.querySelector('strong')
      heading.style.fontSize = Math.min(7, 75 / Array.from(title).length) + 'cqw'
      heading.textContent = title
      curtain.querySelector('span').textContent = end
        ? '共送出 ' + event.prizes.reduce((n, p) => n + p.quantity, 0) + ' 份好礼'
        : event.people.length + ' 人参与　·　' + event.prizes.length + ' 种好礼'
      curtain.querySelector('em').hidden = end
    }
    publish()
    onChange?.(value, event, view)
  }
  function resume() {
    if (timeline.paused) {
      timeline.paused = false
      sound?.pause(false)
    }
  }
  function command(key, value) {
    if (key === 'mix') {
      sound?.mix(value)
      return
    }
    if (busy || surface.lost) return
    if (key === 'next') return action()
    if (key === 'replay' && timeline.phase === 'result') {
      resume()
      timeline.reveal(true)
    }
  }

  await scene.prepare(view, pool)
  document.querySelector('output').hidden = true
  if (stagePort) publish = stagePort(event.id, state, command)
  if (view.phase === 'result') timeline.restore(scene)
  else if (event.history.length) timeline.spin()
  else timeline.welcome()

  function abort(error) {
    busy = true
    fail(error)
    publish()
  }

  let inputAfter = 0
  async function action() {
    const current = timeline.phase
    if (
      busy ||
      surface.lost ||
      current === 'reveal' ||
      current === 'turn' ||
      current === 'end' ||
      performance.now() < inputAfter
    )
      return
    inputAfter = performance.now() + 320
    resume()
    if (current === 'idle') {
      timeline.spin()
      return
    }
    if (view.complete) {
      timeline.end()
      return
    }
    busy = true
    publish()
    const draw = view.phase === 'spin'
    try {
      event = await commit(event, draw ? 'draw' : 'advance')
      view = screen(event)
      if (view.phase === 'spin') pool = eligible(event)
      await scene.prepare(view, pool)
      busy = false
      if (draw) timeline.reveal()
      else if (view.phase === 'result') timeline.turn()
      else {
        inputAfter = performance.now() + 320
        timeline.spin()
      }
    } catch (error) {
      abort(error)
    }
  }
  document.addEventListener('click', (e) => {
    if (e.target === surface.canvas) {
      sound?.enable()
      action()
    }
  })
  window.addEventListener('keydown', (e) => {
    if (
      e.defaultPrevented ||
      document.querySelector('dialog[open]') ||
      e.repeat ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      busy
    )
      return
    if (sound && e.code === 'KeyM') {
      const { muted, volume, blocked } = sound.info()
      const value = { muted: blocked ? false : !muted, volume }
      setMixer(event.id, value)
      sound.mix(value)
      return
    }
    sound?.enable()
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault()
      action()
    }
    if (e.code === 'KeyR') command('replay')
    if (e.code === 'KeyP') {
      timeline.paused = !timeline.paused
      sound?.pause(timeline.paused)
      publish()
    }
    if (e.code === 'KeyS') timeline.slow = !timeline.slow
    if (e.code === 'KeyF') {
      if (document.fullscreenElement) document.exitFullscreen()
      else document.documentElement.requestFullscreen()
    }
  })
  let timer
  function cursor() {
    surface.canvas.classList.remove('quiet')
    clearTimeout(timer)
    timer = setTimeout(() => surface.canvas.classList.add('quiet'), 1600)
  }
  cursor()
  window.addEventListener('pointermove', cursor)
  document.addEventListener('visibilitychange', () => {
    timeline.resetFrame()
    surface.resetBudget()
  })
  async function recover() {
    busy = true
    publish()
    try {
      scene.dispose?.()
      scene = await surface.fallback()
      await scene.prepare(view, pool)
      timeline.resetFrame()
      busy = false
      if (view.phase === 'result' && timeline.phase !== 'end') timeline.restore(scene)
      else publish()
    } catch (error) {
      abort(error)
    }
  }
  function frame(now) {
    if (surface.canvas.dataset.phase === 'error') return
    if (!busy) {
      if (surface.lost) recover()
      else {
        try {
          if (timeline.tick(now, scene, surface.sample)) publish.preview?.(surface.canvas, now)
        } catch (error) {
          abort(error)
          return
        }
      }
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  return command
}
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload()
})
