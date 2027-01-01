import { follow, drawMeter } from './meter'
import { loadClip } from './clip'
import { bn } from './places'
import { clamp, curve, point, pose, timeline } from './route'
import { credits, snapshot } from './maps'

const W = 1080,
  H = 1920,
  white = '#fffdf4',
  gold = '#ffda85'
const font = (size, weight = 600) =>
  weight + ' ' + size + 'px "Noto Sans Bengali Variable", sans-serif'
const fmt = (n) => bn(n.toLocaleString('en-US', { maximumFractionDigits: 1 }))
const [wx, hy] = [W / 2, H / 2]

export async function makeFilm(canvas, route, config, signal) {
  const timing = timeline(route)
  const [video, map] = await Promise.all([
    loadClip(config.clip, signal),
    snapshot(timing.all, config.theme, signal),
    document.fonts.load(font(60), 'বাংলা ০১২৩৪৫৬৭৮৯'),
  ])
  signal.throwIfAborted()
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d', { alpha: false })
  const shade = ctx.createLinearGradient(0, 0, 0, H)
  for (const [pos, a] of [
    [0, 0.92],
    [0.23, 0.25],
    [0.46, 0.04],
    [0.69, 0.12],
    [0.9, 0.88],
    [1, 0.98],
  ])
    shade.addColorStop(pos, 'rgba(2,22,22,' + a + ')')
  function label(text, x, y, size, color = white, weight = 600, max = 930) {
    ctx.font = font(size, weight)
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, x, y, max)
  }
  function box(x, y, w, h, r, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fill()
  }
  function dot(x, y, r, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 2 * Math.PI)
    ctx.fill()
  }
  const screenStops = route.stops.map((p) => point(p.coords))
  const intro = video ? Math.min(3, video.duration || 3) : 0
  function draw(progress) {
    const second = progress * config.duration
    const p = clamp((second - intro) / (config.duration - intro))
    const demo = config.meter === 'timeline'
    const v = demo ? follow(timing, p) : pose(timing, p),
      [cx, cy] = map.xy([v.x, v.y]),
      scale = W / v.span
    const screen = ([x, y]) => [wx + (x - v.x) * scale, hy + (y - v.y) * scale]
    const sw = map.scale * v.span,
      sh = (sw * H) / W
    ctx.fillStyle = '#102e2d'
    ctx.fillRect(0, 0, W, H)
    ctx.drawImage(map.canvas, cx - sw / 2, cy - sh / 2, sw, sh, 0, 0, W, H)
    if (map.detail) {
      const ul = screen(point([90.2, 24])),
        lr = screen(point([90.6, 23.57]))
      ctx.globalAlpha = clamp((0.003 - v.span) / 0.002)
      ctx.drawImage(map.detail, ...ul, lr[0] - ul[0], lr[1] - ul[1])
      ctx.globalAlpha = 1
    }
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    if (demo) drawMeter(ctx, route, config, timing, screen, v, p)
    else {
      ctx.fillStyle = shade
      ctx.fillRect(0, 0, W, H)
      ctx.beginPath()
      timing.legs.slice(0, v.index + 1).forEach((l, i) => {
        const f = i === v.index ? v.local : 1
        const [x, y] = screen(l.start)
        ctx.moveTo(x, y)
        const mid = screen(curve(l.start, l.end, f / 2)),
          end = screen(curve(l.start, l.end, f))
        ctx.quadraticCurveTo(
          2 * mid[0] - (x + end[0]) / 2,
          2 * mid[1] - (y + end[1]) / 2,
          ...end,
        )
      })
      ctx.strokeStyle = '#08160977'
      ctx.lineWidth = 19
      ctx.stroke()
      ctx.strokeStyle = config.color
      ctx.lineWidth = 10
      ctx.stroke()
      const used = []
      const to = Math.min(v.index + 1, route.stops.length - 1)
      for (let i = to; i >= 0; i--) {
        const [x, y] = screen(screenStops[i])
        if (x < 0 || x > W || y < 320 || y > 1570) continue
        dot(x, y, 17, white)
        dot(x, y, 11, i === to && v.local < 0.99 ? '#233e35' : config.color)
        const name = route.stops[i].name
        ctx.font = font(39)
        const width = Math.min(550, ctx.measureText(name).width + 46),
          left = clamp(x - width / 2, 30, W - 30 - width)
        const top = [y - 105, y + 32, y - 189, y + 112].find(
          (b) =>
            b > 285 &&
            b < 1550 &&
            !used.some(
              ([xx, yy, w]) =>
                left < xx + w + 6 &&
                xx < left + width + 6 &&
                Math.abs(yy - b) < 78,
            ),
        )
        if (top === undefined) continue
        used.push([left, top, width])
        box(left, top, width, 69, 19, '#051f21df')
        label(name, left + width / 2, top + 37, 39, white, 600, width - 30)
      }
      const [x, y] = screen(v.head)
      dot(x, y, 39 + Math.sin(p * Math.PI * 36) * 6, '#ffffff42')
      dot(x, y, 20, 'white')
      label(fmt(Math.round(v.km)), wx, 158, 122, white, 800)
      label('কিলোমিটার  ·  আনুমানিক', wx, 274, 38, gold, 550)
      const trip = timing.legs[v.index]?.to || route.stops[0]
      const date = trip.date
        ? new Date(trip.date + 'T12:00').toLocaleDateString('bn-BD', {
            day: 'numeric',
            month: 'long',
          })
        : ''
      const info = [trip.vehicle, date].filter(Boolean).join('  •  ')
      if (info && p < 0.8) label(info, wx, 1620, 39, gold, 550)
      if (config.name) label(config.name, wx, 1820, 34, gold)
    }
    if (video && second < intro) {
      const ratio = Math.max(W / video.videoWidth, H / video.videoHeight)
      const w = video.videoWidth * ratio,
        h = video.videoHeight * ratio
      ctx.globalAlpha = clamp((intro - second) / 0.45)
      ctx.drawImage(video, (W - w) / 2, (H - h) / 2, w, h)
      ctx.fillStyle = shade
      ctx.fillRect(0, 0, W, H)
      label(bn(config.year), wx, 175, 96, gold, 800)
      ctx.globalAlpha = 1
    } else if (video && !video.paused) video.pause()
    if (!demo || second < intro)
      label(config.title.trim() || 'ঘুরেছি বাংলাদেশ', wx, 1740, 66, white, 750)
    label(
      'আনুমানিক · ' + credits(config.theme),
      wx,
      demo ? 1896 : 1872,
      20,
      '#d3e0da',
      450,
      980,
    )
    if (!demo && v.summary) {
      ctx.globalAlpha = v.summary
      box(0, 310, W, 1310, 0, 'rgba(4,28,25,0.15)')
      box(74, 565, 932, 794, 60, 'rgba(6,37,32,.95)')
      label('ভ্রমণের সারাংশ', wx, 682, 70, gold, 750)
      label(fmt(route.total) + ' কিমি', 320, 850, 66, white, 750, 425)
      label('মোট দূরত্ব', 320, 937, 40, '#c1d7ca', 450)
      label(bn(route.count) + ' জেলা', 760, 850, 66, white, 750, 415)
      label('ঘুরেছি', 760, 937, 40, '#c1d7ca', 450)
      box(166, 1013, 748, 2, 1, '#ffffff40')
      const far = route.longest
      label(far ? 'সবচেয়ে দূরের ট্রিপ' : 'গন্তব্য', wx, 1100, 42, gold, 500)
      label(
        far ? far.from.name + ' → ' + far.to.name : route.stops[0].name,
        wx,
        1192,
        52,
        white,
        700,
        824,
      )
      if (far) label(fmt(far.km) + ' কিমি', wx, 1280, 40, white, 500)
      ctx.globalAlpha = 1
    }
  }
  return {
    draw,
    fallback: map.fallback,
    async prepare(seconds) {
      if (!video || seconds >= intro) return
      if (video.currentTime !== seconds) video.currentTime = seconds
      await video.play()
    },
    pause() {
      video?.pause()
    },
    seek(p) {
      if (video && p * config.duration < intro) {
        video.onseeked = () => {
          video.onseeked = null
          if (video.paused) draw(p)
        }
        video.currentTime = p * config.duration
      }
      draw(p)
    },
  }
}
