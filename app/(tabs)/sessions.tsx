/**
 * Session Gallery — flat grid of past canvases
 */
import { useEffect } from 'react'
import { FlatList, StyleSheet, Text, View } from 'react-native'
import { SessionCard } from '../../src/ui/SessionCard'
import { useSessionStore } from '../../src/store/sessionStore'

export default function SessionsScreen() {
  const sessions = useSessionStore((s) => s.sessions)
  const loadSessions = useSessionStore((s) => s.loadSessions)

  useEffect(() => { loadSessions() }, [])

  if (sessions.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>No sessions yet.{'\n'}Start speaking on the Canvas.</Text>
      </View>
    )
  }

  return (
    <FlatList
      data={sessions}
      keyExtractor={(item) => item.id}
      numColumns={2}
      contentContainerStyle={styles.grid}
      renderItem={({ item }) => <SessionCard session={item} />}
      style={styles.list}
    />
  )
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: '#000' },
  grid: { padding: 12, paddingTop: 56, gap: 12 },
  empty: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: '#555', fontSize: 15, textAlign: 'center', lineHeight: 24 },
})
