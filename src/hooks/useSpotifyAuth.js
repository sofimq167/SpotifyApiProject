import { useCallback, useEffect, useState } from 'react'
import {
  clearSpotifySession,
  completeSpotifyLoginFromUrl,
  getStoredSpotifySession,
  getValidSpotifyAccessToken,
  isSpotifyAuthenticated,
  loginWithSpotify,
} from '../api/spotifyAuth'

export function useSpotifyAuth() {
  const [loading, setLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(isSpotifyAuthenticated())
  const [error, setError] = useState(null)
  const [session, setSession] = useState(() => getStoredSpotifySession())

  const refreshState = useCallback(async () => {
    try {
      const callbackSession = await completeSpotifyLoginFromUrl()
      if (callbackSession) {
        setSession(callbackSession)
        setIsAuthenticated(true)
        setError(null)
      }

      const token = await getValidSpotifyAccessToken()
      const stored = getStoredSpotifySession()
      setSession(stored)
      setIsAuthenticated(!!token)
    } catch (err) {
      setError(err.message || 'No se pudo completar el inicio de sesión de Spotify')
      setIsAuthenticated(false)
      setSession(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshState()
  }, [refreshState])

  const login = useCallback(async () => {
    setError(null)
    await loginWithSpotify()
  }, [])

  const logout = useCallback(() => {
    clearSpotifySession()
    setSession(null)
    setIsAuthenticated(false)
    setError(null)
  }, [])

  return {
    loading,
    isAuthenticated,
    error,
    login,
    logout,
    session,
    hasClientId: !!import.meta.env.VITE_SPOTIFY_CLIENT_ID,
  }
}
