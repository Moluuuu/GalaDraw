import { budget, renderWidth, type Quality } from './quality'
import type { SceneDefinition, SceneContext, Scene } from './scene'

/** 每次挂载独立持有画布和帧耗时采样器。渲染器的实现由场景提供。 */
export function createSurface(
  initial: HTMLCanvasElement,
  definition: SceneDefinition,
  context: SceneContext,
  quality: () => Quality,
) {
  let canvas = initial
  let lost = false
  let mode = quality()
  let ceiling = Infinity
  let measure = budget()

  function size() {
    const w = renderWidth(
      mode,
      canvas.dataset.renderer === '2d',
      canvas.clientWidth * devicePixelRatio,
      ceiling,
    )
    const h = Math.round((w * 9) / 16)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    canvas.dataset.quality = mode
  }
  function resetBudget() {
    measure = budget()
  }
  function resize() {
    mode = quality()
    ceiling = Infinity
    resetBudget()
    size()
  }
  function sample(elapsed: number) {
    if (mode !== 'auto') return
    const target = measure(elapsed, canvas.width)
    if (target < canvas.width) {
      ceiling = target
      size()
    }
  }

  function fallback() {
    // WebGL 上下文不能原地切为 2D。复制属性并沿用现有文档和已解锁的播放器。
    const next = canvas.cloneNode(false) as HTMLCanvasElement
    canvas.replaceWith(next)
    canvas = next
    lost = false
    canvas.dataset.renderer = '2d'
    resize()
    return definition.canvas2d(canvas, context)
  }
  async function open(force2d: boolean): Promise<Scene> {
    if (!force2d && definition.webgl2) {
      canvas.dataset.renderer = 'webgl2'
      size()
      try {
        const instance = definition.webgl2(canvas, context)
        const target = canvas
        target.addEventListener(
          'webglcontextlost',
          (event) => {
            if (target !== canvas) return
            event.preventDefault()
            lost = true
          },
          { once: true },
        )
        return await instance
      } catch (error) {
        console.warn('WebGL 2 初始化失败，切换 Canvas 2D', error)
      }
    }
    return fallback()
  }

  return {
    get canvas() {
      return canvas
    },
    get lost() {
      return lost
    },
    open,
    resize,
    sample,
    resetBudget,
    fallback,
  }
}
