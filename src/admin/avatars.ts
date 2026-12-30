import type { Person } from '../core'
import type { Files } from './activity'
export function matchAvatars(roster: Person[], files: File[]) {
  const lookup = new Map<string, File>()
  for (const file of files) {
    for (const key of [file.name, file.name.replace(/\.[^.]+$/, '')]) {
      if (lookup.has(key) && lookup.get(key) !== file) throw Error('图片编号重复：' + key)
      lookup.set(key, file)
    }
  }
  const matches = new Map<File, string>()
  const assets: Files = new Map()
  const people = roster.map((p) => {
    const file = (p.photo && lookup.get(p.photo)) || lookup.get(p.id)
    if (!file) return p
    const avatar = matches.get(file) ?? crypto.randomUUID()
    matches.set(file, avatar)
    assets.set(avatar, file)
    return { ...p, avatar }
  })
  if (!matches.size) throw Error('未匹配到头像，请用员工编号或名单中的头像文件名命名')
  return { people, assets, matched: [...matches.keys()], missed: files.length - matches.size }
}
