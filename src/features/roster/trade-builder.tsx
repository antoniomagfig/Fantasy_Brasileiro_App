import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { api } from '@/api/client';
import type { TeamDto, TradeDto } from '@/api/generated';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Icon } from '@/components/icon';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Loading } from '@/components/loading';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Notice } from './components/notice';
import { PlayerRow } from './components/player-row';
import { rosterErrorMessage } from './errors';
import { useRoster, type RosterPlayer } from './use-roster';

/** Jogadores por lado numa proposta (MAX_TRADE_SIDE do backend). */
export const MAX_TRADE_SIDE = 5;

function toggle(list: string[], id: string): string[] {
  if (list.includes(id)) return list.filter((x) => x !== id);
  return list.length >= MAX_TRADE_SIDE ? list : [...list, id];
}

/**
 * Monta uma proposta: escolhe o time, marca de 1 a 5 jogadores do seu
 * elenco e de 1 a 5 do outro e manda com um recado opcional.
 */
export function TradeBuilder({
  leagueId,
  myTeamId,
  teams,
  rosterSize,
  onSent,
}: {
  leagueId: string;
  myTeamId: string;
  teams: TeamDto[];
  rosterSize: number;
  onSent(trade: TradeDto): void;
}) {
  const theme = useTheme();
  const partners = teams.filter((t) => t.id !== myTeamId && t.ownerId && !t.eliminated);
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const [give, setGive] = useState<string[]>([]);
  const [get, setGet] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mine = useRoster(myTeamId);
  const theirs = useRoster(partnerId);
  const partner = partners.find((t) => t.id === partnerId) ?? null;

  if (partners.length === 0) {
    return (
      <Notice kind="info" text="Não há outro time com dono na liga para receber uma proposta." />
    );
  }

  // Quem fica com mais jogadores do que entrega não pode passar do tamanho do elenco.
  const myAfter = mine.players.length - give.length + get.length;
  const theirAfter = theirs.players.length - get.length + give.length;
  let shapeProblem: string | null = null;
  if (give.length > 0 && get.length > 0) {
    if (myAfter > rosterSize)
      shapeProblem = `Seu elenco ficaria com ${myAfter} jogadores (máximo ${rosterSize}). Ofereça mais ou peça menos.`;
    else if (theirAfter > rosterSize)
      shapeProblem = `O elenco de ${partner?.name} ficaria com ${theirAfter} jogadores (máximo ${rosterSize}). Peça mais ou ofereça menos.`;
  }

  async function send() {
    if (!partnerId) return;
    setSending(true);
    setError(null);
    try {
      const trade = await api.tradesPropose(leagueId, {
        receiverTeamId: partnerId,
        give,
        get,
        message: message.trim() || undefined,
      });
      setGive([]);
      setGet([]);
      setMessage('');
      onSent(trade);
    } catch (err) {
      setError(rosterErrorMessage(err, rosterSize));
    } finally {
      setSending(false);
    }
  }

  const picker = (
    title: string,
    players: RosterPlayer[],
    selected: string[],
    setSelected: (ids: string[]) => void,
    loading: boolean,
  ) => (
    <View style={styles.column}>
      <ThemedText type="smallBold">
        {title} ({selected.length}/{MAX_TRADE_SIDE})
      </ThemedText>
      {loading && players.length === 0 ? <Loading rows={3} avatar={false} /> : null}
      {players.map((p) => {
        const on = selected.includes(p.playerId);
        const full = !on && selected.length >= MAX_TRADE_SIDE;
        return (
          <PlayerRow
            key={p.playerId}
            player={p}
            detail={p.role === 'starter' ? 'Titular' : 'Reserva'}
            selected={on}
            dimmed={full}
            onPress={full ? undefined : () => setSelected(toggle(selected, p.playerId))}
            right={
              <Icon
                name={on ? 'check' : 'add'}
                size={20}
                color={on ? theme.primary : theme.textSecondary}
              />
            }
          />
        );
      })}
    </View>
  );

  return (
    <View style={styles.gap}>
      <ThemedText type="smallBold">Com quem?</ThemedText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.chips}>
          {partners.map((t) => (
            <Chip
              key={t.id}
              label={t.ownerName ? `${t.name} · ${t.ownerName}` : t.name}
              selected={t.id === partnerId}
              onPress={() => {
                setPartnerId(t.id);
                setGet([]);
                setError(null);
              }}
            />
          ))}
        </View>
      </ScrollView>

      {partner ? (
        <>
          <View style={styles.columns}>
            {picker('Você oferece', mine.players, give, setGive, mine.loading)}
            {picker(`Você pede de ${partner.name}`, theirs.players, get, setGet, theirs.loading)}
          </View>

          <TextField
            label="Recado (opcional)"
            value={message}
            onChangeText={setMessage}
            maxLength={280}
            placeholder="Ex.: Preciso de um goleiro, topa?"
          />

          {shapeProblem ? <Notice kind="warning" text={shapeProblem} /> : null}
          {error ? <Notice kind="error" text={error} /> : null}

          <Button
            title={
              give.length && get.length
                ? `Propor ${give.length} por ${get.length}`
                : 'Marque ao menos 1 jogador de cada lado'
            }
            loading={sending}
            disabled={give.length === 0 || get.length === 0 || Boolean(shapeProblem)}
            onPress={() => void send()}
          />
          <ThemedText type="small" themeColor="textSecondary">
            A proposta vence na trava da próxima rodada e cai se algum jogador sair do elenco antes
            do aceite. Aceita, vale na hora, sem veto.
          </ThemedText>
        </>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Escolha o time para ver o elenco dele.
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  chips: { flexDirection: 'row', gap: Spacing.two },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  column: { flexGrow: 1, flexBasis: 300, gap: Spacing.one },
});
