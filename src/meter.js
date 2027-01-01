import { clamp, mix, ease } from './route.js'
import { bn } from './year.js'
const palette = [
  '#ffe254',
  '#52dafa',
  '#ff6bb4',
  '#a4fe78',
  '#fa9962',
  '#bb9eff',
]
const stroke = '#0a0b0dd9'
const W = 1080,
  H = 1920
export function follow({ all, legs }, progress) {
  const t = clamp((progress - 0.012) / 0.87)
  const index = Math.max(
    0,
    legs.findLastIndex((l) => l.t0 <= t),
  )
  const leg = legs[index]
  const f = leg ? clamp((t - leg.t0) / (leg.t1 - leg.t0)) : 0
  const local = mix(f, ease(f), 0.44)
  const head = leg
    ? [
        mix(leg.start[0], leg.end[0], local),
        mix(leg.start[1], leg.end[1], local),
      ]
    : [all.x, all.y]
  const out = ease(clamp((progress - 0.882) / 0.067))
  const near = Math.min(all.span, Math.max(0.00023, all.span * 0.014))
  const spanAt = (i) =>
    legs[i] ? clamp(legs[i].km / 38000, near, Math.min(0.006, all.span)) : near
  const base = spanAt(index)
  const a = Math.min(base, spanAt(index - 1)),
    b = Math.min(base, spanAt(index + 1))
  const zoom = mix(mix(a, b, ease(f)), base, Math.sin(Math.PI * f) ** 2)
  return {
    index,
    local,
    head,
    x: mix(head[0], all.x, out),
    y: mix(head[1], all.y, out),
    span: mix(leg ? zoom : near, all.span, out),
    km: leg ? leg.base + leg.km * local : 0,
    summary: out,
  }
}
export function drawMeter(ctx, route, config, timing, screen, pose, p) {
  const text = (s, x, y, size, weight = 750, color = 'white', width = 990) => {
    ctx.font =
      weight + ' ' + size + 'px "Noto Sans Bengali Variable", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.strokeStyle = stroke
    ctx.lineWidth = Math.max(size * 0.12, 5)
    ctx.strokeText(s, x, y, width)
    ctx.fillStyle = color
    ctx.fillText(s, x, y, width)
  }
  function dot(x, y, r, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  const reached = new Map()
  function mark(i, coord) {
    const id = coord.join(),
      known = reached.get(id)
    reached.set(id, {
      name: route.stops[i].name,
      num: (known?.num || 0) + 1,
      pos: screen(coord),
    })
  }
  if (!timing.legs.length) mark(0, pose.head)
  for (let i = 0; i <= pose.index && timing.legs[i]; i++) {
    const leg = timing.legs[i],
      a = screen(leg.start),
      b = screen(i === pose.index ? pose.head : leg.end)
    if (i === 0) mark(0, leg.start)
    if (i < pose.index || pose.local === 1) mark(i + 1, leg.end)
    ctx.beginPath()
    ctx.moveTo(...a)
    ctx.lineTo(...b)
    const color = config.multi ? palette[i % palette.length] : config.color
    ctx.lineWidth = 22
    ctx.strokeStyle = '#03120d80'
    ctx.stroke()
    ctx.lineWidth = 15
    ctx.strokeStyle = color
    ctx.stroke()
    ctx.lineWidth = 4
    ctx.strokeStyle = '#ffffff50'
    ctx.stroke()
  }
  const used = []
  for (const {
    name,
    num,
    pos: [x, y],
  } of [...reached.values()].reverse()) {
    if (x < -10 || x > 1090 || y < 255 || y > 1710) continue
    dot(x, y, 14, '#111')
    dot(x, y, 10, '#fff')
    const value = name + (num > 1 ? ' ×' + num : '')
    ctx.font = '750 40px "Noto Sans Bengali Variable"'
    const width = Math.min(410, ctx.measureText(value).width + 24)
    const cx = clamp(x, 20 + width / 2, W - 20 - width / 2)
    const top = [y - 54, y + 52, y - 109, y + 109].find(
      (ty) =>
        ty > (config.name ? 352 : 295) &&
        ty < 1725 &&
        !used.some(
          ([xx, yy, ww]) =>
            Math.abs(ty - yy) < 53 && Math.abs(cx - xx) < (width + ww) * 0.5,
        ),
    )
    if (top === undefined) continue
    used.push([cx, top, width])
    text(value, cx, top, 40, 750, 'white', width - 16)
  }
  const [x, y] = screen(pose.head)
  if (!pose.summary) {
    dot(x, y, 42, '#ffdb4d')
    dot(x, y, 18, '#161509')
    dot(x, y, 12, '#fff')
  }
  ctx.fillStyle = 'rgba(0,0,0,.27)'
  ctx.fillRect(0, 0, W, config.name ? 323 : 269)
  ctx.fillRect(0, 1735, W, 185)
  text(Math.round(pose.km).toLocaleString('en-US') + ' km', 540, 99, 102, 850)
  text(config.title.trim() || 'ঘুরেছি বাংলাদেশ', 540, 206, 54, 760)
  if (config.name) text(config.name, 540, 280, 36, 650, '#ffdc77')
  if (pose.summary) {
    ctx.globalAlpha = pose.summary
    text(
      bn(reached.size) +
        ' জায়গা  ·  ' +
        bn(route.count) +
        ' জেলা  ·  ' +
        bn(config.year),
      540,
      1789,
      48,
      730,
      '#ffda77',
    )
    if (route.longest)
      text(
        'দীর্ঘতম ট্রিপ  ·  ' +
          route.longest.from.name +
          ' → ' +
          route.longest.to.name +
          '  ·  ' +
          bn(Math.round(route.longest.km)) +
          ' কিমি',
        540,
        1851,
        32,
        600,
      )
    ctx.globalAlpha = 1
  } else {
    const trip = route.legs[pose.index]?.to || route.stops[0]
    if (trip.date)
      text(
        [
          trip.vehicle,
          new Date(trip.date + 'T12:00').toLocaleDateString('bn-BD', {
            day: 'numeric',
            month: 'long',
          }),
        ]
          .filter(Boolean)
          .join('  ·  '),
        540,
        1821,
        40,
        650,
        '#ffdb77',
      )
  }
}
