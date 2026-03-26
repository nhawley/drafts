/**
 * NodeProjector — lives inside the r3f Canvas
 * Projects animated mesh world positions to screen coords for NodeLabels.
 * Skips the store write if no position changed by more than 1px (perf).
 */
import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber/native'
import * as THREE from 'three'
import { useCanvasStore } from '../store/canvasStore'

const _vec = new THREE.Vector3()
const LABEL_Y_OFFSET = 28

export function NodeProjector() {
  const { camera, scene, size } = useThree()
  const nodes = useCanvasStore((s) => s.nodes)
  const setLabelPositions = useCanvasStore((s) => s.setLabelPositions)
  const prevRef = useRef<Record<string, { x: number; y: number }>>({})

  useFrame(() => {
    if (nodes.length === 0) return

    const next: Record<string, { x: number; y: number }> = {}
    let changed = false

    scene.traverse((obj) => {
      const nodeId = obj.userData?.nodeId as string | undefined
      if (!nodeId) return

      obj.getWorldPosition(_vec)
      _vec.project(camera)

      const x = (_vec.x * 0.5 + 0.5) * size.width
      const y = (-_vec.y * 0.5 + 0.5) * size.height - LABEL_Y_OFFSET
      next[nodeId] = { x, y }

      const prev = prevRef.current[nodeId]
      if (!prev || Math.abs(prev.x - x) > 1 || Math.abs(prev.y - y) > 1) {
        changed = true
      }
    })

    if (changed && Object.keys(next).length > 0) {
      prevRef.current = next
      setLabelPositions(next)
    }
  })

  return null
}
