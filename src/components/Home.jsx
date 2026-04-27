import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Scene3D from './Scene3D'
import TrackCard from './TrackCard'
import { Loader, ErrorState } from './UI'
import { searchAll } from '../api/spotify'
import { getBestTrackImageUrl } from '../api/spotifyImage'
import { getCachedData, setCachedData } from '../hooks/useLocalStorage'
import '../styles/Home.css'

export default function Home({ onTrackSelect, activeTrack }) {
  const [releases, setReleases] = useState([])
  const [featuredTracks, setFeaturedTracks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      setError(null)

      const cached = getCachedData('home_data_v2')
      if (cached) {
        setReleases(cached.releases)
        setFeaturedTracks(cached.tracks)
        setLoading(false)
        return
      }

      try {
        const [tracksData, albumsData] = await Promise.all([
          searchAll('top hits', 'track', 10, 0),
          searchAll('new music', 'album', 10, 0),
    ])

        const tracks = tracksData?.tracks?.items || []
        const albums = albumsData?.albums?.items || []

        setFeaturedTracks(tracks)
        setReleases(albums)
        setCachedData('home_data_v2', { releases: albums, tracks })
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const isPlaying = !!activeTrack?.preview_url
  const activeCover = getBestTrackImageUrl(activeTrack)

  return (
    <div className="home">
      <section className="home__hero">
        <div className="home__scene">
          <Scene3D isPlaying={isPlaying} coverUrl={activeCover} accentColor="#1db954" />
          <div className="home__scene-label">
            {activeTrack ? (
              <motion.div
                key={activeTrack.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="home__now-playing"
              >
                <span className="home__np-dot" />
                <span>Reproduciendo: <strong>{activeTrack.name}</strong></span>
              </motion.div>
            ) : (
              <p className="home__drag-hint">Arrastra para rotar · Selecciona una canción</p>
            )}
          </div>
        </div>

        <div className="home__featured">
          <div className="home__section-header">
            <h2 className="home__section-title">DESTACADOS</h2>
            <div className="home__section-line" />
          </div>
          {loading ? <Loader message="Cargando tracks..." /> : error ? <ErrorState message={error} /> : (
            <div className="home__track-list">
              {featuredTracks.map(track => (
                <TrackCard
                  key={track.id}
                  track={track}
                  onSelect={onTrackSelect}
                  isActive={activeTrack?.id === track.id}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="home__releases">
        <div className="home__section-header">
          <h2 className="home__section-title">NUEVOS LANZAMIENTOS</h2>
          <div className="home__section-line" />
        </div>

        {loading ? <Loader /> : error ? <ErrorState message={error} /> : (
          <div className="home__releases-grid">
            {releases.map((album, i) => (
              <motion.div
                key={album.id}
                className="home__album-card"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                whileHover={{ y: -4 }}
              >
                <div className="home__album-art">
                  {album.images?.[0]?.url && (
                    <img src={album.images[0].url} alt={album.name} loading="lazy" />
                  )}
                  <div className="home__album-overlay">
                    <span>{album.album_type === 'single' ? 'SINGLE' : 'ÁLBUM'}</span>
                  </div>
                </div>
                <p className="home__album-name">{album.name}</p>
                <p className="home__album-artist">{album.artists?.[0]?.name}</p>
                <p className="home__album-date">{new Date(album.release_date).getFullYear()}</p>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
