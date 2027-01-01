import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Download, Camera, Trash2 } from 'lucide-react'
import bd from './districts.json'
import world from './world.json'
import { bn, districts, places, normal } from './places'
import { regions, regionOf } from './quick'
import { point } from './route'

const maps = { বাংলাদেশ: bd.features, বিশ্ব: world.features }
export const countryNames = world.features.map((f) => f.properties.NAME_BN)
export function geometry(features, global = false) {
  const xs = [],
    ys = []
  const project = ([x, y]) => (global ? [x, -y] : point([x, y]))
  const data = features.map(({ geometry: g }) =>
    (g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates]).flatMap(
      (poly) =>
        poly.map((ring) =>
          ring.map((v) => {
            const [x, y] = project(v)
            xs.push(x)
            ys.push(y)
            return [x, y]
          }),
        ),
    ),
  )
  const xmin = Math.min(...xs),
    xmax = Math.max(...xs),
    ymin = Math.min(...ys),
    ymax = Math.max(...ys)
  const scale = Math.min(
    1110 / (xmax - xmin),
    (global ? 600 : 1120) / (ymax - ymin),
  )
  const xy = (v) => [
    600 + (v[0] - (xmin + xmax) / 2) * scale,
    (global ? 470 : 728) + (v[1] - (ymin + ymax) / 2) * scale,
  ]
  return {
    project: (p) => xy(project(p)),
    paths: data.map((rings, i) => {
      const path = new Path2D()
      const xx = [],
        yy = []
      rings.forEach((r) => {
        r.forEach((v, j) => {
          const [x, y] = xy(v)
          xx.push(x)
          yy.push(y)
          if (j) path.lineTo(x, y)
          else path.moveTo(x, y)
        })
        path.closePath()
      })
      const x = Math.min(...xx),
        y = Math.min(...yy),
        w = Math.max(...xx) - x,
        h = Math.max(...yy) - y
      return {
        path,
        x,
        y,
        w,
        h,
        label: global
          ? [x + w / 2, y + h / 2]
          : xy(project(districts[i].coords)),
      }
    }),
  }
}
function cover(c, img, x, y, w, h) {
  const r = Math.max(w / img.width, h / img.height)
  c.drawImage(
    img,
    x + (w - img.width * r) / 2,
    y + (h - img.height * r) / 2,
    img.width * r,
    img.height * r,
  )
}
export async function save(canvas, name) {
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, 'image/png'),
  )
  if (!blob) throw Error('PNG')
  const a = document.createElement('a')
  a.download = 'ghurechi-' + name + '.png'
  a.href = URL.createObjectURL(blob)
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
function textColor(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((x) => parseInt(x, 16))
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? '#102924' : '#fff'
}
const palettes = [
  ['#fff8e4', '#0a4434', '#178a61', '#d8e7d5', '#ea8743'],
  ['#092a2e', '#fff9df', '#dba843', '#285054', '#ff725e'],
  ['#f1f6fb', '#193254', '#4985bf', '#cadbec', '#b04470'],
]
export default function Atlas({
  route,
  config,
  mode,
  visit,
  initial,
  profile,
  onProfile,
  design,
  edit,
  makeVideo,
}) {
  const worldMap = mode === 'বিশ্ব',
    passport = mode === 'পাসপোর্ট',
    photos = mode === 'ছবির ম্যাপ',
    trip = mode === 'রুট'
  const [globe, G] = useState(false),
    [busy, setBusy] = useState(false),
    [saving, setSaving] = useState(false),
    [q, Q] = useState(''),
    [page, B] = useState(0),
    [pick, A] = useState([]),
    [scope, D] = useState(''),
    [error, E] = useState('')
  const {
    style = 0,
    labels = !photos && !worldMap,
    images = {},
    portrait,
    custom = '',
    title: heading = '',
    size = 0,
  } = design
  const P = (images) => edit({ images }),
    I = (portrait) => edit({ portrait }),
    L = (labels) => edit({ labels })
  const global = worldMap || (passport && globe)
  const list = global
    ? countryNames
    : passport
      ? places.filter((p) => !p.local).map((p) => p.name)
      : districts.map((d) => d.name)
  const names = initial[global ? 'world' : passport ? 'stamps' : 'bd']
  const draw = useMemo(
    () => geometry(global ? maps.বিশ্ব : maps.বাংলাদেশ, global),
    [global],
  )
  const ref = useRef()
  const height = passport ? 1500 : global ? 900 : 1450
  const [widthPx, heightPx] = [
    [1200, height],
    [1080, 1080],
    [1080, 1920],
  ][size]
  const scale = Math.min(widthPx / 1200, heightPx / height)
  const dx = (widthPx - 1200 * scale) / 2,
    dy = (heightPx - height * scale) / 2
  const title = trip
    ? 'আমার ভ্রমণপথ'
    : photos
      ? 'ছবিতে আমার বাংলাদেশ'
      : passport
        ? 'ভ্রমণ পাসপোর্ট'
        : global
          ? 'আমার বিশ্বভ্রমণ'
          : 'আমার বাংলাদেশ'
  const chosenDistricts =
    !passport && !worldMap && !trip
      ? (photos ? Object.keys(images) : names)
          .map((n) => districts.find((d) => d.name === n))
          .filter(Boolean)
      : []
  const pages = Math.max(1, Math.ceil(names.length / 12))
  function change(next) {
    visit(global ? 'world' : passport ? 'stamps' : 'bd', next)
    B(0)
  }
  const toggle = (n) => {
    if (!n) return
    if (photos) {
      A(pick.includes(n) ? pick.filter((p) => p !== n) : [...pick, n])
      return
    }
    change(names.includes(n) ? names.filter((p) => p !== n) : [...names, n])
  }
  async function photo(file, avatar) {
    if (!file) return
    setBusy(true)
    const img = new Image()
    img.src = URL.createObjectURL(file)
    try {
      await img.decode()
      const bitmap = document.createElement('canvas')
      bitmap.width = bitmap.height = 800
      cover(bitmap.getContext('2d'), img, 0, 0, 800, 800)
      if (avatar) I(bitmap)
      else {
        const next = { ...images }
        pick.forEach((n) => (next[n] = { bitmap, group: pick }))
        P(next)
        A([])
      }
      E('')
    } catch {
      E('ছবিটি লোড হয়নি। JPG বা PNG দাও।')
    } finally {
      URL.revokeObjectURL(img.src)
      setBusy(false)
    }
  }
  async function download() {
    E('')
    setSaving(true)
    try {
      await document.fonts.ready
      await save(
        ref.current,
        mode +
          '-' +
          config.year +
          (passport ? '-' + page : '') +
          '-' +
          widthPx +
          'x' +
          heightPx,
      )
    } catch {
      E('ছবি তৈরি করা যায়নি। অন্য আকার বেছে আবার চেষ্টা করো।')
    } finally {
      setSaving(false)
    }
  }
  useLayoutEffect(() => {
    const c = ref.current.getContext('2d'),
      [bg, ink, selectedColor, base, accentColor] = palettes[style],
      active = custom || selectedColor,
      accent = trip && custom ? custom : accentColor
    c.resetTransform()
    c.fillStyle = bg
    c.fillRect(0, 0, widthPx, heightPx)
    c.setTransform(scale, 0, 0, scale, dx, dy)
    c.fillStyle = bg
    c.fillRect(0, 0, 1200, height)
    function text(value, x, y, size, col = ink, width = 1020) {
      c.fillStyle = col
      c.font = '700 ' + size + 'px "Noto Sans Bengali Variable", sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(value, x, y, width)
    }
    text(heading.trim() || title, 600, 70, 54, ink, portrait ? 850 : 1050)
    text([profile, bn(config.year)].filter(Boolean).join('  ·  '), 600, 133, 32)
    if (portrait) {
      c.save()
      c.beginPath()
      c.arc(100, 94, 65, 0, 7)
      c.clip()
      cover(c, portrait, 35, 29, 130, 130)
      c.restore()
    }
    if (passport) {
      if (!page) {
        c.fillStyle = ink
        c.beginPath()
        c.roundRect(115, 220, 970, 1100, 55)
        c.fill()
        c.strokeStyle = '#ebcf86'
        c.lineWidth = 4
        c.strokeRect(162, 268, 876, 1004)
        text(global ? 'বিশ্বভ্রমণ' : 'বাংলাদেশ', 600, 456, 78, bg)
        text(profile || 'ভ্রমণ পাসপোর্ট', 600, 645, 56, bg, 795)
        text(bn(names.length) + ' টি সিল', 600, 942, 80, bg)
        text('ঘুরেছি বাংলাদেশ', 600, 1180, 37, bg)
      } else
        names.slice((page - 1) * 12, page * 12).forEach((n, i) => {
          const x = 245 + 355 * (i % 3),
            y = 332 + 295 * Math.floor(i / 3)
          c.save()
          c.translate(x, y)
          c.rotate(0.09 * ((i % 4) - 1.5))
          c.strokeStyle = i % 2 ? ink : active
          for (const r of [128, 116]) {
            c.beginPath()
            c.arc(0, 0, r, 0, Math.PI * 2)
            c.lineWidth = r === 128 ? 6 : 2
            c.stroke()
          }
          text('✦', 0, -60, 38, accent)
          text(n, 0, 1, 32, i % 2 ? ink : active, 214)
          text(bn(config.year), 0, 59, 27)
          c.restore()
        })
      text(page ? bn(page) + ' / ' + bn(pages) : '✦', 600, 1410, 33)
      return
    }
    const used = []
    draw.paths.forEach(({ path, label, w }, i) => {
      const name = list[i],
        selected = trip
          ? route.stops.some((p) => p.district === name)
          : photos
            ? !!images[name]
            : names.includes(name)
      c.fillStyle = selected ? active : base
      c.fill(path, 'evenodd')
      if (photos && images[name]) {
        const parts = images[name].group.map((n) => draw.paths[list.indexOf(n)])
        const x = Math.min(...parts.map((p) => p.x)),
          y = Math.min(...parts.map((p) => p.y))
        c.save()
        c.clip(path, 'evenodd')
        cover(
          c,
          images[name].bitmap,
          x,
          y,
          Math.max(...parts.map((p) => p.x + p.w)) - x,
          Math.max(...parts.map((p) => p.y + p.h)) - y,
        )
        c.restore()
      }
      c.strokeStyle = bg
      c.lineWidth = global ? 1 : 2
      c.stroke(path)
      if (!trip && labels && (!global || (selected && w > 15)))
        used.push([name, label, selected])
    })
    const positions = []
    function placeLabel(x, y, width, line, offsets) {
      const cx = Math.max(width / 2 + 8, Math.min(1192 - width / 2, x))
      for (const offset of offsets) {
        const cy = y + offset
        if (
          cy < 170 ||
          cy > height - 135 ||
          positions.some(
            ([px, py, w]) =>
              Math.abs(cx - px) < (width + w) / 2 + 3 &&
              Math.abs(cy - py) < line,
          )
        )
          continue
        positions.push([cx, cy, width])
        return [cx, cy]
      }
    }
    used
      .sort((a, b) => Number(b[2]) - Number(a[2]))
      .forEach(([name, [ax, ay], on]) => {
        c.font =
          '700 ' +
          (global ? 15 : 18) +
          'px "Noto Sans Bengali Variable", sans-serif'
        const w = Math.min(global ? 92 : 86, c.measureText(name).width)
        const loc = placeLabel(ax, ay, w, 21, [0, -21, 21, -42, 42])
        if (!loc) return
        const [x, y] = loc
        if (photos && on) {
          c.textAlign = 'center'
          c.textBaseline = 'middle'
          c.lineWidth = 4
          c.strokeStyle = '#001a18dc'
          c.font = '700 18px "Noto Sans Bengali Variable", sans-serif'
          c.strokeText(name, x, y, 86)
        }
        text(
          name,
          x,
          y,
          global ? 15 : 18,
          on ? (photos ? '#fff' : textColor(active)) : ink,
          global ? 92 : 86,
        )
      })
    if (trip) {
      const pts = route.stops.map((p) => draw.project(p.coords))
      pts.forEach(([x, y], i) => {
        if (!i) return
        const [u, v] = pts[i - 1]
        c.strokeStyle = accent
        c.lineWidth = 7
        c.beginPath()
        c.moveTo(u, v)
        c.quadraticCurveTo(
          (x + u) / 2 + 0.14 * (y - v),
          (y + v) / 2 - 0.14 * (x - u),
          x,
          y,
        )
        c.stroke()
      })
      pts.forEach(([x, y], i) => {
        c.fillStyle = ink
        c.beginPath()
        c.arc(x, y, 12, 0, 7)
        c.fill()
        text(bn(i + 1), x, y, 15, bg, 20)
        if (labels) {
          c.strokeStyle = bg
          c.lineWidth = 6
          c.font = '700 23px "Noto Sans Bengali Variable"'
          const name = route.stops[i].name
          const loc = placeLabel(
            x,
            y,
            Math.min(150, c.measureText(name).width),
            30,
            [-33, 34, -64, 65],
          )
          if (loc) {
            c.strokeText(name, ...loc, 150)
            text(name, ...loc, 23, ink, 150)
          }
        }
      })
    }
    const count = photos ? Object.keys(images).length : names.length
    text(
      trip
        ? bn(route.count) +
            ' জেলা  ·  আনুমানিক ' +
            bn(Math.round(route.total)) +
            ' কিমি'
        : bn(count) +
            ' / ' +
            bn(list.length) +
            (global ? ' দেশ ও অঞ্চল' : ' জেলা') +
            '  ·  ' +
            bn(Number(((count / list.length) * 100).toFixed(1))) +
            '%',
      600,
      height - 83,
      36,
    )
    text('ঘুরেছি বাংলাদেশ', 600, height - 30, 22)
  }, [
    heading,
    custom,
    scale,
    dx,
    dy,
    widthPx,
    heightPx,
    profile,
    labels,
    images,
    names,
    pick,
    page,
    style,
    mode,
    globe,
    portrait,
    route,
    config.year,
  ])
  function hit(e) {
    if (trip || passport) return
    const rect = e.currentTarget.getBoundingClientRect(),
      c = ref.current.getContext('2d')
    const i = draw.paths.findIndex(({ path }) =>
      c.isPointInPath(
        path,
        ((e.clientX - rect.x) * widthPx) / rect.width,
        ((e.clientY - rect.y) * heightPx) / rect.height,
        'evenodd',
      ),
    )
    if (i >= 0) toggle(list[i])
  }
  const results = list.filter(
    (n, i) =>
      !q ||
      normal(
        n +
          ' ' +
          (global ? world.features[i].properties.NAME : places[i]?.alias || ''),
      ).includes(normal(q)),
  )
  return (
    <div className="atlas">
      <div>
        <h3>{title}</h3>
        <div className="tool-bar">
          <label>
            তোমার নাম
            <input
              value={profile}
              maxLength={35}
              onChange={(e) => onProfile(e.target.value)}
            />
          </label>
          <label>
            থিম
            <select
              value={style}
              onChange={(e) => edit({ style: +e.target.value, custom: '' })}
            >
              {['সবুজ', 'গাঢ়', 'নীল'].map((x, i) => (
                <option key={x} value={i}>
                  {x}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="tool-bar design-title">
          <label>
            শিরোনাম
            <input
              value={heading}
              placeholder={title}
              maxLength={45}
              onChange={(e) => edit({ title: e.target.value })}
            />
          </label>
          {!photos && !passport && (
            <label>
              {trip ? 'রুটের রং' : 'বাছাইয়ের রং'}
              <input
                type="color"
                value={custom || palettes[style][trip ? 4 : 2]}
                onChange={(e) => edit({ custom: e.target.value })}
              />
            </label>
          )}
        </div>
        {passport && (
          <div className="choices">
            {['বাংলাদেশ', 'বিশ্ব'].map((n, i) => (
              <button
                key={n}
                aria-pressed={+globe === i}
                onClick={() => {
                  G(!!i)
                  Q('')
                  B(0)
                }}
              >
                {n}
              </button>
            ))}
          </div>
        )}
        {!trip && (
          <>
            <div className="tool-bar">
              <input
                type="search"
                aria-label="তালিকা খোঁজো"
                placeholder={global ? 'দেশ বা অঞ্চল' : 'নাম খোঁজো'}
                value={q}
                onChange={(e) => Q(e.target.value)}
              />
              <button
                className="example"
                onClick={() =>
                  photos
                    ? A(results)
                    : change([...new Set([...names, ...results])])
                }
              >
                সব বাছো
              </button>
              <button
                className="example"
                onClick={() => (photos ? A([]) : change([]))}
              >
                বাছাই মুছো
              </button>
            </div>
            {photos && (
              <>
                <p>এক বা একাধিক জেলা বেছে ছবি দাও।</p>
                <select
                  value={scope}
                  onChange={(e) => {
                    D(e.target.value)
                    A(
                      districts
                        .filter((d) => regionOf(d) === e.target.value)
                        .map((d) => d.name),
                    )
                  }}
                >
                  <option value="">বিভাগ ধরে বাছো</option>
                  {regions.slice(1).map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </>
            )}
            <div className="chips catalogue">
              {results.map((n) => (
                <button
                  key={n}
                  aria-pressed={(photos ? pick : names).includes(n)}
                  onClick={() => toggle(n)}
                >
                  {images[n] ? '✓ ' : ''}
                  {n}
                </button>
              ))}
            </div>
          </>
        )}
        {!passport && (
          <label className="inline-check">
            <input
              type="checkbox"
              checked={labels}
              onChange={(e) => L(e.target.checked)}
            />
            নাম দেখাও
          </label>
        )}
        {trip && !route.legs.length && (
          <p>ভিডিও মেকারে অন্তত দুটি জায়গা যোগ করলে রুট দেখাবে।</p>
        )}
        <div className="tool-bar">
          <label className="secondary">
            <Camera size={16} />
            {photos ? 'জেলার ছবি' : 'প্রোফাইল ছবি'}
            <input
              type="file"
              className="sr-only"
              accept="image/*"
              disabled={busy || (photos && !pick.length)}
              onChange={(e) => {
                photo(e.target.files[0], !photos)
                e.target.value = ''
              }}
            />
          </label>
          {((photos && pick.some((n) => images[n])) || portrait) && (
            <button
              aria-label="ছবি সরাও"
              onClick={() => {
                if (!photos) I(null)
                else {
                  const next = { ...images }
                  pick.forEach((n) => delete next[n])
                  P(next)
                  A([])
                }
              }}
            >
              <Trash2 size={17} />
            </button>
          )}
        </div>
        {chosenDistricts.length > 0 && (
          <>
            <button
              className="secondary"
              onClick={() => makeVideo(chosenDistricts)}
            >
              বাছাই করা জেলা দিয়ে ভিডিও বানাও
            </button>
            <p className="hint">
              বাছাইয়ের ক্রমে {bn(chosenDistricts.length)}টি জেলা সদর যোগ হবে।
              ভিডিও মেকারে ক্রম পাল্টাতে পারবে।
            </p>
          </>
        )}
        {photos && (
          <p className="hint">
            ছবি শুধু এই পেজে থাকবে। রিফ্রেশ করার আগে PNG নামিয়ে নাও।
          </p>
        )}
      </div>
      <div>
        {passport && (
          <div className="chips">
            {Array.from({ length: pages + 1 }, (_, i) => (
              <button key={i} aria-pressed={i === page} onClick={() => B(i)}>
                {i ? 'সিল ' + bn(i) : 'কভার'}
              </button>
            ))}
          </div>
        )}
        <div className="choices ratio-tabs" aria-label="ছবির আকার">
          {['মূল আকার', 'পোস্ট ১:১', 'স্টোরি ৯:১৬'].map((v, i) => (
            <button
              key={v}
              onClick={() => edit({ size: i })}
              aria-pressed={size === i}
            >
              {v}
            </button>
          ))}
        </div>
        <canvas
          aria-label={title}
          className="poster"
          ref={ref}
          width={widthPx}
          height={heightPx}
          onClick={hit}
        />
        <button
          className="primary"
          disabled={
            busy ||
            saving ||
            (trip && !route.legs.length) ||
            (photos && !Object.keys(images).length)
          }
          onClick={download}
        >
          <Download size={18} />
          {saving ? 'তৈরি হচ্ছে…' : 'PNG ডাউনলোড'}
        </button>
        <small className="export-info" role="status">
          {busy
            ? 'ছবি লোড হচ্ছে…'
            : bn(widthPx) + ' × ' + bn(heightPx) + ' পিক্সেল'}
        </small>
        {error && <p role="alert">{error}</p>}
      </div>
    </div>
  )
}
