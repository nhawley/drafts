/**
 * CameraView — live camera feed as background layer
 * Accepts an optional frameProcessor for palette extraction (Phase 3).
 * pixelFormat="rgb" enables frame.toArrayBuffer() for pixel data.
 */
import { StyleSheet, View } from 'react-native'
import { Camera, useCameraDevice, useCameraPermission } from 'react-native-vision-camera'
import type { ReadonlyFrameProcessor, DrawableFrameProcessor } from 'react-native-vision-camera'

type Props = {
  frameProcessor?: ReadonlyFrameProcessor | DrawableFrameProcessor
}

export function CameraView({ frameProcessor }: Props) {
  const { hasPermission, requestPermission } = useCameraPermission()
  const device = useCameraDevice('back')

  if (!hasPermission) {
    requestPermission()
    return <View style={styles.fallback} />
  }

  if (!device) {
    return <View style={styles.fallback} />
  }

  return (
    <Camera
      style={StyleSheet.absoluteFill}
      device={device}
      isActive
      pixelFormat="rgb"
      frameProcessor={frameProcessor}
    />
  )
}

const styles = StyleSheet.create({
  fallback: { ...StyleSheet.absoluteFillObject, backgroundColor: '#111' },
})
