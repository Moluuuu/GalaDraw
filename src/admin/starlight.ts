import { showcase } from '../shared/sample.js'
import { assetUrl } from '../shared/asset-url.js'
import type { Repository } from './activity'

export const starlightId = 'starlight-01'
const frames = [
  [38, 0, 520, 595],
  [831, 12, 264, 583],
  [8, 786, 611, 382],
  [665, 674, 577, 544],
]
async function read(url: URL) {
  const res = await fetch(url)
  if (!res.ok) throw Error('示例图片加载失败')
  return res.blob()
}
async function extract(bitmap: ImageBitmap, [x, y, w, h]: number[]) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.drawImage(bitmap, x, y, w, h, 0, 0, w, h)
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((file) => (file ? resolve(file) : reject(Error('示例图片生成失败')))),
  )
}
export async function openStarlight(db: Repository) {
  const atlas = await createImageBitmap(
    await read(new URL('../../assets/prizes.png', import.meta.url)),
  )
  const images = new Map<string, Blob>()
  try {
    for (const [i, rect] of frames.entries())
      images.set(showcase.prizes[i].id + '.png', await extract(atlas, rect))
  } finally {
    atlas.close()
  }
  images.set('camera.png', await read(assetUrl('camera.png')))
  const names = '周 林 陈 许 沈 赵 白 孙 江 李 徐 杨 谢 宋 唐 王'.split(' ')
  const given =
    '宁 晓 雨晴 晨 一帆 远 薇 悦 月 云舒 皓 帆 婉秋 安 雅 明 一诺 乐 萱 向阳 嘉 子文 青'.split(' ')
  return db.initialize(
    {
      id: starlightId,
      title: '星光年会',
      people: given.flatMap((suffix, i) =>
        names.map((prefix, j) => ({ id: 'S' + (1 + i * names.length + j), name: prefix + suffix })),
      ),
      prizes: showcase.prizes.map((p) => ({
        ...p,
        image: p.id + '.png',
        ...(p.group ? { groupName: '开门红' } : {}),
      })),
    },
    images,
  )
}
