import { useState, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import TrackCard from './TrackCard'
import ArtistCard from './ArtistCard'
import { Loader, ErrorState, EmptyState } from './UI'
import { useDebouncedCallback } from '../hooks/useDebounce'
import { searchAll } from '../api/spotify'
import { getCachedData, setCachedData } from '../hooks/useLocalStorage'
import '../styles/Search.css'

const TABS = ['tracks', 'artists', 'albums']
const PAGE_SIZE = 10

function getSearchType(tab) {
  if (tab === 'tracks') return 'track'
  if (tab === 'artists') return 'artist'
  if (tab === 'albums') return 'album'
  return 'track'
}

async function doSearch(q, type, offset) {
  if (!q.trim()) return null
  const cacheKey = `search_${type}_${q}_${offset}`
  const cached = getCachedData(cacheKey)
  if (cached) return cached
  const data = await searchAll(q, type, PAGE_SIZE, offset)
  setCachedData(cacheKey, data)
  return data
}

export default function Search({ onTrackSelect, activeTrack }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialQ = searchParams.get('q') || ''

  const [query, setQuery] = useState(initialQ)
  const [tab, setTab] = useState('tracks')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [page, setPage] = useState(0)

  const runSearch = useCallback(async (q, type, offset) => {
    if (!q.trim()) {
      setResults(null)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const data = await doSearch(q, type, offset)
      setResults(data)
      setSearchParams({ q }, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [setSearchParams])

  useDebouncedCallback(query, 450, (q) => {
    runSearch(q, getSearchType(tab), 0)
    setPage(0)
  })

  const handleTabChange = useCallback((t) => {
    setTab(t)
    setPage(0)
    runSearch(query, getSearchType(t), 0)
  }, [query, runSearch])

  const handleClear = useCallback(() => {
    setQuery('')
    setResults(null)
    setPage(0)
  }, [])

  const handlePage = useCallback((dir) => {
    const next = page + dir
    if (next < 0) return
    setPage(next)
    runSearch(query, getSearchType(tab), next * PAGE_SIZE)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [page, query, tab, runSearch])

  const tracks = results?.tracks?.items || []
  const artists = results?.artists?.items || []
  const albums = results?.albums?.items || []
  const totalTracks = results?.tracks?.total || 0
  const totalArtists = results?.artists?.total || 0
  const totalAlbums = results?.albums?.total || 0
  const hasMore = tab === 'tracks'
    ? (page + 1) * PAGE_SIZE < totalTracks
    : tab === 'artists'
    ? (page + 1) * PAGE_SIZE < totalArtists
    : (page + 1) * PAGE_SIZE < totalAlbums

  return (
    <div className="search-page">
      <div className="search-page__header">
        <div className="search-page__input-wrap">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
          <input
            autoFocus
            type="text"
            className="search-page__input"
            placeholder="¿Qué quieres escuchar?"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          {query && (
            <button className="search-page__clear" onClick={handleClear}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          )}
        </div>

        {results && (
          <div className="search-page__tabs">
            {TABS.map(t => (
              <button
                key={t}
                className={`search-page__tab ${tab === t ? 'active' : ''}`}
                onClick={() => handleTabChange(t)}
              >
                {t === 'tracks' ? `Canciones (${totalTracks.toLocaleString()})` :
                 t === 'artists' ? `Artistas (${totalArtists.toLocaleString()})` :
                 `Álbumes (${totalAlbums.toLocaleString()})`}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="search-page__results">
        {!query && !loading && (
          <div className="search-page__empty-prompt">
            <p className="search-page__prompt-title">EXPLORA LA MÚSICA</p>
            <p className="search-page__prompt-sub">Busca tus artistas, canciones o álbumes favoritos</p>
          </div>
        )}

        {loading && <Loader message="Buscando..." />}
        {error && !loading && <ErrorState message={error} />}

        <AnimatePresence mode="wait">
          {!loading && !error && results && (
            <motion.div
              key={`${tab}-${page}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {tab === 'tracks' && (
                <div className="search-page__track-list">
                  {tracks.length === 0
                    ? <EmptyState message="No se encontraron canciones" />
                    : tracks.map(track => (
                      <TrackCard
                        key={track.id}
                        track={track}
                        onSelect={onTrackSelect}
                        isActive={activeTrack?.id === track.id}
                      />
                    ))}
                </div>
              )}

              {tab === 'artists' && (
                <div className="search-page__artists-grid">
                  {artists.length === 0
                    ? <EmptyState message="No se encontraron artistas" />
                    : artists.map((artist, i) => (
                      <ArtistCard key={artist.id} artist={artist} index={i} />
                    ))}
                </div>
              )}

              {tab === 'albums' && (
                <div className="search-page__albums-grid">
                  {albums.length === 0
                    ? <EmptyState message="No se encontraron álbumes" />
                    : albums.map((album, i) => (
                      <motion.div
                        key={album.id}
                        className="search-page__album"
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03 }}
                      >
                        <div className="search-page__album-art">
                          {album.images?.[0]?.url && (
                            <img src={album.images[0].url} alt={album.name} loading="lazy" />
                          )}
                        </div>
                        <p className="search-page__album-name">{album.name}</p>
                        <p className="search-page__album-artist">{album.artists?.[0]?.name}</p>
                        <p className="search-page__album-year">
                          {new Date(album.release_date).getFullYear()} · {album.total_tracks} canciones
                        </p>
                      </motion.div>
                    ))}
                </div>
              )}

              {(page > 0 || hasMore) && (
                <div className="search-page__pagination">
                  <button className="search-page__page-btn" onClick={() => handlePage(-1)} disabled={page === 0}>
                    ← Anterior
                  </button>
                  <span className="search-page__page-num">Página {page + 1}</span>
                  <button className="search-page__page-btn" onClick={() => handlePage(1)} disabled={!hasMore}>
                    Siguiente →
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
