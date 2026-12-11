import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { api } from '@/api/client';
import type { PlayerDetailDto, PlayerRoundDto } from '@/api/generated';
import { Button } from '@/components/button';
import { ClubBadge } from '@/components/club-badge';
import { EmptyState } from '@/components/empty-state';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { LoadingScreen } from '@/components/loading';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { formatPoints, StatusTag } from '@/features/league/components/player-badge';
import { formatKickoff } from '@/features/league/format';
import { useApi } from '@/features/league/use-api';
import { useTheme } from '@/hooks/use-theme';

const POSITION_NAMES: Record<string, string> = {
  GOL: 'Goleiro',
  ZAG: 'Zagueiro',
  LAT: 'Lateral',
  MEI: 'Meia',
  ATA: 'Atacante',
};

/** "FLA 2 x 1 PAL" do ponto de vista do jogador: "x PAL (casa)" e placar. */
export function matchLabel(r: PlayerRoundDto): string {
  const where = r.home ? 'em casa' : 'fora';
  const opponent = r.opponentShortName ?? '?';
  if (r.homeScore === null || r.awayScore === null) return `x ${opponent} (${where})`;
  const mine = r.home ? r.homeScore : r.awayScore;
  const theirs = r.home ? r.awayScore : r.homeScore;
  return `${mine} x ${theirs} ${opponent} (${where})`;
}

/**
 * Ficha do jogador: total, média e jogo a jogo com os scouts. Com a liga, os
 * pontos seguem a pontuação dela e aparece quem tem o jogador.
 */
export function PlayerDetail({ playerId, leagueId }: { playerId: string; leagueId?: string }) {
  const theme = useTheme();
  const result = useApi(
    () => api.sportsPlayer(playerId, leagueId ? { league: leagueId } : undefined),
    `${playerId}:${leagueId ?? ''}`,
  );

  if (!result.data) {
    return (
      <View style={[styles.fill, styles.center, { backgroundColor: theme.background }]}>
        {result.error ? (
          <View style={styles.padded}>
            <EmptyState title="Não deu para abrir o jogador" description={result.error.message} />
            <Button title="Tentar de novo" onPress={() => void result.refresh()} />
          </View>
        ) : (
          <LoadingScreen />
        )}
      </View>
    );
  }

  const data = result.data;
  const { player } = data;
  const past = data.rounds.filter((r) => r.matchStatus !== 'scheduled' || r.points !== null);
  const upcoming = data.rounds
    .filter((r) => r.matchStatus === 'scheduled' && r.points === null)
    .reverse()
    .slice(0, 3);

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      <View style={styles.header}>
        <ClubBadge url={player.clubBadgeUrl} shortName={player.clubShortName} size={48} />
        <View style={styles.flex}>
          <ThemedText type="subtitle">{player.name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {POSITION_NAMES[player.position] ?? player.position} ·{' '}
            {player.clubShortName ?? 'sem clube'}
            {player.fullName && player.fullName !== player.name ? ` · ${player.fullName}` : ''}
          </ThemedText>
          <StatusTag status={player.status as Parameters<typeof StatusTag>[0]['status']} />
        </View>
      </View>

      {leagueId ? <OwnerCard data={data} leagueId={leagueId} /> : null}

      <View style={styles.tiles}>
        <Tile label="Pontos" value={formatPoints(data.totalPoints)} />
        <Tile label="Média" value={formatPoints(data.average)} />
        <Tile label="Jogos" value={String(data.roundsPlayed)} />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {leagueId ? 'Pontos pela pontuação desta liga' : 'Pontos pela pontuação padrão'}, na
        temporada atual. Média por jogo em que entrou em campo. Temporada anterior:{' '}
        {formatPoints(player.prevSeasonPoints)} pts.
      </ThemedText>

      {upcoming.length > 0 ? (
        <View style={styles.section}>
          <ThemedText type="smallBold">Próximos jogos</ThemedText>
          {upcoming.map((r) => (
            <ThemedView key={r.matchId} type="backgroundElement" style={styles.upcoming}>
              <ThemedText type="small" style={styles.roundNo}>
                {r.round}ª
              </ThemedText>
              <ClubBadge url={r.opponentBadgeUrl} shortName={r.opponentShortName} size={20} />
              <ThemedText type="small" style={styles.flex}>
                {matchLabel(r)}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {r.kickoffAt ? formatKickoff(r.kickoffAt) : 'a definir'}
              </ThemedText>
            </ThemedView>
          ))}
        </View>
      ) : null}

      <View style={styles.section}>
        <ThemedText type="smallBold">Jogo a jogo</ThemedText>
        {past.length === 0 ? (
          <ThemedText themeColor="textSecondary">
            Nenhum jogo nesta temporada ainda. Os pontos aparecem quando a rodada começa.
          </ThemedText>
        ) : (
          past.map((r) => <RoundCard key={r.matchId} round={r} />)
        )}
      </View>
    </ScrollView>
  );
}

function OwnerCard({ data, leagueId }: { data: PlayerDetailDto; leagueId: string }) {
  const theme = useTheme();
  const owner = data.owner;
  let text: string;
  if (!owner) text = 'Livre nesta liga: dá para contratar na free agency.';
  else if (owner.isMine) text = 'No seu time.';
  else text = `No time ${owner.teamName}.`;

  return (
    <ThemedView
      type={owner?.isMine ? 'backgroundSelected' : 'backgroundElement'}
      style={styles.owner}>
      <ThemedText type="small" style={[styles.flex, !owner && { color: theme.primary }]}>
        {text}
      </ThemedText>
      {!owner ? (
        <Button
          title="Mercado"
          variant="secondary"
          onPress={() =>
            router.push({
              pathname: '/liga/[id]',
              params: { id: leagueId, aba: 'mercado', mercado: 'livres' },
            })
          }
        />
      ) : null}
    </ThemedView>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <ThemedView type="backgroundElement" style={styles.tile}>
      <ThemedText type="title" themeColor="primary">
        {value}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </ThemedView>
  );
}

function RoundCard({ round: r }: { round: PlayerRoundDto }) {
  const theme = useTheme();
  let note: string | null = null;
  if (r.matchStatus === 'postponed') note = 'Jogo adiado: não pontua';
  else if (r.matchStatus === 'live') note = 'Ao vivo';
  else if (!r.played && r.matchStatus === 'finished') note = 'Não entrou em campo';

  return (
    <ThemedView type="backgroundElement" style={styles.round}>
      <View style={styles.roundHead}>
        <ThemedText type="smallBold" style={styles.roundNo}>
          {r.round}ª
        </ThemedText>
        <ClubBadge url={r.opponentBadgeUrl} shortName={r.opponentShortName} size={20} />
        <ThemedText type="small" style={styles.flex} numberOfLines={1}>
          {matchLabel(r)}
        </ThemedText>
        <ThemedText
          type="smallBold"
          style={{
            color:
              r.points === null ? theme.textSecondary : r.points < 0 ? theme.danger : theme.primary,
          }}>
          {formatPoints(r.points)}
        </ThemedText>
      </View>
      {note ? (
        <ThemedText
          type="small"
          style={{ color: r.matchStatus === 'live' ? theme.danger : theme.textSecondary }}>
          {note}
        </ThemedText>
      ) : null}
      {r.scouts.length > 0 ? (
        <View style={styles.scouts}>
          {r.scouts.map((s) => (
            <View
              key={s.code}
              accessibilityLabel={`${s.name}: ${s.qty}, ${formatPoints(s.points)} pontos`}
              style={[
                styles.scout,
                { borderColor: theme.border },
                s.points === 0 && styles.noCount,
              ]}>
              <ThemedText type="small">
                {s.qty > 1 ? `${s.qty} ` : ''}
                <ThemedText type="smallBold">{s.shortCode}</ThemedText>{' '}
                <ThemedText
                  type="small"
                  style={{ color: s.points < 0 ? theme.danger : theme.textSecondary }}>
                  {s.points > 0 ? '+' : ''}
                  {formatPoints(s.points)}
                </ThemedText>
              </ThemedText>
            </View>
          ))}
        </View>
      ) : null}
    </ThemedView>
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
    gap: Spacing.three,
    paddingBottom: Spacing.six,
  },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  owner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.medium,
  },
  tiles: { flexDirection: 'row', gap: Spacing.two },
  tile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Radius.medium,
  },
  section: { gap: Spacing.two },
  upcoming: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: Radius.medium,
  },
  round: { padding: Spacing.two + Spacing.one, borderRadius: Radius.medium, gap: Spacing.one },
  roundHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  roundNo: { width: 32, fontVariant: ['tabular-nums'] },
  scouts: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  // Scout que não vale para a posição do jogador.
  noCount: { opacity: 0.45 },
  scout: {
    borderWidth: 1,
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
  },
});
