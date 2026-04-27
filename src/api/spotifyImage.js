export function toSpotifyImageProxy(url) {
  if (!url) return null

  try {
    const parsed = new URL(url)
    // En dev usamos el proxy para evitar problemas CORS con i.scdn.co.
    // En producción devolvemos la URL completa para que el navegador la pida directamente.
    if (parsed.hostname.includes('scdn.co')) {
      return import.meta.env.PROD ? parsed.href : `/spotify-image${parsed.pathname}`
    }
  } catch {
    return url
  }

  return url
}

export function getBestTrackImageUrl(track) {
  const images = track?.album?.images
  if (Array.isArray(images) && images.length > 0) {
    const first = images.find((img) => typeof img === 'string' || img?.url || img?.image_url)
    if (typeof first === 'string') return first
    if (first?.url) return first.url
    if (first?.image_url) return first.image_url
  }

  if (track?.album?.image_url) return track.album.image_url
  return null
}