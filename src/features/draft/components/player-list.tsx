import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { api, toApiError } from '@/api/client';
import type { PlayerDto } from '@/api/generated';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { ClubBadge } from '@/components/club-badge';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Loading, LoadingMore } from '@/components/loading';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { POSITION_LABELS, POSITIONS, isPosition, type Position } from '../rules';

/** Jogadores por página; a lista pede a próxima ao chegar perto do fim. */
const PAGE = 100;

/**
 * No navegador o "Carregar mais" fica fixo embaixo da lista, sempre à vista. Dentro
 * da lista (rodapé) ele só aparece quando a virtualização desenha o fim, e a
 * rolagem infinita depende de eventos de rolagem que variam entre navegadores,
 * mouse e trackpad: no computador a lista parava nos primeiros 100 sem saída.
 */
const FOOTER_OUTSIDE = Platform.OS === 'web';

type Sort = 'prevSeasonPoints' | 'name';
const SORT_LABELS: Record<Sort, string> = {
  prevSeasonPoints: 'pontos',
  name: 'A–Z',
};

function formatPoints(n: number): string {
  return n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}

const STATUS_LABELS: Record<string, string> = {
  doubtful: 'Dúvida',
  injured: 'Contundido',
  suspended: 'Suspenso',
  left: 'Saiu do clube',
};

type PlayerListProps = {
  leagueId: string;
  /** Jogadores já escolhidos por qualquer time. */
  takenIds: ReadonlySet<string>;
  /** Posições que o meu time pode escolher sem travar a formação. */
  allowed: readonly Position[];
  myTurn: boolean;
  canPick: boolean;
  picking: boolean;
  pickError: string | null;
  onPick(player: PlayerDto): void;
  /** Meus favoritos (fila da escolha automática). */
  favoriteIds: ReadonlySet<string>;
  onToggleFavorite(player: PlayerDto): void;
};

/**
 * Jogadores disponíveis na liga, página a página (rolagem infinita), com busca
 * por nome, filtro por posição, ordem, estrela de favorito e botão de escolher.
 */
export function PlayerList({
  leagueId,
  takenIds,
  allowed,
  myTurn,
  canPick,
  picking,
  pickError,
  onPick,
  favoriteIds,
  onToggleFavorite,
}: PlayerListProps) {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [position, setPosition] = useState<Position | null>(null);
  const [sort, setSort] = useState<Sort>('prevSeasonPoints');
  const [players, setPlayers] = useState<PlayerDto[]>([]);
  const [total, setTotal] = useState(0);
  /** Filtro da última resposta; diferente do atual = carregando. */
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Espera a pessoa parar de digitar.
  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const key = `${search}|${position ?? ''}|${sort}`;
  const loading = loadedKey !== key;
  /** Filtro atual, para descartar páginas que chegam depois de trocar o filtro. */
  const keyRef = useRef(key);
  useEffect(() => {
    keyRef.current = key;
  }, [key]);

  const fetchPage = useCallback(
    (offset: number) =>
      api.sportsPlayers({
        // A API pede pelo menos 2 letras.
        q: search.length >= 2 ? search : undefined,
        position: position ?? undefined,
        availableInLeague: leagueId,
        sort,
        limit: PAGE,
        offset,
      }),
    [search, position, sort, leagueId],
  );

  // Primeira página a cada filtro novo.
  useEffect(() => {
    let active = true;
    fetchPage(0)
      .then((page) => {
        if (!active) return;
        setPlayers(page.items);
        setTotal(page.total);
        setError(null);
      })
      .catch((err: unknown) => active && setError(toApiError(err).message))
      .finally(() => active && setLoadedKey(key));
    return () => {
      active = false;
    };
  }, [fetchPage, key]);

  const hasMore = !loading && players.length < total;

  function loadMore() {
    if (!hasMore || loadingMore) return;
    const requestedFor = key;
    setLoadingMore(true);
    fetchPage(players.length)
      .then((page) => {
        if (keyRef.current !== requestedFor) return;
        // Escolhas no meio do caminho mexem no offset: junta sem repetir.
        setPlayers((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...page.items.filter((p) => !seen.has(p.id))];
        });
        setTotal(page.total);
        setError(null);
      })
      .catch((err: unknown) => setError(toApiError(err).message))
      .finally(() => setLoadingMore(false));
  }

  const available = useMemo(() => players.filter((p) => !takenIds.has(p.id)), [players, takenIds]);
  const selected = available.find((p) => p.id === selectedId) ?? null;
  const selectedAllowed = selected
    ? isPosition(selected.position) && allowed.includes(selected.position)
    : false;

  let hint: string | null = null;
  if (selected && !canPick)
    hint = 'O draft ainda não começou. Marque favoritos: a escolha automática usa essa lista.';
  else if (selected && !myTurn) hint = 'Espere a sua vez para escolher.';
  else if (selected && !selectedAllowed)
    hint = 'Essa posição deixaria seu elenco sem formação possível.';

  const loadMoreControl = hasMore ? (
    loadingMore ? (
      <LoadingMore />
    ) : (
      <Button title="Carregar mais" variant="secondary" onPress={loadMore} />
    )
  ) : undefined;

  return (
    <View style={styles.container}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Buscar jogador pelo nome"
        placeholderTextColor={theme.textSecondary}
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="while-editing"
        style={[
          styles.search,
          {
            color: theme.text,
            backgroundColor: theme.backgroundElement,
            borderColor: theme.border,
            fontFamily: Fonts.sans,
          },
        ]}
      />
      <View style={styles.chips}>
        <Chip label="Todos" selected={position === null} onPress={() => setPosition(null)} />
        {POSITIONS.map((p) => (
          <Chip key={p} label={p} selected={position === p} onPress={() => setPosition(p)} />
        ))}
        <Chip
          label={`Ordem: ${SORT_LABELS[sort]}`}
          onPress={() => setSort(sort === 'name' ? 'prevSeasonPoints' : 'name')}
        />
      </View>

      {error ? <ThemedText style={{ color: theme.danger }}>{error}</ThemedText> : null}

      <FlatList
        style={styles.list}
        data={available}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListHeaderComponent={
          <ThemedText type="small" themeColor="textSecondary" style={styles.count}>
            {loading ? 'Carregando…' : `${total} ${total === 1 ? 'disponível' : 'disponíveis'}`}
          </ThemedText>
        }
        ListFooterComponent={FOOTER_OUTSIDE ? undefined : loadMoreControl}
        ListEmptyComponent={
          loading ? (
            <Loading rows={6} />
          ) : (
            <ThemedText themeColor="textSecondary" style={styles.empty}>
              Nenhum jogador disponível com esse filtro.
            </ThemedText>
          )
        }
        renderItem={({ item }) => {
          const isSelected = item.id === selectedId;
          const blocked = isPosition(item.position) && !allowed.includes(item.position);
          const status = STATUS_LABELS[item.status];
          const favorite = favoriteIds.has(item.id);
          return (
            // Linha e estrela são botões irmãos: botão dentro de botão quebra na web.
            <View
              style={[
                styles.row,
                { borderColor: theme.border },
                isSelected && { backgroundColor: theme.backgroundSelected },
              ]}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => setSelectedId(isSelected ? null : item.id)}
                style={({ pressed }) => [styles.rowMain, pressed && styles.pressed]}>
                <ThemedView type="backgroundElement" style={styles.pos}>
                  <ThemedText type="smallBold">{item.position}</ThemedText>
                </ThemedView>
                <ClubBadge shortName={item.clubShortName} size={28} />
                <View style={styles.flex}>
                  <ThemedText style={blocked && { color: theme.textSecondary }}>
                    {item.name}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {item.clubShortName ?? 'Sem clube'} ·{' '}
                    {isPosition(item.position) ? POSITION_LABELS[item.position] : item.position} ·{' '}
                    {item.gamesPlayed} {item.gamesPlayed === 1 ? 'jogo' : 'jogos'} ·{' '}
                    {formatPoints(item.prevSeasonPoints)} pts no ano passado
                  </ThemedText>
                </View>
                {status ? (
                  <ThemedText
                    type="small"
                    style={{ color: item.status === 'doubtful' ? theme.accent : theme.danger }}>
                    {status}
                  </ThemedText>
                ) : null}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  favorite
                    ? `Tirar ${item.name} dos favoritos`
                    : `Adicionar ${item.name} aos favoritos`
                }
                hitSlop={8}
                onPress={() => onToggleFavorite(item)}
                style={({ pressed }) => [styles.star, pressed && styles.pressed]}>
                <Icon
                  name={favorite ? 'star' : 'starOutline'}
                  size={22}
                  color={favorite ? theme.primary : theme.textSecondary}
                />
              </Pressable>
            </View>
          );
        }}
      />

      {FOOTER_OUTSIDE && hasMore ? (
        <View style={styles.moreBar}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
            Mostrando {players.length} de {total}
          </ThemedText>
          {loadingMore ? (
            <LoadingMore />
          ) : (
            <Button title="Carregar mais" variant="secondary" size="small" onPress={loadMore} />
          )}
        </View>
      ) : null}

      {selected ? (
        <ThemedView type="backgroundElement" style={styles.confirm}>
          <ThemedText type="smallBold">
            {selected.name} · {selected.position} · {selected.clubShortName ?? 'Sem clube'}
          </ThemedText>
          {hint ? (
            <ThemedText type="small" themeColor="textSecondary">
              {hint}
            </ThemedText>
          ) : null}
          {pickError ? (
            <ThemedText type="small" style={{ color: theme.danger }}>
              {pickError}
            </ThemedText>
          ) : null}
          <View style={styles.actions}>
            {canPick ? (
              <Button
                title={`Escolher ${selected.name}`}
                loading={picking}
                disabled={!myTurn || !selectedAllowed}
                onPress={() => onPick(selected)}
              />
            ) : null}
            <Button
              title={
                favoriteIds.has(selected.id) ? 'Tirar dos favoritos' : 'Adicionar aos favoritos'
              }
              variant={canPick ? 'secondary' : 'primary'}
              onPress={() => onToggleFavorite(selected)}
            />
          </View>
        </ThemedView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, minHeight: 0, gap: Spacing.two },
  search: {
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.medium,
    borderWidth: 1,
    fontSize: 16,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  // minHeight 0: a lista encolhe e rola por dentro em vez de crescer além da tela.
  list: { flex: 1, minHeight: 0 },
  moreBar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  count: { paddingVertical: Spacing.one },
  empty: { padding: Spacing.four, textAlign: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingRight: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.small,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    paddingLeft: Spacing.two,
  },
  pos: {
    width: 44,
    paddingVertical: Spacing.one,
    borderRadius: Radius.small,
    alignItems: 'center',
  },
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  star: { paddingHorizontal: Spacing.one },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  confirm: { padding: Spacing.three, borderRadius: Radius.medium, gap: Spacing.two },
});
