/**
 * Node — individual 3D node mesh
 * Entrance: springs from center (0,0,0) to final position while scaling 0→1
 * Color: lerps smoothly toward node.color so cluster assignment animates
 * Labels rendered as RN overlays via NodeProjector/NodeLabels
 */
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber/native'
import * as THREE from 'three'
import type { CanvasNode } from '../store/canvasStore'

type Props = {
  node: CanvasNode
}

const SPRING_STIFFNESS = 6
const SCALE_SPEED = 8
const FLOAT_SPEED = 0.8
const FLOAT_AMPLITUDE = 0.05
const COLOR_SPEED = 4  // lerp factor for color transitions

export function Node({ node }: Props) {
  const meshRef = useRef<THREE.Mesh>(null)
  const matRef = useRef<THREE.MeshStandardMaterial>(null)
  const scaleRef = useRef(0)
  const timeRef = useRef(Math.random() * Math.PI * 2)
  const posRef = useRef<[number, number, number]>([0, 0, 0])
  // Smooth color — starts at node's initial color, lerps on change
  const colorRef = useRef(new THREE.Color(node.color))
  const targetColorRef = useRef(new THREE.Color(node.color))

  useFrame((_, delta) => {
    scaleRef.current = Math.min(scaleRef.current + (1 - scaleRef.current) * delta * SCALE_SPEED, 1)
    timeRef.current += delta

    // Spring position toward target
    const [tx, ty, tz] = node.position
    const [cx, cy, cz] = posRef.current
    const k = 1 - Math.exp(-SPRING_STIFFNESS * delta)
    posRef.current = [
      cx + (tx - cx) * k,
      cy + (ty - cy) * k,
      cz + (tz - cz) * k,
    ]

    // Lerp color toward target
    targetColorRef.current.set(node.color)
    colorRef.current.lerp(targetColorRef.current, Math.min(delta * COLOR_SPEED, 1))

    if (meshRef.current) {
      meshRef.current.scale.setScalar(scaleRef.current)
      meshRef.current.position.set(
        posRef.current[0],
        posRef.current[1] + Math.sin(timeRef.current * FLOAT_SPEED) * FLOAT_AMPLITUDE * scaleRef.current,
        posRef.current[2],
      )
    }

    if (matRef.current) {
      matRef.current.color.copy(colorRef.current)
      matRef.current.emissive.copy(colorRef.current)
    }
  })

  return (
    <mesh ref={meshRef} userData={{ nodeId: node.id }}>
      <sphereGeometry args={[0.18, 20, 20]} />
      <meshStandardMaterial
        ref={matRef}
        emissiveIntensity={0.5}
        transparent
        opacity={0.92}
      />
    </mesh>
  )
}
