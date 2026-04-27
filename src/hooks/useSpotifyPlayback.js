import { useCallback, useEffect, useRef, useState } from 'react'
import { getValidSpotifyAccessToken } from '../api/spotifyAuth'
import {
  loadSpotifySdk,
  pausePlayback,
  playTrackUri,
  resumePlayback,
  transferPlayback,
} from '../api/spotifyPlayer'

export function useSpotifyPlayback(isAuthenticated) {
  const playerRef = useRef(null)
  const [deviceId, setDeviceId] = useState(null)
  const [ready, setReady] = useState(false)
  const [sdkError, setSdkError] = useState(null)
  const [playerState, setPlayerState] = useState(null)
  const [progressMs, setProgressMs] = useState(0)
  const [durationMs, setDurationMs] = useState(0)

  useEffect(() => {
    let disposed = false

    async function init() {
      if (!isAuthenticated || playerRef.current) return

      try {
        setSdkError(null)
        const Spotify = await loadSpotifySdk()
        if (disposed) return

        const player = new Spotify.Player({
          name: 'SONIC3D Web Player',
          volume: 0.7,
          getOAuthToken: async (cb) => {
            const token = await getValidSpotifyAccessToken()
            cb(token)
          },
        })

        player.addListener('initialization_error', ({ message }) => setSdkError(message))
        player.addListener('authentication_error', ({ message }) => setSdkError(message))
        player.addListener('account_error', ({ message }) => setSdkError(message))
        player.addListener('playback_error', ({ message }) => setSdkError(message))

        player.addListener('player_state_changed', (state) => {
          setPlayerState(state || null)
          setProgressMs(state?.position || 0)
          setDurationMs(state?.duration || 0)
        })

        player.addListener('ready', async ({ device_id }) => {
          setDeviceId(device_id)
          setReady(true)

          try {
            const token = await getValidSpotifyAccessToken()
            if (token) await transferPlayback(device_id, token)
          } catch (err) {
            setSdkError(err.message || 'No se pudo activar el dispositivo Spotify')
          }
        })

        player.addListener('not_ready', () => {
          setReady(false)
        })

        const connected = await player.connect()
        if (!connected) {
          setSdkError('No se pudo conectar Spotify Web Playback SDK')
          return
        }

        playerRef.current = player
      } catch (err) {
        setSdkError(err.message || 'No se pudo inicializar Spotify Web Playback SDK')
      }
    }

    init()

    return () => {
      disposed = true
      if (playerRef.current) {
        playerRef.current.disconnect()
        playerRef.current = null
      }
      setReady(false)
      setDeviceId(null)
      setPlayerState(null)
      setProgressMs(0)
      setDurationMs(0)
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (!ready) return undefined

    const timer = setInterval(() => {
      setProgressMs((prev) => {
        if (!playerState || playerState.paused) return prev
        const next = prev + 1000
        return durationMs ? Math.min(next, durationMs) : next
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [ready, playerState, durationMs])

  const playTrack = useCallback(async (track) => {
    if (!ready || !deviceId || !track?.uri) {
      throw new Error('Spotify Player aún no está listo')
    }

    const token = await getValidSpotifyAccessToken()
    if (!token) {
      throw new Error('Sesión de Spotify no disponible')
    }

    await playTrackUri(track, token, deviceId)
  }, [ready, deviceId])

  const togglePlay = useCallback(async () => {
    if (!ready || !deviceId) return

    const player = playerRef.current
    if (player) {
      await player.togglePlay()
      return
    }

    const token = await getValidSpotifyAccessToken()
    if (!token) return

    const paused = playerState?.paused
    if (paused) await resumePlayback(token, deviceId)
    else await pausePlayback(token, deviceId)
  }, [ready, deviceId, playerState])

  const nextTrack = useCallback(async () => {
    if (!ready || !playerRef.current) return
    await playerRef.current.nextTrack()
  }, [ready])

  const previousTrack = useCallback(async () => {
    if (!ready || !playerRef.current) return
    await playerRef.current.previousTrack()
  }, [ready])

  const seekToPercent = useCallback(async (percent) => {
    if (!ready || !playerRef.current || !durationMs) return
    const target = Math.max(0, Math.min(1, percent / 100)) * durationMs
    await playerRef.current.seek(target)
    setProgressMs(target)
  }, [ready, durationMs])

  const setVolume = useCallback(async (value) => {
    if (!ready || !playerRef.current) return
    await playerRef.current.setVolume(value)
  }, [ready])

  const currentTrack = playerState?.track_window?.current_track || null

  return {
    ready,
    deviceId,
    sdkError,
    playerState,
    currentTrack,
    isPlaying: !!playerState && !playerState.paused,
    progressMs,
    durationMs,
    playTrack,
    togglePlay,
    nextTrack,
    previousTrack,
    seekToPercent,
    setVolume,
  }
}
