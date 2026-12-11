import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { api, toApiError } from '@/api/client';
import type { LeagueDto, ScoringItemDto } from '@/api/generated';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Loading } from '@/components/loading';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { useApi } from './use-api';

/** Limites do backend (isValidScoutPoints): -10 a +10, até 2 casas. */
export const MIN_SCOUT_POINTS = -10;
export const MAX_SCOUT_POINTS = 10;

/** "8", "-0,3", "+1,5" com vírgula. */
export function formatScoutPoints(points: number): string {
  const text = String(Math.round(points * 100) / 100).replace('.', ',');
  return points > 0 ? `+${text}` : text;
}

/** Aceita "1,5", "-0.3", "+2"; null se não for número válido para a liga. */
export function parseScoutPoints(raw: string): number | null {
  const text = raw.trim().replace(',', '.').replace(/^\+/, '');
  if (!/^-?\d+(\.\d{1,2})?$/.test(text)) return null;
  const value = Number(text);
  if (value < MIN_SCOUT_POINTS || value > MAX_SCOUT_POINTS) return null;
  return value;
}

function positionsText(positions: ScoringItemDto['positions']): string {
  return positions.length >= 5 ? 'todas as posições' : positions.join(', ');
}

/**
 * Tabela de pontuação da liga. O comissário muda os valores antes do draft;
 * depois todo mundo só consulta.
 */
export function ScoringCard({ league }: { league: LeagueDto }) {
  const theme = useTheme();
  const [tick, setTick] = useState(0);
  const scoring = useApi(() => api.leaguesScoring(league.id), league.id, tick);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const canEdit = league.isCommissioner && league.status === 'setup';

  const items = scoring.data ?? [];
  const custom = items.filter((i) => i.points !== i.defaultPoints).length;

  function startEditing() {
    setDraft(
      Object.fromEntries(items.map((i) => [i.scoutCode, String(i.points).replace('.', ',')])),
    );
    setError(null);
    setEditing(true);
  }

  async function save(values: { scoutCode: string; points: number }[]) {
    if (values.length === 0) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.leaguesUpdateScoring(league.id, { items: values });
      setEditing(false);
      setTick((t) => t + 1);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  function saveDraft() {
    const changed: { scoutCode: string; points: number }[] = [];
    for (const item of items) {
      const value = parseScoutPoints(draft[item.scoutCode] ?? '');
      if (value === null) {
        setError(`${item.name}: use um número de -10 a +10, com até 2 casas (ex.: 1,5).`);
        return;
      }
      if (value !== item.points) changed.push({ scoutCode: item.scoutCode, points: value });
    }
    void save(changed);
  }

  function resetDefaults() {
    void save(
      items
        .filter((i) => i.points !== i.defaultPoints)
        .map((i) => ({ scoutCode: i.scoutCode, points: i.defaultPoints })),
    );
  }

  let summary: string;
  if (custom === 0) {
    summary = 'A liga usa a pontuação padrão, a mesma do Cartola.';
  } else {
    summary = `${custom} ${custom === 1 ? 'scout tem valor diferente' : 'scouts têm valor diferente'} do padrão.`;
  }

  const shown = editing || expanded ? items : items.slice(0, 6);

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={styles.headerRow}>
        <ThemedText type="subtitle" style={styles.flex}>
          Pontuação
        </ThemedText>
        {canEdit && !editing && items.length > 0 ? (
          <Button title="Editar" variant="secondary" onPress={startEditing} />
        ) : null}
      </View>
      {scoring.error ? (
        <ThemedText themeColor="textSecondary">{scoring.error.message}</ThemedText>
      ) : null}
      {!scoring.data && !scoring.error ? <Loading variant="text" /> : null}
      {scoring.data ? (
        <ThemedText type="small" themeColor="textSecondary">
          {summary}
          {canEdit && !editing ? ' Você pode mudar os valores até o draft começar.' : ''}
          {editing ? ' Cada valor vai de -10 a +10.' : ''}
        </ThemedText>
      ) : null}

      {shown.map((item) => {
        const changed = item.points !== item.defaultPoints;
        return (
          <View key={item.scoutCode} style={[styles.row, { borderTopColor: theme.border }]}>
            <ThemedText type="smallBold" style={styles.code}>
              {item.shortCode}
            </ThemedText>
            <View style={styles.flex}>
              <ThemedText type="small">{item.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {positionsText(item.positions)}
                {changed || editing ? ` · padrão ${formatScoutPoints(item.defaultPoints)}` : ''}
              </ThemedText>
            </View>
            {editing ? (
              <TextInput
                accessibilityLabel={`Pontos de ${item.name}`}
                value={draft[item.scoutCode] ?? ''}
                onChangeText={(text) => setDraft((d) => ({ ...d, [item.scoutCode]: text }))}
                keyboardType="numbers-and-punctuation"
                maxLength={6}
                selectTextOnFocus
                style={[
                  styles.input,
                  {
                    color: theme.text,
                    backgroundColor: theme.background,
                    borderColor:
                      parseScoutPoints(draft[item.scoutCode] ?? '') === null
                        ? theme.danger
                        : theme.border,
                    fontFamily: Fonts.sans,
                  },
                ]}
              />
            ) : (
              <ThemedText
                type="smallBold"
                style={[
                  styles.value,
                  { color: item.points < 0 ? theme.danger : theme.primary },
                  changed && { textDecorationLine: 'underline' },
                ]}>
                {formatScoutPoints(item.points)}
              </ThemedText>
            )}
          </View>
        );
      })}

      {!editing && items.length > 6 ? (
        <Button
          title={expanded ? 'Mostrar menos' : `Ver os ${items.length} scouts`}
          variant="secondary"
          onPress={() => setExpanded((v) => !v)}
        />
      ) : null}

      {error ? <ThemedText style={{ color: theme.danger }}>{error}</ThemedText> : null}

      {editing ? (
        <View style={styles.wrap}>
          <Button title="Salvar pontuação" loading={saving} onPress={saveDraft} />
          <Button title="Cancelar" variant="secondary" onPress={() => setEditing(false)} />
          {custom > 0 ? (
            <Button
              title="Voltar ao padrão"
              variant="secondary"
              disabled={saving}
              onPress={resetDefaults}
            />
          ) : null}
        </View>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.three, borderRadius: Radius.large, gap: Spacing.two },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  flex: { flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  code: { width: 32 },
  value: { minWidth: 48, textAlign: 'right', fontVariant: ['tabular-nums'] },
  input: {
    width: 72,
    minHeight: 40,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.small,
    borderWidth: 1,
    fontSize: 16,
    textAlign: 'right',
  },
});
