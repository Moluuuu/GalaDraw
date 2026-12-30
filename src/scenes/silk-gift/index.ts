import type { SceneDefinition } from '../../engine/scene'
import { createRenderer } from './gpu.js'
import { createCanvasRenderer } from './canvas.js'
import { createScene, createPreview } from './draw.js'
import { theatre } from './assets.js'

export const silkGift: SceneDefinition = {
  backdrop: theatre,
  spinTitle: '飞签滚动',
  webgl2: (canvas, { asset, event }) => createScene(createRenderer(canvas), asset, event),
  canvas2d: (canvas, { asset, event }) => createScene(createCanvasRenderer(canvas), asset, event),
  preview(canvas) {
    canvas.width = 810
    canvas.height = 660
    return createPreview(canvas, createCanvasRenderer(canvas)).then((preview) => ({
      ...preview,
      dragUnit: { x: 2.664, y: 1.7748 },
    }))
  },
}
