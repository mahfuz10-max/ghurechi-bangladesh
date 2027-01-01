export async function loadClip(clip, signal) {
  if (!clip) return null
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  const release = () => {
    video.pause()
    video.removeAttribute('src')
    video.load()
  }
  signal.addEventListener('abort', release, { once: true })
  await new Promise((resolve, reject) => {
    const done = (ok) => {
      clearTimeout(timer)
      video.onloadeddata = video.onerror = null
      if (ok) resolve()
      else reject(Error('ক্লিপটি খোলা যায়নি। স্টাইল ধাপে অন্য ভিডিও বেছে নাও।'))
    }
    const timer = setTimeout(() => done(false), 15000)
    video.onloadeddata = () => done(true)
    video.onerror = () => done(false)
    video.src = clip.url
  })
  return video
}
