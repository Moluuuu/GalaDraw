import { describe, expect, it, vi } from 'vitest'
import { Timeline } from '../../src/engine/timeline'
import type { Scene, Cue } from '../../src/engine/scene'

function setup() {
  const cues: Cue[] = []
  const timeline = new Timeline(
    () => {},
    (cue) => cues.push(cue),
  )
  const scene = {
    duration: 0.15,
    turnDuration: 0.08,
    winAt: 0.05,
    prepare: vi.fn(),
    welcome: vi.fn(),
    render: vi.fn(),
    finishTurn: vi.fn(),
  } satisfies Scene
  const tick = (...times: number[]) => times.forEach((ms) => timeline.tick(ms, scene, () => {}))
  return { timeline, scene, cues, tick }
}

describe('场景时钟', () => {
  it('按当前场景的提示点播放一次中奖音，重播从零开始', () => {
    const { timeline, cues, tick } = setup()
    timeline.spin()
    tick(0, 80)
    timeline.reveal()
    tick(1000, 1040)
    expect(cues).toEqual(['spin', 'stop'])
    tick(1060, 1100, 1160)
    expect(timeline.phase).toBe('result')
    timeline.reveal(true)
    tick(2000, 2060, 2160)
    expect(cues).toEqual(['spin', 'stop', 'win', 'stop', 'win'])
  })

  it('恢复到场景定格帧，翻页只清理一次，过程中保持静音', () => {
    const { timeline, scene, cues, tick } = setup()
    timeline.restore(scene)
    tick(0)
    expect(scene.render).toHaveBeenLastCalledWith(scene.duration, 0, null)
    timeline.turn()
    tick(120, 160)
    expect(scene.finishTurn).not.toHaveBeenCalled()
    tick(210, 260)
    expect(scene.finishTurn).toHaveBeenCalledTimes(1)
    expect(timeline.phase).toBe('result')
    expect(cues).toEqual([])
  })

  it('暂停和切回前台保留画面，慢放只改变动画时间', () => {
    const { timeline, scene, tick } = setup()
    timeline.spin()
    tick(0)
    timeline.paused = true
    tick(300)
    expect(scene.render).toHaveBeenCalledTimes(1)
    timeline.resetFrame()
    timeline.paused = false
    timeline.slow = true
    tick(2000, 2100)
    expect(scene.render).toHaveBeenLastCalledWith(0.033, null, null)
  })
})
