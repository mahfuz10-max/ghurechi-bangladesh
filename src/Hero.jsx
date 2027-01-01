import { useEffect, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Play,
  Pause,
  MapPin,
  Share2,
  Compass,
  CircleHelp,
  X,
  Copy,
  Check,
  Plus,
  MapPinned,
  Music2,
  Download,
  Palette,
} from 'lucide-react'
import './hero.css'
import { bn } from './year'
const duration = 4.75
const scenes = [
  ['সেন্ট মার্টিন দ্বীপ', 'টেকনাফ, কক্সবাজার', 5, 'সেন্ট মার্টিন'],
  ['সাজেক ভ্যালি', 'রাঙামাটি, চট্টগ্রাম', 1],
  ['জাফলং', 'গোয়াইনঘাট, সিলেট', 6],
  ['শ্রীমঙ্গলের চা বাগান', 'মৌলভীবাজার, সিলেট', 0, 'শ্রীমঙ্গল'],
  ['কক্সবাজার সমুদ্রসৈকত', 'কক্সবাজার, চট্টগ্রাম', 2, 'কক্সবাজার'],
  ['সুন্দরবন', 'খুলনা, বাংলাদেশ', 3],
  ['টাঙ্গুয়ার হাওর', 'সুনামগঞ্জ, সিলেট', 4],
]
const instructions = [
  [
    MapPinned,
    'জায়গা বাছো',
    '“একসাথে লিখি” চাপো। যেমন ঢাকা থেকে সিলেট, জাফলং, ঢাকা। চাইলে ম্যাপ থেকে বাছো বা টাইমলাইন ফাইল দাও।',
  ],
  [
    Palette,
    'স্টাইল ঠিক করো',
    'শিরোনাম লেখো। ম্যাপ, রুটের রং আর ভিডিওর দৈর্ঘ্য বেছে নাও।',
  ],
  [Music2, 'মিউজিক যোগ করো', 'পছন্দের সুর বাছো বা তোমার নিজের অডিও ফাইল দাও।'],
  [
    Download,
    'ভিডিও নামাও',
    'প্রিভিউ দেখে ভিডিও তৈরি করো। ডাউনলোড করে শেয়ার করো ইনস্টাগ্রাম বা ফেসবুকে।',
  ],
]
function Plane() {
  return (
    <svg
      className="airplane"
      viewBox="0 0 203 110"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2 91c40-22 89 24 104-11 13-32-33-33-23-5 9 25 57 0 80-35"
        stroke="currentColor"
        strokeWidth="2.35"
        strokeLinecap="round"
        strokeDasharray="5 8"
      />
      <g fill="currentColor">
        <path d="m141 23 59-20-39 30zM166 36l34-33-16 53zM161 37l8 8-8 6z" />
      </g>
    </svg>
  )
}
function scrollToMaker() {
  document.getElementById('maker')?.scrollIntoView({ behavior: 'smooth' })
}
export function Brand() {
  return (
    <a className="brand" href="#top">
      <img src="/bangladesh.png" alt="" />
      <span>
        ঘুরেছি <em>বাংলাদেশ</em>
      </span>
    </a>
  )
}
function Dialog({ type, onClose }) {
  const dialog = useRef(),
    [copied, setCopied] = useState(false)
  const url = location.origin + location.pathname
  useEffect(() => {
    const d = dialog.current
    d.showModal()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
      d.close()
    }
  }, [])
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      dialog.current.querySelector('input').select()
    }
  }
  return (
    <dialog
      className={'pop ' + type}
      ref={dialog}
      aria-label={
        type === 'sample'
          ? 'নমুনা ভিডিও'
          : type === 'help'
            ? 'যেভাবে কাজ করে'
            : 'শেয়ার করো'
      }
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose()
      }}
    >
      <div>
        <button className="close" aria-label="বন্ধ করো" onClick={onClose}>
          <X />
        </button>
        {type === 'sample' ? (
          <video src="/videos/sample.mp4" autoPlay controls playsInline loop />
        ) : type === 'help' ? (
          <>
            <h2>যেভাবে কাজ করে</h2>
            {instructions.map(([Icon, name, detail]) => (
              <div className="instruction" key={name}>
                <Icon />
                <div>
                  <b>{name}</b>
                  <p>{detail}</p>
                </div>
              </div>
            ))}
            <button
              className="primary"
              onClick={() => {
                onClose()
                scrollToMaker()
              }}
            >
              ভিডিও বানাও <ArrowRight size={18} />
            </button>
          </>
        ) : (
          <>
            <h2>বন্ধুদের সাথে শেয়ার করো</h2>
            <p>ঘুরেছি বাংলাদেশের লিংক কপি করে পাঠিয়ে দাও।</p>
            <input
              className="input"
              value={url}
              readOnly
              onFocus={(e) => e.target.select()}
            />
            <button className="primary" onClick={copy}>
              {copied ? <Check /> : <Copy />}
              {copied ? 'কপি হয়েছে' : 'লিংক কপি করো'}
            </button>
          </>
        )}
      </div>
    </dialog>
  )
}
export default function Hero({ onPlace }) {
  const video = useRef(),
    section = useRef()
  const [slide, setSlide] = useState(0),
    [paused, setPaused] = useState(false),
    [failed, setFailed] = useState(false),
    [modal, setModal] = useState(null)
  const [locationName, district, , place] = scenes[slide]
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const io = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    )
    io.observe(section.current)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    const v = video.current
    if (!v) return
    if (paused || !visible || modal) v.pause()
    else
      v.play().catch((e) => {
        if (e.name === 'NotAllowedError') setPaused(true)
      })
  }, [paused, visible, modal])
  function jump(i) {
    const n = (i + scenes.length) % scenes.length
    if (video.current?.readyState) {
      video.current.currentTime = duration * n
      setSlide(n)
    }
  }
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'ঘুরেছি বাংলাদেশ',
          url: location.origin + location.pathname,
        })
        return
      } catch (e) {
        if (e.name === 'AbortError') return
      }
    }
    setModal('share')
  }
  return (
    <section id="top" className="hero" ref={section}>
      {!failed && (
        <video
          className="scenery"
          ref={video}
          poster="/videos/poster.jpg"
          src="/videos/bangladesh.mp4"
          autoPlay
          muted
          loop
          playsInline
          onTimeUpdate={(e) =>
            setSlide(
              Math.floor((e.target.currentTime + 0.375) / duration) %
                scenes.length,
            )
          }
          onError={() => setFailed(true)}
          aria-hidden="true"
        />
      )}
      <div className="tint" />
      <header>
        <Brand />
        <nav>
          <button
            className="tool-jump"
            aria-label="ভ্রমণ টুলস"
            onClick={() =>
              document
                .getElementById('tools')
                ?.scrollIntoView({ behavior: 'smooth' })
            }
          >
            <Compass />
            <span>ভ্রমণ টুলস</span>
          </button>
          <button
            className="help"
            onClick={() => setModal('help')}
            aria-label="যেভাবে কাজ করে"
          >
            <CircleHelp />
            <span>যেভাবে কাজ করে</span>
          </button>
          <button className="share" aria-label="শেয়ার করো" onClick={share}>
            <Share2 />
            <span>শেয়ার করো</span>
          </button>
        </nav>
      </header>
      <div className="hero-content">
        <h1>
          সারা বছরের ভ্রমণ,
          <br />
          <span>
            এক ভিডিওতে
            <Plane />
          </span>
        </h1>
        <p>
          ঘুরে দেখা জায়গাগুলো বেছে নাও। তোমার ভ্রমণের গল্প
          <br /> ফুটে উঠুক অ্যানিমেটেড ম্যাপ ভিডিওতে।
        </p>
        <div className="hero-actions">
          <button className="make" onClick={scrollToMaker}>
            ভিডিও বানাও <ArrowRight />
          </button>
          <button className="sample-btn" onClick={() => setModal('sample')}>
            <Play fill="currentColor" />
            নমুনা দেখো
          </button>
        </div>
      </div>
      {!failed && (
        <div className="scene-nav">
          <button
            className="scene-caption"
            onClick={() => onPlace(place || locationName)}
            title="ভিডিওর রুটে যোগ করো"
            aria-label={locationName + ' রুটে যোগ করো'}
          >
            <MapPin />
            <span key={slide}>
              {locationName}
              <small>{district}</small>
            </span>
            <Plus className="add-scene" />
          </button>
          <div className="indicators" aria-label="দর্শনীয় স্থান">
            {scenes.map(([name, , id], i) => (
              <button
                key={name}
                title={name}
                aria-label={name}
                aria-current={slide === i}
                onClick={() => jump(i)}
              >
                <img src={'/scenes/' + id + '.jpg'} alt="" />
              </button>
            ))}
          </div>
          <div className="scene-controls">
            <span>
              {bn(String(slide + 1).padStart(2, '0'))} <i>/</i>{' '}
              {bn(String(scenes.length).padStart(2, '0'))}
            </span>
            <button aria-label="আগের দৃশ্য" onClick={() => jump(slide - 1)}>
              <ChevronLeft />
            </button>
            <button aria-label="পরের দৃশ্য" onClick={() => jump(slide + 1)}>
              <ChevronRight />
            </button>
            <button
              className="pause"
              aria-label={paused ? 'দৃশ্য চালাও' : 'দৃশ্য থামাও'}
              onClick={() => setPaused(!paused)}
            >
              {paused ? (
                <Play fill="currentColor" />
              ) : (
                <Pause fill="currentColor" />
              )}
            </button>
          </div>
        </div>
      )}
      {modal && <Dialog type={modal} onClose={() => setModal(null)} />}
    </section>
  )
}
