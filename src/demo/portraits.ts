// 静态体验专用。按虚构人员编号组合动物、服饰和底色，舞台与海报复用同一张 PNG。
const cast = [
  ['cat', '#ffb24b', '#ffe3b0'],
  ['panda', '#fff8e4', '#493745'],
  ['rabbit', '#fff9eb', '#ffa6a1'],
  ['tiger', '#ffad3c', '#73382b'],
  ['koala', '#a6bfce', '#ffcfb4'],
  ['fox', '#f27743', '#76352f'],
  ['bear', '#c77d51', '#7c4238'],
  ['penguin', '#355371', '#fff6d6'],
  ['shiba', '#e29a50', '#fff4cf'],
  ['mouse', '#cab3db', '#ff9caa'],
]
const colors = [
  ['#72cbbf', '#e8493a'],
  ['#ffb174', '#187983'],
  ['#83b9ed', '#e84258'],
  ['#ffc951', '#356392'],
  ['#f39a87', '#216859'],
  ['#79b3c8', '#b8263d'],
  ['#f5afb7', '#663e91'],
  ['#bfc6f3', '#db4c31'],
  ['#a7ce88', '#34527b'],
  ['#77c9cd', '#ad324d'],
]

export function portrait(index: number): Promise<Blob> {
  const [kind, fur, detail] = cast[index % cast.length]
  const outfit = Math.floor(index / cast.length)
  const [back, accent] = colors[(index * 3 + outfit) % colors.length]
  const paper = '#fff5d7'
  const ink = '#39252c'
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')!
  c.scale(2, 2)
  c.lineJoin = c.lineCap = 'round'
  function path(d: string, color: string, border = 0) {
    const p = new Path2D(d)
    if (color) {
      c.fillStyle = color
      c.fill(p)
    }
    if (border) {
      c.strokeStyle = ink
      c.lineWidth = border
      c.stroke(p)
    }
  }
  function oval(x: number, y: number, rx: number, ry: number, color: string, angle = 0) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  function mirror(draw: () => void) {
    c.save()
    draw()
    c.scale(-1, 1)
    draw()
    c.restore()
  }

  c.fillStyle = back
  c.fillRect(0, 0, 256, 256)
  c.translate(128, 132)
  oval(0, 18, 110, 110, '#ffffff30')
  for (const [x, y, scale] of [
    [-101, -75, 1],
    [98, -92, 0.68],
    [109, 63, 0.9],
    [-88, 78, 0.55],
  ]) {
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    path('M0 -14Q2 -2 11 0Q2 2 0 14Q-2 2 -11 0Q-2 -2 0 -14', paper)
    c.restore()
  }

  // 胸前的领巾、蝴蝶结与条纹衫。
  oval(0, 135, 86, 90, accent)
  for (const y of [102, 119]) oval(0, y, 77, 4, paper)
  c.rotate(((index % 3) - 1) * 0.11)
  mirror(() => {
    if (kind === 'rabbit') {
      oval(36, -68, 23, 54, fur, 0.23)
      oval(36, -68, 11, 43, detail, 0.23)
    } else if (['cat', 'fox', 'shiba'].includes(kind)) {
      path('M18 -48Q68 -104 76 -87Q84 -70 75 -9Z', fur, 4)
      path('M38 -44L68 -75L68 -24Z', kind === 'fox' ? detail : '#ff9885')
    } else if (kind !== 'penguin') {
      const r = kind === 'koala' || kind === 'mouse' ? 39 : 28
      oval(65, -46, r + 2, r + 2, ink)
      oval(65, -46, r, r, kind === 'panda' ? ink : fur)
      oval(65, -46, r * 0.64, r * 0.64, detail)
    }
  })
  path('M0 -70 C57 -70 82 -41 89 4 Q108 74 0 74 Q-108 74 -89 4 C-82 -41 -57 -70 0 -70', fur, 4)
  if (kind === 'penguin') {
    mirror(() => oval(28, 11, 46, 54, paper, -0.14))
  } else if (['shiba', 'fox', 'tiger'].includes(kind)) {
    path('M-89 14Q-53 8 -25 29Q0 4 25 29Q53 8 89 14Q94 72 0 72Q-94 72 -89 14', paper)
  } else if (kind === 'bear' || kind === 'cat') oval(0, 30, 34, 26, paper)
  if (kind === 'cat' || kind === 'tiger') {
    for (const x of [-22, 0, 22])
      oval(x, -51, 6, x === 0 ? 17 : 12, kind === 'cat' ? '#d87531' : detail)
    mirror(() => path('M86 -4L67 0L87 6M89 14L71 19L88 24', kind === 'cat' ? '#d87531' : detail))
  }
  mirror(() => {
    if (kind === 'panda') oval(38, 4, 23, 28, detail, -0.5)
    if (kind === 'shiba' || kind === 'fox') oval(35, -17, 10, 5, paper, 0.23)
    oval(58, 26, 13, 7, '#ff807caa')
    const x = 36
    if (outfit === 1 && kind !== 'panda') path('M27 7Q36 -5 45 7', '', 5)
    else {
      oval(x, 5, 7, 10, ink)
      oval(x - 2, 1, 2.7, 3, 'white')
    }
    if (outfit === 2) {
      oval(x, 5, 27, 27, ink)
      oval(x, 5, 23, 23, '#674337')
      path('M17 2L31 -13L36 -13L21 4M22 8L40 -11L43 -9L25 10', '#ffebc877')
      path('M62 0L83 -7', '', 5)
    }
    if (kind === 'cat' || kind === 'mouse') path('M64 20L98 14M66 28L96 33', '', 3)
  })
  if (outfit === 2) path('M-10 1Q0 -5 10 1', '', 5)
  if (kind === 'penguin') path('M-14 21Q0 7 14 21L0 33Z', '#ffae2f', 3)
  else {
    path('M-16 33Q-9 42 0 30Q9 42 16 33', '', 3.5)
    oval(0, kind === 'koala' ? 12 : 20, kind === 'koala' ? 14 : 9, kind === 'koala' ? 19 : 6, ink)
    oval(-3, kind === 'koala' ? 4 : 18, 3, 1.5, '#fff1da')
  }
  if (outfit === 0) {
    c.save()
    c.translate(-24, -68)
    c.rotate(-0.21)
    path('M-50 3C-68 -20 -16 -35 13 -28Q60 -21 48 3Z', accent, 4)
    path('M-45 3H46V11H-45Z', accent, 4)
    path('M0 -29L4 -37', '', 6)
    oval(-28, -9, 8, 8, '#ffda59')
    c.restore()
  }
  mirror(() => path('M0 78Q-57 49 -42 99Q-37 105 0 83', outfit === 1 ? ink : paper, 3))
  oval(0, 80, 11, 10, ink)
  oval(0, 80, 8, 7, '#ffd45c')
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(Error('示例头像生成失败'))
    }, 'image/png'),
  )
}
