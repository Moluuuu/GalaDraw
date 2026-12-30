import type { Files } from './activity'
export const imageType = 'image/png,image/jpeg,image/webp'
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export async function imageFile(file: File) {
  if (!file.size || !imageType.split(',').includes(file.type))
    throw Error('请选择 PNG、JPG 或 WebP 图片')
  const bitmap = await createImageBitmap(file)
  bitmap.close()
  return file
}
export async function setImage(
  data: FormData,
  key: string,
  old: string | null | undefined,
  files: Files,
) {
  const file = data.get(key)
  if (!(file instanceof File) || !file.size) return data.has('clear') ? null : old
  const id = crypto.randomUUID()
  files.set(id, await imageFile(file))
  return id
}
