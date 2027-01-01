import { useEffect, useRef, useState } from 'react'
import {
  Camera,
  ImagePlus,
  MapPin,
  X,
  Check,
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  LogOut,
  Trash2,
  CloudUpload,
} from 'lucide-react'
import { attractions, districts, bn } from './places'
import {
  queryGallery,
  preparePhoto,
  login,
  logout,
  isCallback,
} from './galleryClient'
import './contribute.css'
const messages = {
  type: 'JPG, PNG বা WebP ছবি বেছে নাও।',
  large: 'ছবিটি বড়। ১২ এমবির মধ্যে একটি ছবি দাও।',
  invalid: 'ছবি ও তথ্য যাচাই করে আবার চেষ্টা করো।',
  limit: 'এক ঘণ্টায় সর্বোচ্চ ৮টি ছবি পাঠানো যায়। একটু পরে চেষ্টা করো।',
  login: 'লগইন সম্পূর্ণ হয়নি। আবার লগইন করো।',
  denied: 'শুধু পর্যালোচক এই কাজটি করতে পারবেন।',
  gone: 'এই ছবিটি ইতিমধ্যে সরানো হয়েছে। আবার লোড করো।',
  unavailable:
    'এই মুহূর্তে গ্যালারির সঙ্গে সংযোগ করা যাচ্ছে না। একটু পর আবার চেষ্টা করো।',
}
const message = (e) => messages[e.message] || messages.unavailable
const blank = {
  photo: '',
  place: '',
  district: '',
  author: '',
  story: '',
  consent: false,
}
function PhotoDialog({ title, children, close, locked }) {
  const dialog = useRef()
  useEffect(() => {
    const d = dialog.current
    const prior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    d.showModal()
    return () => {
      d.close()
      document.body.style.overflow = prior
    }
  }, [])
  return (
    <dialog
      className="gallery-dialog"
      aria-label={title}
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault()
        if (!locked) close()
      }}
      onClick={(e) => {
        if (e.target === dialog.current && !locked) close()
      }}
    >
      <div>
        <div className="gallery-dialog-head">
          <h3>{title}</h3>
          <button disabled={locked} aria-label="বন্ধ করো" onClick={close}>
            <X size={21} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
function Entry({ item, open, moderate, queue, busy }) {
  return (
    <article className="gallery-item">
      <button
        className="gallery-photo"
        onClick={open}
        aria-label={item.place + ' বড় করে দেখো'}
      >
        <img alt={item.place} loading="lazy" src={item.photo} />
      </button>
      <div>
        <h4>
          <MapPin size={17} />
          {item.place} · {districts[item.district]?.name}
        </h4>
        <p>{item.story}</p>
        <small>
          <Camera size={15} /> {item.author}
        </small>
        {moderate && (
          <div className="review-actions">
            {queue && (
              <button
                disabled={busy}
                className="primary"
                onClick={() => moderate('approve', item.id)}
              >
                <Check size={16} />
                প্রকাশ করো
              </button>
            )}
            <button
              disabled={busy}
              onClick={() => moderate(queue ? 'reject' : 'remove', item.id)}
            >
              <Trash2 size={16} />
              {queue ? 'বাতিল করো' : 'সরাও'}
            </button>
          </div>
        )}
      </div>
    </article>
  )
}
export default function Contribute() {
  const [data, setData] = useState(null),
    [queue, setQueue] = useState(false),
    [status, setStatus] = useState(''),
    [error, setError] = useState('')
  const [modal, setModal] = useState(null),
    [draft, setDraft] = useState(blank),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [problem, setProblem] = useState('')
  const [featured, setFeatured] = useState(null)
  const request = useRef(0),
    file = useRef(),
    region = useRef()
  const patch = (obj) => setDraft((prev) => ({ ...prev, ...obj }))
  async function load(pending = false, before = '') {
    const id = ++request.current
    setLoading(true)
    setError('')
    try {
      const result = await queryGallery({ queue: pending, before })
      if (request.current !== id) return
      setQueue(pending)
      setData((prev) => ({
        ...result,
        items: before ? [...prev.items, ...result.items] : result.items,
      }))
      return result
    } catch (e) {
      if (id === request.current) setError(message(e))
    } finally {
      if (id === request.current) setLoading(false)
    }
  }
  useEffect(() => {
    const callback = isCallback()
    const start = async () => {
      const result = await load()
      if (callback) {
        region.current?.scrollIntoView()
        setModal(result?.signedIn ? 'new' : 'login')
      }
    }
    if (callback || location.hash === '#contribute') {
      start()
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect()
          start()
        }
      },
      { rootMargin: '480px' },
    )
    observer.observe(region.current)
    return () => observer.disconnect()
  }, [])
  function showForm() {
    setProblem('')
    setStatus('')
    setModal(data?.signedIn ? 'new' : 'login')
  }
  async function selectPhoto(item) {
    if (!item || busy) return
    setProblem('')
    setBusy(true)
    try {
      const photo = await preparePhoto(item)
      patch({ photo, consent: false })
    } catch (e) {
      setProblem(messages[e.message] || 'ছবিটি খোলা যায়নি। অন্য ছবি দাও।')
    } finally {
      setBusy(false)
    }
  }
  async function submit(e) {
    e.preventDefault()
    if (busy || !draft.photo || !draft.consent || draft.district === '') return
    if (!draft.author.trim() || !draft.place.trim()) {
      setProblem(messages.invalid)
      return
    }
    setProblem('')
    setBusy(true)
    try {
      await queryGallery({
        action: {
          ...draft,
          action: 'submit',
          district: Number(draft.district),
        },
      })
      setDraft(blank)
      setModal('sent')
      if (queue) await load(true)
    } catch (e) {
      if (e.message === 'login') {
        setModal('login')
        await load()
      }
      setProblem(message(e))
    } finally {
      setBusy(false)
    }
  }
  async function moderate(action, id) {
    if (
      busy ||
      !window.confirm(
        action === 'approve'
          ? 'ছবি, নাম ও গল্প সবার জন্য প্রকাশ করবে?'
          : 'ছবিটি স্থায়ীভাবে মুছে ফেলবে?',
      )
    )
      return
    setBusy(true)
    setStatus('')
    try {
      await queryGallery({ action: { action, id } })
      setStatus(
        action === 'approve'
          ? 'ছবি গ্যালারিতে প্রকাশিত হয়েছে।'
          : 'ছবিটি সরানো হয়েছে।',
      )
      await load(queue)
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  const locked = busy || loading
  const close = () => {
    setProblem('')
    setModal(null)
  }
  return (
    <section
      className="community"
      id="contribute"
      ref={region}
      aria-labelledby="gallery-heading"
    >
      <div className="mx-auto max-w-[1080px]">
        <div className="invite">
          <div className="invite-text">
            <span className="kicker">
              <Camera size={18} /> কন্ট্রিবিউশন
            </span>
            <h2 id="gallery-heading">তোমার চোখে বাংলাদেশ</h2>
            <p>
              তোমার তোলা ছবিতে অন্য কেউ খুঁজে পেতে পারে তার পরের গন্তব্য। জায়গার নাম
              আর ছোট্ট গল্পসহ ছবিটি পাঠাও।
            </p>
            <button
              className="give-photo"
              onClick={showForm}
              disabled={loading && !data}
            >
              <ImagePlus size={20} />
              ছবি দাও
              <ArrowRight size={19} />
            </button>
          </div>
          <div className="snapshots" aria-hidden="true">
            {[
              ['সেন্ট মার্টিন', 5],
              ['সাজেক', 1],
              ['জাফলং', 6],
            ].map(([name, i]) => (
              <div key={i}>
                <img loading="lazy" src={'/scenes/' + i + '.jpg'} alt="" />
                <span>
                  <MapPin size={13} />
                  {name}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="community-bar">
          <h3>{queue ? 'পর্যালোচনার অপেক্ষায়' : 'ভ্রমণকারীদের ছবি'}</h3>
          <div>
            {data?.reviewer && (
              <button
                disabled={locked}
                onClick={() => {
                  setStatus('')
                  load(!queue)
                }}
              >
                <ShieldCheck size={17} />
                {queue ? 'গ্যালারি দেখো' : 'ছবি পর্যালোচনা'}
              </button>
            )}
            <button
              aria-label="গ্যালারি হালনাগাদ করো"
              disabled={locked}
              onClick={() => load(queue)}
            >
              <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
            </button>
            {data?.signedIn && data.auth.kind === 'supabase' && (
              <button
                onClick={async () => {
                  await logout()
                  setDraft(blank)
                  setData(null)
                  setQueue(false)
                  await load()
                }}
                disabled={locked}
              >
                <LogOut size={16} />
                লগআউট
              </button>
            )}
          </div>
        </div>
        {status && (
          <p className="gallery-success" role="status">
            {status}
          </p>
        )}
        {error && (
          <p className="gallery-error" role="alert">
            {error}
          </p>
        )}
        {!error && !loading && !data?.items.length && (
          <p className="gallery-sub">
            {queue
              ? 'এখন কোনো ছবি অপেক্ষায় নেই।'
              : 'পর্যালোচনা শেষে অনুমোদিত ছবিগুলো এখানে দেখা যাবে। প্রথম ছবিটি তোমারও হতে পারে।'}
          </p>
        )}
        <div className="photo-grid">
          {data?.items.map((item) => (
            <Entry
              key={item.id}
              item={item}
              busy={locked}
              queue={queue}
              moderate={data.reviewer ? moderate : null}
              open={() => {
                setFeatured(item)
                setModal('photo')
              }}
            />
          ))}
        </div>
        {data?.next && (
          <button
            className="secondary more-photos"
            disabled={locked}
            onClick={() => load(queue, data.next)}
          >
            আরও ছবি দেখো
          </button>
        )}
      </div>
      {modal && (
        <PhotoDialog
          close={close}
          locked={busy}
          title={
            {
              new: 'তোমার ছবি পাঠাও',
              sent: 'ছবি জমা হয়েছে',
              login: 'ছবি দিতে লগইন করো',
              photo: featured?.place,
            }[modal]
          }
        >
          {modal === 'new' && (
            <form onSubmit={submit} className="gallery-form">
              <input
                aria-label="ছবি বেছে নাও"
                type="file"
                className="sr-only"
                disabled={busy}
                ref={file}
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  selectPhoto(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
              <button
                type="button"
                className="drop-photo"
                disabled={busy}
                onClick={() => file.current.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  selectPhoto(e.dataTransfer.files[0])
                }}
              >
                {draft.photo ? (
                  <>
                    <img alt="বাছাই করা ছবি" src={draft.photo} />
                    <span>ছবি বদলাও</span>
                  </>
                ) : (
                  <>
                    <CloudUpload size={29} />
                    <strong>ছবি বেছে নাও বা এখানে টেনে আনো</strong>
                    <small>JPG, PNG, WebP · সর্বোচ্চ ১২ এমবি</small>
                  </>
                )}
              </button>
              <div className="contrib-fields">
                <label>
                  জেলা
                  <select
                    value={draft.district}
                    required
                    onChange={(e) => patch({ district: e.target.value })}
                  >
                    <option value="">জেলা বেছে নাও</option>
                    {districts.map((d, i) => (
                      <option key={d.name} value={i}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  জায়গার নাম
                  <input
                    placeholder="যেমন জাফলং"
                    required
                    maxLength={80}
                    value={draft.place}
                    list="spot-names"
                    onChange={(e) => patch({ place: e.target.value })}
                  />
                </label>
                <datalist id="spot-names">
                  {attractions
                    .filter(
                      (p) => p.district === districts[draft.district]?.name,
                    )
                    .map((p) => (
                      <option key={p.name} value={p.name} />
                    ))}
                </datalist>
              </div>
              <label>
                ছবির ক্রেডিট
                <input
                  placeholder="তোমার নাম বা ছদ্মনাম"
                  maxLength={50}
                  required
                  value={draft.author}
                  onChange={(e) => patch({ author: e.target.value })}
                />
              </label>
              <label>
                ছবির গল্প <small>ঐচ্ছিক · {bn(draft.story.length)}/৩০০</small>
                <textarea
                  placeholder="এই জায়গার কোন স্মৃতিটা তোমার কাছে বিশেষ?"
                  rows={2}
                  maxLength={300}
                  value={draft.story}
                  onChange={(e) => patch({ story: e.target.value })}
                />
              </label>
              <label className="permission">
                <input
                  type="checkbox"
                  required
                  checked={draft.consent}
                  onChange={(e) => patch({ consent: e.target.checked })}
                />
                <span>
                  ছবিটি আমার তোলা। প্রয়োজনীয় অনুমতি নিয়েছি এবং এই সাইটে ছবি,
                  ক্রেডিট ও গল্প প্রকাশে সম্মতি দিচ্ছি।
                </span>
              </label>
              <p className="gallery-hint">
                ছবির GPS ও ক্যামেরার তথ্য বাদ যাবে। ব্যক্তিগত ঠিকানা বা ফোন নম্বর
                লিখো না।
              </p>
              <button
                className="primary"
                type="submit"
                disabled={busy || !draft.photo || !draft.consent}
              >
                {busy ? 'অপেক্ষা করো…' : 'পর্যালোচনার জন্য পাঠাও'}{' '}
                <ArrowRight size={18} />
              </button>
            </form>
          )}
          {modal === 'login' && (
            <>
              <p>
                অনুমোদনের পর তোমার দেওয়া ক্রেডিট ছবির সঙ্গে প্রকাশিত হবে। লগইনের
                ইমেল গ্যালারিতে দেখানো হবে না।
              </p>
              {data?.auth?.kind === 'site' ? (
                <a
                  className="primary"
                  href="/signin-with-chatgpt?returnTo=%2F%23contribute"
                  target="_top"
                >
                  ChatGPT দিয়ে লগইন করো
                </a>
              ) : data?.auth?.kind === 'supabase' ? (
                <button
                  className="primary"
                  onClick={() =>
                    login().catch(() => setProblem(messages.login))
                  }
                >
                  Google দিয়ে লগইন করো <ArrowRight size={18} />
                </button>
              ) : (
                <p role="alert">{messages.unavailable}</p>
              )}
            </>
          )}
          {modal === 'sent' && (
            <div className="sent-note">
              <Check size={33} />
              <p>
                ধন্যবাদ! পর্যালোচনার পর অনুমোদন পেলে তোমার ছবি ও গল্প গ্যালারিতে দেখা
                যাবে।
              </p>
              <button className="primary" onClick={close}>
                ঠিক আছে
              </button>
            </div>
          )}
          {modal === 'photo' && (
            <>
              <img
                src={featured.photo}
                alt={featured.place}
                className="full-photo"
              />
              <h4>
                {districts[featured.district].name} · ছবি তুলেছেন{' '}
                {featured.author}
              </h4>
              <p>{featured.story}</p>
            </>
          )}
          {problem && (
            <p className="gallery-error" role="alert">
              {problem}
            </p>
          )}
        </PhotoDialog>
      )}
    </section>
  )
}
