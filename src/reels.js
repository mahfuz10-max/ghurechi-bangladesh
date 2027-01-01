import { FFmpeg } from '@ffmpeg/ffmpeg'
import coreURL from '@ffmpeg/core?url'
import wasmURL from '@ffmpeg/core/wasm?url'
import classWorkerURL from '@ffmpeg/ffmpeg/worker?worker&url'

// A device's MediaRecorder may choose VFR or VP9+Opus inside MP4. Produce a
// separate AVC/AAC constant-rate file for social apps without uploading it.
export async function forReels(blob, duration, signal, notify) {
  const encoder = new FFmpeg()
  const stop = () => encoder.terminate()
  signal.throwIfAborted()
  signal.addEventListener('abort', stop, { once: true })
  encoder.on('progress', ({ time }) =>
    notify(Math.min(0.99, Math.max(0, time / 1e6 / duration))),
  )
  try {
    await encoder.load({
      coreURL: new URL(coreURL, location.href).href,
      wasmURL: new URL(wasmURL, location.href).href,
      classWorkerURL,
    })
    signal.throwIfAborted()
    await encoder.writeFile('source', new Uint8Array(await blob.arrayBuffer()))
    const code = await encoder.exec([
      '-i',
      'source',
      '-vf',
      'tpad=stop_mode=clone:stop_duration=1,fps=30,format=yuv420p',
      '-t',
      String(duration),
      '-c:v',
      'libx264',
      '-preset',
      'ultrafast',
      '-threads',
      '1',
      '-crf',
      '20',
      '-c:a',
      'aac',
      '-b:a',
      '160k',
      '-movflags',
      '+faststart',
      'reel.mp4',
    ])
    if (code !== 0) throw Error('Conversion failed')
    return new Blob([await encoder.readFile('reel.mp4')], { type: 'video/mp4' })
  } finally {
    signal.removeEventListener('abort', stop)
    stop()
  }
}
