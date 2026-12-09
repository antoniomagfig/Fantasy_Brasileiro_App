import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { api, toApiError } from '@/api/client';
import type { PlayerDto } from '@/api/generated';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { POSITION_LABELS, POSITIONS, isPosition, type Position } from '../rules';

const PAGE = 100;

const STATUS_LABELS: Record<string, string> = {
  doubtful: 'Dúvida',
  injured: 'Contundido',
  suspended: 'Suspenso',
  left: 'Saiu do clube',
};

type PlayerListProps = {
  /** Jogadores já escolhidos por qualquer time. */
  takenIds: ReadonlySet<string>;
  /** Posições que o meu time pode escolher sem travar a formação. */
  allowed: readonly Position[];
  myTurn: boolean;
  canPick: boolean;
  picking: boolean;
  pickError: string | null;
  onPick(player: PlayerDto): void;
};

/** Jogadores disponíveis, com busca por nome, filtro por posição e botão de escolher. */
export function PlayerList({
  takenIds,
  allowed,
  myTurn,
  canPick,
  picking,
  pickError,
  onPick,
}: PlayerListProps) {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [position, setPosition] = useState<Position | null>(null);
  const [players, setPlayers] = useState<PlayerDto[]>([]);
  const [total, setTotal] = useState(0);
  /** Filtro da última resposta; diferente do atual = carregando. */
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Espera a pessoa parar de digitar.
  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const key = `${search}|${position ?? ''}`;
  const loading = loadedKey !== key;

  useEffect(() => {
    let active = true;
    api
      .sportsPlayers({
        // A API pede pelo menos 2 letras.
        q: search.length >= 2 ? search : undefined,
        position: position ?? undefined,
        limit: PAGE,
      })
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
  }, [search, position, key]);

  const available = useMemo(() => players.filter((p) => !takenIds.has(p.id)), [players, takenIds]);
  const selected = available.find((p) => p.id === selectedId) ?? null;
  const selectedAllowed = selected
    ? isPosition(selected.position) && allowed.includes(selected.position)
    : false;

  let hint: string | null = null;
  if (selected && !canPick) hint = 'O draft não está aberto.';
  else if (selected && !myTurn) hint = 'Espere a sua vez para escolher.';
  else if (selected && !selectedAllowed)
    hint = 'Essa posição deixaria seu elenco sem formação possível.';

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
      </View>

      {error ? <ThemedText style={{ color: theme.danger }}>{error}</ThemedText> : null}

      <FlatList
        style={styles.list}
        data={available}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <ThemedText type="small" themeColor="textSecondary" style={styles.count}>
            {loading
              ? 'Carregando…'
              : `${available.length} disponíveis${total > PAGE ? ` (dos primeiros ${PAGE} de ${total}; refine a busca)` : ''}`}
          </ThemedText>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={styles.empty} />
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
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              onPress={() => setSelectedId(isSelected ? null : item.id)}
              style={({ pressed }) => [
                styles.row,
                { borderColor: theme.border },
                isSelected && { backgroundColor: theme.backgroundSelected },
                pressed && styles.pressed,
              ]}>
              <ThemedView type="backgroundElement" style={styles.pos}>
                <ThemedText type="smallBold">{item.position}</ThemedText>
              </ThemedView>
              <View style={styles.flex}>
                <ThemedText style={blocked && { color: theme.textSecondary }}>
                  {item.name}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {item.clubShortName ?? 'Sem clube'} ·{' '}
                  {isPosition(item.position) ? POSITION_LABELS[item.position] : item.position} ·{' '}
                  {item.gamesPlayed} jogos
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
          );
        }}
      />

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
          <Button
            title={`Escolher ${selected.name}`}
            loading={picking}
            disabled={!canPick || !myTurn || !selectedAllowed}
            onPress={() => onPick(selected)}
          />
        </ThemedView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: Spacing.two },
  search: {
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.medium,
    borderWidth: 1,
    fontSize: 16,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  list: { flex: 1 },
  count: { paddingVertical: Spacing.one },
  empty: { padding: Spacing.four, textAlign: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.small,
  },
  pos: {
    width: 44,
    paddingVertical: Spacing.one,
    borderRadius: Radius.small,
    alignItems: 'center',
  },
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  confirm: { padding: Spacing.three, borderRadius: Radius.medium, gap: Spacing.two },
});
