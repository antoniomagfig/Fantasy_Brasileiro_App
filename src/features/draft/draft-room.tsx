import { useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { api, toApiError } from '@/api/client';
import type { DraftStateDto, PlayerDto } from '@/api/generated';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { EmptyState } from '@/components/empty-state';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ClockHeader } from './components/clock-header';
import { OrderBoard } from './components/order-board';
import { PickFeed } from './components/pick-feed';
import { PlayerList } from './components/player-list';
import { Roster } from './components/roster';
import { allowedPositions, countPositions } from './rules';
import { useDraftRoom } from './use-draft-room';

type Tab = 'players' | 'roster' | 'feed' | 'order';
const TAB_LABELS: Record<Tab, string> = {
  players: 'Jogadores',
  roster: 'Elencos',
  feed: 'Escolhas',
  order: 'Ordem',
};

/** Largura a partir da qual a sala mostra a lista e o resto lado a lado. */
const WIDE = 900;

/** Sala do draft ao vivo de uma liga. */
export function DraftRoom({ leagueId }: { leagueId: string }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE;
  const room = useDraftRoom(leagueId);
  const { league, draft, applyPick, applyState, refresh } = room;

  const [tab, setTab] = useState<Tab>('players');
  const [sideTab, setSideTab] = useState<Exclude<Tab, 'players'>>('roster');
  const [rosterTeamId, setRosterTeamId] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [pickError, setPickError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const myTeamId = league?.teams.find((t) => t.isMine)?.id ?? null;
  const picks = draft?.picks;
  const takenIds = useMemo(() => new Set((picks ?? []).map((p) => p.playerId)), [picks]);
  const myPicks = useMemo(
    () => (picks ?? []).filter((p) => p.teamId === myTeamId),
    [picks, myTeamId],
  );
  const rosterSize = draft?.rosterSize ?? 18;
  const allowed = useMemo(
    () =>
      allowedPositions(countPositions(myPicks.map((p) => p.position)), myPicks.length, rosterSize),
    [myPicks, rosterSize],
  );

  if (room.loading && !draft) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!draft || !league) {
    return (
      <View style={[styles.fill, styles.padded, { backgroundColor: theme.background }]}>
        <EmptyState
          title="Não deu para abrir o draft"
          description={room.error?.message ?? 'Tente de novo.'}
        />
        <Button title="Tentar de novo" onPress={() => void refresh()} />
      </View>
    );
  }

  const canPick = draft.status === 'live';
  const myTurn = Boolean(myTeamId && draft.currentPick?.teamId === myTeamId);

  async function pick(player: PlayerDto) {
    const current = draft?.currentPick;
    if (!current) return;
    setPicking(true);
    setPickError(null);
    try {
      applyPick(await api.draftPick(leagueId, { pickNo: current.pickNo, playerId: player.id }));
    } catch (err) {
      setPickError(toApiError(err).message);
    } finally {
      setPicking(false);
      void refresh();
    }
  }

  async function run(action: () => Promise<DraftStateDto | unknown>) {
    setBusy(true);
    setActionError(null);
    try {
      const result = await action();
      if (result && typeof result === 'object' && 'picks' in result) {
        applyState(result as DraftStateDto);
      }
    } catch (err) {
      setActionError(toApiError(err).message);
    } finally {
      setBusy(false);
      void refresh();
    }
  }

  const header = (
    <>
      <ClockHeader
        draft={draft}
        teams={league.teams}
        myTeamId={myTeamId}
        clockOffsetMs={room.clockOffsetMs}
        realtime={room.realtime}
        isCommissioner={league.isCommissioner}
        busy={busy}
        onStart={() => void run(() => api.draftStart(leagueId))}
        onPause={() => void run(() => api.draftPause(leagueId))}
        onResume={() => void run(() => api.draftResume(leagueId))}
        onToggleAuto={(enabled) =>
          myTeamId && void run(() => api.draftSetAutoDraft(myTeamId, { enabled }))
        }
      />
      {actionError ? <ThemedText style={{ color: theme.danger }}>{actionError}</ThemedText> : null}
      {room.error ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {room.error.message}
        </ThemedText>
      ) : null}
    </>
  );

  const players = (
    <PlayerList
      takenIds={takenIds}
      allowed={allowed}
      myTurn={myTurn}
      canPick={canPick}
      picking={picking}
      pickError={pickError}
      onPick={(p) => void pick(p)}
    />
  );

  const shownTeamId = rosterTeamId ?? myTeamId ?? draft.order[0]?.teamId ?? null;
  const shownTeam =
    draft.order.find((o) => o.teamId === shownTeamId) ??
    league.teams.find((t) => t.id === shownTeamId);
  const shownName = shownTeam
    ? 'teamName' in shownTeam
      ? shownTeam.teamName
      : shownTeam.name
    : '';
  const rosterTeams = draft.order.length
    ? draft.order.map((o) => ({ id: o.teamId, name: o.teamName }))
    : league.teams.map((t) => ({ id: t.id, name: t.name }));

  const panels: Record<Exclude<Tab, 'players'>, ReactNode> = {
    roster: (
      <View style={styles.gap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.chips}>
            {rosterTeams.map((t) => (
              <Chip
                key={t.id}
                label={t.id === myTeamId ? `${t.name} (você)` : t.name}
                selected={t.id === shownTeamId}
                onPress={() => setRosterTeamId(t.id)}
              />
            ))}
          </View>
        </ScrollView>
        <Roster
          title={shownName}
          picks={draft.picks.filter((p) => p.teamId === shownTeamId)}
          rosterSize={rosterSize}
          teamCount={draft.order.length || 1}
          allowed={shownTeamId === myTeamId ? allowed : undefined}
        />
      </View>
    ),
    feed: <PickFeed picks={draft.picks} order={draft.order} myTeamId={myTeamId} />,
    order: <OrderBoard draft={draft} myTeamId={myTeamId} />,
  };

  const tabBar = (tabs: Tab[], value: Tab, onChange: (t: Tab) => void) => (
    <View style={styles.tabs}>
      {tabs.map((t) => (
        <Chip
          key={t}
          grow
          label={TAB_LABELS[t]}
          selected={value === t}
          onPress={() => onChange(t)}
        />
      ))}
    </View>
  );

  if (wide) {
    return (
      <ThemedView style={styles.fill}>
        <View style={[styles.fill, styles.padded, styles.wideFrame]}>
          {header}
          <View style={[styles.fill, styles.columns]}>
            <View style={[styles.fill, styles.column]}>{players}</View>
            <View style={[styles.fill, styles.column]}>
              {tabBar(['roster', 'feed', 'order'], sideTab, (t) =>
                setSideTab(t as Exclude<Tab, 'players'>),
              )}
              <ScrollView style={styles.fill} contentContainerStyle={styles.scrollPad}>
                {panels[sideTab]}
              </ScrollView>
            </View>
          </View>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={[styles.fill, styles.padded]}>
      {header}
      {tabBar(['players', 'roster', 'feed', 'order'], tab, setTab)}
      {tab === 'players' ? (
        <View style={styles.fill}>{players}</View>
      ) : (
        <ScrollView style={styles.fill} contentContainerStyle={styles.scrollPad}>
          {panels[tab]}
        </ScrollView>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  padded: { padding: Spacing.three, gap: Spacing.three },
  wideFrame: { width: '100%', maxWidth: MaxContentWidth * 2, alignSelf: 'center' },
  columns: { flexDirection: 'row', gap: Spacing.four },
  column: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  tabs: { flexDirection: 'row', gap: Spacing.one },
  gap: { gap: Spacing.three },
  scrollPad: { paddingBottom: Spacing.five },
});
