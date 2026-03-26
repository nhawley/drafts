/**
 * RecordButton — hold to record, release to commit
 * Pulses while listening
 */
import { StyleSheet, Text, Pressable } from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated'
import { useCanvasStore } from '../store/canvasStore'

export function RecordButton() {
  const isRecording = useCanvasStore((s) => s.isRecording)
  const setRecording = useCanvasStore((s) => s.setRecording)
  const pulse = useSharedValue(1)

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: isRecording ? 1 : 0.7,
  }))

  function handlePressIn() {
    setRecording(true)
    pulse.value = withRepeat(
      withTiming(1.15, { duration: 600, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    )
  }

  function handlePressOut() {
    setRecording(false)
    pulse.value = withTiming(1)
  }

  return (
    <Animated.View style={[styles.wrapper, animatedStyle]}>
      <Pressable
        style={[styles.button, isRecording && styles.active]}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <Text style={styles.icon}>{isRecording ? '⏹' : '🎙'}</Text>
      </Pressable>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 32,
    alignSelf: 'center',
  },
  button: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#111',
    borderWidth: 2,
    borderColor: '#333',
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: {
    borderColor: '#fff',
    backgroundColor: '#1a1a1a',
  },
  icon: {
    fontSize: 24,
  },
})
