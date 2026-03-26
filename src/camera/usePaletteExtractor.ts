/**
 * usePaletteExtractor
 * Uses Vision Camera useFrameProcessor at 2fps to sample pixels from the camera frame.
 * pixelFormat="rgb" gives us raw RGB bytes via frame.toArrayBuffer().
 * Runs k-means (5 clusters, 8 iterations) on JS thread.
 *
 * In simulator (no real camera): returns a slowly cycling warm palette for dev testing.
 */
import { useCallback, useRef, useState } from 'react'
import { useFrameProcessor } from 'react-native-vision-camera'
import { runAtTargetFps } from 'react-native-vision-camera'
import { runOnJS } from 'react-native-reanimated'
import { useEffect } from 'react'

const NUM_COLORS = 5
const SAMPLE_GRID = 6 // 6x6 = 36 samples from the frame

// ------ K-means on pixel samples ------

type RGB = [number, number, number]

function euclidean(a: RGB, b: RGB): number {
  return Math.sqrt((a[0]-b[0])**2 + (a[1]-b[1])**2 + (a[2]-b[2])**2)
}

function kMeans(pixels: RGB[], k: number, iterations = 8): RGB[] {
  if (pixels.length === 0) return Array(k).fill([255, 255, 255])

  // Initialize centroids by spreading across the pixel array
  let centroids: RGB[] = Array.from({ length: k }, (_, i) =>
    pixels[Math.floor((i / k) * pixels.length)]
  )

  for (let iter = 0; iter < iterations; iter++) {
    const buckets: RGB[][] = Array.from({ length: k }, () => [])

    for (const px of pixels) {
      let best = 0
      let bestDist = Infinity
      for (let j = 0; j < k; j++) {
        const d = euclidean(px, centroids[j])
        if (d < bestDist) { bestDist = d; best = j }
      }
      buckets[best].push(px)
    }

    centroids = centroids.map((c, i) => {
      const bucket = buckets[i]
      if (bucket.length === 0) return c
      const sum = bucket.reduce((acc, px) => [acc[0]+px[0], acc[1]+px[1], acc[2]+px[2]] as RGB, [0,0,0] as RGB)
      return [Math.round(sum[0]/bucket.length), Math.round(sum[1]/bucket.length), Math.round(sum[2]/bucket.length)] as RGB
    })
  }

  return centroids
}

function rgbToHex([r, g, b]: RGB): string {
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')
}

// ------ Demo palette for simulator ------

const DEMO_PALETTES: string[][] = [
  ['#e8d5b7', '#d4a96a', '#c07b3d', '#8b4513', '#4a2c17'],
  ['#b7d4e8', '#6aaed4', '#3d7bc0', '#135a8b', '#17324a'],
  ['#d4e8b7', '#a9d46a', '#7bc03d', '#4a8b13', '#2c4a17'],
  ['#e8b7d4', '#d46aa9', '#c03d7b', '#8b1358', '#4a172c'],
]

export function usePaletteExtractor() {
  const [palette, setPalette] = useState<string[]>(['#ffffff'])
  const demoIndexRef = useRef(0)

  // Simulator: cycle through demo palettes every 3s
  useEffect(() => {
    if (!__DEV__) return
    const id = setInterval(() => {
      demoIndexRef.current = (demoIndexRef.current + 1) % DEMO_PALETTES.length
      setPalette(DEMO_PALETTES[demoIndexRef.current])
    }, 3000)
    return () => clearInterval(id)
  }, [])

  const processPixels = useCallback((flatPixels: number[]) => {
    // flatPixels: flat array of [R, G, B, R, G, B, ...] from frame samples
    const pixels: RGB[] = []
    for (let i = 0; i + 2 < flatPixels.length; i += 3) {
      pixels.push([flatPixels[i], flatPixels[i+1], flatPixels[i+2]])
    }
    if (pixels.length === 0) return
    const centroids = kMeans(pixels, NUM_COLORS)
    setPalette(centroids.map(rgbToHex))
  }, [])

  const frameProcessor = useFrameProcessor((frame) => {
    'worklet'
    runAtTargetFps(2, () => {
      'worklet'
      const buffer = frame.toArrayBuffer()
      const data = new Uint8Array(buffer)
      const { width, height } = frame

      // Sample a SAMPLE_GRID x SAMPLE_GRID grid of pixels
      const pixels: number[] = []
      const stepX = Math.floor(width / (SAMPLE_GRID + 1))
      const stepY = Math.floor(height / (SAMPLE_GRID + 1))
      const bytesPerRow = data.length / height
      const bytesPerPixel = Math.floor(bytesPerRow / width)

      for (let row = 1; row <= SAMPLE_GRID; row++) {
        for (let col = 1; col <= SAMPLE_GRID; col++) {
          const x = col * stepX
          const y = row * stepY
          const idx = y * bytesPerRow + x * bytesPerPixel
          if (idx + 2 < data.length) {
            pixels.push(data[idx], data[idx + 1], data[idx + 2])
          }
        }
      }

      runOnJS(processPixels)(pixels)
    })
  }, [processPixels])

  return { palette, frameProcessor }
}
