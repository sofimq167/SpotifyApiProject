import '../styles/UI.css'

export function Loader({ message = 'Cargando...' }) {
  return (
    <div className="loader">
      <div className="loader__ring">
        <div /><div /><div /><div />
      </div>
      <p className="loader__msg">{message}</p>
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="error-state">
      <div className="error-state__icon">⚠</div>
      <p className="error-state__title">Algo salió mal</p>
      <p className="error-state__msg">{message}</p>
      {onRetry && (
        <button className="error-state__btn" onClick={onRetry}>
          Intentar de nuevo
        </button>
      )}
      {(message?.includes('sesión') || message?.includes('Spotify')) && (
        <p className="error-state__hint">
          Inicia sesión desde el botón{' '}
          <strong>Spotify</strong>{' '}en la barra superior.
          {' '}Si la sesión expiró, cierra sesión y vuelve a iniciar.
        </p>
      )}
      {message?.includes('developer.spotify.com') && (
        <p className="error-state__hint">
          Si necesitas configurar tu app en Spotify, revisa{' '}
          <a href="https://developer.spotify.com/console/" target="_blank" rel="noopener noreferrer">
            developer.spotify.com
          </a>
        </p>
      )}
    </div>
  )
}

export function EmptyState({ message = 'Sin resultados', icon = '🎵' }) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon">{icon}</span>
      <p>{message}</p>
    </div>
  )
}
