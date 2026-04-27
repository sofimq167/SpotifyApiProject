import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import MiniPlayer from './components/MiniPlayer'
import Home from './components/Home'
import Search from './components/Search'
import Artist from './components/Artist'
import { useSpotifyAuth } from './hooks/useSpotifyAuth'
import { useSpotifyPlayback } from './hooks/useSpotifyPlayback'
import { getTrack } from './api/spotify'
import { getBestTrackImageUrl } from './api/spotifyImage'
import './styles/globals.css'
import './App.css'

export default function App() {
  const [activeTrack, setActiveTrack] = useState(null)
  const [playerMode, setPlayerMode] = useState('preview')
  const auth = useSpotifyAuth()
  const playback = useSpotifyPlayback(auth.isAuthenticated)

  useEffect(() => {
    if (playerMode !== 'spotify') return
    if (!playback.currentTrack) return

    let cancelled = false

    const sdkTrack = playback.currentTrack
    const rawImages = sdkTrack.album?.images
    const normalizedImages = Array.isArray(rawImages)
      ? rawImages
        .map((img) => {
          if (typeof img === 'string') return { url: img }
          if (img?.url) return img
          if (img?.image_url) return { ...img, url: img.image_url }
          return null
        })
        .filter(Boolean)
      : []

    const fallbackImage = sdkTrack.album?.image_url
      ? [{ url: sdkTrack.album.image_url }]
      : []

    const normalizedTrack = {
      id: sdkTrack.id,
      name: sdkTrack.name,
      uri: sdkTrack.uri,
      duration_ms: sdkTrack.duration_ms,
      preview_url: null,
      artists: (sdkTrack.artists || []).map((a) => ({ name: a.name, id: a.id, uri: a.uri })),
      album: {
        name: sdkTrack.album?.name,
        uri: sdkTrack.album?.uri,
        images: normalizedImages.length > 0 ? normalizedImages : fallbackImage,
      },
      external_urls: sdkTrack.id
        ? { spotify: `https://open.spotify.com/track/${sdkTrack.id}` }
        : undefined,
    }

    const nextTrack = {
      ...normalizedTrack,
    }

    setActiveTrack((prev) => {
      if (!prev || prev.id !== normalizedTrack.id) return normalizedTrack

      const prevHasImage = !!getBestTrackImageUrl(prev)
      const nextHasImage = !!getBestTrackImageUrl(normalizedTrack)

      return {
        ...prev,
        ...normalizedTrack,
        album: {
          ...(prev.album || {}),
          ...(normalizedTrack.album || {}),
          images: nextHasImage
            ? normalizedTrack.album.images
            : (prevHasImage ? prev.album?.images || [] : normalizedTrack.album.images),
        },
      }
    })

    const hasImage = !!getBestTrackImageUrl(nextTrack)
    if (!hasImage && nextTrack.id) {
      getTrack(nextTrack.id)
        .then((fullTrack) => {
          if (cancelled) return
          const recoveredImages = fullTrack?.album?.images || []
          if (!Array.isArray(recoveredImages) || recoveredImages.length === 0) return

          setActiveTrack((prev) => {
            if (!prev || prev.id !== nextTrack.id) return prev
            return {
              ...prev,
              album: {
                ...(prev.album || {}),
                ...(fullTrack.album || {}),
                images: recoveredImages,
              },
            }
          })
        })
        .catch(() => {
          // Keep UI stable if fallback fetch fails.
        })
    }

    return () => {
      cancelled = true
    }
  }, [playerMode, playback.currentTrack])

  async function handleTrackSelect(track) {
    if (activeTrack?.id === track.id) {
      if (playerMode === 'spotify' && playback.ready) {
        try {
          await playback.togglePlay()
        } catch {
          // Keep UI stable even if Spotify playback command fails.
        }
        return
      }

      setActiveTrack(null)
      setPlayerMode('preview')
      return
    }

    if (auth.isAuthenticated && playback.ready && track?.uri) {
      try {
        await playback.playTrack(track)
        setActiveTrack(track)
        setPlayerMode('spotify')
        return
      } catch {
        // Fall back to preview mode when full playback cannot start.
      }
    }

    setActiveTrack(track)
    setPlayerMode('preview')
  }

  return (
    <BrowserRouter>
      <Navbar auth={auth} />
      <main style={{ paddingBottom: activeTrack ? '90px' : '0' }}>
        <Routes>
          <Route path="/" element={<Home onTrackSelect={handleTrackSelect} activeTrack={activeTrack} />} />
          <Route path="/search" element={<Search onTrackSelect={handleTrackSelect} activeTrack={activeTrack} />} />
          <Route path="/artist/:id" element={<Artist onTrackSelect={handleTrackSelect} activeTrack={activeTrack} />} />
        </Routes>
      </main>
      {activeTrack && (
        <MiniPlayer
          track={activeTrack}
          onClose={() => {
            setActiveTrack(null)
            setPlayerMode('preview')
          }}
          mode={playerMode}
          spotifyPlayback={playback}
          spotifyEnabled={auth.isAuthenticated}
        />
      )}
    </BrowserRouter>
  )
}
