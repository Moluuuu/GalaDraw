// pnpm build 后运行 pnpm test:admin [chrome|msedge]。仅使用临时回环端口和隔离的浏览器上下文。
// 按步骤打印结果。缺少产物或行为断言失败时以非零状态退出。
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import { serve } from '../../scripts/serve.mjs'

const channel = process.argv[2] ?? 'chrome'
assert.ok(['chrome', 'msedge'].includes(channel))
const server = serve('app', 0)
await once(server, 'listening')
const url = 'http://127.0.0.1:' + server.address().port + '/'
let browser
async function download(page, selector) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.click(selector)])
  assert.equal(await file.failure(), null)
  return readFile(await file.path())
}

async function verify(page) {
  const tab = (key) => page.click('nav [data-do="' + key + '"]')
  const click = (key) => page.click('[data-do="' + key + '"]')
  const field = (name) => page.locator(':is(#editor,.prize-editor) [name="' + name + '"]')
  const submit = async () => {
    await page.click('#editor [type=submit]')
    await expect(page.locator('#modal')).toHaveCount(0)
  }
  const choose = async (key, files) => {
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), click(key)])
    await picker.setFiles(files)
  }
  const id = () => new URL(page.url()).searchParams.get('event')
  await page.goto(url + 'admin.html', { waitUntil: 'commit', timeout: 45000 })
  await page.waitForSelector('.poster')
  await tab('prizes')
  const assertGutters = async () => {
    const sides = await page.locator('form.prize-editor').evaluate((el) => {
      const style = getComputedStyle(el)
      return ['paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom'].map((key) =>
        parseFloat(style[key]),
      )
    })
    assert.ok(Math.min(...sides) >= 14, '奖品编辑器的留白不足 ' + sides.join(','))
  }
  await assertGutters()
  const preview = page.locator('canvas.preview')
  await expect(page.locator('.stock-row')).toHaveCount(5)
  await page.fill('.filter input', '相机')
  await expect(page.locator('.stock-row')).toHaveCount(1)
  await page.click('.modes button:last-child')
  await expect(page.locator('.tiles img')).toBeVisible()
  await page.waitForFunction(
    () =>
      document.querySelector('canvas.preview').getContext('2d').getImageData(10, 50, 1, 1).data[0] >
      0,
  )
  const rect = await preview.boundingBox()
  await page.mouse.move(rect.x + 70, rect.y + 100)
  await page.mouse.down()
  await page.mouse.move(rect.x + 120, rect.y + 110)
  await page.mouse.up()
  await expect(field('x')).not.toHaveValue('0')
  page.once('dialog', (dialog) => dialog.dismiss())
  await tab('plan')
  await expect(preview).toBeVisible()
  await page.getByRole('button', { name: '重置位置' }).click()
  await expect(field('x')).toHaveValue('0')
  await page.click('.prize-editor [type=submit]')
  await tab('plan')
  await expect(page.locator('.ticket')).toHaveCount(3)
  await page.locator('.ticket-face').last().click()
  await click('prize')
  await assertGutters()
  await field('scale').fill('103')
  await page.getByRole('button', { name: '图片选项' }).click()
  await field('x').fill('-15')
  await page.setViewportSize({ width: 375, height: 810 })
  await assertGutters()
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375)
  await page.click('.plan-editor [type=submit]')
  await expect(page.locator('.plan-editor')).toHaveCount(0)
  await page.setViewportSize({ width: 1366, height: 900 })
  await tab('prizes')
  await expect(field('scale')).toHaveValue('103')
  await expect(field('x')).toHaveValue('-15')
  await tab('plan')
  console.log('两个入口编辑器留白、窄屏与跨页保存通过')
  await page.locator('.member').first().dragTo(page.locator('.member').last())
  await expect(page.locator('.member .grow').last()).toHaveText('旅行背包')
  await click('detach')
  await expect(page.locator('.ticket')).toHaveCount(4)
  await expect(page.locator('.member')).toHaveCount(2)
  await tab('home')
  await click('new')
  await field('title').fill('迎新年会')
  await submit()
  const first = id()
  await click('config')
  await field('headline').fill('同心同行')
  await field('logo').setInputFiles('assets/camera.png')
  await submit()
  await expect(page.locator('.poster strong')).toHaveText('同心同行')
  await tab('people')
  const template = await download(page, 'a[download][href="./participants.xlsx"]')
  assert.deepEqual(template, await readFile('templates/participants.xlsx'))
  const csv = [
    '员工编号,姓名,部门',
    ...Array.from({ length: 17 }, (_, i) => 'A' + i + ',同名,门店' + i),
  ].join('\n')
  await choose('import', { name: 'list.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
  await submit()
  await click('next')
  await expect(page.locator('#rows tbody tr')).toHaveCount(2)
  await page.fill('#query', '门店16')
  await expect(page.locator('#rows tbody tr')).toHaveCount(1)
  await choose('avatars', {
    name: 'A16.png',
    mimeType: 'image/png',
    buffer: await readFile('assets/portrait.png'),
  })
  await submit()
  await page.waitForSelector('#rows img')
  await page.click('#rows [data-do=person]')
  await field('name').fill('张晴')
  await field('id').fill('A0')
  await page.click('#editor [type=submit]')
  await expect(page.locator('#editor .notice')).not.toBeEmpty()
  await expect(field('name')).toHaveValue('张晴')
  await field('id').fill('A16')
  await submit()
  await expect(page.locator('#rows strong')).toHaveText('张晴')
  console.log('活动、同名名单、分页、搜索与头像通过')
  await page.click('[data-do=person].primary')
  await field('id').fill('A99')
  await field('name').fill('新增')
  await submit()
  await page.fill('#query', 'A99')
  await page.click('#rows [data-do=delPerson]')
  await submit()
  await expect(page.locator('#rows .empty')).toBeVisible()
  await tab('prizes')
  for (const name of ['相机', '茶具']) {
    await click('prize')
    await field('name').fill(name)
    if (name === '相机') {
      await field('image').setInputFiles('assets/camera.png')
      await page.waitForFunction(
        () =>
          document.querySelector('.preview').getContext('2d').getImageData(10, 50, 1, 1).data[0] >
          0,
      )
      await field('scale').fill('80')
      await expect(field('name')).toHaveValue(name)
    }
    await page.click('.prize-editor [type=submit]')
    await expect(page.locator('.stock-row.chosen .stock-name > span:last-child')).toHaveText(name)
  }
  await page.click('[data-do=prize][data-i="0"]')
  await expect(field('scale')).toHaveValue('80')
  await page.keyboard.press('Escape')
  await tab('plan')
  await page.locator('.ticket').first().hover()
  await click('down')
  await expect(page.locator('.ticket strong').first()).toHaveText('茶具')
  await page.locator('.ticket').first().dragTo(page.locator('.ticket').last())
  await expect(page.locator('.ticket strong').first()).toHaveText('相机')
  await page.check('#repeat')
  await expect(page.locator('#repeat')).toBeEnabled()
  await page.uncheck('#repeat')
  async function merge() {
    await click('merge')
    await page.check('[name=group][value="1"]')
    await page.check('[name=group][value="0"]')
    await click('merge')
    await expect(page.locator('.ticket')).toHaveCount(1)
  }
  await merge()
  await click('rename')
  await field('groupName').fill('开门红')
  await submit()
  await expect(page.locator('.ticket strong')).toHaveText('开门红')
  await click('split')
  await expect(page.locator('.ticket')).toHaveCount(2)
  await merge()
  console.log('奖品预览、顺序、重复中奖开关与合并拆分通过')
  await tab('audio')
  await click('mute')
  await expect(page.locator('[data-do=mute]')).toHaveText('开启声音')
  await page.fill('#volume', '35')
  const [stage] = await Promise.all([page.waitForEvent('popup'), click('launch')])
  const phase = (s) => stage.waitForSelector('canvas[data-phase="' + s + '"]')
  await phase('idle')
  await expect(page.locator('#level')).toHaveText('35%')
  await expect(page.locator('[data-do=advance]')).toBeEnabled()
  await click('advance')
  await phase('spin')
  // 避开大屏 320 ms 的连续按键保护。
  await page.waitForTimeout(400)
  await expect(page.locator('.feed img')).toBeVisible()
  await page.keyboard.press('Space')
  await phase('result')
  await expect(page.locator('.live-card #detail')).toContainText('本页 2 位')
  await page.keyboard.press('r')
  await phase('reveal')
  await phase('result')
  await click('advance')
  await phase('end')
  await stage.close()
  await tab('wins')
  await expect(page.locator('#winRows tbody tr td:nth-child(4)')).toHaveText(['相机', '茶具'])
  const exported = await download(page, '[data-do=csv]')
  const lines = exported.toString().trim().split(/\r?\n/)
  assert.equal(lines.length, 3)
  const ids = await page.locator('#winRows tbody tr td:nth-child(2)').allTextContents()
  assert.notEqual(ids[0], ids[1])
  for (const [i, prize] of ['相机', '茶具'].entries()) {
    assert.ok(
      lines[i + 1].startsWith('"' + ids[i] + '",') && lines[i + 1].includes('"' + prize + '"'),
    )
  }
  await page.selectOption('#award', { label: '茶具' })
  await expect(page.locator('#matchCount')).toHaveText('1 份')
  await click('poster')
  await field('department').check()
  const png = await download(page, '#editor [type=submit]')
  assert.equal(png.toString('ascii', 1, 4), 'PNG')
  console.log('双屏推进、重播、按奖品导出与中奖人对应通过')
  await tab('home')
  await expect(page.locator('[data-do=config]')).toBeDisabled()
  const saved = await download(page, '[data-do=backup]')
  await click('reset')
  await submit()
  assert.notEqual(id(), first)
  await expect(page.locator('[data-do=config]')).toBeEnabled()
  await choose('restore', {
    name: 'event.gala',
    mimeType: 'application/octet-stream',
    buffer: saved,
  })
  await submit()
  assert.notEqual(id(), first)
  await tab('wins')
  assert.deepEqual(await download(page, '[data-do=csv]'), exported)
  await click('history')
  await page.locator('[data-do=choose]').getByText('迎新年会', { exact: true }).click()
  assert.equal(id(), first)
  await page.reload({ waitUntil: 'commit' })
  await tab('wins')
  assert.deepEqual(await download(page, '[data-do=csv]'), exported)
  console.log('独立场次、备份恢复、历史活动重开通过')
}
try {
  assert.equal((await fetch(url + 'admin.html')).status, 200, '请先运行 pnpm build')
  browser = await chromium.launch({ channel, headless: true })
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } })
  const errors = []
  context.setDefaultTimeout(15000)
  context.on('weberror', (e) => errors.push(e.error().message))
  const page = await context.newPage()
  try {
    await verify(page)
  } catch (error) {
    console.error(
      await page
        .locator('#app')
        .innerText({ timeout: 1500 })
        .then((text) => text.slice(-300))
        .catch(() => ''),
      errors,
    )
    throw error
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  server.close()
}
