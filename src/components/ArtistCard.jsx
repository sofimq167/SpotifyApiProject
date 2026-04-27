import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import '../styles/ArtistCard.css'

export default function ArtistCard({ artist, index = 0 }) {
  const navigate = useNavigate()
  if (!artist) return null

  const image = artist.images?.[0]?.url
  const followers = artist.followers?.total
    ? new Intl.NumberFormat('es').format(artist.followers.total)
    : null

  return (
    <motion.div
      className="artist-card"
      onClick={() => navigate(`/artist/${artist.id}`)}
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, delay: index * 0.05 }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.97 }}
    >
      <div className="artist-card__avatar">
        {image ? (
          <img src={image} alt={artist.name} loading="lazy" />
        ) : (
          <div className="artist-card__avatar-placeholder">
            {artist.name?.[0]?.toUpperCase()}
          </div>
        )}
        <div className="artist-card__overlay">
          <svg viewBox="0 0 24 24" fill="currentColor" width="28" height="28">
            <polygon points="5,3 19,12 5,21"/>
          </svg>
        </div>
      </div>
      <div className="artist-card__info">
        <p className="artist-card__name">{artist.name}</p>
        {followers && <p className="artist-card__followers">{followers} seguidores</p>}
        {artist.genres?.length > 0 && (
          <div className="artist-card__genres">
            {artist.genres.slice(0, 2).map(g => (
              <span key={g} className="artist-card__genre">{g}</span>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  )
}
