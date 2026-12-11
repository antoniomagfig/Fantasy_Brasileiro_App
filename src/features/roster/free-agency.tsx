import { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { api } from '@/api/client';
import type {
  FreeAgentDto,
  FreeAgentPageDto,
  FreeAgencyFreeAgentsSort,
  RosterMoveResultDto,
} from '@/api/generated';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Loading } from '@/components/loading';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { POSITIONS, type Position } from '@/features/draft/rules';
import { formatPoints } from '@/features/league/components/player-badge';
import { formatKickoff } from '@/features/league/format';
import { useApi } from '@/features/league/use-api';
import { useLeagueLive } from '@/features/league/use-league-events';
import { useNow } from '@/features/league/use-now';
import { useTheme } from '@/hooks/use-theme';

import { ClubFilter } from './components/club-filter';
import { Notice } from './components/notice';
import { PlayerRow } from './components/player-row';
import { openPlayer } from '@/features/league/components/team-round-view';
import { rosterErrorMessage, windowClosedText } from './errors';
import { useRoster, type RosterPlayer } from './use-roster';

const PAGE = 50;

const SORTS: { value: FreeAgencyFreeAgentsSort; label: string }[] = [
  { value: 'name', label: 'Nome' },
  { value: 'prevSeasonPoints', label: 'Pontos na temporada passada' },
  { value: 'gamesPlayed', label: 'Jogos' },
];

type Filters = {
  search: string;
  position: Position | null;
  clubId: string | null;
  sort: FreeAgencyFreeAgentsSort;
};

/**
 * Free agency da liga: janela, busca com filtro por posição e clube,
 * contratar (dispensando alguém se o elenco estiver cheio) e dispensar.
 * Sem waivers: quem confirmar primeiro leva.
 */
export function FreeAgency({ leagueId, teamId }: { leagueId: string; teamId: string | null }) {
  const theme = useTheme();
  const { tick } = useLeagueLive();
  const now = useNow(30_000);
  const clubs = useApi(() => api.sportsClubs(), 'clubs');
  const roster = useRoster(teamId);

  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filters>({
    search: '',
    position: null,
    clubId: null,
    sort: 'name',
  });
  const [page, setPage] = useState<FreeAgentPageDto | null>(null);
  const [items, setItems] = useState<FreeAgentDto[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);
  const [confirmDropId, setConfirmDropId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  // Espera a pessoa parar de digitar (a API pede pelo menos 2 letras).
  useEffect(() => {
    const t = setTimeout(() => {
      const search = query.trim();
      setFilters((f) => ({ ...f, search: search.length >= 2 ? search : '' }));
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const key = JSON.stringify(filters);
  const loading = loadedKey !== key;
  // Quantos estão na tela, para a recarga por evento não encolher a lista.
  const shown = useRef(PAGE);
  useEffect(() => {
    shown.current = Math.max(PAGE, items.length);
  }, [items.length]);

  const params = (offset: number, limit: number) => ({
    q: filters.search || undefined,
    position: filters.position ?? undefined,
    clubId: filters.clubId ?? undefined,
    sort: filters.sort,
    offset,
    limit,
  });

  // Primeira página quando o filtro muda; recarrega o que está na tela a
  // cada evento da liga (alguém contratou ou dispensou).
  const lastKey = useRef<string | null>(null);
  useEffect(() => {
    let active = true;
    const sameFilter = lastKey.current === key;
    lastKey.current = key;
    const limit = sameFilter ? Math.min(200, shown.current) : PAGE;
    api
      .freeAgencyFreeAgents(leagueId, params(0, limit))
      .then((res) => {
        if (!active) return;
        setPage(res);
        setItems(res.items);
        setListError(null);
      })
      .catch((err: unknown) => active && setListError(rosterErrorMessage(err)))
      .finally(() => active && setLoadedKey(key));
    return () => {
      active = false;
    };
    // params muda a cada render; key resume os filtros.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leagueId, key, tick]);

  async function loadMore() {
    setLoadingMore(true);
    try {
      const res = await api.freeAgencyFreeAgents(leagueId, params(items.length, PAGE));
      setPage(res);
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...res.items.filter((p) => !seen.has(p.id))];
      });
    } catch (err) {
      setListError(rosterErrorMessage(err));
    } finally {
      setLoadingMore(false);
    }
  }

  const faWindow = page?.window ?? null;
  const rosterSize = page?.rosterSize ?? 18;
  const rosterCount = page?.myRosterCount ?? roster.players.length;
  const full = rosterCount >= rosterSize;
  const selected = items.find((p) => p.id === selectedId) ?? null;
  const blockedUntil =
    selected?.blockedUntil && new Date(selected.blockedUntil).getTime() > now
      ? selected.blockedUntil
      : null;
  const canMove = Boolean(teamId && faWindow?.open);

  function select(id: string) {
    setSelectedId((cur) => (cur === id ? null : id));
    setDropId(null);
    setMoveError(null);
  }

  function describe(res: RosterMoveResultDto): string {
    const parts: string[] = [];
    if (res.added) parts.push(`${res.added.name} chegou ao seu elenco.`);
    if (res.dropped) {
      const until = res.droppedBlockedUntil
        ? ` Ele só pode voltar para o seu time ${formatKickoff(res.droppedBlockedUntil)}.`
        : '';
      parts.push(`${res.dropped.name} foi dispensado.${until}`);
    }
    parts.push(`Elenco: ${res.rosterCount}/${res.rosterSize}. A escalação foi ajustada.`);
    return parts.join(' ');
  }

  async function after(res: RosterMoveResultDto) {
    setResult(describe(res));
    setSelectedId(null);
    setDropId(null);
    setConfirmDropId(null);
    setMoveError(null);
    await roster.refresh();
    try {
      const fresh = await api.freeAgencyFreeAgents(
        leagueId,
        params(0, Math.min(200, shown.current)),
      );
      setPage(fresh);
      setItems(fresh.items);
    } catch {
      // A lista se atualiza no próximo evento.
    }
  }

  async function sign() {
    if (!teamId || !selected) return;
    setBusy(true);
    setMoveError(null);
    setResult(null);
    try {
      const res = await api.freeAgencySign(teamId, {
        addPlayerId: selected.id,
        dropPlayerId: dropId ?? undefined,
      });
      await after(res);
    } catch (err) {
      setMoveError(rosterErrorMessage(err, rosterSize));
    } finally {
      setBusy(false);
    }
  }

  async function drop(player: RosterPlayer) {
    if (!teamId) return;
    setBusy(true);
    setMoveError(null);
    setResult(null);
    try {
      await after(await api.freeAgencyDrop(teamId, { playerId: player.playerId }));
    } catch (err) {
      setMoveError(rosterErrorMessage(err, rosterSize));
      setConfirmDropId(null);
    } finally {
      setBusy(false);
    }
  }

  const dropPlayer = roster.players.find((p) => p.playerId === dropId) ?? null;
  let signHint: string | null = null;
  if (!teamId) signHint = 'Você não tem time nesta liga.';
  else if (faWindow && !faWindow.open)
    signHint = windowClosedText(faWindow.reason, faWindow.opensAt, faWindow.closesAt);
  else if (blockedUntil)
    signHint = `Você dispensou ${selected?.name} há menos de 24 h. Ele só pode voltar para o seu time ${formatKickoff(blockedUntil)}.`;
  else if (full && !dropId)
    signHint = `Elenco cheio (${rosterCount}/${rosterSize}). Escolha abaixo quem sai para abrir a vaga.`;

  return (
    <View style={styles.gap}>
      {faWindow ? (
        faWindow.open ? (
          <Notice
            kind="success"
            title="Free agency aberta"
            text={`Quem confirmar primeiro leva, sem limite de contratações.${faWindow.closesAt ? ` Fecha ${formatKickoff(faWindow.closesAt)}, na trava da rodada.` : ''}`}
          />
        ) : (
          <Notice
            kind="warning"
            title="Free agency fechada"
            text={windowClosedText(faWindow.reason, faWindow.opensAt, faWindow.closesAt)}
          />
        )
      ) : null}

      {result ? <Notice kind="success" text={result} /> : null}
      {moveError && !selected ? <Notice kind="error" text={moveError} /> : null}

      <View style={styles.section}>
        <ThemedText type="subtitle">Jogadores livres</ThemedText>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar pelo nome"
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
          <Chip
            label="Todas"
            selected={filters.position === null}
            onPress={() => setFilters((f) => ({ ...f, position: null }))}
          />
          {POSITIONS.map((p) => (
            <Chip
              key={p}
              label={p}
              selected={filters.position === p}
              onPress={() => setFilters((f) => ({ ...f, position: f.position === p ? null : p }))}
            />
          ))}
        </View>
        {clubs.data ? (
          <ClubFilter
            clubs={clubs.data}
            value={filters.clubId}
            onChange={(clubId) => setFilters((f) => ({ ...f, clubId }))}
          />
        ) : null}
        <View style={styles.chips}>
          <ThemedText type="small" themeColor="textSecondary">
            Ordenar:
          </ThemedText>
          {SORTS.map((s) => (
            <Chip
              key={s.value}
              label={s.label}
              selected={filters.sort === s.value}
              onPress={() => setFilters((f) => ({ ...f, sort: s.value }))}
            />
          ))}
        </View>

        {listError ? <Notice kind="error" text={listError} /> : null}

        <ThemedText type="small" themeColor="textSecondary">
          {loading
            ? 'Carregando…'
            : `${page?.total ?? 0} ${page?.total === 1 ? 'livre' : 'livres'}${page && page.total > items.length ? ` (mostrando ${items.length})` : ''}`}
        </ThemedText>

        {loading && items.length === 0 ? <Loading rows={6} /> : null}
        {!loading && items.length === 0 && !listError ? (
          <ThemedText themeColor="textSecondary" style={styles.pad}>
            Nenhum jogador livre com esse filtro.
          </ThemedText>
        ) : null}

        <View style={loading && items.length > 0 ? styles.stale : null}>
          {items.map((p) => {
            const isSelected = p.id === selectedId;
            const blocked = p.blockedUntil && new Date(p.blockedUntil).getTime() > now;
            return (
              <View key={p.id}>
                <PlayerRow
                  player={p}
                  selected={isSelected}
                  dimmed={Boolean(blocked)}
                  detail={`${p.gamesPlayed} jogos · ${formatPoints(p.prevSeasonPoints)} pts ant.`}
                  onPress={() => select(p.id)}
                  right={
                    blocked ? (
                      <ThemedText type="small" style={{ color: theme.danger }}>
                        Bloqueado
                      </ThemedText>
                    ) : null
                  }
                />
                {isSelected ? (
                  <ThemedView type="backgroundElement" style={styles.confirm}>
                    <ThemedText type="smallBold">
                      Contratar {p.name} ({p.position} · {p.clubShortName ?? 'sem clube'})
                    </ThemedText>
                    {signHint ? (
                      <ThemedText type="small" themeColor="textSecondary">
                        {signHint}
                      </ThemedText>
                    ) : null}
                    {canMove && !blockedUntil ? (
                      <DropPicker
                        players={roster.players}
                        value={dropId}
                        required={full}
                        onChange={setDropId}
                      />
                    ) : null}
                    {moveError ? <Notice kind="error" text={moveError} /> : null}
                    <Button
                      title={
                        dropPlayer
                          ? `Contratar ${p.name} e dispensar ${dropPlayer.name}`
                          : `Contratar ${p.name}`
                      }
                      loading={busy}
                      disabled={!canMove || Boolean(blockedUntil) || (full && !dropId)}
                      onPress={() => void sign()}
                    />
                    <Button
                      title="Ver ficha do jogador"
                      variant="secondary"
                      onPress={() => openPlayer(p.id, leagueId)}
                    />
                    {dropPlayer ? (
                      <ThemedText type="small" themeColor="textSecondary">
                        {dropPlayer.name} fica 24 h sem poder voltar para o seu time.
                      </ThemedText>
                    ) : null}
                  </ThemedView>
                ) : null}
              </View>
            );
          })}
        </View>

        {page && page.total > items.length ? (
          <Button
            title="Carregar mais"
            variant="secondary"
            loading={loadingMore}
            onPress={() => void loadMore()}
          />
        ) : null}
      </View>

      {teamId ? (
        <View style={styles.section}>
          <ThemedText type="subtitle">
            Meu elenco ({rosterCount}/{rosterSize})
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Dispensado volta na hora para a free agency dos outros times e fica 24 h sem poder
            voltar para o seu. Se era titular, o reserva da posição assume.
          </ThemedText>
          {roster.loading && roster.players.length === 0 ? <Loading rows={4} /> : null}
          {roster.error && roster.players.length === 0 ? (
            <Notice kind="error" text={`Não deu para carregar o elenco: ${roster.error.message}`} />
          ) : null}
          {roster.players.map((p) => (
            <View key={p.playerId}>
              <PlayerRow
                player={p}
                detail={p.role === 'starter' ? 'Titular' : 'Reserva'}
                right={
                  confirmDropId === p.playerId ? null : (
                    <Button
                      title="Dispensar"
                      variant="secondary"
                      disabled={!canMove}
                      onPress={() => {
                        setConfirmDropId(p.playerId);
                        setMoveError(null);
                      }}
                      style={styles.smallButton}
                    />
                  )
                }
              />
              {confirmDropId === p.playerId ? (
                <ThemedView type="backgroundElement" style={styles.confirm}>
                  <ThemedText type="small">
                    Dispensar {p.name}? Ele fica 24 h sem poder voltar para o seu time.
                  </ThemedText>
                  <View style={styles.actions}>
                    <Button
                      title="Cancelar"
                      variant="secondary"
                      onPress={() => setConfirmDropId(null)}
                      style={styles.flex}
                    />
                    <Button
                      title="Dispensar"
                      loading={busy}
                      onPress={() => void drop(p)}
                      style={styles.flex}
                    />
                  </View>
                </ThemedView>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** Quem sai para abrir vaga (obrigatório com o elenco cheio). */
function DropPicker({
  players,
  value,
  required,
  onChange,
}: {
  players: RosterPlayer[];
  value: string | null;
  required: boolean;
  onChange(id: string | null): void;
}) {
  const [opened, setOpened] = useState(false);
  if (!required && !opened) {
    return (
      <Button
        title="Dispensar alguém junto (opcional)"
        variant="secondary"
        onPress={() => setOpened(true)}
      />
    );
  }
  return (
    <View style={styles.dropList}>
      <ThemedText type="smallBold">
        {required ? 'Quem sai do elenco?' : 'Quem sai do elenco? (opcional)'}
      </ThemedText>
      {players.map((p) => (
        <PlayerRow
          key={p.playerId}
          player={p}
          detail={p.role === 'starter' ? 'Titular' : 'Reserva'}
          selected={value === p.playerId}
          onPress={() => onChange(value === p.playerId ? null : p.playerId)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.four },
  section: { gap: Spacing.two },
  search: {
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.medium,
    borderWidth: 1,
    fontSize: 16,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two },
  pad: { padding: Spacing.three, textAlign: 'center' },
  stale: { opacity: 0.5 },
  confirm: {
    padding: Spacing.three,
    borderRadius: Radius.medium,
    gap: Spacing.two,
    marginVertical: Spacing.one,
  },
  dropList: { gap: Spacing.one },
  actions: { flexDirection: 'row', gap: Spacing.two },
  flex: { flex: 1 },
  smallButton: { minHeight: 36, paddingHorizontal: Spacing.three },
});
