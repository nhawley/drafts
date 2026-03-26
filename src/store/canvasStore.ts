/**
 * Live canvas state — nodes, clusters, active palette, projected label positions
 */
import { create } from 'zustand'

export type CanvasNode = {
  id: string
  label: string
  clusterId: string | null
  position: [number, number, number]
  color: string
  createdAt: number
}

export type Cluster = {
  id: string
  nodeIds: string[]
  color: string
}

type CanvasState = {
  nodes: CanvasNode[]
  clusters: Cluster[]
  palette: string[]
  isRecording: boolean
  labelPositions: Record<string, { x: number; y: number }>

  addNode: (label: string) => void
  updateNodeCluster: (nodeId: string, clusterId: string) => void
  setClusters: (clusters: Cluster[]) => void
  setPalette: (colors: string[]) => void
  setRecording: (val: boolean) => void
  setLabelPositions: (positions: Record<string, { x: number; y: number }>) => void
  loadSession: (data: { nodes: CanvasNode[]; clusters: Cluster[]; palette: string[] }) => void
  reset: () => void
}

const randomPosition = (): [number, number, number] => [
  (Math.random() - 0.5) * 4,
  (Math.random() - 0.5) * 4,
  (Math.random() - 0.5) * 2,
]

export const useCanvasStore = create<CanvasState>((set, get) => ({
  nodes: [],
  clusters: [],
  palette: ['#ffffff'],
  isRecording: false,
  labelPositions: {},

  addNode: (label) => {
    const { palette } = get()
    const color = palette[Math.floor(Math.random() * palette.length)] ?? '#ffffff'
    const node: CanvasNode = {
      id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label,
      clusterId: null,
      position: randomPosition(),
      color,
      createdAt: Date.now(),
    }
    set((s) => ({ nodes: [...s.nodes, node] }))
  },

  updateNodeCluster: (nodeId, clusterId) => {
    const { clusters } = get()
    const cluster = clusters.find((c) => c.id === clusterId)
    set((s) => ({
      nodes: s.nodes.map((n) =>
        n.id === nodeId
          ? { ...n, clusterId, color: cluster?.color ?? n.color }
          : n
      ),
    }))
  },

  // setClusters: replaces all clusters, updates node colors and clusterIds
  setClusters: (clusters) => {
    set((s) => {
      const clusterMap = new Map(clusters.map((c) => [c.id, c]))
      const nodes = s.nodes.map((n) => {
        const cluster = clusterMap.get(n.clusterId ?? '')
        if (cluster) return { ...n, color: cluster.color }
        // Assign unclustered nodes to their cluster if nodeIds list includes them
        for (const c of clusters) {
          if (c.nodeIds.includes(n.id)) {
            return { ...n, clusterId: c.id, color: c.color }
          }
        }
        return n
      })
      return { clusters, nodes }
    })
  },

  setPalette: (colors) => {
    set((s) => {
      if (s.clusters.length === 0) {
        const nodes = s.nodes.map((n, i) => ({ ...n, color: colors[i % colors.length] ?? '#ffffff' }))
        return { palette: colors, nodes }
      }
      const newClusters = s.clusters.map((c, i) => ({ ...c, color: colors[i % colors.length] ?? '#ffffff' }))
      const clusterMap = new Map(newClusters.map((c) => [c.id, c]))
      const nodes = s.nodes.map((n, i) => {
        const cluster = n.clusterId ? clusterMap.get(n.clusterId) : undefined
        return { ...n, color: cluster?.color ?? colors[i % colors.length] ?? '#ffffff' }
      })
      return { palette: colors, clusters: newClusters, nodes }
    })
  },
  setRecording: (val) => set({ isRecording: val }),
  setLabelPositions: (positions) => set({ labelPositions: positions }),

  loadSession: (data: { nodes: CanvasNode[]; clusters: Cluster[]; palette: string[] }) => {
    set({ nodes: data.nodes, clusters: data.clusters, palette: data.palette, labelPositions: {} })
  },

  reset: () =>
    set({ nodes: [], clusters: [], palette: ['#ffffff'], isRecording: false, labelPositions: {} }),
}))
