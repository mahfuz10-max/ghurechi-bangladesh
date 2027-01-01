import workerURL from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { lngLat, point } from './route'
import districtsURL from './districts.json?url'
import borders from './districts.json'
const styles = {
  light: import.meta.env.VITE_MAP_LIGHT_STYLE || '/maps/light.json',
  dark: import.meta.env.VITE_MAP_DARK_STYLE || '/maps/dark.json',
  satellite: import.meta.env.VITE_MAP_SATELLITE_STYLE || '/maps/satellite.json',
}
export const credits = (theme) =>
  (theme === 'satellite' ? 'Copernicus 2026 · NASA · ' : '') +
  'Natural Earth · BBS / OCHA via geoBoundaries'
export function options(theme) {
  return {
    style: styles[theme],
    transformRequest: (url) => ({
      url: url.endsWith('/src/districts.json')
        ? new URL(districtsURL, location.href).href
        : url,
    }),
    canvasContextAttributes: { preserveDrawingBuffer: true },
    attributionControl: false,
    renderWorldCopies: false,
    fadeDuration: 0,
  }
}
let module
export function mapEngine() {
  return (module ??= import('maplibre-gl').then((m) => {
    m.setWorkerUrl(workerURL)
    return m
  }))
}
// Both the GL snapshot and the software fallback use the same Web Mercator camera.
export function viewport(w, h, center, span) {
  const scale = w / span
  return {
    xy: ([x, y]) => [
      w / 2 + (x - center[0]) * scale,
      h / 2 + (y - center[1]) * scale,
    ],
    coords: ([x, y]) =>
      lngLat([
        (x - w / 2) / scale + center[0],
        (y - h / 2) / scale + center[1],
      ]),
    scale,
  }
}
export async function software(canvas, view, theme) {
  const c = canvas.getContext('2d'),
    sat = theme === 'satellite'
  const img = new Image()
  if (sat) {
    img.src = '/maps/earth.jpg'
    await img.decode()
  }
  c.fillStyle = '#0b2830'
  c.fillRect(0, 0, canvas.width, canvas.height)
  if (sat) {
    const [x, y] = view.xy([188 / 256, 104 / 256])
    c.drawImage(img, x, y, (view.scale * 8) / 256, (view.scale * 13) / 256)
  }
  c.lineWidth = 1
  c.strokeStyle = '#9fc7af90'
  c.fillStyle = '#205449'
  for (const { geometry: g } of borders.features) {
    c.beginPath()
    for (const poly of g.type === 'MultiPolygon'
      ? g.coordinates
      : [g.coordinates]) {
      for (const ring of poly)
        ring.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...view.xy(point(p))))
    }
    if (!sat) c.fill('evenodd')
    c.stroke()
  }
}
function ready(map, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(fail, 17000)
    function finish(err) {
      clearTimeout(timer)
      map.off('idle', loaded)
      map.off('error', fail)
      signal.removeEventListener('abort', fail)
      if (err) reject(err)
      else resolve()
    }
    function fail(e) {
      console.warn(e?.error?.message)
      finish(new Error('ম্যাপ লোড করা যায়নি'))
    }
    function loaded() {
      if (map.loaded() && map.areTilesLoaded()) finish()
    }
    signal.addEventListener('abort', fail, { once: true })
    map.on('idle', loaded)
    map.on('error', fail)
    if (signal.aborted) fail()
    else loaded()
  })
}
// Freeze a padded, fully loaded basemap before recording. Only the 2D camera
// moves per frame, so tile requests cannot interrupt a route or taint the video.
export async function snapshot(all, theme, signal) {
  const w = 1728,
    h = 2976,
    span = all.span * 1.25,
    center = [all.x, all.y]
  const host = document.createElement('div')
  Object.assign(host.style, {
    position: 'fixed',
    left: '-5000px',
    top: '0',
    width: w + 'px',
    height: h + 'px',
  })
  document.body.append(host)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const view = viewport(w, h, center, span)
  let map,
    fallback = false
  try {
    const { Map } = await mapEngine()
    signal.throwIfAborted()
    map = new Map({
      ...options(theme),
      container: host,
      center: lngLat(center),
      zoom: Math.log2(view.scale / 512),
      interactive: false,
      pixelRatio: 1,
    })
    await ready(map, signal)
    canvas.getContext('2d').drawImage(map.getCanvas(), 0, 0, w, h)
  } catch (err) {
    signal.throwIfAborted()
    console.warn('Using local map', err)
    await software(canvas, view, theme)
    fallback = true
  } finally {
    map?.remove()
    host.remove()
  }
  let detail = null
  if (theme === 'satellite') {
    const image = new Image()
    image.src = '/maps/dhaka.jpg'
    try {
      await image.decode()
      detail = image
    } catch {}
  }
  return { canvas, ...view, fallback, detail }
}
