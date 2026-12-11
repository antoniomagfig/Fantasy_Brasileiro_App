import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useUnreadCount } from '@/features/notifications/unread-store';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';

/** Sino do cabeçalho das abas: abre a central e mostra quantas não lidas. */
export function NotificationBell() {
  const theme = useTheme();
  const unread = useUnreadCount();
  const label = unread > 99 ? '99+' : String(unread);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={unread > 0 ? `Notificações, ${unread} não lidas` : 'Notificações'}
      hitSlop={8}
      onPress={() => router.push('/notificacoes')}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <SymbolView
        name={{ ios: 'bell', android: 'notifications', web: 'notifications' }}
        tintColor={theme.text}
        size={24}
      />
      {unread > 0 ? (
        <View
          style={[styles.badge, { backgroundColor: theme.danger, borderColor: theme.background }]}>
          <ThemedText style={[styles.badgeText, { color: theme.onDanger }]}>{label}</ThemedText>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { padding: Spacing.two, marginRight: Spacing.two },
  pressed: { opacity: 0.6 },
  badge: {
    position: 'absolute',
    top: 2,
    right: 0,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 10, lineHeight: 12, fontWeight: '800' },
});
