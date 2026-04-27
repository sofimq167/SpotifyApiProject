import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { getBestTrackImageUrl } from '../api/spotifyImage'
import '../styles/MiniPlayer.css'

function formatMs(ms) {
  if (!ms) return '0:00'
  const minutes = Math.floor(ms / 60000)
  const seconds = Math.floor((ms % 60000) / 1000)
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

export default function MiniPlayer({
  track,
  onClose,
  mode = 'preview',
  spotifyPlayback = null,
  spotifyEnabled = false,
}) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [volume, setVolume] = useState(0.7)
  const audioRef = useRef(null)

  const spotifyMode = mode === 'spotify' && spotifyEnabled
  const hasPreview = !!track?.preview_url
  const image = getBestTrackImageUrl(track)
  const artists = track?.artists?.map((a) => a.name).join(', ') || ''

  useEffect(() => {
    if (spotifyMode) {
      setIsPlaying(!!spotifyPlayback?.isPlaying)
      return undefined
    }

    const audio = audioRef.current
    if (!audio || !track?.preview_url) return undefined

    audio.src = track.preview_url
    audio.volume = volume
    audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false))

    return () => {
      audio.pause()
      setIsPlaying(false)
      setProgress(0)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track, spotifyMode, spotifyPlayback?.isPlaying])

  useEffect(() => {
    if (spotifyMode) {
      const duration = spotifyPlayback?.durationMs || 0
      const pos = spotifyPlayback?.progressMs || 0
      setProgress(duration ? (pos / duration) * 100 : 0)
      setIsPlaying(!!spotifyPlayback?.isPlaying)
      return undefined
    }

    const audio = audioRef.current
    if (!audio) return undefined

    const update = () => setProgress((audio.currentTime / audio.duration) * 100 || 0)
    const onEnded = () => {
      setIsPlaying(false)
      setProgress(0)
    }

    audio.addEventListener('timeupdate', update)
    audio.addEventListener('ended', onEnded)

    return () => {
      audio.removeEventListener('timeupdate', update)
      audio.removeEventListener('ended', onEnded)
    }
  }, [spotifyMode, spotifyPlayback?.durationMs, spotifyPlayback?.progressMs, spotifyPlayback?.isPlaying])

  function togglePlay() {
    if (spotifyMode) {
      spotifyPlayback?.togglePlay?.()
      return
    }

    const audio = audioRef.current
    if (!audio) return

    if (isPlaying) {
      audio.pause()
      setIsPlaying(false)
    } else {
      audio.play()
      setIsPlaying(true)
    }
  }

  function handleSeek(e) {
    if (spotifyMode) {
      spotifyPlayback?.seekToPercent?.(parseFloat(e.target.value))
      return
    }

    const audio = audioRef.current
    if (!audio) return

    const pct = parseFloat(e.target.value)
    audio.currentTime = (pct / 100) * audio.duration
    setProgress(pct)
  }

  function handleVolume(e) {
    const v = parseFloat(e.target.value)
    setVolume(v)

    if (spotifyMode) {
      spotifyPlayback?.setVolume?.(v)
      return
    }

    if (audioRef.current) audioRef.current.volume = v
  }

  if (!track) return null

  const activeDuration = spotifyMode
    ? spotifyPlayback?.durationMs || 0
    : (audioRef.current?.duration || 0) * 1000

  const activePosition = spotifyMode
    ? spotifyPlayback?.progressMs || 0
    : (audioRef.current?.currentTime || 0) * 1000

  const statusText = spotifyMode
    ? (spotifyPlayback?.ready ? 'Spotify SDK activo' : 'Conectando Spotify...')
    : (hasPreview ? 'Preview 30s' : 'Preview no disponible')

  return (
    <AnimatePresence>
      <motion.div
        className="mini-player"
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <audio ref={audioRef} />

        <div className="mini-player__progress">
          <input
            type="range"
            min="0"
            max="100"
            step="0.1"
            value={progress}
            onChange={handleSeek}
            disabled={spotifyMode ? !spotifyPlayback?.ready : !hasPreview}
            className="mini-player__seek"
          />
        </div>

        <div className="mini-player__body">
          <div className="mini-player__track">
            {image && <img src={image} alt={track.name} className="mini-player__thumb" />}
            <div className="mini-player__meta">
              <p className="mini-player__name">{track.name}</p>
              <p className="mini-player__artist">{artists}</p>
              <p className="mini-player__no-preview">{statusText}</p>
              <p className="mini-player__no-preview">{formatMs(activePosition)} / {formatMs(activeDuration)}</p>
              {spotifyMode && spotifyPlayback?.sdkError && (
                <p className="mini-player__no-preview">{spotifyPlayback.sdkError}</p>
              )}
            </div>
          </div>

          <div className="mini-player__controls">
            <div className="mini-player__transport">
              {spotifyMode && (
                <button
                  className={`mini-player__ctrl ${!spotifyPlayback?.ready ? 'disabled' : ''}`}
                  onClick={() => spotifyPlayback?.previousTrack?.()}
                  disabled={!spotifyPlayback?.ready}
                  aria-label="Anterior"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                    <polygon points="11,12 21,18 21,6" />
                    <polygon points="3,12 13,18 13,6" />
                  </svg>
                </button>
              )}

              <button
                className={`mini-player__play ${(spotifyMode ? !spotifyPlayback?.ready : !hasPreview) ? 'disabled' : ''}`}
                onClick={togglePlay}
                disabled={spotifyMode ? !spotifyPlayback?.ready : !hasPreview}
                aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
              >
                {isPlaying ? (
                  <svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22">
                    <rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22">
                    <polygon points="5,3 19,12 5,21"/>
                  </svg>
                )}
              </button>

              {spotifyMode && (
                <button
                  className={`mini-player__ctrl ${!spotifyPlayback?.ready ? 'disabled' : ''}`}
                  onClick={() => spotifyPlayback?.nextTrack?.()}
                  disabled={!spotifyPlayback?.ready}
                  aria-label="Siguiente"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                    <polygon points="13,12 3,6 3,18" />
                    <polygon points="21,12 11,6 11,18" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          <div className="mini-player__right">
            <div className="mini-player__volume">
              <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14" opacity="0.5">
                <polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/>
                <path d="M15.54,8.46a5,5,0,0,1,0,7.07"/>
                <path d="M19.07,4.93a10,10,0,0,1,0,14.14"/>
              </svg>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={volume}
                onChange={handleVolume}
                className="mini-player__vol-slider"
              />
            </div>
            <button className="mini-player__close" onClick={onClose} aria-label="Cerrar">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
