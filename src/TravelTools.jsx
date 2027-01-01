import { useState } from 'react'
import { distance } from '@turf/distance'
import {
  Map,
  Globe,
  Camera,
  BookOpen,
  TrainFront,
  Compass,
  Gamepad2,
  Route,
  CalendarDays,
  Bookmark,
  LocateFixed,
  Plus,
  Download,
  ArrowUp,
  ArrowDown,
  X,
} from 'lucide-react'
import { districts, places, bn, normal, attractions } from './places'
import { guide, tips, routeLink } from './guide'
import { optimize, regionOf, regions, readText } from './quick'
import { plan } from './route'
import Atlas from './Atlas'
import Rail from './Rail'
import Play from './Play'
const modes = [
  'ভ্রমণ গাইড',
  'ট্রিপ প্ল্যানার',
  'বাংলাদেশ',
  'বিশ্ব',
  'ছবির ম্যাপ',
  'পাসপোর্ট',
  'রুট',
  'ট্রেন',
  'খেলি',
  'সংগ্রহ',
]
const icons = [
  Compass,
  CalendarDays,
  Map,
  Globe,
  Camera,
  BookOpen,
  Route,
  TrainFront,
  Gamepad2,
  Bookmark,
]
const categories = [
  'সব ধরন',
  'পাহাড় ও ঝরনা',
  'সৈকত ও দ্বীপ',
  'নদী, হাওর ও লেক',
  'বন ও বাগান',
  'ইতিহাস ও স্থাপনা',
  'অন্যান্য',
]
const kindOf = (i) =>
  [
    [0, 8, 15, 16, 20, 24, 27, 33, 34, 36, 37, 38, 39, 40, 42, 52, 53],
    [4, 6, 21, 22, 23, 25, 26, 28, 29, 30, 31, 32, 65, 66, 67],
    [3, 5, 7, 10, 11, 12, 18, 19, 35, 47, 48, 51, 68],
    [1, 2, 9, 13, 14, 17, 49, 56, 57, 58],
    [41, 43, 44, 45, 46, 50, 54, 59, 60, 61, 62, 63, 69],
    [],
  ].findIndex((arr, k) => k === 5 || arr.includes(i)) + 1
function Explore({ filtered, query, add, category, foods }) {
  const items = foods
    ? filtered
    : attractions
        .map((p, i) => ({
          p,
          kind: kindOf(i),
          g: filtered.find((x) => x.d.name === p.district),
        }))
        .filter(
          ({ p, kind, g }) =>
            g &&
            (!category || kind === category) &&
            (!query ||
              normal(
                [p.name, p.alias, p.district, g.d.alias].join(' '),
              ).includes(normal(query))),
        )
  return (
    <div className="tile-list printable">
      {items.map((item) => {
        const { d, food } = foods ? item : item.g
        const p = foods ? d : item.p
        return (
          <article key={p.name}>
            <small>
              {d.name} ·{' '}
              {foods ? regionOf(d) + ' বিভাগ' : categories[item.kind]}
            </small>
            <h4>{foods ? food : p.name}</h4>
            <div className="row-title">
              <a
                href={
                  foods
                    ? 'https://www.google.com/maps/search/?api=1&query=' +
                      encodeURIComponent(food + ' ' + d.name + ' Bangladesh')
                    : routeLink(d, p)
                }
                target="_blank"
                rel="noreferrer"
              >
                {foods ? 'ম্যাপে খোঁজো' : 'সদর থেকে পথ'}
              </a>
              <button className="example" onClick={() => add([p])}>
                রুটে যোগ করো
              </button>
            </div>
          </article>
        )
      })}
      {!items.length && <p>এখানে কিছু মেলেনি। অন্য নাম বা বিভাগ বেছে নাও।</p>}
    </div>
  )
}
function Overview({ book, update, add, openPlan }) {
  const [section, Section] = useState(0),
    [category, Category] = useState(0),
    [q, Q] = useState(''),
    [group, G] = useState(''),
    [pos, P] = useState(),
    [message, M] = useState(''),
    [filter, F] = useState(0)
  function nearby() {
    if (!navigator.geolocation)
      return M('লোকেশন পাওয়া যাচ্ছে না। জেলা ধরে খোঁজো।')
    M('তোমার অবস্থান খুঁজছি…')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        P([coords.longitude, coords.latitude])
        M('জেলা সদরগুলোর আনুমানিক দূরত্ব অনুযায়ী সাজানো।')
        G('')
        Q('')
        F(0)
      },
      () => M('অবস্থান পাওয়া যায়নি। জেলা ধরে খোঁজো।'),
      { timeout: 10000 },
    )
  }
  const current = new Date().getMonth() + 1
  const recommended =
    current >= 6 && current <= 9
      ? [60, 27, 61, 35, 22, 51]
      : current >= 10 || current < 3
        ? [11, 0, 1, 50, 49, 54]
        : [53, 44, 13, 35, 61, 62]
  const filtered = guide
    .filter(
      (g, i) =>
        (!group || group === regionOf(g.d)) &&
        (!q ||
          normal(
            [
              g.d.name,
              g.d.alias,
              g.spot,
              g.food,
              ...g.points.map((p) => p.name + ' ' + p.alias),
              ...g.areas.map((p) => p.name),
            ].join(' '),
          ).includes(normal(q))) &&
        (!filter ||
          (filter === 1 ? recommended.includes(i) : book.includes(g.d.name))),
    )
    .sort((a, b) =>
      pos ? distance(pos, a.d.coords) - distance(pos, b.d.coords) : 0,
    )
  return (
    <>
      <div className="choices">
        {['জেলা পরিচিতি', 'দর্শনীয় স্থান', 'খাবার ও পণ্য'].map((label, i) => (
          <button
            key={label}
            aria-pressed={section === i}
            onClick={() => {
              Section(i)
              Category(0)
              Q('')
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <h3>
        {
          ['বাংলাদেশের ৬৪ জেলা', 'কোথায় ঘুরবে', 'জেলাভিত্তিক খাবার ও পণ্য'][
            section
          ]
        }
      </h3>
      <div className="tool-bar">
        <input
          type="search"
          placeholder="জেলা, খাবার, পণ্য বা স্থান"
          aria-label="গাইড খোঁজো"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        <select
          aria-label="গাইডের বিভাগ"
          value={group}
          onChange={(e) => G(e.target.value)}
        >
          <option value="">সব বিভাগ</option>
          {regions.slice(1).map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        {section === 1 && (
          <select
            style={{ width: 'auto', maxWidth: '100%' }}
            aria-label="জায়গার ধরন"
            value={category}
            onChange={(e) => Category(+e.target.value)}
          >
            {categories.map((k, i) => (
              <option key={k} value={i}>
                {k}
              </option>
            ))}
          </select>
        )}
        <button className="secondary" onClick={nearby}>
          <LocateFixed size={16} />
          কাছাকাছি
        </button>
      </div>
      <div className="chips">
        {['সব জেলা', 'এই মাসের বাছাই', 'সেভ করা'].map((s, i) => (
          <button
            key={s}
            aria-pressed={filter === i}
            onClick={() => {
              F(i)
              G('')
              Q('')
              P(null)
              M('')
            }}
          >
            {s}
          </button>
        ))}
      </div>
      {message && <p role="status">{message}</p>}
      <button className="example" onClick={() => window.print()}>
        তালিকা প্রিন্ট / PDF
      </button>
      {section ? (
        <Explore
          filtered={filtered}
          query={q}
          foods={section === 2}
          category={category}
          add={add}
        />
      ) : (
        <div className="tile-list printable">
          {filtered.map(({ d, spot, food, points, areas }) => (
            <article key={d.name}>
              <div className="row-title">
                <small>
                  {regionOf(d)} বিভাগ{' '}
                  {pos
                    ? '· ' + bn(Math.round(distance(pos, d.coords))) + ' কিমি'
                    : ''}
                </small>
                <button
                  aria-label={d.name + ' সেভ'}
                  onClick={() =>
                    update(
                      book.includes(d.name)
                        ? book.filter((n) => n !== d.name)
                        : [...book, d.name],
                    )
                  }
                >
                  <Bookmark
                    size={19}
                    fill={book.includes(d.name) ? 'currentColor' : 'none'}
                  />
                </button>
              </div>
              <h4>{d.name}</h4>
              <p>{spot}</p>
              <small>স্থানীয় স্বাদ ও পণ্য · {food}</small>
              <details>
                <summary>জায়গা ও যাতায়াত</summary>
                <a
                  href={routeLink(d, spot + ', ' + d.name)}
                  target="_blank"
                  rel="noreferrer"
                >
                  জেলা সদর থেকে {spot} যাওয়ার পথ
                </a>
                <div className="chips">
                  {points.concat(areas).map((p) => (
                    <button key={p.coords.join()} onClick={() => add([p])}>
                      <Plus size={12} />
                      {p.name}
                    </button>
                  ))}
                </div>
              </details>
              <div className="row-title">
                <button className="example" onClick={() => add([d])}>
                  রুটে যোগ করো
                </button>
                <button className="example" onClick={() => openPlan(d)}>
                  প্ল্যান করো
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {!section && !filtered.length && <p>এই বাছাইয়ে কোনো জেলা পাওয়া যায়নি।</p>}
      <h3>ভ্রমণ নোট</h3>
      {tips.map(([title, text]) => (
        <details key={title}>
          <summary>{title}</summary>
          {text}
        </details>
      ))}
    </>
  )
}
function Planner({ route, start, useRoute, year }) {
  const [from, R] = useState(() => {
    const i = places.findIndex(
      (d) => String(d.coords) === String(route.stops[0]?.coords),
    )
    return i >= 0 ? i : 12
  })
  const [dest, D] = useState(start ? [start] : route.stops.slice(1)),
    [days, N] = useState(3),
    [people, P] = useState(2),
    [budget, B] = useState(''),
    [back, H] = useState(true),
    [type, T] = useState(1),
    [q, Q] = useState(''),
    [msg, M] = useState('')
  const first = places[from],
    stops =
      back && dest.length && String(dest.at(-1).coords) !== String(first.coords)
        ? [...dest, first]
        : dest
  const itinerary = plan(first, stops)
  const km = itinerary.total
  const estimates = [
    [2.4, 400, 900],
    [4, 700, 1800],
    [8, 1200, 3500],
  ].map(([travel, meal, stay]) => [
    Math.round(travel * km * people),
    meal * days * people,
    Math.ceil(people / 2) * stay * (days - 1),
  ])
  const totals = estimates.map((row) => row.reduce((a, b) => a + b, 0))
  const level = budget
    ? Math.max(
        0,
        totals.findLastIndex((n) => n <= +budget),
      )
    : type
  function parse() {
    const number = (s) => +s.replace(/[০-৯]/g, (x) => '০১২৩৪৫৬৭৮৯'.indexOf(x))
    const input = q
      .replace(/[০-৯]/g, (x) => number(x))
      .replace(/(\d),(?=\d{3}\s*টাকা)/g, '$1')
    const days = input.match(/(\d+)\s*দিন/),
      money = input.match(/(\d+)\s*টাকা/),
      ppl = input.match(/(\d+)\s*জন/)
    if (days) N(Math.max(1, Math.min(60, +days[1])))
    if (ppl) P(Math.max(1, Math.min(100, +ppl[1])))
    if (money) B(+money[1])
    const parsed = readText(
      input
        .replace(/\d+\s*(দিনে?র?|টাকা(?:য়)?|জনের|জন|টাকা)/g, ',')
        .replace(
          /(^|\s)(জন্য|ঘুরতে|চাই|যেতে|ট্রিপ|বাজেট|প্ল্যান|করে|দাও)(?=\s|$)/g,
          ' ',
        ),
      year,
    )
    const items = parsed.matched.slice()
    if (items.length > 1) {
      const origin = items.shift()
      R(places.findIndex((d) => String(d.coords) === String(origin.coords)))
    }
    if (items.length) D(items)
    M(
      parsed.missed.length
        ? 'চিনতে পারিনি · ' + parsed.missed.join(', ')
        : items.length
          ? 'তোমার লেখা থেকে প্ল্যান তৈরি হয়েছে।'
          : 'একটি গন্তব্য বেছে নাও।',
    )
  }
  function move(i, n) {
    const arr = [...dest]
    arr.splice(i + n, 0, arr.splice(i, 1)[0])
    D(arr)
  }
  return (
    <>
      <h3>দিন, পথ আর খরচ</h3>
      <div className="tool-bar">
        <input
          aria-label="এক লাইনে প্ল্যান"
          value={q}
          onChange={(e) => Q(e.target.value)}
          placeholder="ঢাকা থেকে সিলেট, জাফলং, ৩ দিন, ২ জন, ৯০০০ টাকা"
        />
        <button className="primary" onClick={parse}>
          প্ল্যান বানাও
        </button>
      </div>
      {msg && <p>{msg}</p>}
      <div className="tool-bar">
        <label>
          শুরু
          <select value={from} onChange={(e) => R(+e.target.value)}>
            {places.map((d, i) => (
              <option key={i} value={i}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          গন্তব্য যোগ
          <select
            value=""
            onChange={(e) => {
              if (e.target.value !== '') D([...dest, places[+e.target.value]])
            }}
          >
            <option value="">বেছে নাও</option>
            {places.map((d, i) => (
              <option key={i} value={i}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          দিন
          <input
            type="number"
            min={1}
            max={60}
            value={days}
            onChange={(e) => N(Math.max(1, Math.min(60, +e.target.value)))}
          />
        </label>
        <label>
          ভ্রমণকারী
          <input
            type="number"
            min={1}
            max={100}
            value={people}
            onChange={(e) => P(Math.max(1, Math.min(100, +e.target.value)))}
          />
        </label>
        <label>
          মোট বাজেট (৳)
          <input
            type="number"
            min={0}
            value={budget}
            onChange={(e) => B(e.target.value)}
          />
        </label>
      </div>
      <div className="choices">
        {['সাশ্রয়ী', 'মাঝারি', 'আরামদায়ক'].map((t, i) => (
          <button
            key={t}
            aria-pressed={level === i}
            onClick={() => {
              T(i)
              B('')
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="tool-bar">
        <label className="inline-check">
          <input
            type="checkbox"
            checked={back}
            onChange={(e) => H(e.target.checked)}
          />
          শুরুতে ফিরব
        </label>
        <button className="secondary" onClick={() => D(optimize(dest, first))}>
          কাছেরটি আগে
        </button>
        <button
          className="example"
          onClick={() => {
            D([])
            Q('')
            M('')
          }}
        >
          খালি করো
        </button>
      </div>
      {dest.length > 0 && (
        <div className="printable">
          <h4>
            {first.name} থেকে ভ্রমণ · {bn(days)} দিন · {bn(people)} জন
          </h4>
          {dest.map((d, i) => (
            <div className="stage" key={i}>
              <div>
                <strong>
                  {bn(i + 1)}. {d.name}
                </strong>
                <small> · {bn(Math.round(itinerary.legs[i].km))} কিমি</small>
              </div>
              <button
                disabled={!i}
                aria-label="আগে নাও"
                onClick={() => move(i, -1)}
              >
                <ArrowUp size={17} />
              </button>
              <button
                disabled={i === dest.length - 1}
                aria-label="পরে নাও"
                onClick={() => move(i, 1)}
              >
                <ArrowDown size={17} />
              </button>
              <button
                aria-label="সরাও"
                onClick={() => D(dest.filter((_, j) => j !== i))}
              >
                <X size={17} />
              </button>
            </div>
          ))}
          <div className="tile-list">
            {Array.from({ length: days }, (_, i) => {
              const chunk = dest.slice(
                Math.floor((i * dest.length) / days),
                Math.max(
                  Math.floor(((i + 1) * dest.length) / days),
                  Math.floor((i * dest.length) / days) + 1,
                ),
              )
              const d = chunk.at(-1),
                entry = guide.find((g) => g.d.name === d?.district)
              return (
                <article key={i}>
                  <b>
                    দিন {bn(i + 1)} · {chunk.map((p) => p.name).join(' – ')}
                  </b>
                  <p>
                    {entry?.points[i % Math.max(1, entry.points.length)]
                      ?.name || entry?.spot}
                  </p>
                  <small>
                    {i === days - 1 && back
                      ? 'ফিরে আসো · ' + first.name
                      : 'থাকার এলাকা · ' + d.district + ' সদর'}
                  </small>
                </article>
              )
            })}
          </div>
          <div className="cost">
            <h4>
              আনুমানিক {bn(Math.round(km))} কিমি · ৳{bn(totals[level])}
            </h4>
            <p>
              {estimates[level]
                .map((n, i) => ['যাতায়াত', 'খাবার', 'থাকা'][i] + ' ৳' + bn(n))
                .join(' · ')}
            </p>
            {budget && +budget < totals[0] && (
              <b>সাশ্রয়ী হিসাবেও বাজেট ছাড়াবে।</b>
            )}
            <p>
              সরলরেখার দূরত্ব ও দৈনিক খরচ ধরে প্রাথমিক হিসাব। আসল ভাড়া, প্রবেশমূল্য ও
              স্থানীয় খরচ যাচাই করো।
            </p>
          </div>
          <div className="tool-bar">
            <button className="primary" onClick={() => useRoute(first, stops)}>
              ভিডিওতে এই রুট নাও
            </button>
            <button className="secondary" onClick={() => window.print()}>
              প্রিন্ট / PDF
            </button>
          </div>
        </div>
      )}
    </>
  )
}
const key = 'ghurechi.collection.v2'
function getProfile() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {}
  } catch {
    return {}
  }
}
function Collection({ data, modify, route, config, restore }) {
  const [title, T] = useState(''),
    [district, D] = useState('ঢাকা'),
    [note, N] = useState(''),
    [type, Y] = useState('জায়গা')
  function exportData() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data)], { type: 'application/json' }),
    )
    const a = document.createElement('a')
    a.download = 'ghurechi-collection.json'
    a.href = url
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 3000)
  }
  return (
    <>
      <h3>আমার সংগ্রহ</h3>
      <p>এই ডিভাইসের ব্রাউজারে রাখা থাকবে। কোনো ব্যক্তিগত তথ্য পাবলিক করা হয় না।</p>
      <div className="tool-bar">
        <label>
          তোমার নাম
          <input
            value={data.name}
            onChange={(e) => modify({ name: e.target.value })}
          />
        </label>
        <button className="secondary" onClick={exportData}>
          <Download size={16} />
          তথ্য নামাও
        </button>
      </div>
      <div className="cost">
        {bn(data.bd.length)} জেলা · {bn(data.world.length)} দেশ ও অঞ্চল ·{' '}
        {bn(data.book.length)} সেভ করা জেলা ·{' '}
        {bn(Object.values(data.records).filter((n) => n >= 4).length)} পদক
      </div>
      <h4>ভ্রমণের তালিকা</h4>
      <button
        disabled={!route.stops.length}
        className="secondary"
        onClick={() =>
          modify({
            routes: [
              {
                year: config.year,
                title: config.title,
                home:
                  route.stops[0]?.id == null && route.stops.length > 1
                    ? route.stops[0]
                    : null,
                stops:
                  route.stops[0]?.id == null && route.stops.length > 1
                    ? route.stops.slice(1)
                    : route.stops,
              },
              ...data.routes,
            ],
          })
        }
      >
        এখনকার রুট সেভ করো
      </button>
      {data.routes.map((r, i) => (
        <div key={i} className="stage">
          <div>
            {r.title} · {bn(r.stops.length + (r.home ? 1 : 0))} স্থান
          </div>
          <button onClick={() => restore(r)}>খোলো</button>
          <button
            aria-label="রুট মুছো"
            onClick={() =>
              modify({ routes: data.routes.filter((_, j) => j !== i) })
            }
          >
            <X size={16} />
          </button>
        </div>
      ))}
      <h4>আমার এলাকার খবর</h4>
      <div className="tool-bar">
        <select value={type} onChange={(e) => Y(e.target.value)}>
          <option>জায়গা</option>
          <option>খাবার</option>
          <option>পণ্য</option>
        </select>
        <select value={district} onChange={(e) => D(e.target.value)}>
          {districts.map((d) => (
            <option key={d.name}>{d.name}</option>
          ))}
        </select>
        <input
          placeholder="নাম"
          value={title}
          onChange={(e) => T(e.target.value)}
        />
      </div>
      <textarea
        value={note}
        onChange={(e) => N(e.target.value)}
        placeholder="কীভাবে যাবে, কখন যাবে, কত খরচ বা অন্য তথ্য"
      />
      <button
        className="primary"
        disabled={!title.trim()}
        onClick={() => {
          modify({ notes: [{ title, district, type, note }, ...data.notes] })
          N('')
          T('')
        }}
      >
        নোট রাখো
      </button>
      {data.notes.map((n, i) => (
        <div key={i} className="stage">
          <div>
            {n.title} · {n.district} · {n.type}
            <p>{n.note}</p>
          </div>
          <button
            onClick={() =>
              modify({ notes: data.notes.filter((_, j) => j !== i) })
            }
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </>
  )
}
export default function TravelTools({ route, config, add, replace, restore }) {
  const [tab, V] = useState(0),
    [start, From] = useState(null),
    [feedback, F] = useState(''),
    [data, S] = useState(() => ({
      world: [],
      bd: [],
      stamps: [],
      name: '',
      notes: [],
      routes: [],
      records: {},
      book: [],
      ...getProfile(),
    }))
  // Keep large photo canvases in memory only for the current page.
  const [designs, setDesigns] = useState({})
  const mode = modes[tab]
  function modify(patch) {
    const next = { ...data, ...patch }
    S(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      F('ব্রাউজারে সেভ করা যায়নি।')
    }
  }
  const names = route.stops.map((p) => p.district)
  return (
    <section className="tools" id="tools">
      <div className="mx-auto max-w-[1080px]">
        <h2>বাংলাদেশ ঘুরে দেখি</h2>
        <p className="tool-intro">
          ভ্রমণ সাজাও, নিজের ম্যাপ বানাও অথবা খেলতে খেলতে দেশ চেনো।
        </p>
        <nav className="tool-nav" aria-label="ভ্রমণের সরঞ্জাম">
          {modes.map((m, i) => {
            const Icon = icons[i]
            return (
              <button
                key={m}
                aria-pressed={tab === i}
                onClick={() => {
                  V(i)
                  F('')
                  From(null)
                }}
              >
                <Icon size={21} />
                {m}
              </button>
            )
          })}
        </nav>
        <div className="panel">
          {feedback && <p role="status">{feedback}</p>}
          {tab === 0 && (
            <Overview
              book={data.book}
              update={(book) => modify({ book })}
              add={add}
              openPlan={(d) => {
                From(d)
                V(1)
                document.querySelector('#tools').scrollIntoView()
              }}
            />
          )}
          {tab === 1 && (
            <Planner
              start={start}
              route={route}
              year={config.year}
              useRoute={replace}
            />
          )}
          {tab >= 2 && tab <= 6 && (
            <>
              {[2, 5].includes(tab) && names.length > 0 && (
                <button
                  className="example"
                  onClick={() =>
                    modify({
                      bd: [...new Set([...data.bd, ...names])],
                      stamps: [
                        ...new Set([
                          ...data.stamps,
                          ...names,
                          ...route.stops
                            .filter((p) => !p.custom && !p.local)
                            .map((p) => p.name),
                        ]),
                      ],
                    })
                  }
                >
                  বর্তমান রুট থেকে যোগ করো
                </button>
              )}
              <Atlas
                key={mode}
                design={designs[mode] || {}}
                edit={(patch) =>
                  setDesigns((prev) => ({
                    ...prev,
                    [mode]: { ...prev[mode], ...patch },
                  }))
                }
                mode={mode}
                makeVideo={(list) => replace(null, list)}
                route={route}
                config={config}
                profile={data.name}
                onProfile={(name) => modify({ name })}
                initial={data}
                visit={(k, v) => modify({ [k]: v })}
              />
            </>
          )}
          {tab === 7 && <Rail />}
          {tab === 8 && (
            <Play
              records={data.records}
              update={(records) => modify({ records })}
            />
          )}
          {tab === 9 && (
            <Collection
              route={route}
              data={data}
              config={config}
              modify={modify}
              restore={restore}
            />
          )}
        </div>
      </div>
    </section>
  )
}
