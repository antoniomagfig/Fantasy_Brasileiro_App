import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { api, toApiError } from '@/api/client';
import type { DraftPickDto, DraftStateDto } from '@/api/generated';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { TabBar } from '@/components/tab-bar';
import { EmptyState } from '@/components/empty-state';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { LoadingScreen } from '@/components/loading';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ClockHeader } from './components/clock-header';
import { OrderBoard } from './components/order-board';
import { PickAnnouncement } from './components/pick-announcement';
import { PickFeed } from './components/pick-feed';
import { PlayerList } from './components/player-list';
import { QueuePanel } from './components/queue-panel';
import { RoundBreak } from './components/round-break';
import { WaitingRoom } from './components/waiting-room';
import { Roster } from './components/roster';
import { allowedPositions, countPositions } from './rules';
import { useDraftQueue } from './use-draft-queue';
import { useDraftRoom } from './use-draft-room';

type Tab = 'lobby' | 'players' | 'queue' | 'roster' | 'feed' | 'order';
type SideTab = Exclude<Tab, 'players'>;
const TAB_LABELS: Record<Tab, string> = {
  lobby: 'Sala',
  players: 'Jogadores',
  queue: 'Favoritos',
  roster: 'Elencos',
  feed: 'Escolhas',
  order: 'Ordem',
};

/** Quanto tempo o cartão de "fulano escolheu" fica na tela (o servidor segura a vez por 3 s). */
const ANNOUNCE_MS = 3_200;

/** Largura a partir da qual a sala mostra a lista e o resto lado a lado. */
const WIDE = 900;

/** Sala do draft ao vivo de uma liga. */
export function DraftRoom({ leagueId }: { leagueId: string }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE;
  const room = useDraftRoom(leagueId);
  const { league, draft, applyPick, applyState, refresh } = room;

  const [tab, setTab] = useState<Tab | null>(null);
  const [sideTab, setSideTab] = useState<SideTab | null>(null);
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
  const queue = useDraftQueue(myTeamId, picks?.length ?? 0);
  const rosterSize = draft?.rosterSize ?? 18;
  const myCounts = useMemo(() => countPositions(myPicks.map((p) => p.position)), [myPicks]);
  const allowed = useMemo(
    () => allowedPositions(myCounts, myPicks.length, rosterSize),
    [myCounts, myPicks.length, rosterSize],
  );

  // Anuncia cada escolha nova (não as que já estavam feitas ao abrir a sala).
  const [announced, setAnnounced] = useState<DraftPickDto | null>(null);
  const seenPicks = useRef<number | null>(null);
  const announceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!picks) return;
    const before = seenPicks.current;
    seenPicks.current = picks.length;
    if (before === null || picks.length <= before) return;
    setAnnounced(picks[picks.length - 1] ?? null);
    if (announceTimer.current) clearTimeout(announceTimer.current);
    announceTimer.current = setTimeout(() => setAnnounced(null), ANNOUNCE_MS);
  }, [picks]);
  useEffect(
    () => () => {
      if (announceTimer.current) clearTimeout(announceTimer.current);
    },
    [],
  );

  if (room.loading && !draft) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <LoadingScreen />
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
  const started = draft.status !== 'not_scheduled' && draft.status !== 'scheduled';
  const myTurn = Boolean(myTeamId && draft.currentPick?.teamId === myTeamId);

  async function pick(playerId: string) {
    const current = draft?.currentPick;
    if (!current) return;
    setPicking(true);
    setPickError(null);
    try {
      applyPick(await api.draftPick(leagueId, { pickNo: current.pickNo, playerId }));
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
        myTeamId={myTeamId}
        clockOffsetMs={room.clockOffsetMs}
        realtime={room.realtime}
        isCommissioner={league.isCommissioner}
        busy={busy}
        onPause={() => void run(() => api.draftPause(leagueId))}
        onResume={() => void run(() => api.draftResume(leagueId))}
        onToggleAuto={(enabled) =>
          myTeamId && void run(() => api.draftSetAutoDraft(myTeamId, { enabled }))
        }
      />
      {draft.status === 'paused' && draft.pauseReason === 'round_break' ? (
        <RoundBreak
          draft={draft}
          myTeamId={myTeamId}
          isCommissioner={league.isCommissioner}
          busy={busy}
          onReady={(ready) => myTeamId && void run(() => api.draftSetReady(myTeamId, { ready }))}
          onStartRound={() => void run(() => api.draftResume(leagueId))}
          onDisableBreaks={() =>
            void run(async () => {
              await api.leaguesUpdate(leagueId, { draftRoundBreak: false });
              return api.draftResume(leagueId);
            })
          }
        />
      ) : null}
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
      leagueId={leagueId}
      takenIds={takenIds}
      allowed={allowed}
      myTurn={myTurn}
      canPick={canPick}
      picking={picking}
      pickError={pickError}
      onPick={(p) => void pick(p.id)}
      favoriteIds={queue.ids}
      onToggleFavorite={queue.toggle}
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

  const panels: Record<SideTab, ReactNode> = {
    lobby: (
      <WaitingRoom
        draft={draft}
        myTeamId={myTeamId}
        isCommissioner={league.isCommissioner}
        onlineTeamIds={room.onlineTeamIds}
        busy={busy}
        onReady={(ready) => myTeamId && void run(() => api.draftSetReady(myTeamId, { ready }))}
        onSimulate={(enabled) =>
          myTeamId && void run(() => api.draftSetAutoDraft(myTeamId, { enabled }))
        }
        onStart={() => void run(() => api.draftStart(leagueId))}
      />
    ),
    queue: (
      <QueuePanel
        queue={queue}
        started={started}
        canPickNow={canPick && myTurn}
        picking={picking}
        pickError={pickError}
        allowed={allowed}
        teamCounts={myCounts}
        onPick={(id) => void pick(id)}
      />
    ),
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
    order: (
      <OrderBoard
        draft={draft}
        myTeamId={myTeamId}
        drawing={busy}
        onDrawOrder={
          league.isCommissioner && !started && draft.order.length === 0
            ? () => void run(() => api.draftDrawOrder(leagueId))
            : undefined
        }
      />
    ),
  };

  const tabBar = (tabs: Tab[], value: Tab, onChange: (t: Tab) => void) => (
    <TabBar tabs={tabs} labels={TAB_LABELS} value={value} onChange={onChange} bleed={!wide} />
  );

  // Antes do draft: sala de espera, jogadores, favoritos e ordem. Durante: o resto.
  const sideTabs: SideTab[] = started
    ? ['queue', 'roster', 'feed', 'order']
    : ['lobby', 'queue', 'order'];
  const shownSide = sideTab && sideTabs.includes(sideTab) ? sideTab : sideTabs[0];
  const mainTabs: Tab[] = started
    ? ['players', 'queue', 'roster', 'feed', 'order']
    : ['lobby', 'players', 'queue', 'order'];
  const shownTab = tab && mainTabs.includes(tab) ? tab : mainTabs[0];

  const announcedTeam = announced
    ? draft.order.find((o) => o.teamId === announced.teamId)
    : undefined;
  // No draft simulado as escolhas saem a cada 1 ou 2 s: sem cartão, só o feed.
  const simulatedLive = draft.simulated && draft.status === 'live';
  const announcement = (
    <PickAnnouncement
      pick={simulatedLive ? null : announced}
      teamName={announcedTeam?.teamName ?? null}
      isMine={Boolean(announced && announced.teamId === myTeamId)}
      teamCount={draft.order.length || 1}
    />
  );

  if (wide) {
    return (
      <ThemedView style={styles.fill}>
        {announcement}
        <View style={[styles.fill, styles.padded, styles.wideFrame]}>
          {header}
          <View style={[styles.fill, styles.columns]}>
            <View style={[styles.fill, styles.column]}>{players}</View>
            <View style={[styles.fill, styles.column]}>
              {tabBar(sideTabs, shownSide, (t) => setSideTab(t as SideTab))}
              <ScrollView style={styles.fill} contentContainerStyle={styles.scrollPad}>
                {panels[shownSide]}
              </ScrollView>
            </View>
          </View>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={[styles.fill, styles.padded]}>
      {announcement}
      {header}
      {tabBar(mainTabs, shownTab, setTab)}
      {shownTab === 'players' ? (
        <View style={styles.fill}>{players}</View>
      ) : (
        <ScrollView style={styles.fill} contentContainerStyle={styles.scrollPad}>
          {panels[shownTab]}
        </ScrollView>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minHeight: 0 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  padded: { padding: Spacing.three, gap: Spacing.three },
  wideFrame: { width: '100%', maxWidth: MaxContentWidth * 2, alignSelf: 'center' },
  columns: { flexDirection: 'row', gap: Spacing.four },
  column: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  gap: { gap: Spacing.three },
  scrollPad: { paddingBottom: Spacing.five },
});
