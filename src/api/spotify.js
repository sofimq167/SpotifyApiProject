import { getValidSpotifyAccessToken } from './spotifyAuth'

// En desarrollo usamos el proxy de Vite (`/spotify -> https://api.spotify.com/v1`).
// En producción llamamos directamente a la API de Spotify.
const BASE = import.meta.env.PROD ? 'https://api.spotify.com/v1' : '/spotify'

async function spotifyFetch(endpoint) {
  const token = await getValidSpotifyAccessToken()
  if (!token) {
    throw new Error('No hay sesión de Spotify activa. Inicia sesión con el botón Spotify.')
  }

  const res = await fetch(`${BASE}${endpoint}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (res.status === 401) {
    throw new Error('Sesión de Spotify expirada. Cierra sesión e inicia de nuevo.')
  }
  if (!res.ok) throw new Error(`Error ${res.status}: ${res.statusText}`)

  return res.json()
}

// Buscar tracks, artistas y álbumes
export async function searchAll(query, types = 'track', limit = 10, offset = 0) {
  const q = encodeURIComponent(query)
  return spotifyFetch(`/search?q=${q}&type=${types}&limit=${limit}&offset=${offset}`)
}

// Nuevos lanzamientos — usando search en lugar del endpoint deprecado
export async function getNewReleases(limit = 12) {
  return spotifyFetch(`/search?q=tag:new&type=album&limit=${limit}&market=US`)
}

// Detalle de un artista
export async function getArtist(artistId) {
  return spotifyFetch(`/artists/${artistId}`)
}

// Top tracks de un artista
export async function getArtistTopTracks(artistId) {
  return spotifyFetch(`/artists/${artistId}/top-tracks?market=US`)
}

// Álbumes de un artista
export async function getArtistAlbums(artistId, limit = 10) {
  return spotifyFetch(`/artists/${artistId}/albums?limit=${limit}&market=US&include_groups=album,single`)
}

// Detalle de una canción
export async function getTrack(trackId) {
  return spotifyFetch(`/tracks/${trackId}?market=US`)
}

// Recomendaciones
export async function getRecommendations(seedTracks = '', seedArtists = '', limit = 10) {
  const params = new URLSearchParams({ limit, market: 'US' })
  if (seedTracks) params.set('seed_tracks', seedTracks)
  if (seedArtists) params.set('seed_artists', seedArtists)
  return spotifyFetch(`/recommendations?${params}`)
}