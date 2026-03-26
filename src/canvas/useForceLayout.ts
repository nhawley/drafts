/**
 * useForceLayout
 * Simple 2D force-directed layout running on the JS thread.
 * - Cluster attraction: nodes with same clusterId pull toward each other
 * - Global repulsion: all nodes push away from each other (inverse square)
 * - Damping: velocity decays each tick
 * Commits updated positions to canvasStore every tick.
 * Node.tsx springs toward new positions via its posRef animation.
 */
import { useEffect, useRef } from 'react'
import { useCanvasStore } from '../store/canvasStore'
import type { CanvasNode } from '../store/canvasStore'

const TICK_MS = 50             // 20fps simulation
const REPULSION = 1.5          // repulsion strength between all nodes
const ATTRACTION = 0.06        // attraction strength within cluster
const DAMPING = 0.75           // velocity damping per tick
const MAX_VELOCITY = 0.06      // cap velocity to prevent explosions
const MIN_DISTANCE = 0.3       // prevent division by zero / extreme forces

type Vec2 = { x: number; y: number }

export function useForceLayout() {
  const velocities = useRef<Map<string, Vec2>>(new Map())

  useEffect(() => {
    const id = setInterval(() => {
      const state = useCanvasStore.getState()
      const { nodes } = state
      if (nodes.length < 2) return

      // Ensure velocity entry for each node
      for (const n of nodes) {
        if (!velocities.current.has(n.id)) {
          velocities.current.set(n.id, { x: 0, y: 0 })
        }
      }

      // Compute forces
      const forces = new Map<string, Vec2>(nodes.map((n) => [n.id, { x: 0, y: 0 }]))

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i]
          const b = nodes[j]
          const dx = b.position[0] - a.position[0]
          const dy = b.position[1] - a.position[1]
          const dist = Math.max(Math.sqrt(dx * dx + dy * dy), MIN_DISTANCE)
          const nx = dx / dist
          const ny = dy / dist

          // Repulsion (always pushes apart)
          const repF = REPULSION / (dist * dist)
          forces.get(a.id)!.x -= nx * repF
          forces.get(a.id)!.y -= ny * repF
          forces.get(b.id)!.x += nx * repF
          forces.get(b.id)!.y += ny * repF

          // Attraction within same cluster
          if (a.clusterId && a.clusterId === b.clusterId) {
            const attF = dist * ATTRACTION
            forces.get(a.id)!.x += nx * attF
            forces.get(a.id)!.y += ny * attF
            forces.get(b.id)!.x -= nx * attF
            forces.get(b.id)!.y -= ny * attF
          }
        }
      }

      // Update velocities and positions
      const updatedNodes: CanvasNode[] = nodes.map((n) => {
        const vel = velocities.current.get(n.id)!
        const f = forces.get(n.id)!

        vel.x = (vel.x + f.x) * DAMPING
        vel.y = (vel.y + f.y) * DAMPING

        // Clamp velocity
        const speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y)
        if (speed > MAX_VELOCITY) {
          vel.x = (vel.x / speed) * MAX_VELOCITY
          vel.y = (vel.y / speed) * MAX_VELOCITY
        }

        const newX = n.position[0] + vel.x
        const newY = n.position[1] + vel.y

        // Keep nodes within bounds [-3, 3]
        const clampedX = Math.max(-3, Math.min(3, newX))
        const clampedY = Math.max(-3, Math.min(3, newY))

        return {
          ...n,
          position: [clampedX, clampedY, n.position[2]] as [number, number, number],
        }
      })

      useCanvasStore.setState({ nodes: updatedNodes })
    }, TICK_MS)

    return () => clearInterval(id)
  }, [])
}
