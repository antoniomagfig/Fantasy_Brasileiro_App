import { router, useFocusEffect, type Href } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useCallback, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { api, toApiError } from '@/api/client';
import type { NotificationDto, NotificationKind } from '@/api/generated';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ThemedText } from '@/components/themed-text';
import { LoadingMore, LoadingScreen } from '@/components/loading';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { decrementUnread, setUnread } from './unread-store';

type Icon = SymbolViewProps['name'];
const ICONS: Record<NotificationKind, Icon> = {
  draft_turn: { ios: 'timer', android: 'timer', web: 'timer' },
  draft_started: { ios: 'flag.checkered', android: 'sports_score', web: 'sports_score' },
  draft_scheduled: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  trade_received: { ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' },
  trade_accepted: { ios: 'checkmark.circle', android: 'check_circle', web: 'check_circle' },
  trade_rejected: { ios: 'xmark.circle', android: 'cancel', web: 'cancel' },
  lineup_reminder: { ios: 'sportscourt', android: 'sports_soccer', web: 'sports_soccer' },
  team_joined: { ios: 'person.badge.plus', android: 'person_add', web: 'person_add' },
  team_removed: { ios: 'person.badge.minus', android: 'person_remove', web: 'person_remove' },
  league_deleted: { ios: 'trash', android: 'delete', web: 'delete' },
  market_changed: { ios: 'cart', android: 'storefront', web: 'storefront' },
};

/** Texto do botão que leva à tela certa da liga. */
const ACTIONS: Record<NotificationKind, string> = {
  draft_turn: 'Ir para o draft',
  draft_started: 'Ir para o draft',
  draft_scheduled: 'Ver liga',
  trade_received: 'Ver proposta',
  trade_accepted: 'Ver trocas',
  trade_rejected: 'Ver trocas',
  lineup_reminder: 'Escalar time',
  team_joined: 'Ver liga',
  team_removed: 'Ver liga',
  league_deleted: 'Ver liga',
  market_changed: 'Ver mercado',
};

/** "agora", "há 5 min", "há 3 h", "ontem", "há 4 dias", depois a data. */
export function timeAgo(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'ontem';
  if (d < 7) return `há ${d} dias`;
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

/** Rota da notificação, quando leva a algum lugar além do início. */
function targetOf(n: NotificationDto): string | null {
  return n.url && n.url !== '/' ? n.url : null;
}

/**
 * Central de notificações: todas as ligas e as gerais, da mais nova para a
 * mais antiga. Notificação de uma liga tem botão para a tela certa dela.
 */
export function NotificationInbox() {
  const theme = useTheme();
  const [items, setItems] = useState<NotificationDto[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadingMoreRef = useRef(false);

  const load = useCallback(
    () =>
      api
        .notificationsList({ limit: 30 })
        .then((page) => {
          setItems(page.items);
          setNext(page.nextBefore);
          setUnread(page.unread);
          setError(null);
        })
        .catch((err: unknown) => setError(toApiError(err).message)),
    [],
  );

  // Recarrega ao voltar para a tela (depois de abrir uma notificação).
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function loadMore() {
    if (!next || loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const page = await api.notificationsList({ before: next, limit: 30 });
      setItems((prev) => [...(prev ?? []), ...page.items]);
      setNext(page.nextBefore);
    } catch {
      // Tenta de novo quando a lista chegar ao fim outra vez.
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }

  function markLocal(id: string) {
    setItems(
      (prev) =>
        prev?.map((n) =>
          n.id === id && !n.readAt ? { ...n, readAt: new Date().toISOString() } : n,
        ) ?? null,
    );
  }

  function markRead(n: NotificationDto) {
    if (n.readAt) return;
    markLocal(n.id);
    decrementUnread();
    api.notificationsRead(n.id).catch(() => undefined);
  }

  function open(n: NotificationDto) {
    markRead(n);
    const target = targetOf(n);
    if (target) router.push(target as Href);
  }

  async function markAll() {
    setItems(
      (prev) =>
        prev?.map((n) => (n.readAt ? n : { ...n, readAt: new Date().toISOString() })) ?? null,
    );
    setUnread(0);
    await api.notificationsReadAll().catch(() => undefined);
  }

  const unreadCount = items?.filter((n) => !n.readAt).length ?? 0;

  if (!items) {
    return (
      <View style={[styles.fill, styles.center, { backgroundColor: theme.background }]}>
        {error ? (
          <View style={styles.padded}>
            <EmptyState title="Não deu para carregar" description={error} />
            <Button title="Tentar de novo" onPress={() => void load()} />
          </View>
        ) : (
          <LoadingScreen />
        )}
      </View>
    );
  }

  return (
    <FlatList
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      data={items}
      keyExtractor={(n) => n.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}
      onEndReached={() => void loadMore()}
      onEndReachedThreshold={0.4}
      ListHeaderComponent={
        <View style={styles.header}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.fill}>
            {unreadCount > 0
              ? `${unreadCount === 1 ? '1 não lida' : `${unreadCount} não lidas`}`
              : 'Tudo em dia'}
          </ThemedText>
          {unreadCount > 0 ? (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => void markAll()}>
              <ThemedText type="smallBold" themeColor="primary">
                Marcar todas como lidas
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <EmptyState
          title="Nenhuma notificação"
          description="Propostas de troca, data do draft, sua vez de escolher e lembretes de escalação aparecem aqui."
        />
      }
      ListFooterComponent={loadingMore ? <LoadingMore /> : undefined}
      renderItem={({ item }) => <Item item={item} onMarkRead={markRead} onOpen={open} />}
    />
  );
}

function Item({
  item,
  onMarkRead,
  onOpen,
}: {
  item: NotificationDto;
  onMarkRead(n: NotificationDto): void;
  onOpen(n: NotificationDto): void;
}) {
  const theme = useTheme();
  const unread = !item.readAt;
  const target = targetOf(item);
  const tone =
    item.kind === 'league_deleted' || item.kind === 'team_removed' || item.kind === 'trade_rejected'
      ? theme.danger
      : theme.primary;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: unread ? theme.backgroundSelected : theme.backgroundElement,
          borderColor: theme.border,
          borderLeftColor: unread ? tone : theme.border,
        },
      ]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.title}. ${item.body}${unread ? '. Não lida' : ''}`}
        onPress={() => (target ? onOpen(item) : onMarkRead(item))}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
        <View style={[styles.icon, { backgroundColor: theme.background }]}>
          <SymbolView name={ICONS[item.kind]} tintColor={tone} size={20} />
        </View>
        <View style={styles.fill}>
          <View style={styles.titleRow}>
            <ThemedText type={unread ? 'smallBold' : 'small'} style={styles.fill}>
              {item.title}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {timeAgo(item.createdAt)}
            </ThemedText>
            {unread ? <View style={[styles.dot, { backgroundColor: tone }]} /> : null}
          </View>
          <ThemedText type="small" themeColor={unread ? 'text' : 'textSecondary'}>
            {item.body}
          </ThemedText>
          {item.leagueName ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.league}>
              {item.leagueName}
            </ThemedText>
          ) : null}
        </View>
      </Pressable>
      {target && item.leagueId ? (
        <View style={styles.actions}>
          <Button
            title={ACTIONS[item.kind]}
            variant="secondary"
            size="small"
            onPress={() => onOpen(item)}
          />
          {target !== `/liga/${item.leagueId}` ? (
            <Button
              title="Abrir liga"
              variant="ghost"
              size="small"
              onPress={() => {
                onMarkRead(item);
                router.push({ pathname: '/liga/[id]', params: { id: item.leagueId! } });
              }}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  padded: { padding: Spacing.three, gap: Spacing.three, width: '100%', maxWidth: MaxContentWidth },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.three,
    gap: Spacing.two,
    paddingBottom: Spacing.six,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.one,
  },
  card: {
    borderRadius: Radius.small,
    borderWidth: 1,
    borderLeftWidth: 3,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  row: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
  pressed: { opacity: 0.7 },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dot: { width: 8, height: 8, borderRadius: 4 },
  league: { marginTop: Spacing.half },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    paddingLeft: 36 + Spacing.three,
  },
});
