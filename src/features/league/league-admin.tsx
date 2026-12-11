import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { api, toApiError } from '@/api/client';
import type { FreeAgencyWindowDto, LeagueDto, MarketModeDtoMode, TeamDto } from '@/api/generated';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { SegmentedControl } from '@/components/segmented-control';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { windowClosedText } from '@/features/roster/errors';
import { useTheme } from '@/hooks/use-theme';

import { formatKickoff } from './format';

import { inviteLink, RulesCard } from './league-setup';
import { ScoringCard } from './scoring-card';
import { copyText, shareText } from './share';
import { useApi } from './use-api';

/**
 * Ajustes da liga: nome do seu time, sair da liga, mercado e repasse de
 * times (só o comissário), regras, pontuação e exclusão da liga (só o
 * comissário).
 */
export function LeagueAdmin({ leagueId }: { leagueId: string }) {
  const theme = useTheme();
  const league = useApi(() => api.leaguesGet(leagueId), leagueId);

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

  const data = league.data;
  const myTeam = data.teams.find((t) => t.isMine) ?? null;
  const refresh = () => void league.refresh();
  const afterDraft = data.status !== 'setup' && data.status !== 'drafting';

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      <View>
        <ThemedText type="subtitle">{data.name}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {data.isCommissioner ? 'Você é o comissário' : 'Ajustes da liga'}
        </ThemedText>
      </View>
      {myTeam ? <MyTeamCard league={data} team={myTeam} onChanged={refresh} /> : null}
      {data.isCommissioner && data.status !== 'setup' && data.status !== 'finished' ? (
        <LeagueNameCard league={data} onChanged={refresh} />
      ) : null}
      {data.isCommissioner && afterDraft && data.status !== 'finished' ? (
        <MarketCard league={data} onChanged={refresh} />
      ) : null}
      {data.isCommissioner && afterDraft && data.status !== 'finished' ? (
        <HandoverCard league={data} />
      ) : null}
      <RulesCard league={data} onChanged={refresh} />
      <ScoringCard league={data} />
      {data.isCommissioner ? <DeleteLeagueCard league={data} /> : null}
    </ScrollView>
  );
}

const MARKET_OPTIONS = [
  { value: 'auto', label: 'Automático' },
  { value: 'open', label: 'Aberto' },
  { value: 'closed', label: 'Fechado' },
] as const;

const MARKET_HELP: Record<MarketModeDtoMode, string> = {
  auto: 'Segue o calendário: abre às 10h do dia seguinte ao fechamento da rodada e fecha na trava da próxima.',
  open: 'Abre sem esperar as 10h depois do fechamento da rodada. Continua fechando sozinho enquanto a rodada está em andamento.',
  closed:
    'Contratações, dispensas e aceites de troca ficam parados até você mudar. Propostas de troca ainda podem ser feitas.',
};

function marketStatus(w: FreeAgencyWindowDto): string {
  if (w.open) {
    return w.closesAt
      ? `Aberto agora. Fecha ${formatKickoff(w.closesAt)}, na trava da rodada.`
      : 'Aberto agora.';
  }
  if (w.reason === 'COMMISSIONER_CLOSED') return 'Fechado agora, até você mudar.';
  return `Fechado agora. ${windowClosedText(w.reason, w.opensAt, w.closesAt)}`;
}

/**
 * Mercado (free agency e aceite de trocas). O padrão é o automático; o
 * comissário pode fechar ou abrir antes do horário. A escalação trava
 * sozinha antes do primeiro jogo da rodada, em qualquer modo.
 */
function MarketCard({ league, onChanged }: { league: LeagueDto; onChanged(): void }) {
  const theme = useTheme();
  const market = useApi(() => api.freeAgencyMarketState(league.id), `market:${league.id}`);
  const [saving, setSaving] = useState<MarketModeDtoMode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mode = saving ?? market.data?.mode ?? league.marketMode;

  async function change(next: MarketModeDtoMode) {
    if (next === mode || saving) return;
    setSaving(next);
    setError(null);
    try {
      await api.freeAgencySetMarket(league.id, { mode: next });
      await market.refresh();
      onChanged();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setSaving(null);
    }
  }

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="subtitle">Mercado</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Controla contratações, dispensas e aceites de troca. A escalação trava sozinha antes do
        primeiro jogo da rodada.
      </ThemedText>
      <SegmentedControl options={MARKET_OPTIONS} value={mode} onChange={(v) => void change(v)} />
      <ThemedText type="small" themeColor="textSecondary">
        {MARKET_HELP[mode]}
      </ThemedText>
      {saving ? (
        <ActivityIndicator style={styles.start} />
      ) : market.data ? (
        <ThemedText
          type="small"
          style={{ color: market.data.open ? theme.primary : theme.text, fontWeight: '600' }}>
          {marketStatus(market.data)}
        </ThemedText>
      ) : null}
      {error ? <ThemedText style={{ color: theme.danger }}>{error}</ThemedText> : null}
    </ThemedView>
  );
}

/** Depois do draft as regras travam, mas o comissário ainda muda o nome da liga. */
function LeagueNameCard({ league, onChanged }: { league: LeagueDto; onChanged(): void }) {
  const theme = useTheme();
  const [name, setName] = useState(league.name);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const trimmed = name.trim();
  const valid = trimmed.length >= 3 && trimmed !== league.name;

  async function save() {
    if (!valid) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await api.leaguesUpdate(league.id, { name: trimmed });
      setMessage('Nome salvo.');
      onChanged();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="subtitle">Nome da liga</ThemedText>
      <View style={styles.inlineRow}>
        <View style={styles.flex}>
          <TextField
            label="Nome"
            value={name}
            onChangeText={(t) => {
              setName(t);
              setMessage(null);
            }}
            maxLength={40}
            onSubmitEditing={() => void save()}
          />
        </View>
        <Button title="Salvar" loading={saving} disabled={!valid} onPress={() => void save()} />
      </View>
      {message ? (
        <ThemedText type="small" themeColor="textSecondary">
          {message}
        </ThemedText>
      ) : null}
      {error ? <ThemedText style={{ color: theme.danger }}>{error}</ThemedText> : null}
    </ThemedView>
  );
}

function MyTeamCard({
  league,
  team,
  onChanged,
}: {
  league: LeagueDto;
  team: TeamDto;
  onChanged(): void;
}) {
  const theme = useTheme();
  const [name, setName] = useState(team.name);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const trimmed = name.trim();
  const canLeave = !team.isCommissioner && league.status !== 'finished';
  const beforeDraft = league.status === 'setup';

  async function rename() {
    if (!trimmed || trimmed === team.name) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await api.teamsRename(team.id, { name: trimmed });
      setMessage('Nome salvo.');
      onChanged();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  async function leave() {
    setLeaving(true);
    setError(null);
    try {
      await api.leaguesRemoveTeam(league.id, team.id);
      router.replace('/');
    } catch (err) {
      setError(toApiError(err).message);
      setLeaving(false);
    }
  }

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="subtitle">Seu time</ThemedText>
      <View style={styles.inlineRow}>
        <View style={styles.flex}>
          <TextField
            label="Nome do time"
            value={name}
            onChangeText={(t) => {
              setName(t);
              setMessage(null);
            }}
            maxLength={30}
            onSubmitEditing={() => void rename()}
          />
        </View>
        <Button
          title="Salvar"
          loading={saving}
          disabled={!trimmed || trimmed === team.name}
          onPress={() => void rename()}
        />
      </View>
      {message ? (
        <ThemedText type="small" themeColor="textSecondary">
          {message}
        </ThemedText>
      ) : null}
      {error ? <ThemedText style={{ color: theme.danger }}>{error}</ThemedText> : null}

      {canLeave ? (
        confirmLeave ? (
          <View style={styles.confirm}>
            <ThemedText type="small">
              {beforeDraft
                ? 'Seu time sai da liga e é apagado. Para voltar, precisa do convite de novo.'
                : 'Seu time continua na liga, sem dono, e o comissário pode repassá-lo para outra pessoa. Você perde o acesso a ele.'}
            </ThemedText>
            <View style={styles.wrap}>
              <Button
                title="Sair da liga"
                loading={leaving}
                onPress={() => void leave()}
                variant="danger"
              />
              <Button title="Cancelar" variant="secondary" onPress={() => setConfirmLeave(false)} />
            </View>
          </View>
        ) : (
          <View style={styles.wrap}>
            <Button
              title="Sair da liga"
              variant="dangerOutline"
              onPress={() => setConfirmLeave(true)}
            />
          </View>
        )
      ) : null}
    </ThemedView>
  );
}

/** Comissário gera o código de repasse de um time (abandonado ou não). */
function HandoverCard({ league }: { league: LeagueDto }) {
  const theme = useTheme();
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const teams = league.teams
    .filter((t) => !t.isCommissioner)
    .sort((a, b) => Number(b.ownerId === null) - Number(a.ownerId === null));
  const abandoned = teams.filter((t) => t.ownerId === null).length;

  async function generate(team: TeamDto) {
    setBusy(team.id);
    setError(null);
    setFeedback(null);
    try {
      const result = await api.leaguesHandover(league.id, team.id);
      setCodes((c) => ({ ...c, [team.id]: result.handoverCode }));
      setConfirming(null);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(null);
    }
  }

  async function share(team: TeamDto, code: string) {
    const message = `Assuma o time "${team.name}" na liga "${league.name}" do Fantasy Brasileirão. Código de repasse: ${code}\n${inviteLink(code)}`;
    setFeedback(await shareText(message, `Repasse: ${team.name}`));
  }

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="subtitle">Repassar time</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {abandoned > 0
          ? `${abandoned === 1 ? 'Um time está' : `${abandoned} times estão`} sem dono. `
          : ''}
        Gere um código e mande para quem vai assumir: a pessoa entra em &quot;Entrar com
        convite&quot; e fica com o time como está. O código vale uma vez; gerar outro invalida o
        anterior.
      </ThemedText>
      {teams.map((team) => {
        const code = codes[team.id];
        const owned = team.ownerId !== null;
        return (
          <View key={team.id} style={[styles.teamRow, { borderTopColor: theme.border }]}>
            <View style={styles.teamHead}>
              <View style={styles.flex}>
                <ThemedText type="smallBold">{team.name}</ThemedText>
                <ThemedText
                  type="small"
                  style={{ color: owned ? theme.textSecondary : theme.danger }}>
                  {owned ? team.ownerName : 'Sem dono'}
                </ThemedText>
              </View>
              {confirming === team.id ? null : (
                <Button
                  title={code ? 'Gerar outro' : 'Gerar código'}
                  variant={owned ? 'secondary' : 'primary'}
                  loading={busy === team.id}
                  onPress={() => (owned ? setConfirming(team.id) : void generate(team))}
                />
              )}
            </View>
            {confirming === team.id ? (
              <View style={styles.confirm}>
                <ThemedText type="small">
                  {team.ownerName ?? 'O dono'} ainda está com esse time. Quem usar o código assume o
                  time e {team.ownerName ?? 'o dono atual'} perde o acesso.
                </ThemedText>
                <View style={styles.wrap}>
                  <Button
                    title="Gerar mesmo assim"
                    loading={busy === team.id}
                    onPress={() => void generate(team)}
                  />
                  <Button
                    title="Cancelar"
                    variant="secondary"
                    onPress={() => setConfirming(null)}
                  />
                </View>
              </View>
            ) : null}
            {code ? (
              <View style={styles.codeRow}>
                <ThemedText selectable style={[styles.code, { color: theme.primary }]}>
                  {code}
                </ThemedText>
                <Button
                  title="Copiar"
                  variant="secondary"
                  onPress={() => void copyText(code, 'Código').then(setFeedback)}
                />
                <Button title="Compartilhar" onPress={() => void share(team, code)} />
              </View>
            ) : null}
          </View>
        );
      })}
      {feedback ? (
        <ThemedText type="small" themeColor="textSecondary">
          {feedback}
        </ThemedText>
      ) : null}
      {error ? <ThemedText style={{ color: theme.danger }}>{error}</ThemedText> : null}
    </ThemedView>
  );
}

/** Mesma regra do backend: ignora maiúsculas e espaços sobrando. */
export function sameLeagueName(typed: string, name: string): boolean {
  const norm = (v: string) => v.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR');
  return norm(typed) === norm(name);
}

/** Comissário exclui a liga, confirmando pelo nome. Não tem volta. */
function DeleteLeagueCard({ league }: { league: LeagueDto }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const others = league.teams.filter((t) => !t.isMine && t.ownerId !== null).length;
  const matches = sameLeagueName(typed, league.name);

  async function remove() {
    if (!matches) return;
    setDeleting(true);
    setError(null);
    try {
      await api.leaguesRemove(league.id, { name: typed });
      router.dismissTo('/');
    } catch (err) {
      setError(toApiError(err).message);
      setDeleting(false);
    }
  }

  const consequences = [
    league.status === 'setup'
      ? 'Os times inscritos e a configuração da liga são apagados.'
      : 'Times, elencos, escalações, confrontos, classificação, trocas e histórico são apagados.',
    others > 0
      ? `${others === 1 ? 'O outro participante recebe' : `Os outros ${others} participantes recebem`} uma notificação de que a liga foi excluída.`
      : null,
    'Não dá para desfazer.',
  ].filter(Boolean);

  return (
    <ThemedView
      type="backgroundElement"
      style={[styles.card, styles.dangerCard, { borderColor: theme.danger }]}>
      <ThemedText type="subtitle" style={{ color: theme.danger }}>
        Excluir liga
      </ThemedText>
      {open ? (
        <View style={styles.confirm}>
          {consequences.map((line) => (
            <ThemedText key={line} type="small">
              • {line}
            </ThemedText>
          ))}
          <TextField
            label={`Para confirmar, digite o nome da liga: ${league.name}`}
            value={typed}
            onChangeText={(t) => {
              setTyped(t);
              setError(null);
            }}
            placeholder={league.name}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={80}
            onSubmitEditing={() => void remove()}
          />
          <View style={styles.wrap}>
            <Button
              title="Excluir para sempre"
              variant="danger"
              disabled={!matches}
              loading={deleting}
              onPress={() => void remove()}
            />
            <Button
              title="Cancelar"
              variant="secondary"
              onPress={() => {
                setOpen(false);
                setTyped('');
              }}
            />
          </View>
        </View>
      ) : (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Apaga a liga para todo mundo, em qualquer fase. Só o comissário pode fazer isso.
          </ThemedText>
          <View style={styles.wrap}>
            <Button title="Excluir liga…" variant="dangerOutline" onPress={() => setOpen(true)} />
          </View>
        </>
      )}
      {error ? <ThemedText style={{ color: theme.danger }}>{error}</ThemedText> : null}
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
  card: { padding: Spacing.three, borderRadius: Radius.large, gap: Spacing.two },
  start: { alignSelf: 'flex-start' },
  dangerCard: { borderWidth: 1, marginTop: Spacing.three },
  flex: { flex: 1, minWidth: 120 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'center' },
  inlineRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two },
  confirm: { gap: Spacing.two },
  teamHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  teamRow: {
    gap: Spacing.two,
    paddingTop: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  codeRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two },
  code: { fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: 4, flexGrow: 1 },
});
