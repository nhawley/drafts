/**
 * PaletteBar — ambient color strip at the bottom of the canvas screen
 * Shows 5–7 dominant colors extracted from the camera frame
 */
import { StyleSheet, View } from 'react-native'
import { useCanvasStore } from '../store/canvasStore'

export function PaletteBar() {
  const palette = useCanvasStore((s) => s.palette)

  return (
    <View style={styles.container} pointerEvents="none">
      {palette.map((color, i) => (
        <View key={i} style={[styles.swatch, { backgroundColor: color }]} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 100,
    left: 24,
    right: 24,
    height: 6,
    borderRadius: 3,
    flexDirection: 'row',
    overflow: 'hidden',
    opacity: 0.7,
  },
  swatch: {
    flex: 1,
  },
})
