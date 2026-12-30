export const qualityKey = 'GalaDraw.quality'
const limits = { auto: [1920, 1280], smooth: [1280, 960], hd: [3840, 1920] }

export type Quality = keyof typeof limits
export function quality(value: string | null = localStorage.getItem(qualityKey)): Quality {
  return value === 'smooth' || value === 'hd' ? value : 'auto'
}

export function renderWidth(
  mode: Quality,
  canvas2d: boolean,
  physicalWidth: number,
  ceiling = Infinity,
) {
  return Math.max(1, Math.min(Math.round(physicalWidth), limits[mode][canvas2d ? 1 : 0], ceiling))
}

// 只按连续滚动的帧耗时调整。切后台或加载纹理的单次停顿不参与判断。
export function budget() {
  let ms = 0,
    frames = 0
  return (dt: number, width: number) => {
    if (dt <= 0 || dt > 120) {
      ms = frames = 0
      return width
    }
    ms += dt
    frames++
    if (ms < 1100) return width
    const slow = ms / frames > 22
    ms = frames = 0
    return slow && width > 960 ? Math.max(960, Math.round(width * 0.82)) : width
  }
}
