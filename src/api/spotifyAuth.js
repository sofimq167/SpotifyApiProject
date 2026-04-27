const AUTH_STORAGE_KEY = 'sp_auth_session'
const PKCE_VERIFIER_KEY = 'sp_pkce_verifier'
const PKCE_STATE_KEY = 'sp_pkce_state'

const DEFAULT_SCOPES = [
  'user-read-email',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state',
  'streaming',
].join(' ')

function getConfig() {
  const clientId = import.meta.env.VITE_SPOTIFY_CLIENT_ID?.trim()
  const redirectUri = import.meta.env.VITE_SPOTIFY_REDIRECT_URI?.trim() || window.location.origin
  const scopes = import.meta.env.VITE_SPOTIFY_SCOPES?.trim() || DEFAULT_SCOPES
  return { clientId, redirectUri, scopes }
}

function randomString(length = 64) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  const array = new Uint8Array(length)
  crypto.getRandomValues(array)
  for (let i = 0; i < length; i += 1) {
    result += chars[array[i] % chars.length]
  }
  return result
}

function encodeBase64Url(bytes) {
  const str = String.fromCharCode(...bytes)
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function generateCodeChallenge(verifier) {
  const data = new TextEncoder().encode(verifier)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return encodeBase64Url(new Uint8Array(digest))
}

function saveSession(session) {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
}

function readSession() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function clearPkceData() {
  localStorage.removeItem(PKCE_VERIFIER_KEY)
  localStorage.removeItem(PKCE_STATE_KEY)
}

function removeAuthParamsFromUrl() {
  const params = new URLSearchParams(window.location.search)
  params.delete('code')
  params.delete('state')
  params.delete('error')

  const query = params.toString()
  const pathname = window.location.pathname === '/callback' ? '/' : window.location.pathname
  const next = `${pathname}${query ? `?${query}` : ''}${window.location.hash}`
  window.history.replaceState({}, '', next)
}

function isValid(session) {
  return !!session?.accessToken && Date.now() < (session.expiresAt || 0) - 10_000
}

async function requestToken(bodyParams) {
  const payload = new URLSearchParams(bodyParams)
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: payload,
  })

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error_description || 'No se pudo obtener token de Spotify')
  }

  return data
}

export function isSpotifyAuthenticated() {
  return isValid(readSession())
}

export function getStoredSpotifySession() {
  return readSession()
}

export function clearSpotifySession() {
  localStorage.removeItem(AUTH_STORAGE_KEY)
  clearPkceData()
}

export async function loginWithSpotify() {
  const { clientId, redirectUri, scopes } = getConfig()
  if (!clientId) {
    throw new Error('Falta VITE_SPOTIFY_CLIENT_ID en .env')
  }

  const verifier = randomString(64)
  const challenge = await generateCodeChallenge(verifier)
  const state = randomString(24)

  localStorage.setItem(PKCE_VERIFIER_KEY, verifier)
  localStorage.setItem(PKCE_STATE_KEY, state)

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    code_challenge_method: 'S256',
    code_challenge: challenge,
    state,
    scope: scopes,
  })

  window.location.assign(`https://accounts.spotify.com/authorize?${params.toString()}`)
}

export async function completeSpotifyLoginFromUrl() {
  const params = new URLSearchParams(window.location.search)
  const code = params.get('code')
  const state = params.get('state')
  const error = params.get('error')

  if (error) {
    removeAuthParamsFromUrl()
    throw new Error(`Spotify auth error: ${error}`)
  }

  if (!code) return null

  const verifier = localStorage.getItem(PKCE_VERIFIER_KEY)
  const savedState = localStorage.getItem(PKCE_STATE_KEY)
  const { clientId, redirectUri } = getConfig()

  if (!clientId) {
    throw new Error('Falta VITE_SPOTIFY_CLIENT_ID en .env')
  }

  if (!verifier || !savedState || savedState !== state) {
    clearPkceData()
    removeAuthParamsFromUrl()
    throw new Error('No se pudo validar la sesión PKCE de Spotify')
  }

  const data = await requestToken({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    code_verifier: verifier,
  })

  const session = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || null,
    tokenType: data.token_type,
    scopes: data.scope,
    expiresAt: Date.now() + (data.expires_in || 3600) * 1000,
  }

  saveSession(session)
  clearPkceData()
  removeAuthParamsFromUrl()
  return session
}

export async function getValidSpotifyAccessToken() {
  const session = readSession()
  if (!session) return null
  if (isValid(session)) return session.accessToken

  if (!session.refreshToken) {
    clearSpotifySession()
    return null
  }

  const { clientId } = getConfig()
  if (!clientId) return null

  const data = await requestToken({
    grant_type: 'refresh_token',
    refresh_token: session.refreshToken,
    client_id: clientId,
  })

  const refreshed = {
    ...session,
    accessToken: data.access_token,
    refreshToken: data.refresh_token || session.refreshToken,
    tokenType: data.token_type || session.tokenType,
    scopes: data.scope || session.scopes,
    expiresAt: Date.now() + (data.expires_in || 3600) * 1000,
  }

  saveSession(refreshed)
  return refreshed.accessToken
}
