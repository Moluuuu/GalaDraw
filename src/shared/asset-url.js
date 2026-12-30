// 显式引用让 Vite 只收集已核对的示例奖品和头像，保留站点子路径。
const urls = {
  'camera.png': new URL('../../assets/camera.png', import.meta.url),
  'portrait.png': new URL('../../assets/portrait.png', import.meta.url),
}

export function assetUrl(name) {
  if (!Object.hasOwn(urls, name)) throw Error('未知示例素材 ' + name)
  return urls[name]
}
