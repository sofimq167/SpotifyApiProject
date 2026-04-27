const SDK_URL = 'https://sdk.scdn.co/spotify-player.js'

let sdkPromise = null

export function loadSpotifySdk() {
  if (window.Spotify) return Promise.resolve(window.Spotify)
  if (sdkPromise) return sdkPromise

  sdkPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector(`script[src="${SDK_URL}"]`)

    function resolveFromWindow() {
      if (window.Spotify) resolve(window.Spotify)
    }

    window.onSpotifyWebPlaybackSDKReady = resolveFromWindow

    if (existingScript) {
      existingScript.addEventListener('load', resolveFromWindow, { once: true })
      existingScript.addEventListener('error', () => reject(new Error('No se pudo cargar Spotify SDK')), { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = SDK_URL
    script.async = true
    script.onload = resolveFromWindow
    script.onerror = () => reject(new Error('No se pudo cargar Spotify SDK'))
    document.body.appendChild(script)
  })

  return sdkPromise
}

export async function transferPlayback(deviceId, accessToken) {
  const res = await fetch('https://api.spotify.com/v1/me/player', {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ device_ids: [deviceId], play: false }),
  })

  if (!res.ok) {
    throw new Error(`No se pudo activar el dispositivo Spotify (${res.status})`)
  }
}

export async function playTrackUri(track, accessToken, deviceId) {
  const uri = track?.uri
  const albumUri = track?.album?.uri

  if (!uri) {
    throw new Error('Track URI no disponible para reproducir')
  }

  const body = albumUri
    ? { context_uri: albumUri, offset: { uri }, position_ms: 0 }
    : { uris: [uri] }

  const res = await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(deviceId)}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`No se pudo reproducir en Spotify (${res.status}) ${text}`)
  }
}

export async function pausePlayback(accessToken, deviceId) {
  const res = await fetch(`https://api.spotify.com/v1/me/player/pause?device_id=${encodeURIComponent(deviceId)}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!res.ok && res.status !== 204) {
    throw new Error(`No se pudo pausar en Spotify (${res.status})`)
  }
}

export async function resumePlayback(accessToken, deviceId) {
  const res = await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(deviceId)}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!res.ok && res.status !== 204) {
    throw new Error(`No se pudo reanudar en Spotify (${res.status})`)
  }
}
