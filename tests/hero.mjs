import { chromium } from 'playwright'
const b = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
p.on('console', (m) => {
  if (['warning', 'error'].includes(m.type()))
    console.log(m.text().slice(0, 200))
})
p.on('pageerror', (e) => console.log(e.message))
p.on('response', (r) => {
  if (r.status() >= 400) console.log(r.status(), r.url())
})
await p.goto(process.env.URL || 'http://localhost:3000')
await p.waitForTimeout(1400)
console.log(
  await p.evaluate(() => [
    document.querySelector('video')?.currentTime,
    document.querySelector('video')?.error?.message,
    document.querySelector('.scene-caption')?.textContent,
    document.querySelectorAll('canvas').length,
  ]),
)
await p.getByLabel('দৃশ্য থামাও').click({ timeout: 5000 })
await p.getByLabel('শ্রীমঙ্গলের চা বাগান').click()
await p.waitForTimeout(500)
await p.screenshot({ path: '../desktop.png' })
await p.setViewportSize({ width: 390, height: 844 })
await p.waitForTimeout(300)
await p.screenshot({ path: '../mobile.png' })
await p.getByLabel('পরের দৃশ্য').click()
await p.waitForTimeout(700)
await p.screenshot({ path: '../sajek.png' })
await p.setViewportSize({ width: 1440, height: 900 })
await p.locator('.make').click()
await p.waitForTimeout(2500)
console.log(
  await p.evaluate(() =>
    [...document.querySelectorAll('canvas')].map((e) => [
      e.width,
      e.height,
      e.className,
    ]),
  ),
)
await p.screenshot({ path: '../map.png' })
await b.close()
