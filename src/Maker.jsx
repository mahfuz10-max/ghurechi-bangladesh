import QuickAdd from './QuickAdd'
import { distinctLegs } from './quick'
import YearPicker from './YearPicker'
import { defaultTitle, validYear, changeDate } from './year'
import { lazy, Suspense, useState, useRef, useMemo, useEffect } from 'react'
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  ArrowRight,
  ArrowLeft,
  GripVertical,
  MapPin,
  Home,
  Palette,
  Music,
  Video,
  Check,
  Play,
  Pause,
  Search,
  X,
  Plus,
  CloudUpload,
  VolumeX,
  Waves,
  Mountain,
  Guitar,
  AudioLines,
} from 'lucide-react'
import { defaults, plan, vehicles, tracks, musicURL, colors } from './route'
import { bn, search, popular } from './places'
import MapPanel from './MapPanel'
import Preview from './Preview'

const steps = ['জায়গা', 'স্টাইল', 'মিউজিক', 'প্রিভিউ']
const titles = [
  'কোথায় কোথায় ঘুরেছ?',
  'ভিডিও সাজাও',
  'সুর বেছে নাও',
  'প্রিভিউ ও ডাউনলোড',
]
const icons = [MapPin, Palette, Music, Video]
let nextID = 1

const TravelTools = lazy(() => import('./TravelTools'))
function SearchBox({ home, selected, choose }) {
  const [q, setQ] = useState(''),
    [open, setOpen] = useState(false)
  const ref = useRef()
  const results = useMemo(() => search(q), [q])
  useEffect(() => {
    const close = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])
  const select = (p) => {
    choose(p)
    setQ('')
    setOpen(false)
    ref.current.querySelector('input')?.blur()
  }
  return (
    <div
      className="search"
      ref={ref}
      onBlur={(e) => {
        if (!ref.current.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      {home ? <Home /> : <Search />}
      <input
        value={open ? q : selected?.name || q}
        aria-label={home ? 'শুরুর জায়গা' : 'গন্তব্য খোঁজো'}
        placeholder={home ? 'বাসা বা শুরুর জায়গা' : 'জেলা বা পর্যটনস্থল খোঁজো'}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setQ(e.target.value)
          setOpen(true)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
          if (e.key === 'Enter' && results.length) select(results[0])
        }}
      />
      {(selected || q) && (
        <button aria-label="মুছে ফেলো" onClick={() => select(null)}>
          <X size={18} />
        </button>
      )}
      {open && (
        <div className="results">
          {results.map((p) => (
            <button
              key={p.name + p.coords.join()}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => select(p)}
            >
              <MapPin size={16} />
              {p.name}{' '}
              <small>{p.name === p.district ? 'জেলা' : p.district}</small>
            </button>
          ))}
          {!results.length && <p>খুঁজে পাইনি। ম্যাপ থেকে বেছে নাও।</p>}
        </div>
      )}
    </div>
  )
}
function Trip({ trip, year, index, update, remove }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: trip.id })
  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 3 : 1,
      }}
      className="trip"
    >
      <button
        {...attributes}
        {...listeners}
        className="touch-none cursor-grab"
        aria-label={trip.name + ' টেনে সরাও'}
      >
        <GripVertical size={18} />
      </button>
      <span>{bn(index + 1)}</span>
      <div className="grow min-w-0">
        {trip.custom ? (
          <input
            aria-label="ম্যাপের জায়গার নাম"
            maxLength={36}
            value={trip.name}
            onChange={(e) => update({ name: e.target.value })}
          />
        ) : (
          <strong>{trip.name}</strong>
        )}
        <div className="trip-inputs">
          <input
            aria-label="ভ্রমণের তারিখ"
            type="date"
            min={year + '-01-01'}
            max={year + '-12-31'}
            value={trip.date}
            onChange={(e) => update({ date: e.target.value })}
          />
          <select
            aria-label="যানবাহন"
            value={trip.vehicle}
            onChange={(e) => update({ vehicle: e.target.value })}
          >
            {vehicles.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </div>
      </div>
      <button aria-label={trip.name + ' বাদ দাও'} onClick={remove}>
        <X size={18} />
      </button>
    </div>
  )
}
function Places({
  addMany,
  home,
  setHome,
  trips,
  setTrips,
  config,
  change,
  route,
}) {
  const [message, setMessage] = useState('')
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )
  function add(p) {
    if (!p) return
    if (String((trips.at(-1) || home)?.coords) === String(p.coords)) {
      setMessage('পরপর দুবার একই জায়গা দেওয়া যাবে না।')
      return
    }
    setMessage('')
    setTrips([...trips, { ...p, id: nextID++, vehicle: 'বাস', date: '' }])
  }
  function reorder({ active, over }) {
    if (over && active.id !== over.id)
      setTrips(
        arrayMove(
          trips,
          trips.findIndex((p) => p.id === active.id),
          trips.findIndex((p) => p.id === over.id),
        ),
      )
  }
  return (
    <div className="split">
      <div className="fields">
        <label>
          শুরুর জায়গা <small>ঐচ্ছিক</small>
        </label>
        <SearchBox
          home
          selected={home}
          choose={(p) => {
            setHome(p)
            if (!p) change({ hide: false })
          }}
        />
        {home && (
          <>
            <label className="check">
              <input
                type="checkbox"
                checked={config.hide}
                onChange={(e) => change({ hide: e.target.checked })}
              />
              ভিডিওতে বাসার অবস্থান লুকাও
            </label>
            {config.hide && (
              <p className="hint">প্রথম গন্তব্য থেকে রুট ও দূরত্ব গণনা শুরু হবে।</p>
            )}
          </>
        )}
        <label>ঘুরে দেখা জায়গা</label>
        <QuickAdd
          key={config.year}
          year={config.year}
          trips={trips}
          addMany={addMany}
          undo={() => setTrips(trips.slice(0, -1))}
        />
        <SearchBox choose={add} />
        <div className="chips">
          {popular.slice(0, 4).map((p) => (
            <button key={p.name} onClick={() => add(p)}>
              <Plus size={14} />
              {p.name}
            </button>
          ))}
        </div>
        {message && (
          <p role="status" className="warning">
            {message}
          </p>
        )}
        {!trips.length ? (
          <p className="empty">
            ৬৪ জেলা, উপজেলা ও পাড়ার নাম বাংলায় বা ইংরেজিতে খোঁজো।
          </p>
        ) : (
          <>
            {route.legs.length === 0 && (
              <p className="hint">রুট আঁকতে আরেকটি জায়গা যোগ করো।</p>
            )}
            <div className="trip-title">
              <b>তোমার ট্রিপ ({bn(trips.length)})</b>
              <small>টেনে ক্রম বদলাও</small>
            </div>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={reorder}
            >
              <SortableContext
                items={trips}
                strategy={verticalListSortingStrategy}
              >
                <div className="trips">
                  {trips.map((trip, i) => (
                    <Trip
                      year={config.year}
                      key={trip.id}
                      trip={trip}
                      index={i}
                      remove={() => {
                        setTrips(trips.filter((t) => t.id !== trip.id))
                        setMessage('')
                      }}
                      update={(obj) =>
                        setTrips(
                          trips.map((t) =>
                            t.id === trip.id ? { ...trip, ...obj } : t,
                          ),
                        )
                      }
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </>
        )}
      </div>
      <MapPanel route={route} theme={config.theme} onPick={add} select />
    </div>
  )
}
function Style({ config, change, route }) {
  return (
    <div className="split">
      <div className="fields">
        <label htmlFor="heading">ভিডিওর শিরোনাম</label>
        <input
          id="heading"
          className="input"
          maxLength={60}
          placeholder="ঘুরেছি বাংলাদেশ"
          value={config.title}
          onChange={(e) => change({ title: e.target.value })}
        />
        <label>মিটারের স্টাইল</label>
        <div className="choices">
          {['timeline', 'classic'].map((v, i) => (
            <button
              key={v}
              aria-pressed={config.meter === v}
              onClick={() => change({ meter: v })}
            >
              {i ? 'ক্লাসিক' : 'টাইমলাইন'}
            </button>
          ))}
        </div>
        <label htmlFor="owner">
          তোমার নাম <small>ঐচ্ছিক</small>
        </label>
        <input
          id="owner"
          placeholder="তোমার নাম"
          className="input"
          maxLength={32}
          value={config.name}
          onChange={(e) => change({ name: e.target.value })}
        />
        <label>ম্যাপ থিম</label>
        <div className="choices">
          {['dark', 'satellite', 'light'].map((v, i) => (
            <button
              key={v}
              aria-pressed={config.theme === v}
              onClick={() => change({ theme: v })}
            >
              {['ডার্ক', 'স্যাটেলাইট', 'লাইট'][i]}
            </button>
          ))}
        </div>
        <label>রুটের রং</label>
        {config.meter === 'timeline' && (
          <label className="check">
            <input
              type="checkbox"
              checked={config.multi}
              onChange={(e) => change({ multi: e.target.checked })}
            />
            প্রতিটি রুটে আলাদা রং
          </label>
        )}
        <div className="swatches">
          {colors.map((color, i) => (
            <button
              key={color}
              aria-pressed={color === config.color}
              aria-label={['সোনালি', 'সবুজ', 'লাল', 'নীল', 'গোলাপি', 'সাদা'][i]}
              style={{ background: color }}
              onClick={() => change({ color, multi: false })}
            >
              {color === config.color && <Check size={18} />}
            </button>
          ))}
        </div>
        <label>ভিডিওর দৈর্ঘ্য</label>
        <div className="choices">
          {[15, 25, 40].map((duration) => (
            <button
              key={duration}
              aria-pressed={config.duration === duration}
              onClick={() => change({ duration })}
            >
              {bn(duration)} সেকেন্ড
            </button>
          ))}
        </div>
        <label>
          শুরুর ভিডিও ক্লিপ <small>ঐচ্ছিক</small>
        </label>
        {config.clip ? (
          <div className="clip-row">
            <video playsInline muted controls src={config.clip.url} />
            <button
              aria-label="ক্লিপ বাদ দাও"
              onClick={() => change({ clip: null })}
            >
              <X size={19} />
            </button>
          </div>
        ) : (
          <label className="clip-upload">
            <CloudUpload size={19} />
            নিজের ভিডিও যোগ করো
            <input
              className="sr-only"
              type="file"
              accept="video/*"
              onChange={(e) => {
                const file = e.target.files[0]
                if (file) change({ clip: { url: URL.createObjectURL(file) } })
              }}
            />
          </label>
        )}
        <p className="hint">
          যেকোনো বছরের ক্লিপের প্রথম ৩ সেকেন্ড দেখাবে। অডিও আসবে মিউজিক ধাপ থেকে।
        </p>
      </div>
      <MapPanel
        key={config.theme}
        route={route}
        theme={config.theme}
        color={config.color}
      />
    </div>
  )
}
function MusicStep({ config, change, upload, setUpload }) {
  const [playing, setPlaying] = useState(null),
    [error, setError] = useState('')
  const player = useRef()
  function stop() {
    player.current?.pause()
    setPlaying(null)
  }
  function pick(id) {
    stop()
    setError('')
    change({ track: id })
  }
  async function preview(id) {
    stop()
    setError('')
    if (playing === id) return
    const audio = new Audio(id === 'upload' ? upload.url : musicURL(id))
    player.current = audio
    audio.onended = () => setPlaying(null)
    try {
      setPlaying(id)
      await audio.play()
    } catch (e) {
      if (e.name !== 'AbortError') {
        setError('অডিও চালানো যায়নি। অন্য ফাইল বেছে নাও।')
        stop()
      }
    }
  }
  useEffect(
    () => () => {
      player.current?.pause()
    },
    [],
  )
  function load(e) {
    const f = e.target.files[0]
    if (!f) return
    pick('upload')
    setUpload({ url: URL.createObjectURL(f), name: f.name })
  }
  function row(id, title, detail, Icon) {
    return (
      <div key={id} className="track" data-on={config.track === id}>
        <button
          className="track-select"
          aria-pressed={config.track === id}
          onClick={() => pick(id)}
        >
          <span className="track-icon">
            <Icon />
          </span>
          <span className="truncate">
            {title}
            <small className="truncate">{detail}</small>
          </span>
          {config.track === id && (
            <Check size={19} className="ml-auto shrink-0" />
          )}
        </button>
        {id && (
          <button
            aria-label={title + (playing === id ? ' থামাও' : ' শোনো')}
            className="round"
            onClick={() => preview(id)}
          >
            {playing === id ? <Pause /> : <Play />}
          </button>
        )}
      </div>
    )
  }
  return (
    <>
      <div className="music-list">
        {tracks.map(({ id, title, detail }, i) =>
          row(id, title, detail, [Waves, Mountain, Guitar, AudioLines][i]),
        )}
        {row('', 'মিউজিক ছাড়া', 'শুধু ম্যাপ ও ভ্রমণের গল্প', VolumeX)}
        <label className="upload">
          <CloudUpload />
          {upload ? 'অন্য অডিও নাও' : 'নিজের অডিও আপলোড করো'}
          <input
            type="file"
            className="sr-only"
            accept="audio/*"
            onChange={load}
          />
        </label>
        {upload && row('upload', 'তোমার অডিও', upload.name, Music)}
      </div>
      <p className="hint">
        শোনার জন্য প্লে চাপো। ভিডিওতে রাখতে ট্র্যাকের নাম বেছে নাও।
      </p>
      {error && <p className="warning">{error}</p>}
    </>
  )
}
export default function Maker({ addScene }) {
  const [step, setStep] = useState(0),
    [home, setHome] = useState(null),
    [trips, setTrips] = useState([])
  const [config, setConfig] = useState(defaults),
    [upload, setUpload] = useState(null)
  const route = useMemo(
    () => plan(home, trips, config.hide),
    [home, trips, config.hide],
  )
  useEffect(
    () => () => {
      if (upload) URL.revokeObjectURL(upload.url)
    },
    [upload],
  )
  useEffect(
    () => () => {
      if (config.clip) URL.revokeObjectURL(config.clip.url)
    },
    [config.clip],
  )
  function setYear(year) {
    setConfig((prev) => ({
      ...prev,
      year,
      title:
        prev.title === defaultTitle(prev.year)
          ? defaultTitle(year)
          : prev.title,
    }))
    if (validYear(year))
      setTrips((list) =>
        list.map((t) => ({ ...t, date: changeDate(t.date, year) })),
      )
  }
  const valid =
    validYear(config.year) &&
    trips.length > 0 &&
    route.stops.length > 0 &&
    trips.every(
      (t) => t.name.trim() && (!t.date || t.date.startsWith(config.year + '-')),
    )
  function go(n) {
    setStep(n)
    document.getElementById('maker').scrollIntoView({ behavior: 'smooth' })
  }
  const change = (patch) => setConfig((prev) => ({ ...prev, ...patch }))
  function addMany(list, privateMode = false) {
    const stops = distinctLegs(
      list,
      trips.at(-1) || (privateMode || config.hide ? null : home),
    )
    setTrips([
      ...trips,
      ...stops.map((p) => ({ date: '', vehicle: 'বাস', ...p, id: nextID++ })),
    ])
    if (privateMode && home) change({ hide: true })
  }
  const props = {
    addMany,
    home,
    setHome,
    trips,
    setTrips,
    config,
    change,
    route,
    upload,
    setUpload,
    fileURL: upload?.url,
  }
  useEffect(() => {
    addScene.current = (name) => {
      const place = search(name).find((p) => p.name === name)
      if (place) {
        addMany([place])
        go(0)
      }
    }
    return () => {
      addScene.current = null
    }
  })
  function applyRoute(start, destinations, options = {}) {
    if (
      (trips.length || home) &&
      !window.confirm('এখনকার রুট বদলে নতুন রুট নেবে?')
    )
      return
    setHome(start)
    setTrips(
      distinctLegs(destinations, start).map((p) => ({
        date: '',
        vehicle: 'বাস',
        ...p,
        id: nextID++,
      })),
    )
    change({ hide: false, ...options })
    go(0)
  }
  const Content = [Places, Style, MusicStep, Preview][step]
  return (
    <>
      <section id="maker">
        <div className="mx-auto max-w-[1080px]">
          <h2>তোমার ভিডিও বানাও</h2>
          <nav className="steps" aria-label="ভিডিও তৈরির ধাপ">
            {steps.map((s, i) => {
              const Icon = i < step ? Check : icons[i]
              return (
                <button
                  key={s}
                  disabled={i > step && !valid}
                  aria-current={step === i ? 'step' : undefined}
                  onClick={() => go(i)}
                >
                  <Icon size={19} />
                  {s}
                </button>
              )
            })}
          </nav>
          <div className="editor">
            <div className="editor-title">
              <span>ধাপ {bn(step + 1)} / ৪</span>
              <h3>{titles[step]}</h3>
            </div>
            {step === 0 && <YearPicker year={config.year} onChange={setYear} />}
            <Content {...props} />
            {!validYear(config.year) ? (
              <p className="warning">চার অঙ্কে ভ্রমণের বছর লেখো।</p>
            ) : (
              trips.length > 0 &&
              !valid && (
                <p className="warning">
                  প্রতিটি জায়গার নাম ও {bn(config.year)} সালের তারিখ যাচাই করো।
                </p>
              )
            )}
            <div className="actions">
              {step > 0 && (
                <button className="text-btn" onClick={() => go(step - 1)}>
                  <ArrowLeft size={18} />
                  আগের ধাপ
                </button>
              )}
              {step === 0 && (
                <p>
                  {bn(route.count)} জেলা · আনুমানিক {bn(Math.round(route.total))}{' '}
                  কিমি
                </p>
              )}
              {step === 0 && valid && (
                <button className="fast" onClick={() => go(3)}>
                  <Play size={16} /> সরাসরি প্রিভিউ
                </button>
              )}
              {step < 3 && (
                <button
                  className="primary"
                  disabled={!valid}
                  onClick={() => go(step + 1)}
                >
                  পরের ধাপ
                  <ArrowRight size={19} />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
      <Suspense fallback={<section id="tools">ভ্রমণ টুলস আসছে…</section>}>
        <TravelTools
          route={route}
          config={config}
          add={(list) => {
            addMany(list)
            go(0)
          }}
          replace={applyRoute}
          restore={(r) =>
            applyRoute(r.home || null, r.stops, {
              title: r.title,
              year: r.year,
            })
          }
        />
      </Suspense>
    </>
  )
}
