export function format(withAudio) {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
    return null
  const audio = withAudio ? ',mp4a.40.2' : ''
  return [
    'video/mp4;codecs=avc1.42E028' + audio,
    'video/mp4;codecs=avc1' + audio,
    'video/mp4',
    'video/webm;codecs=vp9' + (withAudio ? ',opus' : ''),
    'video/webm;codecs=vp8' + (withAudio ? ',opus' : ''),
    'video/webm',
  ].find((m) => MediaRecorder.isTypeSupported(m))
}
export async function soundtrack(url, record, signal) {
  if (!url) return {}
  const ctx = new AudioContext()
  const close = () => {
    if (ctx.state !== 'closed') ctx.close()
  }
  signal.addEventListener('abort', close, { once: true })
  try {
    await ctx.resume()
    const data = await fetch(url, { signal })
    if (!data.ok) throw Error()
    const source = ctx.createBufferSource()
    source.buffer = await ctx.decodeAudioData(await data.arrayBuffer())
    signal.throwIfAborted()
    source.loop = true
    const gain = ctx.createGain(),
      out = record ? ctx.createMediaStreamDestination() : ctx.destination
    source.connect(gain).connect(out)
    return {
      stream: out.stream,
      close,
      context: ctx,
      start(offset, duration) {
        const t = ctx.currentTime,
          end = t + duration - offset
        gain.gain
          .setValueAtTime(0, t)
          .linearRampToValueAtTime(0.95, t + Math.min(0.2, (end - t) / 3))
        gain.gain
          .setValueAtTime(0.95, Math.max((t + end) / 2, end - 1))
          .linearRampToValueAtTime(0, end)
        source.start(t, offset % source.buffer.duration)
        source.stop(end)
      },
    }
  } catch {
    close()
    throw Error('অডিও চালানো যায়নি। অন্য একটি ট্র্যাক বেছে নাও।')
  }
}
export async function playback({
  canvas,
  film,
  url,
  duration,
  record,
  offset = 0,
  signal,
  progress,
}) {
  const mime = format(!!url)
  if (record && !mime)
    throw Error(
      'এই ব্রাউজারে ভিডিও রেকর্ড করা যায় না। হালনাগাদ Chrome বা Safari ব্যবহার করো।',
    )
  const audio = await soundtrack(url, record, signal)
  let stream, rec, timer, stop
  try {
    signal.throwIfAborted()
    await film.prepare(offset)
    signal.throwIfAborted()
    film.draw(offset / duration)
    const chunks = []
    let result
    if (record) {
      stream = canvas.captureStream(30)
      audio.stream?.getAudioTracks().forEach((t) => stream.addTrack(t))
      rec = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: 9000000,
        audioBitsPerSecond: 160000,
      })
      result = new Promise((resolve, reject) => {
        rec.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data)
        }
        rec.onstop = () =>
          resolve(new Blob(chunks, { type: rec.mimeType || mime }))
        rec.onerror = () =>
          reject(Error('রেকর্ডিং সম্পূর্ণ হয়নি। অন্য ব্রাউজারে চেষ্টা করো।'))
      })
      rec.start()
    }
    const start = performance.now()
    audio.start?.(offset, duration)
    const play = new Promise((resolve, reject) => {
      stop = () => reject(new DOMException('Stopped', 'AbortError'))
      signal.addEventListener('abort', stop, { once: true })
      let last = -1
      function tick(now) {
        try {
          const seconds = Math.min(
            duration,
            offset + Math.max(0, now - start) / 1000,
          )
          const frame = Math.floor(seconds * 30)
          if (frame > last) {
            film.draw(seconds / duration)
            progress(seconds / duration)
            last = frame
          }
          if (seconds >= duration) resolve()
          else timer = requestAnimationFrame(tick)
        } catch (e) {
          reject(e)
        }
      }
      timer = requestAnimationFrame(tick)
    })
    if (!rec) {
      await play
      return
    }
    await Promise.race([play, result])
    if (rec.state === 'recording') rec.stop()
    const blob = await result
    if (!blob.size) throw Error('ফাইলটি তৈরি হয়নি। আবার চেষ্টা করো।')
    return blob
  } finally {
    film.pause()
    cancelAnimationFrame(timer)
    if (stop) signal.removeEventListener('abort', stop)
    if (rec?.state === 'recording') rec.stop()
    stream?.getTracks().forEach((t) => t.stop())
    audio.close?.()
  }
}
