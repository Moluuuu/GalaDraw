import type { DrawEvent, Person, Prize, Screen, Tracks } from '../core/model'

export type Phase = 'idle' | 'spin' | 'reveal' | 'turn' | 'result' | 'end'
export type Cue = keyof Tracks
export interface Scene {
  /** 秒。可在 prepare 后随当前页面变化。 */
  readonly duration: number
  readonly turnDuration: number
  readonly winAt?: number
  prepare(view: Readonly<Screen>, pool: readonly Person[]): Promise<void> | void
  welcome(clock: number): void
  render(clock: number, stop: number | null, turn: number | null): void
  finishTurn?(): void
  dispose?(): void
}

export interface SceneContext {
  asset(key: string): Promise<Blob | undefined>
  event: Readonly<Pick<DrawEvent, 'title' | 'headline' | 'logo'>>
}

type CreateScene = (canvas: HTMLCanvasElement, context: SceneContext) => Scene | Promise<Scene>
export interface SceneDefinition {
  readonly backdrop?: URL
  readonly spinTitle?: string
  webgl2?: CreateScene
  canvas2d: CreateScene
  preview?(canvas: HTMLCanvasElement): Promise<{
    readonly dragUnit?: { x: number; y: number }
    setImage(image: ImageBitmap | null): void
    paint(placement: Pick<Prize, 'scale' | 'x' | 'y'>): void
  }>
}
