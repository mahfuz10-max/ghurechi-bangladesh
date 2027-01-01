let config
export const isCallback = () =>
  new URLSearchParams(location.search).get('gallery') === 'login'
export async function queryGallery({
  action,
  queue = false,
  before = '',
} = {}) {
  let token
  if (config?.kind === 'supabase') {
    const auth = await import('./googleLogin')
    token = await auth.session(config)
  }
  const search = new URLSearchParams({
    view: queue ? 'pending' : 'gallery',
    before,
  })
  const res = await fetch('/api/contributions?' + search, {
    method: action ? 'POST' : 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      ...(token ? { authorization: 'Bearer ' + token } : {}),
      ...(action
        ? { 'content-type': 'application/json', 'x-ghurechi': 'photo' }
        : {}),
    },
    body: action ? JSON.stringify(action) : undefined,
  })
  if (!res.headers.get('content-type')?.includes('application/json'))
    throw Error('unavailable')
  const data = await res.json()
  if (!res.ok) throw Error(data.error || 'unavailable')
  if (!config && data.auth) {
    config = data.auth
    if (
      config.kind === 'supabase' &&
      (isCallback() || localStorage.getItem('ghurechi-photo-login'))
    ) {
      return queryGallery({ queue, before })
    }
  }
  return data
}
export async function login() {
  if (config?.kind === 'supabase')
    return (await import('./googleLogin')).googleLogin(config)
}
export async function logout() {
  if (config?.kind === 'supabase')
    await (
      await import('./googleLogin')
    )
      .getClient(config)
      .signOut({ scope: 'local' })
}
export async function preparePhoto(file) {
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw Error('type')
  if (file.size > 12 * 1024 * 1024) throw Error('large')
  const image = new Image()
  image.src = URL.createObjectURL(file)
  try {
    await image.decode()
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { alpha: false })
    let scale = Math.min(
      1,
      1600 / Math.max(image.naturalWidth, image.naturalHeight),
    )
    for (let i = 0; i < 5; i++) {
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      const photo = canvas.toDataURL('image/jpeg', 0.86 - i * 0.04)
      if (photo.startsWith('data:image/jpeg;') && photo.length <= 780000)
        return photo
      scale *= 0.8
    }
    throw Error('large')
  } finally {
    URL.revokeObjectURL(image.src)
  }
}
