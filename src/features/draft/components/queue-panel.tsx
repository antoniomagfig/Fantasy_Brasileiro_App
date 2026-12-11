import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ClubBadge } from '@/components/club-badge';
import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Loading } from '@/components/loading';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { Position } from '../rules';
import type { DraftQueue } from '../use-draft-queue';

/**
 * Minha fila de favoritos, na ordem de preferência. É o que a escolha
 * automática usa quando chega a minha vez sem eu escolher.
 */
type QueuePanelProps = {
  queue: DraftQueue;
  started: boolean;
  /** Dá para escolher agora (é a minha vez e o draft está correndo). */
  canPickNow?: boolean;
  picking?: boolean;
  pickError?: string | null;
  /** Posições que o meu time ainda pode escolher. */
  allowed?: readonly Position[];
  onPick?(playerId: string): void;
};

export function QueuePanel({
  queue,
  started,
  canPickNow = false,
  picking = false,
  pickError,
  allowed,
  onPick,
}: QueuePanelProps) {
  const theme = useTheme();
  const { items } = queue;
  const fits = (position: string) => !allowed || (allowed as readonly string[]).includes(position);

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
      {canPickNow && items.length > 0 ? (
        <ThemedText type="smallBold" themeColor="primary">
          Sua vez: escolha direto daqui.
        </ThemedText>
      ) : null}
      {pickError ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {pickError}
        </ThemedText>
      ) : null}

      {!queue.loading && items.length === 0 ? (
        <ThemedText themeColor="textSecondary">
          Nenhum favorito ainda. Toque na estrela ao lado de um jogador na aba Jogadores.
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
              {canPickNow && !fits(item.position) ? ' · não cabe na formação' : ''}
            </ThemedText>
          </View>
          {canPickNow && onPick ? (
            <Button
              title="Escolher"
              size="small"
              disabled={picking || !fits(item.position)}
              onPress={() => onPick(item.playerId)}
            />
          ) : null}
          {canPickNow ? null : (
            <>
              <IconButton
                icon="chevronUp"
                a11y={`Subir ${item.name}`}
                disabled={i === 0}
                onPress={() => queue.move(item.playerId, -1)}
              />
              <IconButton
                icon="chevronDown"
                a11y={`Descer ${item.name}`}
                disabled={i === items.length - 1}
                onPress={() => queue.move(item.playerId, 1)}
              />
            </>
          )}
          <IconButton
            icon="close"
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
  icon,
  a11y,
  onPress,
  disabled,
  danger,
}: {
  icon: IconName;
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
      <Icon name={icon} size={18} color={danger ? theme.danger : theme.text} />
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
