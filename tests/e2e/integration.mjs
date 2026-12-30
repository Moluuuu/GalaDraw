// 先构建 app 和 demo，运行 pnpm test:integration [chrome|msedge] [--perf]。
// 用临时回环端口和隔离浏览器验证旧存档、Pages 子路径及可选的双屏帧间隔。失败返回非零状态。
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import { serve } from '../../scripts/serve.mjs'

const args = process.argv.slice(2)
const channel = args.find((arg) => !arg.startsWith('--')) ?? 'chrome'
assert.ok(['chrome', 'msedge'].includes(channel))
async function download(page, selector) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.click(selector)])
  assert.equal(await file.failure(), null)
  return readFile(await file.path())
}
async function run(browser, target, verify) {
  const server = serve(target, 0)
  let context
  try {
    await once(server, 'listening')
    const url =
      'http://127.0.0.1:' + server.address().port + (target === 'demo' ? '/GalaDraw/' : '/')
    assert.equal((await fetch(url)).status, 200, '请先构建 ' + target)
    context = await browser.newContext({ viewport: { width: 1366, height: 768 } })
    context.setDefaultNavigationTimeout(45000)
    context.setDefaultTimeout(20000)
    const failures = []
    context.on('weberror', (e) => failures.push(e.error().message))
    context.on('request', (req) => {
      if (/^https?:/.test(req.url()) && !req.url().startsWith(url)) failures.push(req.url())
    })
    await verify(await context.newPage(), url)
    assert.deepEqual(failures, [])
  } finally {
    await context?.close()
    server.close()
  }
}

// 用 0.1.0 字段独立构造数据，避免新版序列化器同时改变输入和期望值。
async function upgrade(page, url) {
  const people = Array.from({ length: 21 }, (_, i) => ({
    id: String(i + 1).padStart(3, '0'),
    name: '同名',
  }))
  const prizeIds = Array(10).fill('bag').concat(Array(7).fill('cup'))
  const event = {
    id: 'legacy',
    title: '旧活动',
    people,
    allowRepeat: false,
    headline: '',
    logo: null,
    tracks: {},
    prizes: [
      { id: 'bag', name: '背包', quantity: 10, batchSize: 1, group: 'a' },
      { id: 'cup', name: '杯子', quantity: 7, batchSize: 1, group: 'a' },
      { id: 'camera', name: '相机', quantity: 1, batchSize: 1 },
    ],
    history: [
      {
        prizeId: 'bag',
        prizeIds,
        winnerIds: people.slice(0, 17).map((p) => p.id),
        drawnAt: 1710000000000,
      },
    ],
    showing: 16,
    revision: 2,
  }
  // 同源 IDB 打开请求按顺序处理，旧版本的建库事务先于应用入口。
  await page.addInitScript((record) => {
    if (location.pathname !== '/admin.html') return
    const req = indexedDB.open('GalaDraw', 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore('assets')
      req.result.createObjectStore('events', { keyPath: 'id' }).add(record)
    }
    req.onsuccess = () => req.result.close()
    req.onerror = () => {
      throw req.error
    }
  }, event)
  const tab = (key) => page.click('nav [data-do=' + key + ']')
  async function check() {
    await tab('prizes')
    await expect(page.locator('.stock-row')).toHaveCount(3)
    await expect(page.locator('.prize-editor')).toHaveCount(0)
    await tab('plan')
    await expect(page.locator('.ticket')).toHaveCount(2)
    await expect(page.locator('[data-do=merge]')).toHaveCount(0)
    await tab('desk')
    await expect(page.locator('#detail')).toContainText('第 2 / 2 页')
    await tab('wins')
    const csv = await download(page, '[data-do=csv]')
    const lines = csv.toString().trim().split(/\r?\n/).slice(1)
    assert.equal(lines.length, 17)
    lines.forEach((line, i) =>
      assert.ok(
        line.startsWith('"' + people[i].id + '","同名","","' + (i < 10 ? '背包' : '杯子') + '",'),
      ),
    )
    await tab('home')
    const saved = await download(page, '[data-do=backup]')
    const manifest = JSON.parse(saved.subarray(4, 4 + saved.readUInt32BE(0)).toString())
    assert.equal(manifest.format, 'GalaDraw/1')
    assert.equal(manifest.event.showing, 16)
    assert.deepEqual(manifest.event.history, event.history)
    return manifest.event
  }
  await page.goto(url + 'admin.html?event=legacy', { waitUntil: 'commit' })
  assert.equal((await check()).revision, 2)
  const json = Buffer.from(JSON.stringify({ format: 'GalaDraw/1', event, assets: [] }))
  const prefix = Buffer.alloc(4)
  prefix.writeUInt32BE(json.length)
  const [picker] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.click('[data-do=restore]'),
  ])
  await picker.setFiles({
    name: 'legacy.gala',
    mimeType: 'application/octet-stream',
    buffer: Buffer.concat([prefix, json]),
  })
  await page.click('#editor [type=submit]')
  await expect(page.locator('#modal')).toHaveCount(0)
  assert.notEqual((await check()).id, event.id)
  console.log('旧库直开和旧备份恢复通过，17 人逐项对应，页偏移为 16')
}

async function demo(page, url) {
  for (const key of ['admin.html', 'participants.xlsx'])
    assert.equal((await fetch(url + key)).status, 404)
  const phase = (state) => page.waitForSelector('canvas[data-phase=' + state + ']')
  async function advance(state) {
    await page.click('#advance')
    await phase(state)
    if (state === 'spin') await page.waitForTimeout(400)
  }
  await page.goto(url + '?event=legacy')
  await phase('idle')
  await expect(page.locator('nav a[aria-current]')).toContainText('单人大奖')
  const bounds = await page.locator('canvas').boundingBox()
  assert.ok(bounds.width >= 1364 && bounds.height >= 767, '舞台没有铺满 16:9 窗口')
  for (const n of [1, 7, 27]) {
    await advance('spin')
    await advance('result')
    await expect(page.locator('#total')).toHaveText(String(n))
    if (n === 1) await expect(page.locator('canvas')).toHaveAttribute('aria-label', /微单相机/)
    if (n === 27) {
      await expect(page.locator('#status')).toContainText('第 1 / 2 页')
      await page.click('#advance')
      await expect(page.locator('#status')).toContainText('第 2 / 2 页')
      await phase('result')
    }
  }
  await page.click('#list')
  await expect(page.locator('#winners li')).toHaveCount(27)
  const lines = (await download(page, '#csv')).toString().trim().split(/\r?\n/).slice(1)
  assert.equal(new Set(lines.map((line) => line.split(',')[0])).size, 27)
  for (const [name, count] of Object.entries({
    旅行背包: 2,
    真空保温杯: 3,
    蓝牙音箱: 1,
    新年礼盒: 20,
    微单相机: 1,
  })) {
    assert.equal(lines.filter((line) => line.includes(name)).length, count)
  }
  await expect(page.locator('#png')).toBeEnabled({ timeout: 20000 })
  await expect(page.locator('#error')).toBeEmpty()
  const png = await download(page, '#png')
  assert.equal(png.toString('ascii', 1, 4), 'PNG')
  await page.click('#close')
  await advance('end')
  await page.reload()
  await phase('idle')
  await expect(page.locator('#total')).toHaveText('0')
  await page.setViewportSize({ width: 375, height: 810 })
  await page.goto(url + '?scene=merge')
  await phase('idle')
  await expect(page.locator('#status')).toContainText('6 位')
  await page.goto(url + '?scene=pages')
  await phase('idle')
  await expect(page.locator('#status')).toContainText('20 位')
  // 浏览器拒绝全屏时，仍应能在窗口内完成抽奖。
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = async () => { throw new TypeError('拒绝全屏') }
  })
  await page.goto(url + '?scene=solo&render=2d')
  await phase('idle')
  await expect(page.locator('canvas')).toHaveAttribute('data-renderer', '2d')
  await advance('spin')
  await advance('result')
  await expect(page.locator('#total')).toHaveText('1')
  assert.deepEqual(await page.evaluate(() => indexedDB.databases()), [])
  console.log('Pages 子目录、1 + 6 + 20 人、翻页、CSV、PNG、窄屏 2D 和无存档通过')
}

async function performanceCheck(page, url) {
  await page.goto(url + 'admin.html?event=starlight-01')
  const click = (key) => page.click('[data-do=' + key + ']')
  const [stage] = await Promise.all([page.waitForEvent('popup'), click('launch')])
  await stage.waitForSelector('canvas[data-phase=idle]')
  await click('advance')
  await stage.waitForSelector('canvas[data-phase=spin]')
  await stage.setViewportSize({ width: 1920, height: 1080 })
  const samples = []
  for (const preview of [false, true]) {
    await click(preview ? 'desk' : 'home')
    if (preview) await page.waitForSelector('.feed img')
    await stage.waitForTimeout(750)
    const sample = await stage.evaluate(
      () =>
        new Promise((resolve) => {
          const canvas = document.querySelector('canvas')
          let start, prev
          const spans = []
          function frame(t) {
            start ??= t
            if (prev) spans.push(t - prev)
            prev = t
            if (t - start < 3600) return requestAnimationFrame(frame)
            spans.sort((a, b) => a - b)
            resolve({
              renderer: canvas.dataset.renderer,
              width: canvas.width,
              count: spans.length,
              p95: Math.round(spans[Math.floor(spans.length * 0.95)] * 10) / 10,
            })
          }
          requestAnimationFrame(frame)
        }),
    )
    console.log(preview ? '开启预览' : '关闭预览', sample)
    samples.push(sample)
  }
  const [off, on] = samples
  assert.equal(on.renderer, off.renderer)
  assert.ok(on.width >= off.width, '预览期间发生分辨率下降')
  // 容许一帧左右的调度波动，严重退化时才阻断。
  assert.ok(on.p95 <= Math.max(34, off.p95 * 1.5), '预览期间帧间隔明显增长')
}

const browser = await chromium.launch({ channel, headless: true })
try {
  await run(browser, 'app', upgrade)
  await run(browser, 'demo', demo)
  if (args.includes('--perf')) await run(browser, 'app', performanceCheck)
} finally {
  await browser.close()
}
