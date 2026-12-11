import { Pressable, StyleSheet, View } from 'react-native';

import { ClubBadge } from '@/components/club-badge';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Loading } from '@/components/loading';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { DraftQueue } from '../use-draft-queue';

/**
 * Minha fila de favoritos, na ordem de preferência. É o que a escolha
 * automática usa quando chega a minha vez sem eu escolher.
 */
export function QueuePanel({ queue, started }: { queue: DraftQueue; started: boolean }) {
  const theme = useTheme();
  const { items } = queue;

  return (
    <View style={styles.container}>
      <ThemedText type="small" themeColor="textSecondary">
        {started
          ? 'Se a escolha for automática, o primeiro desta lista que ainda estiver livre e couber na sua formação é escolhido. Quem já foi escolhido sai da lista sozinho.'
          : 'Marque com a estrela os jogadores que você quer e ponha na ordem de preferência. Se o seu tempo acabar no draft, ou se você ligar a escolha automática, o primeiro desta lista que ainda estiver livre e couber na sua formação é escolhido.'}
      </ThemedText>

      {queue.loading ? <Loading rows={3} /> : null}
      {queue.error ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {queue.error}
        </ThemedText>
      ) : null}
      {!queue.loading && items.length === 0 ? (
        <ThemedText themeColor="textSecondary">
          Nenhum favorito ainda. Toque na ☆ ao lado de um jogador na aba Jogadores.
        </ThemedText>
      ) : null}

      {items.map((item, i) => (
        <ThemedView key={item.playerId} type="backgroundElement" style={styles.row}>
          <ThemedText type="code" themeColor="textSecondary" style={styles.rank}>
            {i + 1}
          </ThemedText>
          <ClubBadge url={item.clubBadgeUrl} shortName={item.clubShortName} size={24} />
          <View style={styles.flex}>
            <ThemedText type="smallBold">{item.name}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {item.position} · {item.clubShortName ?? 'Sem clube'}
            </ThemedText>
          </View>
          <IconButton
            label="▲"
            a11y={`Subir ${item.name}`}
            disabled={i === 0}
            onPress={() => queue.move(item.playerId, -1)}
          />
          <IconButton
            label="▼"
            a11y={`Descer ${item.name}`}
            disabled={i === items.length - 1}
            onPress={() => queue.move(item.playerId, 1)}
          />
          <IconButton
            label="✕"
            a11y={`Tirar ${item.name} dos favoritos`}
            danger
            onPress={() => queue.remove(item.playerId)}
          />
        </ThemedView>
      ))}
      {queue.saving ? (
        <ThemedText type="small" themeColor="textSecondary">
          Salvando…
        </ThemedText>
      ) : null}
    </View>
  );
}

function IconButton({
  label,
  a11y,
  onPress,
  disabled,
  danger,
}: {
  label: string;
  a11y: string;
  onPress(): void;
  disabled?: boolean;
  danger?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.icon,
        { borderColor: theme.border },
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}>
      <ThemedText type="smallBold" style={danger ? { color: theme.danger } : undefined}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: Radius.medium,
  },
  rank: { width: 28, textAlign: 'center' },
  flex: { flex: 1 },
  icon: {
    width: 36,
    height: 36,
    borderRadius: Radius.small,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.3 },
  pressed: { opacity: 0.6 },
});
