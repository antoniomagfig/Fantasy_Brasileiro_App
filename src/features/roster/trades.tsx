import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { api } from '@/api/client';
import type { TradeDto } from '@/api/generated';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { ThemedText } from '@/components/themed-text';
import { Loading } from '@/components/loading';
import { Spacing } from '@/constants/theme';
import { useApi } from '@/features/league/use-api';

import { Notice } from './components/notice';
import { TradeCard } from './components/trade-card';
import { rosterErrorMessage } from './errors';
import { TradeBuilder } from './trade-builder';
import { useTradeTick } from './use-team-events';

type Section = 'received' | 'sent' | 'new' | 'league';

const byPendingThenDate = (a: TradeDto, b: TradeDto) =>
  Number(b.status === 'pending') - Number(a.status === 'pending') ||
  b.createdAt.localeCompare(a.createdAt);

/**
 * Trocas da liga: propostas recebidas e enviadas (aceitar, recusar,
 * cancelar), montar uma proposta nova e as trocas aceitas da liga.
 */
export function Trades({ leagueId, teamId }: { leagueId: string; teamId: string | null }) {
  const tick = useTradeTick(teamId);
  const league = useApi(() => api.leaguesGet(leagueId), `league:${leagueId}`, tick);
  const trades = useApi(() => api.tradesList(leagueId), `trades:${leagueId}`, tick);
  // Só para saber a janela: quando a proposta vence e se há rodada em andamento.
  const faWindow = useApi(() => api.freeAgencyMarketState(), `fa-window:${leagueId}`, tick);

  const [view, setView] = useState<Section>('received');
  const [busy, setBusy] = useState<{ id: string; action: 'accept' | 'reject' | 'cancel' } | null>(
    null,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [flash, setFlash] = useState<string | null>(null);

  if (!trades.data && !trades.error) return <Loading rows={3} avatar={false} />;
  if (!trades.data) {
    return (
      <View style={styles.gap}>
        <Notice kind="error" text={`Não deu para carregar as trocas: ${trades.error?.message}`} />
        <Button title="Tentar de novo" onPress={() => void trades.refresh()} />
      </View>
    );
  }

  const all = trades.data;
  const received = all.filter((t) => t.myRole === 'receiver').sort(byPendingThenDate);
  const sent = all.filter((t) => t.myRole === 'proposer').sort(byPendingThenDate);
  const leagueTrades = all.filter((t) => t.status === 'accepted');
  const pendingReceived = received.filter((t) => t.status === 'pending').length;
  const pendingSent = sent.filter((t) => t.status === 'pending').length;

  const status = league.data?.status;
  const tradesOpen = status === 'regular';
  const myTeam = league.data?.teams.find((t) => t.id === teamId) ?? null;
  const expiresAt = faWindow.data?.closesAt ?? null;
  const acceptBlocked =
    faWindow.data?.reason === 'ROUND_IN_PROGRESS'
      ? 'A rodada está em andamento: dá para aceitar depois que ela fechar.'
      : faWindow.data?.reason === 'ADMIN_CLOSED'
        ? 'O mercado está fechado: dá para aceitar quando ele reabrir.'
        : !tradesOpen && status
          ? 'Trocas só valem na fase de liga.'
          : null;

  async function act(trade: TradeDto, action: 'accept' | 'reject' | 'cancel') {
    setBusy({ id: trade.id, action });
    setErrors((e) => ({ ...e, [trade.id]: '' }));
    setFlash(null);
    try {
      const fn = {
        accept: api.tradesAccept,
        reject: api.tradesReject,
        cancel: api.tradesCancel,
      }[action];
      await fn(trade.id);
      setFlash(
        {
          accept:
            'Troca aceita! Os jogadores já trocaram de elenco e as escalações foram ajustadas.',
          reject: 'Proposta recusada.',
          cancel: 'Proposta cancelada.',
        }[action],
      );
    } catch (err) {
      setErrors((e) => ({ ...e, [trade.id]: rosterErrorMessage(err) }));
    } finally {
      setBusy(null);
      await trades.refresh();
    }
  }

  const list = (items: TradeDto[], empty: string) =>
    items.length === 0 ? (
      <ThemedText themeColor="textSecondary" style={styles.pad}>
        {empty}
      </ThemedText>
    ) : (
      items.map((t) => (
        <TradeCard
          key={t.id}
          trade={t}
          expiresAt={expiresAt}
          acceptBlocked={acceptBlocked}
          busy={busy?.id === t.id ? busy.action : null}
          error={errors[t.id] || null}
          onAction={(action) => void act(t, action)}
        />
      ))
    );

  return (
    <View style={styles.gap}>
      {status && !tradesOpen ? (
        <Notice
          kind="warning"
          title="Trocas fechadas"
          text={
            status === 'playoffs'
              ? 'No mata-mata não há trocas. Quem segue vivo ainda pode usar a free agency.'
              : 'Trocas só valem na fase de liga.'
          }
        />
      ) : null}
      {myTeam?.eliminated ? (
        <Notice kind="warning" text="Seu time foi eliminado: o elenco está congelado." />
      ) : null}
      {flash ? <Notice kind="success" text={flash} /> : null}

      <View style={styles.chips}>
        <Chip
          label={`Recebidas${pendingReceived ? ` (${pendingReceived})` : ''}`}
          selected={view === 'received'}
          onPress={() => setView('received')}
        />
        <Chip
          label={`Enviadas${pendingSent ? ` (${pendingSent})` : ''}`}
          selected={view === 'sent'}
          onPress={() => setView('sent')}
        />
        <Chip label="Nova proposta" selected={view === 'new'} onPress={() => setView('new')} />
        <Chip label="Na liga" selected={view === 'league'} onPress={() => setView('league')} />
      </View>

      {view === 'received' ? list(received, 'Nenhuma proposta recebida.') : null}
      {view === 'sent' ? list(sent, 'Você ainda não mandou proposta.') : null}
      {view === 'league' ? list(leagueTrades, 'Nenhuma troca aceita na liga até agora.') : null}
      {view === 'new' ? (
        !teamId ? (
          <Notice kind="info" text="Você não tem time nesta liga." />
        ) : !tradesOpen || myTeam?.eliminated ? (
          <Notice kind="info" text="Não dá para propor troca agora." />
        ) : league.data ? (
          <TradeBuilder
            leagueId={leagueId}
            myTeamId={teamId}
            teams={league.data.teams}
            rosterSize={league.data.settings.rosterSize}
            onSent={() => {
              setFlash('Proposta enviada. O outro time recebe na caixa de propostas.');
              setView('sent');
              void trades.refresh();
            }}
          />
        ) : (
          <Loading variant="card" />
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  pad: { padding: Spacing.three, textAlign: 'center' },
});
