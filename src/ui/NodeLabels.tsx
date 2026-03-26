/**
 * NodeLabels — RN overlay rendered above the r3f Canvas
 * Reads projected positions from canvasStore and renders Text labels.
 * pointerEvents="none" so it doesn't block gestures.
 */
import { StyleSheet, Text, View } from 'react-native'
import { useCanvasStore } from '../store/canvasStore'

export function NodeLabels() {
  const nodes = useCanvasStore((s) => s.nodes)
  const labelPositions = useCanvasStore((s) => s.labelPositions)

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {nodes.map((node) => {
        const pos = labelPositions[node.id]
        if (!pos) return null
        return (
          <Text
            key={node.id}
            style={[
              styles.label,
              {
                left: pos.x,
                top: pos.y,
                color: node.color,
              },
            ]}
            numberOfLines={2}
          >
            {node.label}
          </Text>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  label: {
    position: 'absolute',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    transform: [{ translateX: -40 }],
    width: 80,
    textShadowColor: '#000',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
})
