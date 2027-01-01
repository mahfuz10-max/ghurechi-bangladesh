import { distance } from '@turf/distance'
import { districts, places, search, normal } from './places.js'
import data from './localities.json' with { type: 'json' }
export const regions = [
  '',
  'চট্টগ্রাম',
  'রাজশাহী',
  'খুলনা',
  'বরিশাল',
  'সিলেট',
  'ঢাকা',
  'রংপুর',
  'ময়মনসিংহ',
]
export const regionOf = (p) =>
  regions[data.regions[districts.findIndex((d) => d.name === p.district)]]
const key = (p) => p.coords.join(',')
export function distinctLegs(list, prev) {
  return list.filter(
    (p, i) => key(p) !== (i ? key(list[i - 1]) : prev && key(prev)),
  )
}
const fillers = new Set(
  'আমি আমরা এবার এবছর গিয়েছি গিয়েছি ঘুরেছি গিয়েছিলাম যাব এবং যাই গেছি তারপর এরপর থেকে হয়ে আর আবার ফিরেছি ঘুরে করে ট্যুর ভ্রমণ আমার ট্রিপ to via and from by train bus bike flight boat car walk bicycle ট্রেন ট্রেনে বাস বাসে গাড়ি গাড়িতে বাইক বাইকে বিমান বিমানে নৌকা নৌকায় সাইকেল সাইকেলে হেঁটে'
    .normalize('NFC')
    .split(' '),
)
export function readText(text, year) {
  const matched = [],
    missed = []
  for (const part of text.split(/[\n;।]+/)) {
    const line = part
      .replace(/[০-৯]{4}-[০-৯]{2}-[০-৯]{2}/g, (s) =>
        s.replace(/[০-৯]/g, (t) => '০১২৩৪৫৬৭৮৯'.indexOf(t)),
      )
      .normalize('NFC')
      .replace(/[,→>|/+—–]/g, ' , ')
    const date = line.match(/\b(\d{4}-\d\d-\d\d)\b/)?.[0]
    if (
      date &&
      (!date.startsWith(year + '-') ||
        isNaN(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date)
    ) {
      missed.push(line)
      continue
    }
    const vehicle = Object.entries({
      ট্রেন: 'train',
      বাস: 'bus',
      গাড়ি: 'car',
      বাইক: 'bike',
      বিমান: 'flight',
      নৌকা: 'boat',
      সাইকেল: 'bicycle',
      হেঁটে: 'walk',
    }).find(
      ([v, en]) =>
        line
          .split(/\s+/)
          .some((w) =>
            [v, v + 'ে', v + 'তে', v + 'য়']
              .map((t) => t.normalize('NFC'))
              .includes(w),
          ) || new RegExp('\\b' + en + '\\b', 'i').test(line),
    )
    const clean = line
      .replace(date || '', '')
      .split(/\s+/)
      .map((word) => (fillers.has(word.toLowerCase()) ? ',' : word))
      .join(' ')
    for (let raw of clean.split(/(?:,|→|>|\||\/|\+|—|–|\s*-\s*)/)) {
      raw = raw.trim()
      if (!raw) continue
      const [q, dis] = raw.split(':').map((t) => t.trim())
      const results = search(q).filter(
        (p) => !dis || normal(p.district) === normal(dis),
      )
      if (!q) {
        missed.push(raw)
        continue
      }
      const exact = results.filter((p) =>
        [p.name, p.alias, ...p.alias.split(' ')]
          .map(normal)
          .includes(normal(q)),
      )
      const base = q.replace(/(?:তে|\u09af\u09bcে?|\u09dfে?|ে)$/u, '')
      const stem =
        base !== q && base.length > 1
          ? search(base).find(
              (p) =>
                normal(p.name) === normal(base) &&
                (!dis || normal(p.district) === normal(dis)),
            )
          : null
      const match =
        exact.find((p) => normal(p.name) === normal(q)) ||
        exact[0] ||
        stem ||
        (results.length === 1 ? results[0] : null)
      if (!match) {
        missed.push(raw)
        continue
      }
      matched.push({
        ...match,
        date: date || '',
        vehicle: vehicle?.[0] || 'বাস',
      })
    }
  }
  return { matched: distinctLegs(matched), missed }
}
function coordinates(raw) {
  if (!raw) return null
  if (typeof raw === 'string') {
    const [y, x] = raw
      .replace('geo:', '')
      .replaceAll('°', '')
      .split(',')
      .map(Number)
    return Number.isFinite(x + y) ? [x, y] : null
  }
  return raw.latLng
    ? coordinates(raw.latLng)
    : raw.latitudeE7 != null
      ? [raw.longitudeE7 / 1e7, raw.latitudeE7 / 1e7]
      : null
}
export function readTimeline(json, year) {
  const entries = Array.isArray(json)
    ? json
    : json.semanticSegments || json.timelineObjects || json.locations
  if (!Array.isArray(entries)) throw Error('Timeline.json ফাইলের গঠন মেলেনি।')
  let ignored = 0
  const stops = []
  let previous, previousAt
  for (const item of entries) {
    const visit = item.visit || item.placeVisit
    const loc = visit?.topCandidate || visit?.location || item
    if (/HOME|WORK/i.test(loc.semanticType || loc.placeLocationType || '')) {
      ignored++
      continue
    }
    const at =
      item.startTime ||
      visit?.duration?.startTimestamp ||
      item.timestamp ||
      Number(item.timestampMs)
    const stamp = Date.parse(
      typeof at === 'number' ? new Date(at).toString() : at,
    )
    if (!Number.isFinite(stamp)) continue
    const date = new Date(stamp + 21600000).toISOString().slice(0, 10)
    if (!date.startsWith(year + '-')) continue
    const coords = coordinates(loc.placeLocation || loc)
    if (
      !coords ||
      coords[0] < 87.9 ||
      coords[0] > 92.8 ||
      coords[1] < 20.5 ||
      coords[1] > 26.7
    ) {
      ignored++
      continue
    }
    if (
      previous &&
      Math.abs(coords[0] - previous[0]) + Math.abs(coords[1] - previous[1]) <
        0.014 &&
      Math.abs(stamp - previousAt) < 3600000
    )
      continue
    previous = coords
    previousAt = stamp
    let best,
      km = 12
    for (const p of places) {
      if (
        Math.abs(coords[0] - p.coords[0]) > 0.13 ||
        Math.abs(coords[1] - p.coords[1]) > 0.12
      )
        continue
      const d = distance(coords, p.coords)
      if (d < km) {
        km = d
        best = p
      }
    }
    if (!best) {
      ignored++
      continue
    }
    stops.push({ ...best, date, stamp })
  }
  const unique = distinctLegs(stops.sort((a, b) => a.stamp - b.stamp))
  return { matched: unique, ignored }
}
export function optimize(list, home) {
  const rest = [...list],
    ordered = []
  let start = home || rest.shift()
  if (!home && start) ordered.push(start)
  while (rest.length) {
    const costs = rest.map((p) => distance(start.coords, p.coords))
    start = rest.splice(costs.indexOf(Math.min(...costs)), 1)[0]
    ordered.push(start)
  }
  return ordered
}
