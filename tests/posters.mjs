import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const p = await browser.newPage({ viewport: { width: 1300, height: 920 } })
const problems = []
p.setDefaultTimeout(20000)
p.on('pageerror', (e) => problems.push(e.message))
p.on('request', (req) => {
  if (req.method() !== 'GET' && !req.url().startsWith('blob:'))
    problems.push(req.method() + ' ' + req.url())
})
const area = p.locator('#tools .panel')
const poster = area.locator('.poster')
const click = (name, scope = area) =>
  scope.getByRole('button', { name, exact: true }).click()
const tab = async (name) => {
  await click(name, p.locator('#tools nav'))
  await poster.waitFor()
}
async function download(name, width, height) {
  const ev = p.waitForEvent('download')
  await click('PNG ডাউনলোড')
  const file = await ev
  assert.equal(await file.failure(), null)
  const path = '../' + name + '.png'
  await file.saveAs(path)
  const bytes = await readFile(path)
  assert.equal(bytes.toString('ascii', 1, 4), 'PNG')
  assert.equal(bytes.readUInt32BE(16), width)
  assert.equal(bytes.readUInt32BE(20), height)
  const diff = await poster.evaluate(async (c, base64) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + base64
    await img.decode()
    const copy = document.createElement('canvas')
    copy.width = c.width
    copy.height = c.height
    const ctx = copy.getContext('2d')
    ctx.drawImage(img, 0, 0)
    const original = c
      .getContext('2d')
      .getImageData(0, 0, c.width, c.height).data
    const pixels = ctx.getImageData(0, 0, c.width, c.height).data
    const colors = new Set()
    let delta = 0
    for (let i = 0; i < pixels.length; i++) {
      if (pixels[i] !== original[i]) delta++
      if (i % 44 === 0) colors.add(pixels[i])
    }
    return { delta, colors: colors.size }
  }, bytes.toString('base64'))
  console.log(name, width, height, bytes.length, diff)
  assert.ok(diff.colors > 16)
  assert.equal(diff.delta, 0)
  return bytes
}
try {
  await p.goto(process.env.URL || 'http://localhost:4173')
  await click('দৃশ্য থামাও', p.locator('#top'))
  await click('একসাথে লিখি', p.locator('#maker'))
  await p
    .locator('#quick-input')
    .fill('ঢাকা, সিলেট, জাফলং, কক্সবাজার, সেন্ট মার্টিন')
  await p.locator('.quick-body .primary').click()
  await tab('বাংলাদেশ')
  await click('বর্তমান রুট থেকে যোগ করো')
  const base = await download('District-Original', 1200, 1450)
  await area.getByLabel('তোমার নাম').fill('Mustafizur Rahman Mahfuz')
  await area.getByLabel('শিরোনাম').fill('আমার ঘুরে দেখা জেলা')
  await area.getByLabel('থিম').selectOption('1')
  await area.locator('input[type=color]').fill('#ffbb55')
  await click('বান্দরবান')
  await click('মৌলভীবাজার')
  await click('সুনামগঞ্জ')
  await click('খুলনা')
  const changed = await download('District-Edited', 1200, 1450)
  assert.ok(!base.equals(changed))
  await click('পোস্ট ১:১')
  await download('District-Post', 1080, 1080)
  await click('স্টোরি ৯:১৬')
  // Select the high-contrast interior of an unvisited district on a transformed canvas.
  const point = await poster.evaluate((c) => {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
    for (let y = 550; y < 1300; y += 3)
      for (let x = 270; x < 810; x += 3) {
        const i = (y * c.width + x) * 4
        if (d[i] === 40 && d[i + 1] === 80 && d[i + 2] === 84) {
          return {
            x: (x / c.width) * c.clientWidth,
            y: (y / c.height) * c.clientHeight,
          }
        }
      }
  })
  const chosen = area.locator('.catalogue [aria-pressed=true]')
  const count = await chosen.count()
  assert.ok(point)
  await poster.click({ position: point })
  assert.equal(await chosen.count(), count + 1)
  await download('District-Story', 1080, 1920)
  await tab('বিশ্ব')
  await area.getByLabel('তালিকা খোঁজো').fill('Bangladesh')
  await area.locator('.catalogue button').first().click()
  await area.getByLabel('নাম দেখাও').check()
  await download('World-Map', 1200, 900)
  await tab('ছবির ম্যাপ')
  assert.ok(
    await area.getByRole('button', { name: 'PNG ডাউনলোড' }).isDisabled(),
  )
  await area.locator('select').last().selectOption({ label: 'চট্টগ্রাম' })
  await area.locator('input[type=file]').setInputFiles('public/scenes/5.jpg')
  await area.locator('.catalogue').getByText('✓ কক্সবাজার').waitFor()
  await area.locator('select').last().selectOption({ label: 'সিলেট' })
  await area.locator('input[type=file]').setInputFiles('public/scenes/6.jpg')
  await area.locator('.catalogue').getByText('✓ সিলেট').waitFor()
  const photo = await download('Photo-Map', 1200, 1450)
  await tab('পাসপোর্ট')
  await download('Passport-Cover', 1200, 1500)
  await click('সিল ১')
  await download('Passport-Stamps', 1200, 1500)
  await tab('রুট')
  await area.locator('input[type=color]').fill('#c54f28')
  await download('Trip-Map', 1200, 1450)
  await tab('ছবির ম্যাপ')
  assert.deepEqual(photo, await download('Photo-Reopened', 1200, 1450))
  await tab('বাংলাদেশ')
  assert.equal(
    await area.getByLabel('শিরোনাম').inputValue(),
    'আমার ঘুরে দেখা জেলা',
  )
  assert.equal(await area.locator('input[type=color]').inputValue(), '#ffbb55')
  p.on('dialog', (dialog) => dialog.accept())
  assert.equal(
    await chosen.count(),
    count + 1,
    'Photo groups must not change visited districts',
  )
  await area.screenshot({ path: '../Map-Designer.png' })
  await click('বাছাই করা জেলা দিয়ে ভিডিও বানাও')
  await p.waitForFunction(
    (n) => document.querySelectorAll('.trip').length === n,
    count + 1,
  )
  assert.equal(await p.locator('.trip strong').first().innerText(), 'ঢাকা')
  assert.deepEqual(problems, [])
  console.log(
    'All canvases matched the downloaded PNG pixels, no remote writes',
  )
} finally {
  await browser.close()
}
