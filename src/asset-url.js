// 显式引用让 Vite 只收集这四张已核对的示例图，保留站点子路径。
const urls = {
  'theatre.png': new URL('../assets/theatre.png', import.meta.url),
  'gift.webp': new URL('../assets/gift.webp', import.meta.url),
  'camera.png': new URL('../assets/camera.png', import.meta.url),
  'portrait.png': new URL('../assets/portrait.png', import.meta.url),
}

export function assetUrl(name) {
  if (!Object.hasOwn(urls, name)) throw Error('未知示例素材 ' + name)
  return urls[name]
}
