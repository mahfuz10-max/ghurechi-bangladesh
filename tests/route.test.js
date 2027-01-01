import { test } from 'node:test'
import assert from 'node:assert/strict'
import { districts, places, search, atPoint } from '../src/places.js'
import { plan, pose, timeline, point, lngLat, curve } from '../src/route.js'
const home = districts[12],
  destinations = [districts[61], places[64], districts[11]]
test('districts, attractions and alternate spellings', () => {
  assert.equal(new Set(districts.map((p) => p.name)).size, 64)
  assert.equal(places.length, 656)
  for (const p of places) {
    assert.ok(search(p.name).includes(p))
    assert.equal(atPoint(p.coords).district, p.district)
  }
  assert.equal(search('chattogram')[0].name, 'চট্টগ্রাম')
  assert.equal(search("cox's bazar")[0].name, 'কক্সবাজার')
  assert.equal(atPoint([90.301, 23.77]).district, 'ঢাকা')
  assert.equal(atPoint([0, 0]), null)
})
test('hidden home is absent from stops, legs, distance and camera', () => {
  const hidden = plan(home, destinations, true)
  assert.deepEqual(hidden, plan(null, destinations, false))
  assert.equal(hidden.count, 3)
  assert.equal(plan(home, destinations).count, 4)
  assert.ok(hidden.total < plan(home, destinations).total)
  assert.ok(hidden.longest.km > 0)
})
test('kilometres are monotone and camera stays finite', () => {
  for (const trips of [
    [home],
    [home, home],
    destinations,
    [home, ...destinations, home],
  ]) {
    const route = plan(null, trips),
      t = timeline(route)
    let km = 0
    for (let i = 0; i <= 450; i++) {
      const v = pose(t, i / 450)
      assert.ok(v.km >= km && v.span > 0 && Number.isFinite(v.x + v.y))
      km = v.km
    }
    assert.equal(km, route.total)
    assert.equal(pose(t, 1).summary, 1)
  }
})
test('curves and projection preserve their endpoints', () => {
  const a = point(home.coords),
    b = point(destinations[0].coords)
  assert.deepEqual(curve(a, b, 0), a)
  assert.deepEqual(curve(a, b, 1), b)
  assert.ok(Math.abs(lngLat(a)[1] - home.coords[1]) < 1e-8)
})

import { changeDate, validYear, defaultTitle, digits } from '../src/year.js'
test('annual recap supports Bangla digits, dates and leap years', () => {
  assert.equal(defaultTitle('2023'), 'আমার ২০২৩ সালের ভ্রমণ')
  assert.equal(digits('১৯৯৯'), '1999')
  assert.equal(changeDate('2024-02-29', '2025'), '')
  assert.equal(changeDate('2024-02-29', '2028'), '2028-02-29')
  assert.equal(changeDate('2024-03-03', '1998'), '1998-03-03')
  assert.ok(validYear('2022') && !validYear('223'))
})
