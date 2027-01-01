import { useState, useEffect, useRef } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  Download,
  CircleStop,
  LoaderCircle,
} from 'lucide-react'
import { bn } from './places'
import { musicURL } from './route'
import { makeFilm } from './film'
import { playback, format } from './record'

export default function Preview({ route, config, fileURL }) {
  const [mode, setMode] = useState('loading'),
    [error, setError] = useState(''),
    [time, setTime] = useState(0)
  const [file, setFile] = useState(),
    [reload, setReload] = useState(0)
  const canvas = useRef(),
    film = useRef(),
    task = useRef()
  const { duration, track } = config,
    url = track === 'upload' ? fileURL : track ? musicURL(track) : null
  const recording = mode === 'record',
    loading = mode === 'loading',
    playing = mode === 'preview'
  const [percent, setPercent] = useState(0)
  const converting = mode === 'encode'
  async function convert() {
    stop()
    setError('')
    setMode('encode')
    setPercent(0)
    const ctl = new AbortController()
    task.current = ctl
    try {
      const { forReels } = await import('./reels')
      const reel = await forReels(file.blob, duration, ctl.signal, setPercent)
      if (!ctl.signal.aborted)
        setFile({ src: URL.createObjectURL(reel), ext: 'mp4', reel: true })
    } catch (e) {
      if (!ctl.signal.aborted) {
        console.warn(e)
        setError('এই ডিভাইসে রূপান্তর করা যায়নি। মূল ভিডিওটি ডাউনলোড করতে পারো।')
      }
    } finally {
      if (!ctl.signal.aborted) {
        task.current = null
        setMode('ready')
      }
    }
  }
  const mime = format(!!url)
  useEffect(() => {
    setMode('loading')
    setError('')
    setTime(0)
    setFile(null)
    const controller = new AbortController()
    makeFilm(canvas.current, route, config, controller.signal)
      .then((f) => {
        if (controller.signal.aborted) return
        film.current = f
        f.draw(0)
        setMode('ready')
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.message || 'ম্যাপ লোড করা যায়নি।')
          setMode('failed')
        }
      })
    function pause() {
      if (document.hidden && task.current) {
        task.current.abort()
        task.current = null
        setMode('ready')
        setError('ভিডিও বানাতে এই ট্যাবটি খোলা রাখো। আবার শুরু করো।')
      }
    }
    document.addEventListener('visibilitychange', pause)
    return () => {
      controller.abort()
      task.current?.abort()
      task.current = null
      document.removeEventListener('visibilitychange', pause)
    }
  }, [route, config, reload])
  useEffect(
    () => () => {
      if (file) URL.revokeObjectURL(file.src)
    },
    [file],
  )
  function stop() {
    task.current?.abort()
    task.current = null
    setMode('ready')
  }
  function seek(p) {
    stop()
    film.current.seek(p)
    setTime(p)
  }
  async function start(record) {
    stop()
    if (window.matchMedia('(max-width:760px)').matches) {
      canvas.current.closest('.preview-grid').scrollIntoView({
        block: 'start',
        behavior: 'smooth',
      })
    }
    const controller = new AbortController()
    task.current = controller
    setError('')
    setMode(record ? 'record' : 'preview')
    const offset = record || time >= 0.999 ? 0 : time * duration
    setTime(offset / duration)
    try {
      const blob = await playback({
        canvas: canvas.current,
        film: film.current,
        url,
        duration,
        record,
        offset,
        signal: controller.signal,
        progress: setTime,
      })
      if (!controller.signal.aborted && blob) {
        const ext = blob.type.includes('mp4') ? 'mp4' : 'webm'
        setFile({ src: URL.createObjectURL(blob), ext, blob })
      }
    } catch (e) {
      if (!controller.signal.aborted) setError(e.message || 'আবার চেষ্টা করো।')
    } finally {
      if (!controller.signal.aborted) {
        task.current = null
        setMode('ready')
      }
    }
  }
  return (
    <div className="preview-grid">
      <div className="film">
        <canvas
          ref={canvas}
          aria-label="ভ্রমণ ভিডিও"
          onClick={() => {
            if (playing) stop()
            else if (mode === 'ready') start(false)
          }}
        />
        {loading && (
          <div>
            <LoaderCircle className="animate-spin" /> ম্যাপ লোড হচ্ছে…
          </div>
        )}
      </div>
      <div className="preview-details">
        <h3>{config.title || 'ঘুরেছি বাংলাদেশ'}</h3>
        <p>
          ৯:১৬ &nbsp; • &nbsp; 1080 × 1920 &nbsp; • &nbsp; 30 fps &nbsp; •
          &nbsp; {bn(duration)} সেকেন্ড
        </p>
        <div className="playbar">
          <button
            className="round"
            disabled={loading || mode === 'failed' || recording || converting}
            onClick={() => (playing ? stop() : start(false))}
            aria-label={playing ? 'বিরতি' : 'প্রিভিউ চালাও'}
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <input
            aria-label="ভিডিওর সময়"
            type="range"
            min={0}
            max={1}
            step={0.001}
            value={time}
            disabled={loading || recording || converting || mode === 'failed'}
            onChange={(e) => seek(+e.target.value)}
          />
          <span>
            {bn(Math.floor(time * duration))} / {bn(duration)}
          </span>
        </div>
        {recording || converting ? (
          <>
            <p role="status">
              {converting ? 'রিলসের MP4 তৈরি হচ্ছে' : 'ভিডিও তৈরি হচ্ছে'} ·{' '}
              {bn(Math.floor((converting ? percent : time) * 100))}%
            </p>
            <button className="secondary" onClick={stop}>
              <CircleStop />
              বাতিল করো
            </button>
          </>
        ) : mode === 'failed' ? (
          <button className="secondary" onClick={() => setReload((n) => n + 1)}>
            আবার চেষ্টা করো
          </button>
        ) : file ? (
          <>
            <a
              className="primary"
              href={file.src}
              download={'ghurechi-' + config.year + '.' + file.ext}
            >
              <Download />
              ডাউনলোড করো ({file.ext.toUpperCase()})
            </a>
            {!file.reel && (
              <div className="mt-4">
                <button className="secondary" onClick={convert}>
                  রিলসের জন্য MP4 বানাও
                </button>
                <p className="hint">
                  স্থির ৩০ fps · H.264{url ? ' + AAC' : ''} · প্রথমবার প্রায় ৩১
                  এমবি লোড হবে।
                </p>
              </div>
            )}
            <button className="text-btn" onClick={() => start(true)}>
              <RotateCcw size={17} /> আবার বানাও
            </button>
          </>
        ) : (
          <button
            className="primary"
            disabled={loading || !mime}
            onClick={() => start(true)}
          >
            <Download size={20} /> ডাউনলোডের জন্য তৈরি করো
          </button>
        )}
        <p className="hint">
          {!mime
            ? 'রেকর্ডিংয়ের জন্য হালনাগাদ Chrome বা Safari ব্যবহার করো।'
            : converting
              ? 'ডিভাইসের গতি অনুযায়ী কয়েক মিনিট লাগতে পারে।'
              : file
                ? file.reel
                  ? 'রিলসের জন্য ৩০ fps MP4 প্রস্তুত।'
                  : 'দ্রুত ডাউনলোডে ফ্রেম রেট ডিভাইসের ওপর নির্ভর করে।'
                : 'ভিডিও তৈরি হতে প্রায় ' +
                  bn(duration) +
                  ' সেকেন্ড লাগবে। এই ট্যাবটি খোলা রাখো।'}
        </p>
        {error && (
          <p className="warning" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
