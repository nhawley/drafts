/**
 * ClusterEdges — draws faint lines between nodes in the same cluster.
 * Reads actual mesh world positions each frame so lines track spring animation.
 * Pre-allocates a single geometry buffer to avoid per-frame allocation.
 */
import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber/native'
import * as THREE from 'three'
import { useCanvasStore } from '../store/canvasStore'

const MAX_EDGES = 200

export function ClusterEdges() {
  const { scene } = useThree()
  const clusters = useCanvasStore((s) => s.clusters)
  const geoRef = useRef<THREE.BufferGeometry>(null)
  const posBuffer = useRef(new Float32Array(MAX_EDGES * 6))
  // Reuse Vector3s for world-position reads (no per-frame allocation)
  const nodePositions = useRef(new Map<string, THREE.Vector3>())

  useEffect(() => {
    if (!geoRef.current) return
    const attr = new THREE.BufferAttribute(posBuffer.current, 3)
    attr.setUsage(THREE.DynamicDrawUsage)
    geoRef.current.setAttribute('position', attr)
    geoRef.current.setDrawRange(0, 0)
  }, [])

  useFrame(() => {
    if (!geoRef.current) return

    if (clusters.length === 0) {
      geoRef.current.setDrawRange(0, 0)
      return
    }

    // Gather actual world positions for all node meshes
    scene.traverse((obj) => {
      const nodeId = obj.userData?.nodeId as string | undefined
      if (!nodeId) return
      if (!nodePositions.current.has(nodeId)) {
        nodePositions.current.set(nodeId, new THREE.Vector3())
      }
      obj.getWorldPosition(nodePositions.current.get(nodeId)!)
    })

    // Write edge vertex pairs into pre-allocated buffer
    let count = 0
    for (const cluster of clusters) {
      for (let i = 0; i < cluster.nodeIds.length && count < MAX_EDGES; i++) {
        for (let j = i + 1; j < cluster.nodeIds.length && count < MAX_EDGES; j++) {
          const a = nodePositions.current.get(cluster.nodeIds[i])
          const b = nodePositions.current.get(cluster.nodeIds[j])
          if (!a || !b) continue
          const o = count * 6
          posBuffer.current[o]     = a.x; posBuffer.current[o + 1] = a.y; posBuffer.current[o + 2] = a.z
          posBuffer.current[o + 3] = b.x; posBuffer.current[o + 4] = b.y; posBuffer.current[o + 5] = b.z
          count++
        }
      }
    }

    const attr = geoRef.current.getAttribute('position') as THREE.BufferAttribute
    attr.needsUpdate = true
    geoRef.current.setDrawRange(0, count * 2)
  })

  return (
    <lineSegments>
      <bufferGeometry ref={geoRef} />
      <lineBasicMaterial color="#ffffff" transparent opacity={0.13} depthWrite={false} />
    </lineSegments>
  )
}
