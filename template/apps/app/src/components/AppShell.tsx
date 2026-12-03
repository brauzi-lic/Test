import { colors, spacing } from '@minda/ui'
import { Link } from 'expo-router'
import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useAppMode } from '../state/app-mode.ts'

/** Header and navigation in standalone mode; just the content when embedded. */
export function AppShell({ children }: { children: ReactNode }) {
  const mode = useAppMode((state) => state.mode)

  if (mode === 'embedded') {
    return <View style={[styles.content, styles.embedded]}>{children}</View>
  }

  return (
    <View style={styles.page}>
      <View accessibilityRole="header" style={styles.header} testID="app-header">
        <Text style={styles.brand}>MINDA</Text>
        <View accessibilityRole="menu" style={styles.nav}>
          <Link href="/" style={styles.link}>
            Home
          </Link>
          <Link href="/profile" style={styles.link}>
            Profile
          </Link>
        </View>
      </View>
      <View style={styles.content}>{children}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  header: {
    alignItems: 'center',
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  brand: { color: colors.primary, fontSize: 20, fontWeight: '700' },
  nav: { flexDirection: 'row', gap: spacing.md },
  link: { color: colors.text, fontSize: 16 },
  content: { flex: 1, gap: spacing.md, padding: spacing.lg },
  embedded: { padding: spacing.md },
})
