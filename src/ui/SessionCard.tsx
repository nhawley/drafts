/**
 * SessionCard — thumbnail for a saved session in the gallery
 */
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'
import type { Session } from '../store/sessionStore'

type Props = {
  session: Session
}

export function SessionCard({ session }: Props) {
  const date = new Date(session.createdAt)
  const label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

  return (
    <Pressable
      style={styles.card}
      onPress={() => router.push(`/session/${session.id}`)}
    >
      {/* Palette preview */}
      <View style={styles.palette}>
        {session.palette.map((color, i) => (
          <View key={i} style={[styles.swatch, { backgroundColor: color }]} />
        ))}
      </View>

      <Text style={styles.label}>{label}</Text>
      <Text style={styles.meta}>{time} · {session.nodes.length} nodes</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    margin: 4,
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 12,
    minHeight: 120,
  },
  palette: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  swatch: { flex: 1 },
  label: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  meta: {
    color: '#555',
    fontSize: 12,
    marginTop: 4,
  },
})
