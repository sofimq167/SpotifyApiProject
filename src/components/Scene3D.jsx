import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, OrbitControls } from '@react-three/drei'
import VinylDisc from './VinylDisc'

export default function Scene3D({ isPlaying = false, coverUrl = null, accentColor = '#1db954' }) {
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Canvas
        camera={{ position: [0, 3, 5], fov: 50 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: 'transparent' }}
      >
        <Suspense fallback={null}>
          {/* Lights */}
          <ambientLight intensity={0.3} />
          <spotLight
            position={[3, 5, 3]}
            intensity={2}
            color="#ffffff"
            castShadow
            penumbra={0.5}
          />
          <pointLight
            position={[-2, 2, 2]}
            intensity={1.5}
            color={accentColor}
          />
          <pointLight
            position={[2, -1, -2]}
            intensity={0.8}
            color="#0055ff"
          />

          {/* 3D Elements */}
          <VinylDisc
            isPlaying={isPlaying}
            coverUrl={coverUrl}
            color={accentColor}
          />

          {/* Environment for reflections */}
          <Environment preset="night" />

          {/* User can rotate the vinyl */}
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            minPolarAngle={0}
            maxPolarAngle={Math.PI}
            dampingFactor={0.05}
            enableDamping
          />
        </Suspense>
      </Canvas>
    </div>
  )
}
