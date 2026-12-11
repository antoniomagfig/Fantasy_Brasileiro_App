import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import type { MatchupDto, MatchupSideDto, PlayoffsDto } from '@/api/generated';
import { EmptyState } from '@/components/empty-state';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Loading } from '@/components/loading';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { formatPoints } from './components/player-badge';
import { MATCHUP_STATUS_TEXT, STAGE_TEXT } from './rounds';
import type { ApiData } from './use-api';

type Stage = PlayoffsDto['stages'][number]['stage'];

/** Pares de seeds da primeira fase, na ordem da chave (igual ao backend). */
const FIRST_STAGE_SEEDS: Record<PlayoffsDto['format'], [number, number][]> = {
  semi: [
    [1, 4],
    [2, 3],
  ],
  quarters: [
    [1, 8],
    [4, 5],
    [3, 6],
    [2, 7],
  ],
};

const SHORT_STAGE: Record<Stage, string> = { quarter: 'quartas', semi: 'semi', final: 'final' };

/** Quem ainda não está definido numa vaga da chave. */
export function placeholderSides(
  format: PlayoffsDto['format'],
  stages: readonly Stage[],
  stageIndex: number,
  slot: number,
): [string, string] {
  if (stageIndex === 0) {
    const [a, b] = FIRST_STAGE_SEEDS[format][slot - 1] ?? [0, 0];
    return [`${a}º colocado`, `${b}º colocado`];
  }
  const prev = SHORT_STAGE[stages[stageIndex - 1]];
  return [`Vencedor ${prev} ${2 * slot - 1}`, `Vencedor ${prev} ${2 * slot}`];
}

/** Quantos confrontos cada fase tem. */
function slotsOf(stage: Stage): number {
  return stage === 'quarter' ? 4 : stage === 'semi' ? 2 : 1;
}

/**
 * Chave do mata-mata: cada fase com seus confrontos (ou as vagas ainda a
 * definir) e o campeão no fim. Toque num confronto para ver jogador por jogador.
 */
export function Playoffs({
  leagueId,
  result,
  myTeamId,
}: {
  leagueId: string;
  result: ApiData<PlayoffsDto>;
  myTeamId: string | null;
}) {
  if (!result.data) {
    if (result.error) return <EmptyState title="Mata-mata" description={result.error.message} />;
    return <Loading variant="card" />;
  }

  const data = result.data;
  const stageNames = data.stages.map((s) => s.stage);
  const started = data.stages.some((s) => s.matchups.length > 0);
  const champion = championName(data);

  return (
    <View style={styles.gap}>
      {champion ? <ChampionCard name={champion} mine={data.championTeamId === myTeamId} /> : null}
      {!started ? (
        <ThemedText type="small" themeColor="textSecondary">
          {data.leagueStatus === 'setup' || data.leagueStatus === 'drafting'
            ? 'A chave sai quando a fase de liga terminar.'
            : `Os ${data.teams} primeiros da classificação vão ao mata-mata. A chave sai quando a última rodada da fase de liga fechar.`}
        </ThemedText>
      ) : null}
      {data.stages.map((stage, index) => (
        <View key={stage.stage} style={styles.stage}>
          <View style={styles.stageHeader}>
            <ThemedText type="subtitle">{STAGE_TEXT[stage.stage]}</ThemedText>
            {stage.round ? (
              <ThemedText type="small" themeColor="textSecondary">
                rodada {stage.round}
              </ThemedText>
            ) : null}
          </View>
          {Array.from({ length: slotsOf(stage.stage) }, (_, i) => i + 1).map((slot) => {
            const matchup = stage.matchups.find((m) => (m.bracketSlot ?? 0) === slot);
            return matchup ? (
              <BracketMatch
                key={slot}
                matchup={matchup}
                myTeamId={myTeamId}
                onPress={() =>
                  router.push({
                    pathname: '/liga/[id]/confronto/[matchupId]',
                    params: { id: leagueId, matchupId: matchup.id },
                  })
                }
              />
            ) : (
              <PendingMatch
                key={slot}
                sides={placeholderSides(data.format, stageNames, index, slot)}
              />
            );
          })}
        </View>
      ))}
      <ThemedText type="small" themeColor="textSecondary">
        Cada confronto dura uma rodada. Empate em pontos: avança quem fez a melhor campanha na fase
        de liga (o número ao lado do nome).
      </ThemedText>
    </View>
  );
}

/** Nome do campeão, achado na final. */
export function championName(data: PlayoffsDto): string | null {
  if (!data.championTeamId) return null;
  for (const stage of data.stages) {
    for (const m of stage.matchups) {
      for (const side of [m.home, m.away]) {
        if (side?.teamId === data.championTeamId) return side.teamName;
      }
    }
  }
  return null;
}

export function ChampionCard({ name, mine }: { name: string; mine?: boolean }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.champion,
        { backgroundColor: theme.backgroundElement, borderColor: theme.primary },
      ]}>
      <Icon name="trophy" size={40} color={theme.primary} />
      <View style={styles.flex}>
        <ThemedText type="small" themeColor="textSecondary">
          {mine ? 'Você é o campeão' : 'Campeão da liga'}
        </ThemedText>
        <ThemedText type="title" themeColor="primary" numberOfLines={2}>
          {name}
        </ThemedText>
      </View>
    </View>
  );
}

function BracketMatch({
  matchup,
  myTeamId,
  onPress,
}: {
  matchup: MatchupDto;
  myTeamId: string | null;
  onPress(): void;
}) {
  const theme = useTheme();
  const mine = matchup.home.teamId === myTeamId || matchup.away?.teamId === myTeamId;
  const statusColor = matchup.status === 'live' ? theme.danger : theme.textSecondary;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.match,
        {
          backgroundColor: theme.backgroundElement,
          borderColor: theme.border,
          borderLeftColor: mine ? theme.primary : theme.border,
        },
        pressed && styles.pressed,
      ]}>
      <Side matchup={matchup} side={matchup.home} myTeamId={myTeamId} />
      {matchup.away ? <Side matchup={matchup} side={matchup.away} myTeamId={myTeamId} /> : null}
      <ThemedText type="small" style={{ color: statusColor }}>
        {MATCHUP_STATUS_TEXT[matchup.status]}
      </ThemedText>
    </Pressable>
  );
}

function Side({
  matchup,
  side,
  myTeamId,
}: {
  matchup: MatchupDto;
  side: MatchupSideDto;
  myTeamId: string | null;
}) {
  const theme = useTheme();
  const decided = matchup.winnerTeamId !== null;
  const winner = matchup.winnerTeamId === side.teamId;
  const loser = decided && !winner;
  return (
    <View style={[styles.side, loser && styles.loser]}>
      <ThemedText type="label" themeColor="textSecondary" style={styles.seed}>
        {side.seed ?? ''}
      </ThemedText>
      <ThemedText type={winner ? 'smallBold' : 'small'} numberOfLines={1} style={styles.flex}>
        {side.teamName}
        {side.teamId === myTeamId ? ' (você)' : ''}
      </ThemedText>
      <ThemedText type="label" style={[styles.points, winner && { color: theme.primary }]}>
        {matchup.status === 'scheduled' ? '–' : formatPoints(side.points)}
      </ThemedText>
    </View>
  );
}

function PendingMatch({ sides }: { sides: [string, string] }) {
  const theme = useTheme();
  return (
    <ThemedView style={[styles.match, styles.pending, { borderColor: theme.border }]}>
      {sides.map((label) => (
        <View key={label} style={styles.side}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
            {label}
          </ThemedText>
        </View>
      ))}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  flex: { flex: 1 },
  stage: { gap: Spacing.two },
  stageHeader: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  match: {
    padding: Spacing.two + Spacing.one,
    borderRadius: Radius.small,
    borderWidth: 1,
    borderLeftWidth: 3,
    gap: Spacing.one,
  },
  pending: { borderStyle: 'dashed' },
  side: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  seed: { width: 18, textAlign: 'center', fontVariant: ['tabular-nums'] },
  points: { minWidth: 48, textAlign: 'right', fontSize: 18, fontVariant: ['tabular-nums'] },
  loser: { opacity: 0.5 },
  pressed: { opacity: 0.7 },
  champion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.small,
    borderWidth: 1,
    borderTopWidth: 3,
  },
});
