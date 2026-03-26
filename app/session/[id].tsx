/**
 * Session detail — replay a saved canvas + export as text outline
 * Loads saved nodes into canvasStore on mount, restores previous state on leave.
 */
import { useEffect } from 'react'
import { useLocalSearchParams, router } from 'expo-router'
import { Pressable, Share, StyleSheet, Text, View } from 'react-native'
import { useSessionStore } from '../../src/store/sessionStore'
import { useCanvasStore } from '../../src/store/canvasStore'
import { NodeGraph } from '../../src/canvas/NodeGraph'
import { NodeLabels } from '../../src/ui/NodeLabels'
import type { Session } from '../../src/store/sessionStore'

function formatExport(session: Session): string {
  const date = new Date(session.createdAt).toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  })

  const lines: string[] = [`Draft — ${date}`, '']

  if (session.clusters.length > 0) {
    const clustered = new Set(session.clusters.flatMap((c) => c.nodeIds))
    session.clusters.forEach((cluster, i) => {
      const clusterNodes = session.nodes.filter((n) => cluster.nodeIds.includes(n.id))
      if (clusterNodes.length === 0) return
      lines.push(`● Group ${i + 1}`)
      clusterNodes.forEach((n) => lines.push(`  • ${n.label}`))
      lines.push('')
    })
    const unclustered = session.nodes.filter((n) => !clustered.has(n.id))
    if (unclustered.length > 0) {
      lines.push('● Other')
      unclustered.forEach((n) => lines.push(`  • ${n.label}`))
    }
  } else {
    session.nodes.forEach((n) => lines.push(`• ${n.label}`))
  }

  return lines.join('\n')
}

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const session = useSessionStore((s) => s.sessions.find((sess) => sess.id === id))
  const deleteSession = useSessionStore((s) => s.deleteSession)

  useEffect(() => {
    if (!session) return
    // Snapshot current live canvas state
    const live = (({ nodes, clusters, palette }) => ({ nodes, clusters, palette }))(
      useCanvasStore.getState()
    )
    // Load saved session into store for NodeGraph to render
    useCanvasStore.getState().loadSession(session)

    return () => {
      // Restore live state when leaving
      useCanvasStore.getState().loadSession(live)
    }
  }, [session?.id])

  if (!session) {
    return (
      <View style={styles.container}>
        <Text style={styles.notFound}>Session not found.</Text>
      </View>
    )
  }

  const date = new Date(session.createdAt)
  const dateLabel = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const timeLabel = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

  async function handleExport() {
    await Share.share({ message: formatExport(session!) })
  }

  function handleDelete() {
    deleteSession(session!.id)
    router.back()
  }

  return (
    <View style={styles.container}>
      {/* 3D canvas replay */}
      <NodeGraph />
      <NodeLabels />

      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>‹ Back</Text>
        </Pressable>
        <View style={styles.headerInfo}>
          <Text style={styles.headerDate}>{dateLabel}</Text>
          <Text style={styles.headerMeta}>{timeLabel} · {session.nodes.length} nodes</Text>
        </View>
        <Pressable onPress={handleExport} style={styles.exportBtn}>
          <Text style={styles.exportText}>Export</Text>
        </Pressable>
      </View>

      {/* Palette strip */}
      <View style={styles.paletteStrip} pointerEvents="none">
        {session.palette.map((color, i) => (
          <View key={i} style={[styles.paletteSwatch, { backgroundColor: color }]} />
        ))}
      </View>

      {/* Delete */}
      <Pressable onPress={handleDelete} style={styles.deleteBtn}>
        <Text style={styles.deleteText}>Delete</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  notFound: { color: '#555', fontSize: 15, margin: 24 },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 56,
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  backBtn: { paddingRight: 16 },
  backText: { color: '#fff', fontSize: 17 },
  headerInfo: { flex: 1 },
  headerDate: { color: '#fff', fontSize: 15, fontWeight: '600' },
  headerMeta: { color: '#555', fontSize: 12, marginTop: 2 },
  exportBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.3)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
  },
  exportText: { color: '#fff', fontSize: 13 },
  paletteStrip: {
    position: 'absolute',
    bottom: 80,
    left: 24,
    right: 24,
    height: 6,
    flexDirection: 'row',
    borderRadius: 3,
    overflow: 'hidden',
  },
  paletteSwatch: { flex: 1 },
  deleteBtn: {
    position: 'absolute',
    bottom: 32,
    alignSelf: 'center',
  },
  deleteText: { color: '#555', fontSize: 13 },
})
