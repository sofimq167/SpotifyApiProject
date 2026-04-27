# SONIC3D - Spotify Explorer

Aplicacion web construida con React + Vite para explorar musica usando la API de Spotify.

Estudiantes: Sofía Moreno y Julian Fuentes. 

Permite:

- Buscar canciones, artistas y albumes.
- Ver detalle de artistas (top tracks y discografia).
- Ver destacados y nuevos lanzamientos en inicio.
- Reproducir previews de 30 segundos en un mini reproductor.
- Reproducir dentro de la app con Spotify Web Playback SDK (cuenta Premium).
- Cachear respuestas en localStorage para mejorar rendimiento.

## Stack Tecnologico

- React 19
- Vite 8
- React Router
- Framer Motion
- Three.js + React Three Fiber + Drei
- ESLint

## Requisitos

- Node.js 20 o superior
- npm
- App registrada en Spotify Developer (para login PKCE)

## Configuracion Del Entorno

Este proyecto usa variables de entorno de Vite.

1. Crea un archivo `.env` en la raiz del proyecto.
2. Agrega estas variables:

```env
VITE_SPOTIFY_CLIENT_ID=tu_client_id
VITE_SPOTIFY_REDIRECT_URI=http://127.0.0.1:5173/callback
```

Notas importantes:

- No necesitas pegar tokens manuales de catalogo en `.env`.
- El access token se obtiene al iniciar sesión y se renueva automaticamente con refresh token.
- Si cambias el `.env`, reinicia el servidor de desarrollo.
- `VITE_SPOTIFY_CLIENT_ID` habilita el flujo de login PKCE para preparar reproduccion completa con cuenta Premium.

## Instalacion Y Ejecucion

1. Instala dependencias:

```bash
npm install
```

2. Ejecuta en modo desarrollo:

```bash
npm run dev
```

3. Abre en el navegador la URL que muestra Vite (normalmente `http://127.0.0.1:5173`).

## Scripts Disponibles

- `npm run dev`: levanta el servidor de desarrollo.
- `npm run build`: genera build de produccion.
- `npm run preview`: sirve localmente el build de produccion.
- `npm run lint`: ejecuta ESLint en el proyecto.

## Despliegue En Produccion

Este proyecto ya incluye configuracion lista para SPA:

- `vercel.json` para Vercel.
- `netlify.toml` para Netlify.

### Opcion A: Vercel

1. Sube el repositorio a GitHub.
2. Entra a Vercel y crea un proyecto desde ese repo.
3. En Variables de Entorno agrega:

```env
VITE_SPOTIFY_CLIENT_ID=tu_client_id
VITE_SPOTIFY_REDIRECT_URI=https://tu-dominio.vercel.app/callback
```

4. Deploy.
5. En Spotify Developer Dashboard agrega tambien el Redirect URI de produccion:

```text
https://tu-dominio.vercel.app/callback
```

### Opcion B: Netlify

1. Sube el repositorio a GitHub.
2. En Netlify, crea un nuevo sitio desde el repo.
3. Build command: `npm run build`.
4. Publish directory: `dist`.
5. En Environment variables agrega:

```env
VITE_SPOTIFY_CLIENT_ID=tu_client_id
VITE_SPOTIFY_REDIRECT_URI=https://tu-sitio.netlify.app/callback
```

6. Deploy.
7. En Spotify Developer Dashboard agrega tambien:

```text
https://tu-sitio.netlify.app/callback
```

Nota:

- Debes mantener al menos un Redirect URI local (`http://127.0.0.1:5173/callback`) y uno de produccion para que ambos entornos funcionen.

## Como Funciona La Integracion Con Spotify

Para evitar problemas de CORS en desarrollo, el proyecto usa un proxy de Vite:

- Las llamadas se hacen a rutas que empiezan por `/spotify`.
- Vite redirige internamente a `https://api.spotify.com/v1`.
- El header `Authorization: Bearer ...` se agrega por request usando el token de sesión PKCE.

Ejemplo de flujo:

1. El frontend pide `/spotify/search?...`.
2. Vite proxyea a `https://api.spotify.com/v1/search?...`.
3. Spotify responde y el frontend renderiza resultados.

## API Utilizada

Este proyecto integra servicios oficiales de Spotify:

### 1. Spotify Web API (Catalogo y Player)

Base URL:

- `https://api.spotify.com/v1`

Endpoints principales usados:

- `GET /search` para canciones, artistas y albumes.
- `GET /artists/{id}` para detalle de artista.
- `GET /artists/{id}/top-tracks` para top canciones.
- `GET /artists/{id}/albums` para discografia.
- `GET /tracks/{id}` como fallback de metadatos/portada.
- `PUT /me/player` para transferir reproduccion al dispositivo Web Playback.
- `PUT /me/player/play` y `PUT /me/player/pause` para controlar reproduccion.

Autorizacion:

- Header `Authorization: Bearer <access_token_de_sesion>`.

### 2. Spotify Accounts Service (OAuth PKCE)

Base URL:

- `https://accounts.spotify.com`

Flujo usado:

- `GET /authorize` para login con PKCE.
- `POST /api/token` para intercambio de `code` por `access_token` y `refresh_token`.

Scopes configurados para el player:

- `user-read-email`
- `user-read-private`
- `user-read-playback-state`
- `user-modify-playback-state`
- `streaming`

### 3. Spotify Web Playback SDK

- Script oficial: `https://sdk.scdn.co/spotify-player.js`
- Permite reproducir dentro de la app, crear dispositivo web y controlar play/pause/seek/next/previous.

## Funcionalidades Principales

### Inicio

- Seccion destacada con canciones populares.
- Seccion de nuevos lanzamientos.
- Escena 3D reactiva al track activo.

### Busqueda

- Busqueda con debounce para reducir llamadas.
- Tabs para canciones, artistas y albumes.
- Paginacion de resultados.
- Parametro `q` sincronizado en URL.

### Artista

- Informacion general del artista.
- Top canciones.
- Discografia (albumes/singles).

### Mini Player

- Reproduccion en dos modos: `spotify` (completo) o `preview` (fallback).
- Controles de play/pausa, anterior, siguiente, seek y volumen.
- Barra de progreso sincronizada con el estado del reproductor.
- Si falla el modo completo, cae automaticamente a preview cuando exista.

### Login Spotify (PKCE)

- Boton en navbar para iniciar/cerrar sesion con Spotify.
- Manejo de callback OAuth con `code` y almacenamiento de sesion en `localStorage`.
- Integracion activa con Spotify Web Playback SDK para reproducir dentro de la app.

## Reproduccion Completa En App

Para que funcione reproduccion completa (no solo preview) necesitas:

- Cuenta Spotify Premium.
- Iniciar sesion con el boton `Spotify` en la navbar.
- Tener configurado en Spotify Dashboard el Redirect URI exacto:
	`http://127.0.0.1:5173/callback`

Si no se cumplen esas condiciones, el proyecto sigue funcionando con previews.

## Ejecucion Rapida (Checklist)

1. Configura `.env` con `client id` y `redirect URI`.
2. Ejecuta `npm install`.
3. Ejecuta `npm run dev`.
4. Abre `http://127.0.0.1:5173/`.
5. Haz login con Spotify y prueba reproduccion en el mini player.

## Cache Local

La app guarda respuestas en `localStorage` con TTL de 10 minutos para mejorar tiempos de carga y reducir requests repetidos.

## Estructura Del Proyecto

```text
src/
	api/            # Cliente para Spotify API
	components/     # UI y pantallas (Home, Search, Artist, etc.)
	hooks/          # Hooks reutilizables (debounce, spotify, localStorage)
	styles/         # Estilos por componente
	assets/         # Recursos estaticos
	App.jsx         # Ruteo principal y estado global del track activo
	main.jsx        # Entrada de React
```

## Troubleshooting Rapido

- Error de sesión Spotify o `401`:
	cierra sesión y vuelve a iniciar desde el botón `Spotify`.
- Boton de login deshabilitado:
	configura `VITE_SPOTIFY_CLIENT_ID` y reinicia `npm run dev`.
- No se reproduce una cancion:
	algunos tracks no tienen `preview_url`; la app muestra ese estado y no redirige fuera de la app.
- No funciona reproduccion completa con SDK:
	verifica que la cuenta sea Premium y que el Redirect URI coincida exactamente con `.env`.
- Cambios en variables de entorno no aplican:
	detiene y vuelve a iniciar el servidor de desarrollo.

