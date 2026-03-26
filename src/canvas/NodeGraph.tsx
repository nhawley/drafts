/**
 * NodeGraph — Three.js scene rendered over the camera feed
 * Pinch gesture zooms by moving camera on Z axis.
 * useForceLayout lives in index.tsx so session replay screens skip it.
 */
import { StyleSheet } from 'react-native'
import { Canvas } from '@react-three/fiber/native'
import { useFrame, useThree } from '@react-three/fiber/native'
import { GestureDetector, Gesture } from 'react-native-gesture-handler'
import { useCanvasStore } from '../store/canvasStore'
import { Node } from './Node'
import { NodeProjector } from './NodeProjector'
import { ClusterEdges } from './ClusterEdges'

// Module-level refs — bridge between RN gesture layer and r3f camera layer
const _zoom = { current: 1, base: 1 }
const BASE_Z = 8

function CameraController() {
  const { camera } = useThree()
  useFrame(() => {
    camera.position.z = BASE_Z / _zoom.current
  })
  return null
}

export function NodeGraph() {
  const nodes = useCanvasStore((s) => s.nodes)

  const pinch = Gesture.Pinch()
    .onStart(() => { _zoom.base = _zoom.current })
    .onUpdate((e) => {
      _zoom.current = Math.max(0.3, Math.min(5, _zoom.base * e.scale))
    })

  return (
    <GestureDetector gesture={pinch}>
      <Canvas
        style={StyleSheet.absoluteFill}
        camera={{ position: [0, 0, BASE_Z], fov: 60 }}
        gl={{ alpha: true }}
      >
        <ambientLight intensity={0.6} />
        <pointLight position={[10, 10, 10]} intensity={0.8} />

        {nodes.map((node) => (
          <Node key={node.id} node={node} />
        ))}

        {nodes.length === 0 && (
          <Node
            node={{
              id: 'placeholder',
              label: 'speak to begin',
              clusterId: null,
              position: [0, 0, 0],
              color: '#ffffff',
              createdAt: Date.now(),
            }}
          />
        )}

        <ClusterEdges />
        <CameraController />
        <NodeProjector />
      </Canvas>
    </GestureDetector>
  )
}
