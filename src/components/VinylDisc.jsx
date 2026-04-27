import { useRef, useEffect, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { toSpotifyImageProxy } from '../api/spotifyImage'

function createGroovesTexture() {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#0a0a0a'
  ctx.fillRect(0, 0, size, size)

  const cx = size / 2
  const cy = size / 2

  for (let r = 60; r < size / 2 - 10; r += 3) {
    const alpha = 0.05 + Math.random() * 0.08
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(60,60,80,${alpha})`
    ctx.lineWidth = 1.2
    ctx.stroke()
  }

  return new THREE.CanvasTexture(canvas)
}

const GROOVES_TEXTURE = createGroovesTexture()

export default function VinylDisc({ isPlaying = false, coverUrl = null, color = '#1db954' }) {
  const groupRef = useRef()
  const [coverTexture, setCoverTexture] = useState(null)

  useEffect(() => {
    let cancelled = false

    if (!coverUrl) {
      setCoverTexture((prev) => {
        prev?.dispose()
        return null
      })
      return () => { cancelled = true }
    }

    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin('anonymous')

    const proxied = toSpotifyImageProxy(coverUrl)
    const candidates = [proxied, coverUrl].filter(Boolean)

    async function loadTexture() {
      for (const url of candidates) {
        try {
          const tex = await loader.loadAsync(url)
          if (cancelled) {
            tex.dispose()
            return
          }

          tex.colorSpace = THREE.SRGBColorSpace
          tex.minFilter = THREE.LinearMipmapLinearFilter
          tex.magFilter = THREE.LinearFilter
          tex.wrapS = THREE.ClampToEdgeWrapping
          tex.wrapT = THREE.ClampToEdgeWrapping

          setCoverTexture((prev) => {
            prev?.dispose()
            return tex
          })

          return
        } catch {
          // Try next candidate URL.
        }
      }

      if (!cancelled) {
        setCoverTexture((prev) => {
          prev?.dispose()
          return null
        })
      }
    }

    loadTexture()

    return () => {
      cancelled = true
    }
  }, [coverUrl])

  useEffect(() => {
    return () => {
      setCoverTexture((prev) => {
        prev?.dispose()
        return null
      })
    }
  }, [])

  useFrame((state, delta) => {
    if (!groupRef.current) return

    // Rotación sobre el eje Y (giro del disco visto desde arriba)
    const speed = isPlaying ? 0.4 : 0.08
    groupRef.current.rotation.y += delta * speed

    // Flotación suave
    groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.6) * 0.1
  })

  return (
    // El grupo está rotado en X para que el disco quede horizontal (acostado)
    <group ref={groupRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      {/* Disco principal */}
      <mesh receiveShadow castShadow>
        <cylinderGeometry args={[1.8, 1.8, 0.05, 80, 1]} />
        <meshStandardMaterial
          map={GROOVES_TEXTURE}
          roughness={0.15}
          metalness={0.9}
          color="#111115"
        />
      </mesh>

      {/* Label central */}
      <mesh position={[0, 0.028, 0]}>
        <cylinderGeometry args={[0.58, 0.58, 0.008, 64]} />
        <meshStandardMaterial
          color={color}
          roughness={0.75}
          metalness={0.02}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Carátula sobre el label (capa dedicada para evitar efecto "blanco" por luces) */}
      {coverTexture && (
        <mesh position={[0, 0.0345, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.54, 64]} />
          <meshBasicMaterial
            map={coverTexture}
            color="#ffffff"
            side={THREE.DoubleSide}
            toneMapped={false}
            transparent={false}
            depthWrite={false}
            depthTest
          />
        </mesh>
      )}

      {/* Aro sutil para integrar visualmente la tapa de la carátula */}
      <mesh position={[0, 0.034, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.54, 0.58, 64]} />
        <meshStandardMaterial
          color="#0d0d12"
          roughness={0.4}
          metalness={0.1}
          polygonOffset
          polygonOffsetFactor={-0.5}
          polygonOffsetUnits={-0.5}
        />
      </mesh>

      {/* Agujero central */}
      <mesh position={[0, 0.03, 0]}>
        <circleGeometry args={[0.04, 32]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
    </group>
  )
}
