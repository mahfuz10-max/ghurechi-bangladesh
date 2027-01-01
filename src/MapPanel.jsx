import { useEffect, useRef, useState } from 'react'
import { Plus, Minus, LocateFixed } from 'lucide-react'
import { districts, places, popular, atPoint, bn } from './places'
import { mapEngine, options, credits, software, viewport } from './maps'
import { curve, point } from './route'
import 'maplibre-gl/dist/maplibre-gl.css'

export default function MapPanel({
  route,
  onPick,
  theme,
  select = false,
  color = '#ffdf72',
}) {
  const container = useRef(),
    stage = useRef(),
    overlay = useRef(),
    api = useRef(),
    latest = useRef()
  const [simple, setSimple] = useState(false)
  const [error, setError] = useState(false)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true)
          observer.disconnect()
        }
      },
      { rootMargin: '150px' },
    )
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [])
  latest.current = { onPick, route, color }
  useEffect(() => {
    if (!near) return
    const el = container.current,
      base = stage.current,
      canvas = overlay.current
    let mount = true,
      map,
      ro,
      view
    function pick(coords) {
      const p = atPoint(coords)
      setError(!p)
      if (p) latest.current.onPick?.(p)
    }
    function draw() {
      if (!mount) return
      const { route } = latest.current
      const w = el.clientWidth,
        h = el.clientHeight
      canvas.width = w * 2
      canvas.height = h * 2
      const c = canvas.getContext('2d')
      c.scale(2, 2)
      const proj = (p) => {
        if (!map) return view.xy(point(p))
        const { x, y } = map.project(p)
        return [x, y]
      }
      const labels = []
      function pin(p, selected = false, n = 0) {
        const [x, y] = proj(p.coords),
          title = p.name
        if (x < -20 || x > w + 20 || y < -10 || y > h + 10) return
        c.font =
          (selected ? '700 14' : '500 12') + 'px "Noto Sans Bengali Variable"'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        const width = c.measureText(title).width
        const left = x - width / 2 - 4,
          top = y > h - 68 ? y - 30 : y + (selected ? 17 : 6)
        if (!selected && stops.some((stop) => stop.name === p.name)) return
        if (
          !selected &&
          labels.some(
            ([l, t, d]) =>
              left < l + d + 5 &&
              l < left + width + 13 &&
              Math.abs(t - top) < 28,
          )
        )
          return
        labels.push([left, top, width + 8])
        c.beginPath()
        c.arc(x, y, selected ? 11 : 2.5, 0, 7)
        c.fillStyle = selected ? '#ffdc78' : '#e7eee3'
        c.fill()
        if (selected) {
          c.lineWidth = 2
          c.strokeStyle = 'white'
          c.stroke()
          c.fillStyle = '#11382e'
          c.fillText(bn(n + 1), x, y + 1)
        }
        c.strokeStyle = '#0e302f'
        c.lineWidth = 3
        c.strokeText(title, x, top + 8)
        c.fillStyle = selected ? 'white' : '#f2f7f0'
        c.fillText(title, x, top + 8)
      }
      const { stops } = route
      c.lineWidth = 3
      c.strokeStyle = latest.current.color
      stops.slice(1).forEach((p, i) => {
        const a = proj(stops[i].coords),
          b = proj(p.coords),
          mid = curve(a, b, 0.5)
        c.beginPath()
        c.moveTo(...a)
        c.quadraticCurveTo(
          2 * mid[0] - (a[0] + b[0]) / 2,
          2 * mid[1] - (a[1] + b[1]) / 2,
          ...b,
        )
        c.stroke()
      })
      stops.forEach((p, n) => pin(p, true, n))
      if (map && map.getZoom() > 7.1)
        places.filter((p) => p.local).forEach((p) => pin(p))
      ;[12, 8, 61, 53, 26, 3, 55, 38, 11, 54, 49, 60, 5, 1, 21, 50, 10, 13, 35]
        .map((i) => districts[i])
        .concat(popular, districts)
        .forEach((p) => pin(p))
    }
    const reset = () => {
      const w = el.clientWidth,
        h = el.clientHeight
      const scale = Math.min(w / 0.0176, h / 0.0202)
      if (map)
        map.jumpTo({ center: [90.35, 23.62], zoom: Math.log2(scale / 512) })
      else {
        base.width = w
        base.height = h
        view = viewport(w, h, point([90.35, 23.62]), w / scale)
        software(base, view, theme)
        draw()
      }
    }
    const fallback = (e) => {
      if (!mount || (!map && api.current?.simple)) return
      console.warn(
        'Using local district map',
        e?.error?.message || e?.message || e,
      )
      map?.remove()
      map = null
      setSimple(true)
      api.current = { reset, simple: true }
      base.onclick = (e) => pick(view.coords([e.offsetX, e.offsetY]))
      reset()
    }
    mapEngine()
      .then(({ Map }) => {
        if (!mount) return
        map = new Map({
          ...options(theme),
          container: el,
          center: [90.35, 23.6],
          zoom: 5,
          scrollZoom: false,
          dragRotate: false,
          touchPitch: false,
          maxZoom: 11,
          minZoom: 4,
        })
        map.on('error', fallback)
        if (select)
          map.on('click', (e) => {
            const close = [...popular, ...districts].find(
              (p) => map.project(p.coords).dist(e.point) < 9,
            )
            if (close) {
              setError(false)
              latest.current.onPick(close)
            } else pick(e.lngLat.toArray())
          })
        map.on('render', draw)
        api.current = {
          reset,
          draw,
          zoom: (n) => map.zoomTo(map.getZoom() + n),
        }
        reset()
      })
      .catch(fallback)
    ro = new ResizeObserver(() => {
      if (api.current) {
        map?.resize()
        reset()
      }
    })
    ro.observe(el)
    document.fonts.ready.then(() => {
      if (mount && api.current) draw()
    })
    return () => {
      mount = false
      ro.disconnect()
      map?.remove()
      api.current = null
      base.onclick = null
    }
  }, [theme, near])
  useEffect(() => {
    api.current?.draw?.()
    if (api.current?.simple) api.current.reset()
  }, [route, color])
  return (
    <div className={'map-box ' + (select ? 'interactive' : '')}>
      <div ref={container} className="absolute inset-0" />
      <canvas ref={stage} hidden={!simple} className="absolute inset-0" />
      <canvas
        ref={overlay}
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      {!simple && (
        <div className="map-controls">
          {[
            [Plus, 'বড় করো', 1],
            [Minus, 'ছোট করো', -1],
            [LocateFixed, 'পুরো ম্যাপ', 0],
          ].map(([Icon, title, n]) => (
            <button
              type="button"
              key={title}
              aria-label={title}
              onClick={() => (n ? api.current?.zoom(n) : api.current?.reset())}
            >
              <Icon size={17} />
            </button>
          ))}
        </div>
      )}
      {select && (
        <span className="map-note">
          {error
            ? 'বাংলাদেশের ভেতরে একটি জায়গা বেছে নাও'
            : 'ম্যাপে চাপ দিয়ে জায়গা যোগ করো'}
        </span>
      )}
      <a
        className="credit"
        href="/credits.txt"
        target="_blank"
        rel="noreferrer"
      >
        {credits(theme)}
      </a>
    </div>
  )
}
