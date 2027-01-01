import test from 'node:test'
import assert from 'node:assert/strict'
import {
  readText,
  readTimeline,
  regionOf,
  regions,
  optimize,
} from '../src/quick.js'
import { districts } from '../src/places.js'
import { guide } from '../src/guide.js'
import { plan, timeline } from '../src/route.js'
import { follow } from '../src/meter.js'
test('every district has guide data and a division', () => {
  assert.equal(guide.length, 64)
  for (const { d, spot, food } of guide)
    assert.ok(d && spot && food && regions.slice(1).includes(regionOf(d)))
})
test('multi-stop entry preserves repeats, date, vehicle and reports unknowns', () => {
  const result = readText(
    '2024-02-29 ঢাকা থেকে সিলেট ট্রেনে\nSylhet → Jaflong → Dhaka, invalid\n2023-02-29 কুমিল্লা',
    '2024',
  )
  assert.deepEqual(
    result.matched.map((p) => p.name),
    ['ঢাকা', 'সিলেট', 'জাফলং', 'ঢাকা'],
  )
  assert.equal(result.matched[1].vehicle, 'ট্রেন')
  assert.equal(result.matched[1].date, '2024-02-29')
  assert.equal(result.missed.length, 2)
})
test('import sorts visits, checks Bangladesh year, excludes marked home and removes GPS precision', () => {
  const item = (at, latLng, semanticType) => ({
    startTime: at,
    visit: { topCandidate: { placeLocation: { latLng }, semanticType } },
  })
  const result = readTimeline(
    {
      semanticSegments: [
        item('2025-03-01T00:00:00Z', '24.8901°, 91.8701°'),
        item('2025-01-02T00:00:00Z', '23.7506°, 90.3902°', 'TYPE_HOME'),
        item('2024-12-31T18:00:05Z', '23.7501°, 90.3901°'),
        item('2024-09-01T00:00:00Z', '23.7376°, 90.3863°'),
      ],
    },
    '2025',
  )
  assert.deepEqual(
    result.matched.map((p) => p.district),
    ['ঢাকা', 'সিলেট'],
  )
  assert.notEqual(result.matched[0].coords[0], 90.3901)
  assert.equal(result.matched[0].date, '2025-01-01')
  assert.equal(result.ignored, 1)
})
test('privacy also removes a return to the starting place', () => {
  const [a, b, c] = districts
  assert.deepEqual(plan(a, [b, c, a], true).stops, [b, c])
  assert.deepEqual(optimize([c, a, b], a)[0], a)
})
test('timeline counter follows the full distance, ends on overview', () => {
  const route = plan(districts[0], districts.slice(1, 21)),
    map = timeline(route)
  let last = 0
  for (let i = 0; i <= 1000; i++) {
    const pos = follow(map, i / 1000)
    assert.ok(pos.km >= last && pos.span > 0 && Number.isFinite(pos.x))
    last = pos.km
  }
  assert.equal(last, route.total)
  assert.equal(follow(map, 1).summary, 1)
})

test('Bangla dates, natural phrases and vehicle names', () => {
  const { matched, missed } = readText(
    '২০২৪-০২-২৯ আমি ঢাকায় গিয়েছিলাম, তারপর ট্রেনে সিলেটে গিয়েছি',
    '2024',
  )
  assert.deepEqual(missed, [])
  assert.deepEqual(
    matched.map((x) => x.name),
    ['ঢাকা', 'সিলেট'],
  )
  assert.equal(matched[1].vehicle, 'ট্রেন')
})
