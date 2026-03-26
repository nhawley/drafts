/**
 * useClustering
 * Watches for new nodes, fetches OpenAI embeddings (text-embedding-3-small),
 * computes cosine similarity, assigns cluster IDs + colors from current palette.
 *
 * Debounced: runs 1.5s after last new node to batch calls.
 * Set EXPO_PUBLIC_OPENAI_API_KEY in .env
 */
import { useEffect, useRef } from 'react'
import { useCanvasStore } from '../store/canvasStore'
import type { Cluster, CanvasNode } from '../store/canvasStore'

const SIMILARITY_THRESHOLD = 0.72
const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY ?? ''
const EMBED_MODEL = 'text-embedding-3-small'

// ------ Embedding + cosine similarity ------

async function fetchEmbeddings(texts: string[]): Promise<Float32Array[]> {
  const res = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({ input: texts, model: EMBED_MODEL }),
  })
  if (!res.ok) throw new Error(`OpenAI embeddings error: ${res.status}`)
  const json = await res.json() as { data: { embedding: number[]; index: number }[] }
  const result: Float32Array[] = new Array(texts.length)
  for (const item of json.data) {
    result[item.index] = new Float32Array(item.embedding)
  }
  return result
}

function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  let dot = 0, normA = 0, normB = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB) + 1e-10)
}

// ------ Union-Find ------

function buildClusters(nodes: CanvasNode[], embeddings: Float32Array[]): Map<string, string> {
  // nodeId → clusterId mapping
  const parent = new Map<string, string>(nodes.map((n) => [n.id, n.id]))

  function find(id: string): string {
    while (parent.get(id) !== id) {
      const grandparent = parent.get(parent.get(id)!)!
      parent.set(id, grandparent)
      id = grandparent
    }
    return id
  }

  function union(a: string, b: string) {
    parent.set(find(a), find(b))
  }

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const sim = cosineSimilarity(embeddings[i], embeddings[j])
      if (sim >= SIMILARITY_THRESHOLD) {
        union(nodes[i].id, nodes[j].id)
      }
    }
  }

  // Normalize roots
  const result = new Map<string, string>()
  for (const node of nodes) {
    result.set(node.id, find(node.id))
  }
  return result
}

// ------ Hook ------

export function useClustering() {
  const nodes = useCanvasStore((s) => s.nodes)
  const palette = useCanvasStore((s) => s.palette)
  const setClusters = useCanvasStore((s) => s.setClusters)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (nodes.length < 2) return
    if (!OPENAI_API_KEY) {
      console.warn('[Draft] EXPO_PUBLIC_OPENAI_API_KEY not set — clustering disabled')
      return
    }

    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(async () => {
      try {
        const labels = nodes.map((n) => n.label)
        const embeddings = await fetchEmbeddings(labels)
        const nodeToRoot = buildClusters(nodes, embeddings)

        // Group by root ID
        const clusterMap = new Map<string, string[]>()
        for (const [nodeId, rootId] of nodeToRoot) {
          const existing = clusterMap.get(rootId) ?? []
          existing.push(nodeId)
          clusterMap.set(rootId, existing)
        }

        // Assign palette colors to clusters (sorted by size descending)
        const sorted = [...clusterMap.entries()].sort((a, b) => b[1].length - a[1].length)
        const clusters: Cluster[] = sorted.map(([rootId, nodeIds], i) => ({
          id: rootId,
          nodeIds,
          color: palette[i % palette.length] ?? '#ffffff',
        }))

        setClusters(clusters)
      } catch (err) {
        console.error('[Draft] Clustering error:', err)
      }
    }, 1500)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [nodes.length])
}
