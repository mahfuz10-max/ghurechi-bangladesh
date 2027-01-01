import { currentYear, defaultTitle } from './year.js'
import { distance } from '@turf/distance'

export const colors = [
  '#ffcf60',
  '#64ffd1',
  '#ff796c',
  '#69c1ff',
  '#fca6ef',
  '#ffffff',
]
export const vehicles = [
  'বাস',
  'ট্রেন',
  'গাড়ি',
  'বাইক',
  'বিমান',
  'নৌকা',
  'সাইকেল',
  'হেঁটে',
]
export const tracks = [
  { id: 'calm', title: 'শান্ত', detail: 'পিয়ানো ও বাঁশি' },
  { id: 'adventure', title: 'রোমাঞ্চকর', detail: 'গিটার ও ড্রামস' },
  { id: 'folk', title: 'ফোক', detail: 'দোতারা ও ঢোল' },
  { id: 'cinematic', title: 'সিনেমাটিক', detail: 'ভায়োলিন ও পিয়ানো' },
]
export const musicURL = (id) => '/music/' + id + '.mp3'
export const defaults = {
  year: currentYear,
  title: defaultTitle(currentYear),
  theme: 'satellite',
  meter: 'timeline',
  name: '',
  multi: true,
  color: colors[0],
  duration: 25,
  track: 'folk',
  hide: false,
}
export const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x))
export const mix = (a, b, p) => a + (b - a) * p
export const ease = (t) => t * t * (3 - 2 * t)
export function point([lon, lat]) {
  return [
    (lon + 180) / 360,
    (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2,
  ]
}
export function lngLat([x, y]) {
  return [
    x * 360 - 180,
    (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI,
  ]
}
export function curve(a, b, t) {
  const k = 0.62 * t * (1 - t)
  return [
    mix(a[0], b[0], t) + (b[1] - a[1]) * k,
    mix(a[1], b[1], t) - (b[0] - a[0]) * k,
  ]
}
export function plan(home, trips, hide = false) {
  const stops = !home
    ? trips
    : hide
      ? trips.filter((p) => String(p.coords) !== String(home.coords))
      : [home, ...trips]
  const legs = stops.slice(1).map((to, i) => {
    const from = stops[i],
      start = point(from.coords),
      end = point(to.coords)
    const km = distance(from.coords, to.coords)
    return { from, to, start, end, km, weight: Math.sqrt(km + 10) }
  })
  const total = legs.reduce((v, l) => v + l.km, 0)
  const longest = legs.reduce((m, l) => (!m || l.km > m.km ? l : m), null)
  return {
    stops,
    legs,
    total,
    longest,
    count: new Set(stops.map((p) => p.district)).size,
  }
}
export function framing(coords) {
  const xs = coords.map((p) => p[0]),
    ys = coords.map((p) => p[1])
  const x = Math.min(...xs),
    y = Math.min(...ys),
    w = Math.max(...xs) - x,
    h = Math.max(...ys) - y
  return {
    x: x + w / 2,
    y: y + h / 2,
    span: Math.max(0.0022, w * 1.55, h * 0.91),
  }
}
export function timeline(route) {
  const all = framing(route.stops.map((s) => point(s.coords)))
  let time = 0,
    km = 0
  const weight = route.legs.reduce((s, l) => s + l.weight, 0)
  const legs = route.legs.map((l) => {
    const view = framing([l.start, l.end])
    view.span = clamp(view.span, all.span * 0.43, all.span)
    const start = time,
      base = km
    time += l.weight / weight
    km += l.km
    return { ...l, view, base, t0: start, t1: time }
  })
  return { all, legs }
}
export function pose({ all, legs }, progress) {
  const t = clamp((progress - 0.04) / 0.76)
  const index = Math.max(
    0,
    legs.findLastIndex((l) => l.t0 <= t),
  )
  const leg = legs[index],
    part = leg ? clamp((t - leg.t0) / (leg.t1 - leg.t0)) : 0
  const local = ease(part)
  const head = leg ? curve(leg.start, leg.end, local) : [all.x, all.y]
  const prev = legs[index - 1]?.view || all
  const view = leg?.view || all
  const factor = ease(clamp(part * 2.7)),
    out = ease(clamp((progress - 0.75) / 0.1))
  const camera = (key) => mix(mix(prev[key], view[key], factor), all[key], out)
  const span = camera('span') * (1 - 0.145 * Math.sin(Math.PI * part) ** 2)
  return {
    x: mix(camera('x'), head[0], 0.24 * (1 - out)),
    y: mix(camera('y'), head[1], 0.24 * (1 - out)),
    span,
    index,
    local,
    head,
    km: leg ? leg.base + leg.km * local : 0,
    summary: ease(clamp((progress - 0.805) / 0.055)),
  }
}
