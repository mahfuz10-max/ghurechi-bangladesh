import { useMemo, useState } from 'react'
import { distance } from '@turf/distance'
import { guide } from './guide'
import { districts, bn } from './places'
import { regionOf, regions } from './quick'
import { geometry } from './Atlas'
import boundaries from './districts.json'
import { useEffect, useRef } from 'react'
const games = ['দেশ চিনি', 'ছবি দেখে চিনি', 'জেলা পাজল', 'কোনটা দূরে']
const photoIds = [35, 54, 11, 0, 60, 11, 61]
const subjects = [
  'চা বাগান',
  'সাজেক ভ্যালি',
  'সমুদ্রসৈকত',
  'সুন্দরবনের করমজল',
  'টাঙ্গুয়ার হাওর',
  'সেন্ট মার্টিন দ্বীপ',
  'জাফলং',
]
const shuffled = (arr) => {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
function question(type, n) {
  const pool = shuffled(districts.map((_, i) => i))
  let id = pool[0],
    prompt = '',
    answer = id,
    choices = pool.slice(0, 4),
    photo,
    detail = ''
  if (type === 0) {
    const { d, food, spot } = guide[id]
    switch (n % 3) {
      case 0:
        prompt = spot + ' কোন জেলায়?'
        break
      case 1:
        prompt = d.name + ' কোন বিভাগে?'
        answer = regionOf(d)
        choices = [
          answer,
          ...shuffled(regions.slice(1).filter((r) => r !== answer)).slice(0, 3),
        ]
        break
      default:
        prompt = d.name + ' জেলার স্থানীয় পরিচিতির সঙ্গে কোনটি মেলে?'
        answer = food
        choices = [
          food,
          ...shuffled([
            ...new Set(guide.map((x) => x.food).filter((f) => f !== food)),
          ]).slice(0, 3),
        ]
    }
  } else if (type === 1) {
    photo = (Math.floor(Date.now() / 86400000) + n) % photoIds.length
    answer = photoIds[photo]
    choices = [answer, ...pool.filter((i) => i !== answer).slice(0, 3)]
    prompt = 'দৃশ্যটি কোন এলাকার কথা মনে করায়?'
    detail = subjects[photo] + ' · ' + districts[answer].name
  } else if (type === 2) {
    prompt = districts[id].name + ' জেলাটি মানচিত্রে বসাও।'
  } else {
    const lengths = choices.map((i) =>
      distance(districts[pool[4]].coords, districts[i].coords),
    )
    answer = choices[lengths.indexOf(Math.max(...lengths))]
    prompt = districts[pool[4]].name + ' থেকে কোন জেলা সদর সবচেয়ে দূরে?'
    detail = 'আনুমানিক ' + bn(Math.round(Math.max(...lengths))) + ' কিমি'
  }
  return { answer, choices: shuffled(choices), prompt, photo, detail }
}
const nameOf = (v) => (typeof v === 'string' ? v : districts[v].name)
function Puzzle({ q, onPick, guess }) {
  const canvas = useRef()
  const { paths } = useMemo(() => geometry(boundaries.features), [])
  useEffect(() => {
    const c = canvas.current.getContext('2d')
    c.clearRect(0, 0, 1200, 1410)
    paths.forEach(({ path }, i) => {
      c.fillStyle =
        guess !== null && i === q.answer
          ? '#107a53'
          : i === guess
            ? '#f48c61'
            : '#b3d6c2'
      c.fill(path)
      c.lineWidth = 3
      c.strokeStyle = '#fff'
      c.stroke(path)
    })
  }, [guess, q])
  function pick(e) {
    e.preventDefault()
    const r = canvas.current.getBoundingClientRect(),
      c = canvas.current.getContext('2d')
    const i = paths.findIndex(({ path }) =>
      c.isPointInPath(
        path,
        ((e.clientX - r.x) * 1200) / r.width,
        ((e.clientY - r.y) * 1410) / r.height,
      ),
    )
    if (i >= 0) onPick(i)
  }
  return (
    <>
      <span
        className="puzzle-tag"
        draggable
        onDragStart={(e) =>
          e.dataTransfer.setData('text/plain', nameOf(q.answer))
        }
      >
        {nameOf(q.answer)}
      </span>
      <small> টেনে বসাও বা মানচিত্রে চাপো</small>
      <canvas
        aria-label="জেলা পাজল"
        ref={canvas}
        width="1200"
        height="1410"
        className="puzzle"
        onDragOver={(e) => e.preventDefault()}
        onDrop={pick}
        onClick={pick}
      />
    </>
  )
}
export default function Play({ records, update }) {
  const [game, G] = useState(0),
    [n, N] = useState(0),
    [score, S] = useState(0),
    [guess, A] = useState(null)
  const q = useMemo(() => question(game, n), [game, n])
  function pick(key) {
    if (guess !== null) return
    A(key)
    if (key === q.answer) {
      S(score + 1)
      if ((records[game] || 0) < score + 1)
        update({ ...records, [game]: score + 1 })
    }
  }
  function reset(i) {
    G(i)
    S(0)
    N(0)
    A(null)
  }
  return (
    <>
      <div className="choices">
        {games.map((g, i) => (
          <button key={g} onClick={() => reset(i)} aria-pressed={game === i}>
            {g}
          </button>
        ))}
      </div>
      <div className="game">
        <p>
          প্রশ্ন {bn(n + 1)} / ৫ · সঠিক {bn(score)} · সেরা{' '}
          {bn(records[game] || 0)}
        </p>
        <h3>{q.prompt}</h3>
        {game === 1 && (
          <>
            <img src={'/scenes/' + q.photo + '.jpg'} alt="রহস্যময় ভ্রমণ দৃশ্য" />
            <small>চিত্রটি এআই দিয়ে তৈরি।</small>
          </>
        )}
        {game === 2 ? (
          <Puzzle q={q} guess={guess} onPick={pick} />
        ) : (
          <div className="answers">
            {q.choices.map((v) => (
              <button
                key={v}
                onClick={() => pick(v)}
                aria-pressed={guess !== null && v === q.answer}
                data-miss={guess === v && v !== q.answer}
              >
                {nameOf(v)}
              </button>
            ))}
          </div>
        )}
        {guess !== null && (
          <>
            <b>
              {guess === q.answer
                ? 'ঠিক ধরেছ!'
                : 'সঠিক উত্তর · ' + nameOf(q.answer)}{' '}
              {q.detail}
            </b>
            <p>{n === 4 && score >= 4 ? 'অভিনন্দন! ভ্রমণপটু পদক পেয়েছ।' : ''}</p>
            <button
              className="primary"
              onClick={() => {
                if (n === 4) reset(game)
                else {
                  N(n + 1)
                  A(null)
                }
              }}
            >
              {n === 4 ? 'আবার খেলো' : 'পরের প্রশ্ন'}
            </button>
          </>
        )}
      </div>
    </>
  )
}
