import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { api } from '@/api/client';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { EmptyState } from '@/components/empty-state';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { Market, type MarketTab } from '@/features/roster/market';
import { useTheme } from '@/hooks/use-theme';

import { LeagueSetup } from './league-setup';
import { LineupEditor } from './lineup-editor';
import { Matchups } from './matchups';
import { LeagueTable } from './league-table';
import { ChampionCard } from './playoffs';
import { RoundScores } from './round-scores';
import { useApi } from './use-api';
import { LeagueLiveProvider, useLeagueLive } from './use-league-events';

export type HubTab = 'escalacao' | 'mercado' | 'pontuacao' | 'confrontos' | 'classificacao';
const TAB_LABELS: Record<HubTab, string> = {
  escalacao: 'Escalação',
  mercado: 'Mercado',
  pontuacao: 'Pontos',
  confrontos: 'Confrontos',
  classificacao: 'Tabela',
};
export const HUB_TABS = Object.keys(TAB_LABELS) as HubTab[];

/**
 * Página da liga: tudo que é do seu time nesta liga (escalação, mercado com
 * livres, trocas e histórico), pontuação da rodada, confrontos e classificação.
 */
export function LeagueHub({
  leagueId,
  initialTab,
  initialMarketTab,
}: {
  leagueId: string;
  initialTab?: HubTab;
  /** Sub-aba do mercado (a notificação de troca abre em Trocas). */
  initialMarketTab?: MarketTab;
}) {
  return (
    <LeagueLiveProvider leagueId={leagueId}>
      <Hub
        leagueId={leagueId}
        initialTab={initialTab ?? 'escalacao'}
        initialMarketTab={initialMarketTab}
      />
    </LeagueLiveProvider>
  );
}

function Hub({
  leagueId,
  initialTab,
  initialMarketTab,
}: {
  leagueId: string;
  initialTab: HubTab;
  initialMarketTab?: MarketTab;
}) {
  const theme = useTheme();
  const { roundTick, tick } = useLeagueLive();
  const [tab, setTab] = useState<HubTab>(initialTab);
  const league = useApi(() => api.leaguesGet(leagueId), leagueId, roundTick);
  const schedule = useApi(() => api.competitionSchedule(leagueId), leagueId, tick);

  if (league.error?.status === 404) {
    return (
      <View style={[styles.fill, styles.center, { backgroundColor: theme.background }]}>
        <View style={styles.padded}>
          <EmptyState
            title="Liga não encontrada"
            description="Ela foi excluída pelo comissário ou você não faz mais parte dela."
          />
          <Button title="Voltar para Ligas" onPress={() => router.dismissTo('/')} />
        </View>
      </View>
    );
  }

  if (!league.data) {
    return (
      <View style={[styles.fill, styles.center, { backgroundColor: theme.background }]}>
        {league.error ? (
          <View style={styles.padded}>
            <EmptyState title="Não deu para abrir a liga" description={league.error.message} />
            <Button title="Tentar de novo" onPress={() => void league.refresh()} />
          </View>
        ) : (
          <ActivityIndicator />
        )}
      </View>
    );
  }

  const myTeam = league.data.teams.find((t) => t.isMine) ?? null;
  const matchups = schedule.data ?? [];
  const beforeDraft = league.data.status === 'setup' || league.data.status === 'drafting';
  const champion = league.data.teams.find((t) => t.id === league.data?.championTeamId) ?? null;

  let body: ReactNode;
  if (beforeDraft) {
    body = <LeagueSetup league={league.data} onChanged={() => void league.refresh()} />;
  } else if (tab === 'escalacao') {
    body = myTeam ? (
      <LineupEditor teamId={myTeam.id} />
    ) : (
      <EmptyState title="Escalação" description="Você não tem time nesta liga." />
    );
  } else if (tab === 'mercado') {
    body = <Market leagueId={leagueId} teamId={myTeam?.id ?? null} initialTab={initialMarketTab} />;
  } else if (tab === 'pontuacao') {
    body = (
      <RoundScores
        leagueId={leagueId}
        schedule={matchups}
        teams={league.data.teams}
        myTeamId={myTeam?.id ?? null}
      />
    );
  } else if (tab === 'confrontos') {
    body = <Matchups leagueId={leagueId} schedule={matchups} myTeamId={myTeam?.id ?? null} />;
  } else {
    body = (
      <LeagueTable leagueId={leagueId} myTeamId={myTeam?.id ?? null} status={league.data.status} />
    );
  }

  // Escalação aproveita a tela larga (campo e banco lado a lado); o resto fica estreito.
  const maxWidth =
    tab === 'escalacao'
      ? MaxContentWidth * 1.75
      : tab === 'mercado'
        ? MaxContentWidth * 1.4
        : MaxContentWidth;

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { maxWidth }]}
      contentInsetAdjustmentBehavior="automatic">
      <View style={styles.header}>
        <View style={styles.fill}>
          <ThemedText type="subtitle">{league.data.name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {myTeam ? myTeam.name : 'Sem time'} · temporada {league.data.seasonYear}
          </ThemedText>
        </View>
        <Button
          title="Ajustes"
          variant="secondary"
          size="small"
          onPress={() => router.push({ pathname: '/liga/[id]/ajustes', params: { id: leagueId } })}
        />
      </View>
      {champion ? <ChampionCard name={champion.name} mine={champion.isMine} /> : null}
      {beforeDraft ? null : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabs}>
          {HUB_TABS.map((t) => (
            <Chip key={t} label={TAB_LABELS[t]} selected={tab === t} onPress={() => setTab(t)} />
          ))}
        </ScrollView>
      )}
      {body}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  padded: { padding: Spacing.three, gap: Spacing.three, width: '100%', maxWidth: MaxContentWidth },
  content: {
    width: '100%',
    alignSelf: 'center',
    padding: Spacing.three,
    gap: Spacing.three,
    paddingBottom: Spacing.six,
  },
  tabs: { flexDirection: 'row', gap: Spacing.one, flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
