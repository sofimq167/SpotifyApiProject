import { useState, useEffect } from 'react'
import { getCachedData, setCachedData } from './useLocalStorage'

export function useSpotify(fetcher, cacheKey = null) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)

      if (cacheKey) {
        const cached = getCachedData(cacheKey)
        if (cached) {
          setData(cached)
          setLoading(false)
          return
        }
      }

      try {
        const result = await fetcher()
        if (!cancelled) {
          setData(result)
          if (cacheKey) setCachedData(cacheKey, result)
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Error desconocido')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey])

  return { data, loading, error }
}