import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { api, toApiError } from '@/api/client';
import type { AdminOverviewDto, AdminRoundDto } from '@/api/generated';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { Loading } from '@/components/loading';
import { Stepper } from '@/components/stepper';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { AdminMarketCard } from '@/features/admin/market-card';
import { formatKickoff } from '@/features/league/format';
import { useApi } from '@/features/league/use-api';
import { useTheme } from '@/hooks/use-theme';

const ROUNDS = 38;

const ROUND_STATUS: Record<string, string> = {
  scheduled: 'agendada',
  locked: 'travada',
  live: 'ao vivo',
  closed: 'fechada',
  settled: 'consolidada',
};

const LEAGUE_STATUS: Record<string, string> = {
  setup: 'montando',
  drafting: 'no draft',
  regular: 'fase de liga',
  playoffs: 'mata-mata',
  finished: 'encerradas',
};

/**
 * Tela Admin: configuração global do jogo para as contas de ADMIN_USER_IDS
 * no backend. Reúne o mercado, a operação das rodadas (o que antes só
 * existia nas rotas /v1/internal com a chave de serviço) e um retrato do que
 * vem do .env do servidor, só para leitura.
 */
export function AdminPanel() {
  const me = useApi(() => api.meMe(), 'me');
  const overview = useApi(
    me.data?.isAdmin ? () => api.adminOverview() : null,
    `admin-overview:${me.data?.isAdmin ? 'sim' : 'nao'}`,
  );

  if (!me.data) {
    return me.error ? (
      <EmptyState
        title="Administração"
        description={`Não deu para carregar: ${me.error.message}`}
      />
    ) : (
      <Loading variant="card" />
    );
  }
  if (!me.data.isAdmin) {
    return (
      <EmptyState
        title="Área da administração"
        description="Só as contas de administração do jogo entram aqui."
      />
    );
  }

  const data = overview.data;
  const refresh = () => void overview.refresh();

  return (
    <View style={styles.stack}>
      <ThemedText type="small" themeColor="textSecondary">
        O que você muda aqui vale para todas as ligas do jogo.
      </ThemedText>
      <AdminMarketCard onChanged={refresh} />
      {data ? (
        <>
          <RoundsCard data={data} onDone={refresh} />
          <SyncCard data={data} onDone={refresh} />
          {data.environment.replay ? <ReplayCard data={data} onDone={refresh} /> : null}
          <ServerCard data={data} />
        </>
      ) : overview.error ? (
        <View style={styles.stack}>
          <EmptyState
            title="Painel"
            description={`Não deu para carregar: ${overview.error.message}`}
          />
          <Button title="Tentar de novo" variant="secondary" onPress={refresh} />
        </View>
      ) : (
        <Loading variant="card" />
      )}
    </View>
  );
}

/** Roda uma ação e guarda o resumo do resultado ou a mensagem de erro. */
function useAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  async function run(id: string, fn: () => Promise<string>, onDone: () => void) {
    if (busy) return;
    setBusy(id);
    setResult(null);
    try {
      setResult({ ok: true, text: await fn() });
      onDone();
    } catch (err) {
      setResult({ ok: false, text: toApiError(err).message });
    } finally {
      setBusy(null);
    }
  }

  return { busy, result, run };
}

function ActionResult({ result }: { result: { ok: boolean; text: string } | null }) {
  const theme = useTheme();
  if (!result) return null;
  return (
    <ThemedText type="small" style={{ color: result.ok ? theme.text : theme.danger }}>
      {result.text}
    </ThemedText>
  );
}

function Card({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      {eyebrow ? (
        <ThemedText type="label" themeColor="textSecondary">
          {eyebrow}
        </ThemedText>
      ) : null}
      <ThemedText type="subtitle">{title}</ThemedText>
      {children}
    </ThemedView>
  );
}

/** Linha "rótulo .... valor" com divisória, para listas de leitura. */
function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.row, { borderTopColor: theme.border }]}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
        {label}
      </ThemedText>
      <ThemedText type={strong ? 'smallBold' : 'small'} style={styles.value}>
        {value}
      </ThemedText>
    </View>
  );
}

function roundLine(r: AdminRoundDto): string {
  const status = ROUND_STATUS[r.status] ?? r.status;
  if (r.status === 'scheduled') {
    return r.locksAt
      ? `Rodada ${r.number}, trava ${formatKickoff(r.locksAt)}`
      : `Rodada ${r.number}, sem horário de trava`;
  }
  if (r.status === 'closed' || r.status === 'settled') {
    return r.closedAt
      ? `Rodada ${r.number}, ${status} ${formatKickoff(r.closedAt)}`
      : `Rodada ${r.number}, ${status}`;
  }
  return `Rodada ${r.number}, ${status}`;
}

function RoundsCard({ data, onDone }: { data: AdminOverviewDto; onDone(): void }) {
  const season = data.season;
  const suggested =
    season?.current?.number ?? season?.lastClosed?.number ?? season?.next?.number ?? 1;
  const [round, setRound] = useState(suggested);
  const { busy, result, run } = useAction();

  if (!season) {
    return (
      <Card title="Rodadas">
        <ThemedText type="small" themeColor="textSecondary">
          A temporada ainda não foi sincronizada. Use Sincronizar catálogo abaixo.
        </ThemedText>
      </Card>
    );
  }

  const counts = season.rounds;

  return (
    <Card eyebrow={`TEMPORADA ${season.year}`} title="Rodadas">
      <View>
        <Row
          label="Em andamento"
          value={season.current ? roundLine(season.current) : 'Nenhuma'}
          strong={Boolean(season.current)}
        />
        <Row label="Próxima" value={season.next ? roundLine(season.next) : 'Nenhuma'} />
        <Row
          label="Última fechada"
          value={season.lastClosed ? roundLine(season.lastClosed) : 'Nenhuma'}
        />
        {season.lastClosed?.faOpensAt ? (
          <Row
            label="Mercado reabriu / reabre"
            value={formatKickoff(season.lastClosed.faOpensAt)}
          />
        ) : null}
        <Row
          label="Calendário"
          value={`${counts.closed + counts.settled} fechadas, ${counts.locked + counts.live} em andamento, ${counts.scheduled} agendadas`}
        />
      </View>

      <ThemedText type="small" themeColor="textSecondary">
        O relógio das rodadas trava a escalação, fecha a rodada e consolida as correções sozinho.
        Rodar agora só adianta o que já venceu, nunca muda um horário.
      </ThemedText>
      <Button
        title="Rodar o ciclo das rodadas agora"
        variant="secondary"
        size="small"
        loading={busy === 'tick'}
        disabled={Boolean(busy)}
        onPress={() =>
          void run(
            'tick',
            async () => {
              const r = await api.adminTick();
              const parts = [
                r.locked.length ? `travou ${r.locked.join(', ')}` : null,
                r.closed.length ? `fechou ${r.closed.join(', ')}` : null,
                r.settled.length ? `consolidou ${r.settled.join(', ')}` : null,
              ].filter(Boolean);
              return parts.length
                ? `Feito: ${parts.join('; ')}.`
                : 'Nada venceu desde a última volta do relógio.';
            },
            onDone,
          )
        }
      />

      <Stepper
        label="Rodada"
        value={round}
        min={1}
        max={ROUNDS}
        onChange={setRound}
        hint="Para importar scouts ou recalcular os pontos de uma rodada específica."
      />
      <View style={styles.wrap}>
        <Button
          title={`Importar scouts da rodada ${round}`}
          variant="secondary"
          size="small"
          loading={busy === 'ingest'}
          disabled={Boolean(busy)}
          onPress={() =>
            void run(
              'ingest',
              async () => {
                const r = await api.adminSyncRound(round);
                return `Rodada ${r.round}: ${r.matches.created + r.matches.updated} jogos, ${r.scoutRows} scouts, ${r.scoredLeagues} ligas com pontos recalculados.`;
              },
              onDone,
            )
          }
        />
        <Button
          title={`Recalcular pontos da rodada ${round}`}
          variant="secondary"
          size="small"
          loading={busy === 'recompute'}
          disabled={Boolean(busy)}
          onPress={() =>
            void run(
              'recompute',
              async () => {
                const r = await api.adminRecompute(round);
                return `Rodada ${r.round}: ${r.leagues} ligas recalculadas${r.closed ? ', e a rodada fechou' : ''}.`;
              },
              onDone,
            )
          }
        />
      </View>
      <ActionResult result={result} />
    </Card>
  );
}

function SyncCard({ data, onDone }: { data: AdminOverviewDto; onDone(): void }) {
  const { busy, result, run } = useAction();
  const season = data.season;
  const cron = data.environment.syncCron;

  return (
    <Card title="Dados do provedor">
      <View>
        <Row label="Provedor" value={data.environment.dataProvider} />
        <Row label="Sincronização automática" value={cron ? `Ligada (${cron})` : 'Desligada'} />
        {season ? (
          <>
            <Row label="Última sincronização" value={formatKickoff(season.updatedAt)} />
            <Row
              label="Clubes e jogadores"
              value={`${season.clubs} clubes, ${season.players} jogadores`}
            />
          </>
        ) : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Atualiza temporada, clubes, jogadores e o calendário das 38 rodadas. Leva alguns segundos e
        não mexe em elencos nem em pontos.
      </ThemedText>
      <Button
        title="Sincronizar catálogo"
        variant="secondary"
        size="small"
        loading={busy === 'catalog'}
        disabled={Boolean(busy)}
        onPress={() =>
          void run(
            'catalog',
            async () => {
              const r = await api.adminSyncCatalog();
              return `Temporada ${r.season}: ${r.clubs.created + r.clubs.updated} clubes, ${r.players.created} jogadores novos e ${r.players.updated} atualizados, ${r.playersLeft} saíram da lista.`;
            },
            onDone,
          )
        }
      />
      <ActionResult result={result} />
    </Card>
  );
}

function ReplayCard({ data, onDone }: { data: AdminOverviewDto; onDone(): void }) {
  const theme = useTheme();
  const { busy, result, run } = useAction();
  const [confirm, setConfirm] = useState<'advance' | 'reset' | null>(null);
  const [from, setFrom] = useState(1);
  const next = data.season?.current ?? data.season?.next ?? null;

  return (
    <ThemedView
      type="backgroundElement"
      style={[styles.card, styles.accentCard, { borderLeftColor: theme.accent }]}>
      <ThemedText type="label" themeColor="textSecondary">
        SÓ DESENVOLVIMENTO
      </ThemedText>
      <ThemedText type="subtitle">Modo replay</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        A temporada está sendo jogada de novo com os scouts já importados. Vale para todas as ligas
        deste banco.
      </ThemedText>

      {confirm === 'advance' ? (
        <View style={styles.confirm}>
          <ThemedText type="small">
            {next
              ? `Joga a rodada ${next.number}: trava as escalações de todas as ligas e, com os jogos terminados, fecha com substituições, classificação e mata-mata.`
              : 'Joga a próxima rodada em todas as ligas.'}{' '}
            Não dá para destravar depois.
          </ThemedText>
          <View style={styles.wrap}>
            <Button
              title="Jogar rodada"
              size="small"
              loading={busy === 'advance'}
              onPress={() =>
                void run(
                  'advance',
                  async () => {
                    const r = await api.adminReplayAdvance();
                    setConfirm(null);
                    const done = r.closed ? 'fechou' : r.locked ? 'travou' : 'não mudou';
                    const warn = r.warnings.length ? ` Avisos: ${r.warnings.join(' ')}` : '';
                    return `Rodada ${r.round} ${done}; ${r.leagues} ligas pontuadas.${warn}`;
                  },
                  onDone,
                )
              }
            />
            <Button
              title="Cancelar"
              variant="secondary"
              size="small"
              onPress={() => setConfirm(null)}
            />
          </View>
        </View>
      ) : confirm === 'reset' ? (
        <View style={styles.confirm}>
          <Stepper
            label="Reabrir a partir da rodada"
            value={from}
            min={1}
            max={ROUNDS}
            onChange={setFrom}
          />
          <ThemedText type="small">
            As rodadas a partir da {from} voltam a ficar abertas, sem horário de trava. Se alguma
            liga já jogou uma delas, o servidor recusa e nada muda.
          </ThemedText>
          <View style={styles.wrap}>
            <Button
              title={`Reabrir a partir da ${from}`}
              variant="dangerOutline"
              size="small"
              loading={busy === 'reset'}
              onPress={() =>
                void run(
                  'reset',
                  async () => {
                    const r = await api.adminReplayReset({ from });
                    setConfirm(null);
                    return `${r.reopened} rodadas reabertas a partir da ${r.from}.`;
                  },
                  onDone,
                )
              }
            />
            <Button
              title="Cancelar"
              variant="secondary"
              size="small"
              onPress={() => setConfirm(null)}
            />
          </View>
        </View>
      ) : (
        <View style={styles.wrap}>
          <Button
            title={next ? `Jogar rodada ${next.number}` : 'Jogar próxima rodada'}
            size="small"
            disabled={Boolean(busy)}
            onPress={() => setConfirm('advance')}
          />
          <Button
            title="Reabrir rodadas"
            variant="secondary"
            size="small"
            disabled={Boolean(busy)}
            onPress={() => setConfirm('reset')}
          />
        </View>
      )}
      <ActionResult result={result} />
    </ThemedView>
  );
}

function clock(ms: number): string {
  if (ms <= 0) return 'Desligado';
  return ms < 60_000
    ? `A cada ${Math.round(ms / 1000)} s`
    : `A cada ${Math.round(ms / 60_000)} min`;
}

function ServerCard({ data }: { data: AdminOverviewDto }) {
  const env = data.environment;
  const c = data.clocks;
  const leagues = Object.entries(data.leagues)
    .filter(([, n]) => n > 0)
    .map(([status, n]) => `${n} ${LEAGUE_STATUS[status] ?? status}`)
    .join(', ');

  return (
    <Card title="Servidor">
      <ThemedText type="small" themeColor="textSecondary">
        Só leitura. Estes valores vêm do .env da API: para mudar, edite lá e reinicie o servidor.
      </ThemedText>
      <View>
        <Row label="Ambiente" value={env.nodeEnv} />
        <Row label="Ligas" value={leagues || 'Nenhuma'} />
        <Row label="Relógio do draft" value={clock(c.draftMs)} />
        <Row label="Relógio das rodadas" value={clock(c.roundsMs)} />
        <Row label="Envio de push" value={clock(c.pushMs)} />
        <Row
          label="Lembrete de escalação"
          value={
            c.lineupReminderMinutes > 0
              ? `${c.lineupReminderMinutes} min antes da trava`
              : 'Desligado'
          }
        />
        <Row
          label="Push na fila"
          value={`${data.push.pending} pendentes, ${data.push.failedLastDay} com erro em 24 h`}
        />
        <Row label="Contas admin" value={String(env.admins)} />
        <Row
          label="Chave de serviço"
          value={env.serviceKeyConfigured ? 'Configurada' : 'Ausente'}
        />
        <Row label="Swagger em /docs" value={env.swagger ? 'Ligado' : 'Desligado'} />
        <Row label="Modo replay" value={env.replay ? 'Ligado' : 'Desligado'} />
        <Row label="Hora do servidor" value={formatKickoff(data.serverNow)} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Spacing.three },
  card: { padding: Spacing.three, borderRadius: Radius.large, gap: Spacing.two },
  accentCard: { borderLeftWidth: 3 },
  confirm: { gap: Spacing.two },
  flex: { flex: 1, minWidth: 120 },
  value: { flexShrink: 1, textAlign: 'right' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
