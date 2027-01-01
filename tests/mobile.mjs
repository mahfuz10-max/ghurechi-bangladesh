import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
})
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 200))
})
const click = (name) =>
  page.getByRole('button', { name, exact: true }).last().click()
const check = async () =>
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  )
await page.goto(process.env.URL || 'http://localhost:3000')
await check()
await click('দৃশ্য থামাও')
await click('সেন্ট মার্টিন দ্বীপ')
await click('পরের দৃশ্য')
await page.waitForSelector('.scene-caption:has-text("সাজেক")')
await click('যেভাবে কাজ করে')
await click('বন্ধ করো')
await click('নমুনা দেখো')
await page.waitForFunction(
  () => document.querySelector('dialog video').currentTime > 0,
)
await click('বন্ধ করো')
await click('ভিডিও বানাও')
await page.waitForTimeout(1300)
await page.locator('#year').fill('২০২৫')
await click('আগের বছর')
assert.equal(await page.locator('#year').inputValue(), '২০২৪')
const home = page.getByLabel('শুরুর জায়গা', { exact: true })
await home.fill('dhaka')
await home.press('Enter')
await page.locator('input[type=checkbox]').check()
await click('সাজেক ভ্যালি')
await click('কক্সবাজার')
await page.locator('.maplibregl-canvas').click({ position: { x: 142, y: 160 } })
await page.waitForTimeout(350)
assert.equal(await page.locator('.trip').count(), 3)
await page.locator('.trip').last().locator('button').last().click()
await check()
const first = page.locator('.trip').first().locator('button').first()
await first.focus()
await page.keyboard.press('Space')
await page.waitForTimeout(150)
await page.keyboard.press('ArrowDown')
await page.waitForTimeout(400)
await page.keyboard.press('Space')
await page.waitForTimeout(500)
assert.equal(await page.locator('.trip strong').first().innerText(), 'কক্সবাজার')
await click('পরের ধাপ')
assert.equal(
  await page.locator('#heading').inputValue(),
  'আমার ২০২৪ সালের ভ্রমণ',
)
await click('৪০ সেকেন্ড')
await click('নীল')
await check()
await click('পরের ধাপ')
for (const title of ['শান্ত', 'রোমাঞ্চকর', 'ফোক', 'সিনেমাটিক']) {
  await click(title + ' শোনো')
  await page.waitForTimeout(300)
  await click(title + ' থামাও')
}
await page
  .locator('input[accept="audio/*"]')
  .setInputFiles('public/music/calm.mp3')
await click('তোমার অডিও শোনো')
await page.waitForTimeout(500)
await check()
await click('পরের ধাপ')
await click('প্রিভিউ চালাও')
await page.waitForTimeout(2300)
await click('বিরতি')
assert.ok(+(await page.locator('input[type=range]').inputValue()) > 0)
await check()
await page.screenshot({ path: '../mobile-maker.png' })
await click('আগের ধাপ')
await page.getByText('মিউজিক ছাড়া').click()
await click('পরের ধাপ')
await click('ডাউনলোডের জন্য তৈরি করো')
await page.waitForTimeout(1300)
await click('বাতিল করো')
await check()
assert.deepEqual(errors, [])
await browser.close()
console.log('mobile interaction checks passed')
