import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import TrackCard from './TrackCard'
import { Loader, ErrorState } from './UI'
import { getArtist, getArtistTopTracks, getArtistAlbums } from '../api/spotify'
import { getCachedData, setCachedData } from '../hooks/useLocalStorage'
import '../styles/Artist.css'

export default function Artist({ onTrackSelect, activeTrack }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [artist, setArtist] = useState(null)
  const [topTracks, setTopTracks] = useState([])
  const [albums, setAlbums] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      setError(null)

      const cacheKey = `artist_${id}`
      const cached = getCachedData(cacheKey)
      if (cached) {
        setArtist(cached.artist)
        setTopTracks(cached.tracks)
        setAlbums(cached.albums)
        setLoading(false)
        return
      }

      try {
        const [artistData, tracksData, albumsData] = await Promise.all([
          getArtist(id),
          getArtistTopTracks(id),
          getArtistAlbums(id, 10),
        ])
        setArtist(artistData)
        setTopTracks(tracksData?.tracks || [])
        setAlbums(albumsData?.items || [])
        setCachedData(cacheKey, {
          artist: artistData,
          tracks: tracksData?.tracks || [],
          albums: albumsData?.items || [],
        })
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])

  if (loading) return <div style={{ paddingTop: 'var(--nav-h)' }}><Loader /></div>
  if (error) return <div style={{ paddingTop: 'var(--nav-h)' }}><ErrorState message={error} /></div>
  if (!artist) return null

  const image = artist.images?.[0]?.url
  const followers = artist.followers?.total
    ? new Intl.NumberFormat('es').format(artist.followers.total)
    : null
  const popularity = artist.popularity

  return (
    <div className="artist-page">
      {/* Hero */}
      <div className="artist-page__hero" style={{ '--hero-img': image ? `url(${image})` : 'none' }}>
        <div className="artist-page__hero-bg" />
        <div className="artist-page__hero-content">
          <button className="artist-page__back" onClick={() => navigate(-1)}>
            ← Volver
          </button>
          <div className="artist-page__avatar">
            {image && <img src={image} alt={artist.name} />}
          </div>
          <div className="artist-page__info">
            <p className="artist-page__type">ARTISTA</p>
            <h1 className="artist-page__name">{artist.name}</h1>
            <div className="artist-page__stats">
              {followers && <span>{followers} seguidores</span>}
              {popularity != null && (
                <span>
                  Popularidad: <strong style={{ color: 'var(--accent)' }}>{popularity}/100</strong>
                </span>
              )}
            </div>
            {artist.genres?.length > 0 && (
              <div className="artist-page__genres">
                {artist.genres.slice(0, 4).map(g => (
                  <span key={g} className="artist-page__genre">{g}</span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="artist-page__body">
        {/* Top Tracks */}
        <section className="artist-page__section">
          <h2 className="artist-page__section-title">TOP CANCIONES</h2>
          <div className="artist-page__tracks">
            {topTracks.map((track, i) => (
              <motion.div
                key={track.id}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className="artist-page__track-row"
              >
                <span className="artist-page__track-num">{i + 1}</span>
                <TrackCard
                  track={track}
                  onSelect={onTrackSelect}
                  isActive={activeTrack?.id === track.id}
                />
              </motion.div>
            ))}
          </div>
        </section>

        {/* Albums */}
        {albums.length > 0 && (
          <section className="artist-page__section">
            <h2 className="artist-page__section-title">DISCOGRAFÍA</h2>
            <div className="artist-page__albums">
              {albums.map((album, i) => (
                <motion.div
                  key={album.id}
                  className="artist-page__album"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  whileHover={{ y: -4 }}
                >
                  <div className="artist-page__album-art">
                    {album.images?.[0]?.url && (
                      <img src={album.images[0].url} alt={album.name} loading="lazy" />
                    )}
                  </div>
                  <p className="artist-page__album-name">{album.name}</p>
                  <p className="artist-page__album-meta">
                    {new Date(album.release_date).getFullYear()}
                    {' · '}
                    {album.album_type === 'single' ? 'Single' : 'Álbum'}
                  </p>
                </motion.div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
