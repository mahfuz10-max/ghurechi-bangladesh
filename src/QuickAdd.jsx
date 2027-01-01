import { useState } from 'react'
import { ListPlus, MapPinned, FileJson, X, Undo2 } from 'lucide-react'
import { districts, bn } from './places'
import { regions, regionOf, readTimeline, readText } from './quick'
export default function QuickAdd({ year, addMany, trips, undo }) {
  const [mode, setMode] = useState(-1),
    [input, setInput] = useState(''),
    [region, setRegion] = useState(6),
    [items, setItems] = useState([]),
    [note, setNote] = useState('')
  const parsed = mode === 0 ? readText(input, year) : null
  function open(i) {
    setMode(mode === i ? -1 : i)
    setNote('')
    setItems([])
  }
  async function load(file) {
    if (!file) return
    setNote('ফাইল পড়ছি…')
    setItems([])
    try {
      const { matched, ignored } = readTimeline(
        JSON.parse(await file.text()),
        year,
      )
      setItems(matched)
      setNote(
        matched.length
          ? bn(matched.length) +
              'টি ভ্রমণ পাওয়া গেছে। তালিকা থেকে বাদ দিতে নাম চাপো।' +
              (ignored ? ' অমিল ও ব্যক্তিগত অবস্থান বাদ গেছে।' : '')
          : 'এই বছরের কোনো পরিচিত জায়গা মেলেনি। বছর বা ফাইল দেখো।',
      )
    } catch {
      setNote('সঠিক Google Timeline JSON ফাইল বেছে নাও।')
    }
  }
  const selected = parsed?.matched || items
  return (
    <div className="quick">
      <div className="quick-tabs">
        {[ListPlus, MapPinned, FileJson].map((Icon, i) => (
          <button key={i} aria-pressed={mode === i} onClick={() => open(i)}>
            <Icon size={17} />
            {['একসাথে লিখি', 'বিভাগ ধরে', 'টাইমলাইন'][i]}
          </button>
        ))}
      </div>
      {mode !== -1 && (
        <div className="quick-body">
          {mode === 0 ? (
            <>
              <label htmlFor="quick-input">ক্রম ধরে জায়গাগুলো লেখো</label>
              <textarea
                id="quick-input"
                rows="3"
                placeholder="ঢাকা থেকে সিলেট, জাফলং, শ্রীমঙ্গল, ঢাকা"
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <small>
                কমা বা নতুন লাইন দাও। চাইলে তারিখ ও যানবাহনও লিখতে পারো।
              </small>
              <button
                className="example"
                onClick={() =>
                  setInput(
                    year + '-01-12 ঢাকা, সিলেট ট্রেনে\nজাফলং, শ্রীমঙ্গল, ঢাকা',
                  )
                }
              >
                উদাহরণ বসাও
              </button>
              {parsed.missed.length > 0 && (
                <p className="warning">মেলেনি · {parsed.missed.join(' · ')}</p>
              )}
            </>
          ) : mode === 1 ? (
            <>
              <label>বিভাগ বেছে ট্যাপ করো</label>
              <select
                className="input"
                aria-label="বিভাগ"
                value={region}
                onChange={(e) => setRegion(+e.target.value)}
              >
                {regions.slice(1).map((r, i) => (
                  <option key={r} value={i + 1}>
                    {r}
                  </option>
                ))}
              </select>
              <div className="chips">
                {districts
                  .filter((d) => regionOf(d) === regions[region])
                  .map((p) => (
                    <button
                      key={p.name}
                      aria-pressed={items.includes(p)}
                      onClick={() =>
                        setItems(
                          items.includes(p)
                            ? items.filter((d) => d !== p)
                            : [...items, p],
                        )
                      }
                    >
                      {p.name}
                    </button>
                  ))}
              </div>
            </>
          ) : (
            <>
              <strong>Google Maps Timeline · {bn(year)}</strong>
              <p>
                ফোন থেকে এক্সপোর্ট করা JSON ফাইল দাও। শুধু কাছের পরিচিত স্থানের নাম ও
                আনুমানিক অবস্থান নেওয়া হবে। ফাইলটি এই ডিভাইসেই থাকে।
              </p>
              <details>
                <summary>ফাইল কোথায় পাব?</summary>Android সেটিংসে Location →
                Location services → Timeline → Export Timeline data দেখো।
                iPhone-এ Google Maps প্রোফাইল থেকে Settings → Personal content →
                Export Timeline data দেখো।
              </details>
              <input
                type="file"
                aria-label="টাইমলাইন ফাইল"
                accept=".json,application/json"
                onChange={(e) => {
                  load(e.target.files[0])
                  e.target.value = ''
                }}
              />
              <small role="status">{note}</small>
            </>
          )}
          {selected.length > 0 && (
            <>
              <div className="selected-rows">
                {selected.map((p, i) =>
                  mode === 0 ? (
                    <span key={i}>
                      {bn(i + 1)}. {p.name}
                    </span>
                  ) : (
                    <button
                      key={i}
                      onClick={() => setItems(items.filter((_, j) => i !== j))}
                    >
                      {p.name} <X size={14} />
                    </button>
                  ),
                )}
              </div>
              <button
                className="primary"
                onClick={() => {
                  addMany(selected, mode === 2)
                  setMode(-1)
                  setInput('')
                }}
              >
                {bn(selected.length)}টি যোগ করো
              </button>
            </>
          )}
        </div>
      )}
      {trips.length > 0 && (
        <button className="example" onClick={undo}>
          <Undo2 size={14} />
          শেষটি সরাও
        </button>
      )}
    </div>
  )
}
