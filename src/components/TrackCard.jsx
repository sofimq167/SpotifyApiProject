import { motion } from 'framer-motion'
import '../styles/TrackCard.css'

export default function TrackCard({ track, onSelect, isActive = false }) {

  if (!track) return null

  const image = track.album?.images?.[0]?.url
  const artists = track.artists?.map(a => a.name).join(', ') || ''
  const duration = formatMs(track.duration_ms)
  const hasPreview = !!track.preview_url

  function formatMs(ms) {
    if (!ms) return '--:--'
    const m = Math.floor(ms / 60000)
    const s = Math.floor((ms % 60000) / 1000)
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  function handleClick() {
    onSelect?.(track)
  }

  return (
    <motion.div
      className={`track-card ${isActive ? 'track-card--active' : ''}`}
      onClick={handleClick}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="track-card__art">
        {image ? (
          <img src={image} alt={track.name} loading="lazy" />
        ) : (
          <div className="track-card__art-placeholder">♪</div>
        )}
        <div className="track-card__play-btn">
          {isActive ? (
            <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
              <rect x="6" y="4" width="4" height="16"/>
              <rect x="14" y="4" width="4" height="16"/>
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
              <polygon points="5,3 19,12 5,21"/>
            </svg>
          )}
        </div>
        {!hasPreview && (
          <div className="track-card__no-preview" title="Sin preview disponible">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="12" height="12">
              <line x1="1" y1="1" x2="23" y2="23"/>
              <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/>
            </svg>
          </div>
        )}
      </div>

      <div className="track-card__info">
        <p className="track-card__name">{track.name}</p>
        <p className="track-card__artist">{artists}</p>
        <p className="track-card__album">{track.album?.name}</p>
      </div>

      <div className="track-card__meta">
        {track.explicit && <span className="track-card__explicit">E</span>}
        <span className="track-card__duration">{duration}</span>
      </div>
    </motion.div>
  )
}
