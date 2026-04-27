import { useState, useCallback } from 'react'

export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key)
      return item ? JSON.parse(item) : initialValue
    } catch (error) {
      console.warn('localStorage read error:', error)
      return initialValue
    }
  })

  const setValue = useCallback((value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value
      setStoredValue(valueToStore)
      window.localStorage.setItem(key, JSON.stringify(valueToStore))
    } catch (error) {
      console.warn('localStorage write error:', error)
    }
  }, [key, storedValue])

  return [storedValue, setValue]
}

const CACHE_TTL = 10 * 60 * 1000

export function getCachedData(key) {
  try {
    const raw = localStorage.getItem(`sp_cache_${key}`)
    if (!raw) return null
    const { data, ts } = JSON.parse(raw)
    if (Date.now() - ts > CACHE_TTL) {
      localStorage.removeItem(`sp_cache_${key}`)
      return null
    }
    return data
  } catch (error) {
    console.warn('Cache read error:', error)
    return null
  }
}

export function setCachedData(key, data) {
  try {
    localStorage.setItem(`sp_cache_${key}`, JSON.stringify({ data, ts: Date.now() }))
  } catch (error) {
    console.warn('Cache write error:', error)
  }
}