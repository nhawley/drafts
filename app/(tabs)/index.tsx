/**
 * Live Canvas — main screen
 * Phase 1: camera + 3D at 60fps ✓
 * Phase 2: voice → nodes with labels ✓
 * Phase 3: clustering + ambient palette colors ✓
 * Phase 4: save sessions, pinch-to-zoom ✓
 */
import { StyleSheet, View, Text, Pressable, Share } from 'react-native'
import { useEffect } from 'react'
import { CameraView } from '../../src/camera/CameraView'
import { NodeGraph } from '../../src/canvas/NodeGraph'
import { NodeLabels } from '../../src/ui/NodeLabels'
import { PaletteBar } from '../../src/ui/PaletteBar'
import { RecordButton } from '../../src/ui/RecordButton'
import { useTranscription } from '../../src/voice/useTranscription'
import { useClustering } from '../../src/voice/useClustering'
import { usePaletteExtractor } from '../../src/camera/usePaletteExtractor'
import { useForceLayout } from '../../src/canvas/useForceLayout'
import { useCanvasStore } from '../../src/store/canvasStore'
import { useSessionStore } from '../../src/store/sessionStore'

const TEST_PHRASES = ['launch', 'pricing', 'growth', 'users', 'revenue', 'design', 'team']

export default function CanvasScreen() {
  const { isReady, isGenerating, error, downloadProgress } = useTranscription()
  const { palette, frameProcessor } = usePaletteExtractor()
  const addNode = useCanvasStore((s) => s.addNode)
  const nodes = useCanvasStore((s) => s.nodes)
  const clusters = useCanvasStore((s) => s.clusters)
  const reset = useCanvasStore((s) => s.reset)
  const setPalette = useCanvasStore((s) => s.setPalette)
  const { saveSession, loadSessions } = useSessionStore()

  // Load persisted sessions once on mount
  useEffect(() => { loadSessions() }, [])

  // Sync extracted palette into store
  useEffect(() => { setPalette(palette) }, [palette])

  // Clustering: watch nodes, debounce, hit OpenAI, update clusters + colors
  useClustering()

  // Force-directed layout (runs only on live canvas, not in session replay)
  useForceLayout()

  // DEV: auto-inject test nodes to validate clustering + color system
  useEffect(() => {
    if (!__DEV__) return
    const timers = TEST_PHRASES.slice(0, 5).map((phrase, i) =>
      setTimeout(() => addNode(phrase), 1500 + i * 600)
    )
    return () => timers.forEach(clearTimeout)
  }, [])

  function handleSave() {
    if (nodes.length === 0) return
    saveSession({ nodes, clusters, palette })
    reset()
  }

  function addTestNode() {
    const phrase = TEST_PHRASES[nodes.length % TEST_PHRASES.length]
    addNode(phrase)
  }

  let statusLabel: string | null = null
  if (error) statusLabel = 'STT unavailable'
  else if (!isReady)
    statusLabel = downloadProgress > 0 ? `loading ${Math.round(downloadProgress * 100)}%` : 'loading model…'
  else if (isGenerating) statusLabel = '● listening'

  return (
    <View style={styles.container}>
      <CameraView frameProcessor={frameProcessor} />
      <NodeGraph />
      <NodeLabels />
      <PaletteBar />
      <RecordButton />

      {statusLabel && (
        <View style={styles.statusBadge} pointerEvents="none">
          <Text style={[styles.statusText, error ? styles.error : isGenerating ? styles.listening : null]}>
            {statusLabel}
          </Text>
        </View>
      )}

      {nodes.length > 0 && (
        <Pressable style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>save</Text>
        </Pressable>
      )}

      {__DEV__ && (
        <View style={styles.devTools}>
          <Pressable style={styles.devBtn} onPress={addTestNode}>
            <Text style={styles.devBtnText}>+ node</Text>
          </Pressable>
          {nodes.length > 0 && (
            <Pressable style={styles.devBtn} onPress={reset}>
              <Text style={styles.devBtnText}>reset</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  statusBadge: {
    position: 'absolute',
    top: 56,
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.3)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 14,
  },
  statusText: { color: '#ddd', fontSize: 12, fontWeight: '500' },
  error: { color: '#f77' },
  listening: { color: '#5cf' },
  saveBtn: {
    position: 'absolute',
    top: 56,
    left: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.3)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 14,
  },
  saveBtnText: { color: '#fff', fontSize: 12, fontWeight: '500' },
  devTools: {
    position: 'absolute',
    top: 56,
    right: 16,
    gap: 8,
  },
  devBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  devBtnText: { color: '#fff', fontSize: 12 },
})
