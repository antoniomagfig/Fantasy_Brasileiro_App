import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { api, toApiError } from '@/api/client';
import type { FreeAgencyWindowDto, MarketModeDtoMode } from '@/api/generated';
import { Loading } from '@/components/loading';
import { SegmentedControl } from '@/components/segmented-control';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { formatKickoff } from '@/features/league/format';
import { useApi } from '@/features/league/use-api';
import { refreshMarket } from '@/features/market/market-store';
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
 * Mercado na tela Admin: controle global (todas as ligas) da free agency e
 * do aceite de trocas. Só para as contas de ADMIN_USER_IDS no backend.
 * A escalação trava sozinha antes do primeiro jogo da rodada, em qualquer
 * modo.
 */
export function AdminMarketCard({ onChanged }: { onChanged?(): void }) {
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
      // O selo do cabeçalho atualiza na hora, sem esperar o próximo GET.
      await Promise.all([market.refresh(), refreshMarket()]);
      onChanged?.();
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
        Vale para todas as ligas: contratações, dispensas e aceites de troca. A escalação trava
        sozinha antes do primeiro jogo da rodada.
      </ThemedText>
      <SegmentedControl options={OPTIONS} value={mode} onChange={(v) => void change(v)} />
      <ThemedText type="small" themeColor="textSecondary">
        {HELP[mode]}
      </ThemedText>
      {saving ? (
        <Loading variant="text" />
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
  status: { fontWeight: '600' },
});
