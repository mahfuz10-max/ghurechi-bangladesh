import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.setDefaultTimeout(10000)
const click = (name) =>
  p.locator('.hero').getByRole('button', { name, exact: true }).click()
try {
  await p.goto(process.env.URL || 'http://localhost:4173')
  await p.waitForFunction(
    () => document.querySelector('.scenery').currentTime > 0.1,
  )
  await click('দৃশ্য থামাও')
  await click('সেন্ট মার্টিন দ্বীপ')
  await p.waitForFunction(() => !document.querySelector('.scenery').seeking)
  const video = p.locator('.scenery')
  const timings = await video.evaluate((v) => [
    v.duration,
    v.muted,
    v.loop,
    v.playsInline,
    v.paused,
  ])
  console.log(timings)
  assert.deepEqual(timings, [33.25, true, true, true, true])
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 568],
    [768, 1024],
  ]) {
    await p.setViewportSize({ width, height })
    await p.evaluate(() => document.fonts.ready)
    await p.waitForTimeout(700)
    await p.screenshot({ path: '../Saint-Martin-' + width + '.png' })
    assert.ok(
      await p.locator('.hero').evaluate((el) => el.scrollWidth <= innerWidth),
    )
  }
  const destinations = [
    'সেন্ট মার্টিন দ্বীপ',
    'সাজেক ভ্যালি',
    'জাফলং',
    'শ্রীমঙ্গলের চা বাগান',
    'কক্সবাজার সমুদ্রসৈকত',
    'সুন্দরবন',
    'টাঙ্গুয়ার হাওর',
  ]
  await p.setViewportSize({ width: 390, height: 844 })
  for (const [i, name] of destinations.entries()) {
    await click(name)
    await p.waitForFunction(() => !document.querySelector('.scenery').seeking)
    const t = await video.evaluate((v) => v.currentTime)
    assert.equal(t, i * 4.75)
    assert.ok((await p.locator('.scene-caption').innerText()).includes(name))
    const r = await p.locator('.scene-caption').boundingBox()
    assert.ok(
      r.x + r.width <= (await p.locator('.scene-controls').boundingBox()).x,
    )
  }
  await click('পরের দৃশ্য')
  await click('সেন্ট মার্টিন দ্বীপ রুটে যোগ করো')
  await p.locator('.trip strong').waitFor()
  assert.equal(await p.locator('.trip strong').innerText(), 'সেন্ট মার্টিন')
  assert.deepEqual(errors, [])
  console.log('7 scene controls and adding a scene to the editor passed')
} finally {
  await browser.close()
}
