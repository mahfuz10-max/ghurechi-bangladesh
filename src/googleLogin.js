import { AuthClient } from '@supabase/auth-js'
let client
export function getClient(auth) {
  if (!client) {
    client = new AuthClient({
      url: auth.url.replace(/\/$/, '') + '/auth/v1',
      headers: { apikey: auth.anon },
      flowType: 'pkce',
      storageKey: 'ghurechi-photo-login',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    })
  }
  return client
}
export async function googleLogin(auth) {
  const redirect = new URL(location.pathname, location.origin)
  redirect.searchParams.set('gallery', 'login')
  const { error } = await getClient(auth).signInWithOAuth({
    provider: 'google',
    options: { redirectTo: redirect.href },
  })
  if (error) throw error
}
export async function session(auth) {
  const c = getClient(auth)
  const url = new URL(location.href)
  if (url.searchParams.get('gallery') === 'login') {
    const code = url.searchParams.get('code')
    history.replaceState(null, '', url.pathname + '#contribute')
    if (!code) throw Error('login')
    const { error } = await c.exchangeCodeForSession(code)
    if (error) throw error
  }
  const { data } = await c.getSession()
  return data.session?.access_token
}
