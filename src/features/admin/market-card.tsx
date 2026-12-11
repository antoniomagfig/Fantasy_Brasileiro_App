import { useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { api, toApiError } from '@/api/client';
import type { FreeAgencyWindowDto, MarketModeDtoMode } from '@/api/generated';
import { SegmentedControl } from '@/components/segmented-control';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { formatKickoff } from '@/features/league/format';
import { useApi } from '@/features/league/use-api';
import { windowClosedText } from '@/features/roster/errors';
import { useTheme } from '@/hooks/use-theme';

const OPTIONS = [
  { value: 'auto', label: 'Automático' },
  { value: 'open', label: 'Aberto' },
  { value: 'closed', label: 'Fechado' },
] as const;

const HELP: Record<MarketModeDtoMode, string> = {
  auto: 'Segue o calendário: fecha sozinho na trava da rodada e reabre às 10h do dia seguinte ao fechamento.',
  open: 'Abre sem esperar as 10h depois do fechamento da rodada. Continua fechando sozinho enquanto a rodada está em andamento.',
  closed:
    'Contratações, dispensas e aceites de troca ficam parados em todas as ligas até você mudar. Propostas de troca ainda podem ser feitas.',
};

function status(w: FreeAgencyWindowDto): string {
  if (w.open) {
    return w.closesAt
      ? `Aberto agora. Fecha ${formatKickoff(w.closesAt)}, na trava da rodada.`
      : 'Aberto agora.';
  }
  if (w.reason === 'ADMIN_CLOSED') return 'Fechado agora, até você mudar.';
  return `Fechado agora. ${windowClosedText(w.reason, w.opensAt, w.closesAt)}`;
}

/**
 * Admin > Mercado: controle global (todas as ligas) da free agency e do
 * aceite de trocas. Só aparece para as contas de ADMIN_USER_IDS no backend.
 * A escalação trava sozinha antes do primeiro jogo da rodada, em qualquer
 * modo.
 */
export function AdminMarketCard() {
  const theme = useTheme();
  const market = useApi(() => api.freeAgencyMarketState(), 'admin-market');
  const [saving, setSaving] = useState<MarketModeDtoMode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mode = saving ?? market.data?.mode ?? 'auto';

  async function change(next: MarketModeDtoMode) {
    if (next === mode || saving) return;
    setSaving(next);
    setError(null);
    try {
      await api.freeAgencySetMarket({ mode: next });
      await market.refresh();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setSaving(null);
    }
  }

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="small" themeColor="textSecondary">
        ADMIN
      </ThemedText>
      <ThemedText type="subtitle">Mercado</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Vale para todas as ligas: contratações, dispensas e aceites de troca. A escalação trava
        sozinha antes do primeiro jogo da rodada.
      </ThemedText>
      <SegmentedControl options={OPTIONS} value={mode} onChange={(v) => void change(v)} />
      <ThemedText type="small" themeColor="textSecondary">
        {HELP[mode]}
      </ThemedText>
      {saving ? (
        <ActivityIndicator style={styles.start} />
      ) : market.data ? (
        <ThemedText
          type="small"
          style={[styles.status, { color: market.data.open ? theme.primary : theme.text }]}>
          {status(market.data)}
        </ThemedText>
      ) : market.error ? (
        <ThemedText style={{ color: theme.danger }}>{market.error.message}</ThemedText>
      ) : null}
      {error ? <ThemedText style={{ color: theme.danger }}>{error}</ThemedText> : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.three, borderRadius: Radius.large, gap: Spacing.two },
  start: { alignSelf: 'flex-start' },
  status: { fontWeight: '600' },
});
