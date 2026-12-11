import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, View } from 'react-native';

import { api, toApiError } from '@/api/client';
import type { DraftStateDto, LeagueDto, TeamDto } from '@/api/generated';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { LeagueSettingsForm } from '@/features/leagues/league-settings-form';
import {
  describeLength,
  describeRoster,
  MIN_TEAMS,
  STARTERS,
  type LeagueSettingsInput,
} from '@/features/leagues/settings';

import { formatKickoff } from './format';
import { ScoringCard } from './scoring-card';
import { useApi } from './use-api';
import { useNow } from './use-now';

/** A cada quanto a tela pré-draft recarrega (times entrando, draft marcado). */
const POLL_MS = 10_000;

/**
 * Liga antes do draft: convite, times que já entraram, regras e o draft
 * (marcar, desmarcar, começar agora). Durante o draft, atalho para a sala.
 */
export function LeagueSetup({ league, onChanged }: { league: LeagueDto; onChanged(): void }) {
  const [tick, setTick] = useState(0);
  const draft = useApi(() => api.draftState(league.id), league.id, tick);
  const changed = useRef(onChanged);
  useEffect(() => {
    changed.current = onChanged;
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setTick((t) => t + 1);
      changed.current();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, []);

  const refreshAll = () => {
    setTick((t) => t + 1);
    onChanged();
  };

  return (
    <View style={styles.stack}>
      <DraftCard league={league} draft={draft.data} onChanged={refreshAll} />
      {league.status === 'setup' ? <InviteCard league={league} onChanged={onChanged} /> : null}
      <TeamsCard league={league} onChanged={onChanged} />
      <RulesCard league={league} onChanged={onChanged} />
      <ScoringCard league={league} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Draft
// ---------------------------------------------------------------------------

/** "DD/MM HH:MM" no fuso do aparelho; se a data já passou neste ano, vale o próximo. */
export function parseLocalDateTime(text: string, now = new Date()): Date | null {
  const m = /^\s*(\d{1,2})\/(\d{1,2})\s+(\d{1,2})[:h](\d{2})\s*$/.exec(text);
  if (!m) return null;
  const [day, month, hour, minute] = m.slice(1).map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return null;
  const d = new Date(now.getFullYear(), month - 1, day, hour, minute);
  if (d.getMonth() !== month - 1) return null;
  if (d.getTime() < now.getTime() - 60_000) d.setFullYear(d.getFullYear() + 1);
  return d;
}

function presets(now: Date): { label: string; at: Date }[] {
  const tonight = new Date(now);
  tonight.setHours(21, 0, 0, 0);
  const tomorrow = new Date(tonight);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const list = [
    { label: 'Em 10 min', at: new Date(now.getTime() + 10 * 60_000) },
    { label: 'Em 1 hora', at: new Date(now.getTime() + 60 * 60_000) },
  ];
  if (tonight.getTime() - now.getTime() > 30 * 60_000)
    list.push({ label: 'Hoje 21h', at: tonight });
  list.push({ label: 'Amanhã 21h', at: tomorrow });
  return list;
}

const DRAFT_STATUS: Record<DraftStateDto['status'], string> = {
  not_scheduled: 'Draft ainda não marcado',
  scheduled: 'Draft marcado',
  live: 'Draft ao vivo',
  paused: 'Draft pausado',
  done: 'Draft encerrado',
};

function DraftCard({
  league,
  draft,
  onChanged,
}: {
  league: LeagueDto;
  draft: DraftStateDto | null;
  onChanged(): void;
}) {
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [custom, setCustom] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const now = useNow(15_000);
  const teamCount = league.teams.length;
  const enoughTeams = teamCount >= MIN_TEAMS;
  const orderDrawn = Boolean(draft?.orderDrawnAt);
  const rawStatus = draft?.status ?? (league.status === 'drafting' ? 'live' : 'not_scheduled');
  // "Marcado" só com horário de verdade.
  const status = rawStatus === 'scheduled' && !draft?.scheduledAt ? 'not_scheduled' : rawStatus;
  const started = status === 'live' || status === 'paused' || status === 'done';
  const openRoom = () => router.push({ pathname: '/liga/[id]/draft', params: { id: league.id } });

  async function run(action: () => Promise<unknown>, after?: () => void) {
    setBusy(true);
    setError(null);
    try {
      await action();
      after?.();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
      onChanged();
    }
  }

  const schedule = (at: Date | null) =>
    run(
      () => api.draftSchedule(league.id, { scheduledAt: at ? at.toISOString() : null }),
      () => {
        setShowCustom(false);
        setCustom('');
      },
    );

  function scheduleCustom() {
    const at = parseLocalDateTime(custom);
    if (!at) {
      setError('Use o formato DD/MM HH:MM, por exemplo 20/12 21:00.');
      return;
    }
    if (at.getTime() <= Date.now()) {
      setError('Escolha um horário no futuro.');
      return;
    }
    void schedule(at);
  }

  let description: string;
  if (started) {
    description =
      status === 'done'
        ? 'Os elencos estão montados.'
        : 'Entre na sala para escolher seus jogadores.';
  } else if (status === 'scheduled' && draft?.scheduledAt) {
    description =
      Date.parse(draft.scheduledAt) <= now
        ? `Passou do horário marcado (${formatKickoff(draft.scheduledAt)}). Aguardando o comissário iniciar.`
        : `Marcado para ${formatKickoff(draft.scheduledAt)}. O horário é uma referência: o draft só começa quando o comissário iniciar.`;
  } else if (league.isCommissioner) {
    description = enoughTeams
      ? 'Marque um horário para combinar com a galera. Você inicia o draft quando todos chegarem.'
      : `O draft precisa de pelo menos ${MIN_TEAMS} times. Mande o convite para a galera.`;
  } else {
    description = 'Espere o comissário marcar ou começar o draft.';
  }

  return (
    <ThemedView
      type={started ? 'backgroundSelected' : 'backgroundElement'}
      style={[styles.card, started && { borderColor: theme.primary, borderWidth: 2 }]}>
      <ThemedText type="subtitle">{DRAFT_STATUS[status]}</ThemedText>
      <ThemedText themeColor="textSecondary">{description}</ThemedText>

      {!started ? (
        <DraftOrderSummary
          draft={draft}
          myTeamId={league.teams.find((t) => t.isMine)?.id ?? null}
          isCommissioner={league.isCommissioner}
          busy={busy}
          onDraw={() => void run(() => api.draftDrawOrder(league.id))}
        />
      ) : null}

      {league.isCommissioner && !started ? (
        <>
          <ThemedText type="smallBold">
            {status === 'scheduled' ? 'Remarcar para' : 'Marcar para'}
          </ThemedText>
          <View style={styles.wrap}>
            {presets(new Date()).map((p) => (
              <Chip
                key={p.label}
                label={p.label}
                onPress={busy ? undefined : () => void schedule(p.at)}
              />
            ))}
            <Chip
              label="Outro horário"
              selected={showCustom}
              onPress={() => setShowCustom((v) => !v)}
            />
          </View>
          {showCustom ? (
            <View style={styles.customRow}>
              <View style={styles.flex}>
                <TextField
                  label="Dia e hora"
                  placeholder="20/12 21:00"
                  value={custom}
                  onChangeText={setCustom}
                  keyboardType="numbers-and-punctuation"
                  onSubmitEditing={scheduleCustom}
                />
              </View>
              <Button title="Marcar" loading={busy} onPress={scheduleCustom} />
            </View>
          ) : null}
        </>
      ) : null}

      {error ? <ThemedText style={{ color: theme.danger }}>{error}</ThemedText> : null}
      {league.isCommissioner && !started && enoughTeams && !orderDrawn ? (
        <ThemedText type="small" themeColor="textSecondary">
          Sorteie a ordem primeiro para poder começar o draft.
        </ThemedText>
      ) : null}

      <View style={styles.wrap}>
        {league.isCommissioner && !started ? (
          <Button
            title="Começar o draft agora"
            loading={busy}
            disabled={!enoughTeams || !orderDrawn}
            onPress={() => void run(() => api.draftStart(league.id), openRoom)}
          />
        ) : null}
        {league.isCommissioner && status === 'scheduled' ? (
          <Button
            title="Desmarcar"
            variant="secondary"
            disabled={busy}
            onPress={() => void schedule(null)}
          />
        ) : null}
        <Button
          title={started ? 'Entrar na sala do draft' : 'Marcar favoritos'}
          variant={started ? 'primary' : 'secondary'}
          onPress={openRoom}
        />
      </View>
    </ThemedView>
  );
}

/** Ordem do draft antes do início: sorteada ou não, e o botão do comissário. */
function DraftOrderSummary({
  draft,
  myTeamId,
  isCommissioner,
  busy,
  onDraw,
}: {
  draft: DraftStateDto | null;
  myTeamId: string | null;
  isCommissioner: boolean;
  busy: boolean;
  onDraw(): void;
}) {
  const theme = useTheme();
  const order = [...(draft?.order ?? [])].sort((a, b) => a.slot - b.slot);
  const drawn = order.length > 0;

  return (
    <View style={styles.orderBox}>
      <ThemedText type="smallBold">Ordem do draft</ThemedText>
      {drawn ? (
        <View style={styles.orderList}>
          {order.map((o) => (
            <ThemedText key={o.teamId} type={o.teamId === myTeamId ? 'smallBold' : 'small'}>
              <ThemedText type="smallBold" style={{ color: theme.primary }}>
                {o.slot}º
              </ThemedText>{' '}
              {o.teamName}
              {o.teamId === myTeamId ? ' (você)' : ''}
            </ThemedText>
          ))}
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          {isCommissioner
            ? 'Ainda não sorteada. Sorteie para todo mundo saber quando escolhe: o draft só começa com a ordem definida.'
            : 'Ainda não sorteada. O comissário sorteia antes de começar o draft.'}
        </ThemedText>
      )}
      <ThemedText type="small" themeColor="textSecondary">
        Enquanto espera, marque seus favoritos na sala do draft: se o seu tempo acabar, a escolha
        automática pega o primeiro da sua lista que estiver livre.
      </ThemedText>
      {isCommissioner && !drawn ? (
        <View style={styles.wrap}>
          <Button title="Sortear a ordem" variant="secondary" loading={busy} onPress={onDraw} />
        </View>
      ) : null}
      {drawn ? (
        <ThemedText type="small" themeColor="textSecondary">
          A ordem já foi sorteada e não muda mais. Quem entrar agora vai para o fim da fila.
        </ThemedText>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Convite
// ---------------------------------------------------------------------------

/** Link que abre a tela de entrar com o código preenchido (Expo Go, app ou web). */
export function inviteLink(code: string): string {
  return Linking.createURL('/liga/entrar', { queryParams: { codigo: code } });
}

function InviteCard({ league, onChanged }: { league: LeagueDto; onChanged(): void }) {
  const theme = useTheme();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const code = league.inviteCode;
  const link = inviteLink(code);
  const message = `Entra na minha liga "${league.name}" no Fantasy Brasileirão! Código: ${code}\n${link}`;

  async function copy(text: string, what: string) {
    try {
      await Clipboard.setStringAsync(text);
      setFeedback(`${what} copiado.`);
    } catch {
      setFeedback('Não deu para copiar. Selecione o código e copie na mão.');
    }
  }

  async function share() {
    // Na web, Share só existe com navigator.share (celular); no resto, copia.
    if (Platform.OS === 'web' && !(typeof navigator !== 'undefined' && 'share' in navigator)) {
      await copy(message, 'Convite');
      return;
    }
    try {
      await Share.share({ message, title: `Convite: ${league.name}` });
    } catch {
      await copy(message, 'Convite');
    }
  }

  async function regenerate() {
    setBusy(true);
    setFeedback(null);
    try {
      await api.leaguesRegenerateInvite(league.id);
      setFeedback('Código novo gerado. O anterior não vale mais.');
      setConfirmNew(false);
      onChanged();
    } catch (err) {
      setFeedback(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  }

  const spots = league.settings.size - league.teams.length;

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="subtitle">Convite</ThemedText>
      <ThemedText themeColor="textSecondary">
        {spots > 0
          ? `Faltam ${spots} ${spots === 1 ? 'time' : 'times'}. Quem receber o código entra em "Entrar com convite".`
          : 'A liga está cheia. O comissário pode aumentar o número de times nas regras.'}
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Código de convite ${code.split('').join(' ')}. Toque para copiar`}
        onPress={() => void copy(code, 'Código')}
        style={({ pressed }) => [
          styles.codeBox,
          { borderColor: theme.primary, backgroundColor: theme.background },
          pressed && styles.pressed,
        ]}>
        <ThemedText selectable style={[styles.code, { color: theme.primary }]}>
          {code}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Toque para copiar
        </ThemedText>
      </Pressable>
      <View style={styles.wrap}>
        <Button title="Compartilhar convite" onPress={() => void share()} />
        <Button title="Copiar link" variant="secondary" onPress={() => void copy(link, 'Link')} />
      </View>
      {feedback ? (
        <ThemedText type="small" themeColor="textSecondary">
          {feedback}
        </ThemedText>
      ) : null}
      {league.isCommissioner ? (
        confirmNew ? (
          <View style={styles.wrap}>
            <ThemedText type="small" style={styles.flex}>
              O código atual para de funcionar. Gerar outro?
            </ThemedText>
            <Button title="Gerar" loading={busy} onPress={() => void regenerate()} />
            <Button title="Cancelar" variant="secondary" onPress={() => setConfirmNew(false)} />
          </View>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => setConfirmNew(true)}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.underline}>
              Gerar outro código (o atual deixa de valer)
            </ThemedText>
          </Pressable>
        )
      ) : null}
    </ThemedView>
  );
}

// ---------------------------------------------------------------------------
// Times
// ---------------------------------------------------------------------------

function TeamsCard({ league, onChanged }: { league: LeagueDto; onChanged(): void }) {
  const theme = useTheme();
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setup = league.status === 'setup';

  async function remove(team: TeamDto) {
    setBusy(true);
    setError(null);
    try {
      await api.leaguesRemoveTeam(league.id, team.id);
      setConfirming(null);
      if (team.isMine) {
        router.replace('/');
        return;
      }
      onChanged();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="subtitle">
        Times ({league.teams.length}/{league.settings.size})
      </ThemedText>
      {league.teams.map((team) => {
        const canRemove = setup && !team.isCommissioner && (league.isCommissioner || team.isMine);
        const tags = [
          team.isMine ? 'você' : null,
          team.isCommissioner ? 'comissário' : null,
          team.ownerId === null ? 'sem dono' : null,
        ].filter(Boolean);
        return (
          <View key={team.id} style={[styles.teamRow, { borderTopColor: theme.border }]}>
            <View style={styles.flex}>
              <ThemedText type="smallBold">{team.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {team.ownerName ?? '—'}
                {tags.length ? ` · ${tags.join(' · ')}` : ''}
              </ThemedText>
            </View>
            {canRemove ? (
              confirming === team.id ? (
                <View style={styles.wrap}>
                  <Button
                    title={team.isMine ? 'Sair' : 'Remover'}
                    loading={busy}
                    onPress={() => void remove(team)}
                    variant="danger"
                  />
                  <Button
                    title="Cancelar"
                    variant="secondary"
                    onPress={() => setConfirming(null)}
                  />
                </View>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setConfirming(team.id)}
                  hitSlop={8}>
                  <ThemedText type="small" style={{ color: theme.danger }}>
                    {team.isMine ? 'Sair da liga' : 'Remover'}
                  </ThemedText>
                </Pressable>
              )
            ) : null}
          </View>
        );
      })}
      {error ? <ThemedText style={{ color: theme.danger }}>{error}</ThemedText> : null}
    </ThemedView>
  );
}

// ---------------------------------------------------------------------------
// Regras
// ---------------------------------------------------------------------------

function toInput(league: LeagueDto): LeagueSettingsInput {
  const s = league.settings;
  return {
    size: s.size,
    pickSeconds: s.pickSeconds,
    playoffFormat: s.playoffFormat,
    startRound: s.startRound,
    rosterSize: s.rosterSize,
    draftRoundBreak: s.draftRoundBreak,
  };
}

export function RulesCard({ league, onChanged }: { league: LeagueDto; onChanged(): void }) {
  const theme = useTheme();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(league.name);
  const [value, setValue] = useState<LeagueSettingsInput>(() => toInput(league));
  const [nextRound, setNextRound] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const s = league.settings;
  const canEdit = league.isCommissioner && league.status === 'setup';

  function startEditing() {
    setName(league.name);
    setValue(toInput(league));
    setError(null);
    setEditing(true);
    api
      .sportsCurrentSeason()
      .then((season) => setNextRound(season.nextRound?.number ?? null))
      .catch(() => undefined);
  }

  async function save() {
    const original = toInput(league);
    const patch: Record<string, unknown> = {};
    if (name.trim() !== league.name) patch.name = name.trim();
    for (const key of Object.keys(value) as (keyof LeagueSettingsInput)[]) {
      if (value[key] !== original[key] && value[key] !== null) patch[key] = value[key];
    }
    if (Object.keys(patch).length === 0) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.leaguesUpdate(league.id, patch);
      setEditing(false);
      onChanged();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText type="subtitle">Regras da liga</ThemedText>
        <TextField label="Nome da liga" value={name} onChangeText={setName} maxLength={40} />
        <LeagueSettingsForm
          value={value}
          onChange={setValue}
          nextRound={nextRound}
          minSize={league.teams.length}
        />
        {error ? <ThemedText style={{ color: theme.danger }}>{error}</ThemedText> : null}
        <View style={styles.wrap}>
          <Button title="Salvar" loading={saving} onPress={() => void save()} />
          <Button title="Cancelar" variant="secondary" onPress={() => setEditing(false)} />
        </View>
      </ThemedView>
    );
  }

  const rows: [string, string][] = [
    ['Times', String(s.size)],
    ['Tempo por escolha', `${s.pickSeconds} s`],
    ['Pausa entre rodadas do draft', s.draftRoundBreak ? 'Sim' : 'Não'],
    ['Mata-mata', s.playoffFormat === 'quarters' ? 'Quartas (top 8)' : 'Semifinal (top 4)'],
    ['Rodadas', `da ${s.startRound}ª à ${s.endRound}ª`],
    ['Elenco', `${s.rosterSize} (${s.rosterSize - STARTERS} no banco)`],
    ['Contratações de free agents', 'Sem limite'],
  ];

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={styles.headerRow}>
        <ThemedText type="subtitle" style={styles.flex}>
          Regras da liga
        </ThemedText>
        {canEdit ? <Button title="Editar" variant="secondary" onPress={startEditing} /> : null}
      </View>
      {rows.map(([label, v]) => (
        <View key={label} style={styles.ruleRow}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
            {label}
          </ThemedText>
          <ThemedText type="smallBold">{v}</ThemedText>
        </View>
      ))}
      <ThemedText type="small" themeColor="textSecondary">
        {describeLength(s.size, s.playoffFormat)} {describeRoster(s.rosterSize)}, todos escolhidos
        no draft.
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Spacing.three },
  card: { padding: Spacing.three, borderRadius: Radius.large, gap: Spacing.two },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'center' },
  flex: { flex: 1, minWidth: 120 },
  customRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two },
  codeBox: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Radius.medium,
    borderWidth: 2,
    borderStyle: 'dashed',
    gap: Spacing.one,
  },
  code: { fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: 6 },
  pressed: { opacity: 0.7 },
  underline: { textDecorationLine: 'underline' },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  orderBox: { gap: Spacing.one },
  orderList: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: 2 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
