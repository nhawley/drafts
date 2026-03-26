/**
 * useTranscription
 * Wraps react-native-executorch useSpeechToText (Whisper Tiny EN Quantized).
 * Uses AudioRecorder from react-native-audio-api to capture mic at 16kHz,
 * feeding Float32Array chunks to streamInsert in real time.
 *
 * Emits committed phrases to the canvas store as nodes.
 */
import { useEffect, useRef } from 'react'
import { useSpeechToText, WHISPER_TINY_EN_QUANTIZED } from 'react-native-executorch'
import { AudioRecorder } from 'react-native-audio-api'
import { useCanvasStore } from '../store/canvasStore'

const SAMPLE_RATE = 16000
const BUFFER_LENGTH = 4096

export function useTranscription() {
  const addNode = useCanvasStore((s) => s.addNode)
  const isRecording = useCanvasStore((s) => s.isRecording)
  const lastCommitted = useRef('')
  const recorderRef = useRef<AudioRecorder | null>(null)

  const {
    committedTranscription,
    isGenerating,
    isReady,
    error,
    downloadProgress,
    stream,
    streamInsert,
    streamStop,
  } = useSpeechToText({ model: WHISPER_TINY_EN_QUANTIZED })

  // Keep streamInsert stable in the audio callback
  const streamInsertRef = useRef(streamInsert)
  useEffect(() => { streamInsertRef.current = streamInsert }, [streamInsert])

  // Initialize recorder once, wire up the audio-ready callback
  useEffect(() => {
    const recorder = new AudioRecorder()
    recorder.onAudioReady(
      { sampleRate: SAMPLE_RATE, bufferLength: BUFFER_LENGTH, channelCount: 1 },
      ({ buffer }) => {
        const chunk = buffer.getChannelData(0)
        streamInsertRef.current(chunk)
      }
    )
    recorderRef.current = recorder
    return () => {
      recorder.stop()
    }
  }, [])

  // Start / stop streaming + recording together
  useEffect(() => {
    if (!isReady) return
    const recorder = recorderRef.current
    if (!recorder) return

    if (isRecording) {
      stream()
      recorder.start()
    } else {
      streamStop()
      recorder.stop()
    }
  }, [isRecording, isReady])

  // Emit each newly committed segment as a canvas node
  useEffect(() => {
    if (!committedTranscription) return
    if (committedTranscription === lastCommitted.current) return

    const newText = committedTranscription.slice(lastCommitted.current.length).trim()
    lastCommitted.current = committedTranscription

    if (newText.length > 1) {
      addNode(newText)
    }
  }, [committedTranscription])

  return { isGenerating, isReady, error, downloadProgress }
}
