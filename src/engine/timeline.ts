import type { Cue, Phase, Scene } from './scene'

export class Timeline {
  private current: Phase = 'idle'
  private clock = 0
  private stop: number | null = null
  private turnAt: number | null = null
  private last: number | null = null
  private dirty = true
  private winPlayed = false
  paused = false
  slow = false

  constructor(
    private readonly changed: (phase: Phase) => void,
    private readonly cue: (key: Cue) => void,
  ) {}

  get phase() {
    return this.current
  }

  resetFrame() {
    this.last = null
    this.dirty = true
  }

  private enter(phase: Phase) {
    this.current = phase
    this.resetFrame()
    if (phase === 'idle' || phase === 'spin' || phase === 'end') this.cue(phase)
    if (phase === 'reveal') this.cue('stop')
    this.changed(phase)
  }

  welcome() {
    this.enter('idle')
  }
  spin() {
    // 待机过渡沿用当帧的时钟；换批才从零开始。
    if (this.current !== 'idle') this.clock = 0
    this.stop = null
    this.enter('spin')
  }
  reveal(replay = false) {
    if (replay) this.clock = 0
    this.stop = this.clock
    this.winPlayed = false
    this.enter('reveal')
  }
  turn() {
    this.turnAt = this.clock
    this.enter('turn')
  }
  restore(scene: Scene) {
    this.turnAt = null
    this.stop = 0
    this.clock = scene.duration
    this.enter('result')
  }
  end() {
    this.enter('end')
  }

  // now 来自 RAF，单位毫秒。时钟使用秒；提交和切后台的停顿不计入动画。
  tick(now: number, scene: Scene, measure: (elapsed: number) => void) {
    const previous = this.last
    const elapsed = previous === null ? 0 : now - previous
    const phase = this.current
    if (phase === 'end' || (!this.dirty && this.paused)) return false
    if (
      (phase === 'idle' || phase === 'result') &&
      previous !== null &&
      elapsed < 32 &&
      !this.dirty
    )
      return false
    this.dirty = false
    this.last = now
    if (phase === 'spin' && !this.paused) measure(elapsed)
    if (!this.paused)
      this.clock += Math.min(0.1, elapsed / 1000) * (this.slow && phase !== 'idle' ? 0.33 : 1)
    if (phase === 'idle') {
      scene.welcome(this.clock)
      return true
    }
    if (
      phase === 'reveal' &&
      !this.winPlayed &&
      scene.winAt !== undefined &&
      this.stop !== null &&
      this.clock - this.stop >= scene.winAt
    ) {
      this.winPlayed = true
      this.cue('win')
    }
    if (this.turnAt !== null && this.clock - this.turnAt >= scene.turnDuration) {
      this.turnAt = null
      scene.finishTurn?.()
      this.enter('result')
    }
    scene.render(this.clock, this.stop, this.turnAt === null ? null : this.clock - this.turnAt)
    if (phase === 'reveal' && this.stop !== null && this.clock - this.stop >= scene.duration)
      this.enter('result')
    return true
  }
}
