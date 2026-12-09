import { useState, type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { api } from '@/api/client';
import type { MyLeagueDto } from '@/api/generated';
import { Chip } from '@/components/chip';
import { EmptyState } from '@/components/empty-state';
import { Spacing } from '@/constants/theme';

import { useApi } from './use-api';
import { LeagueLiveProvider } from './use-league-events';

/** Liga escolhida por último, para as abas Meu time e Tabela abrirem na mesma. */
let lastLeagueId: string | null = null;

const ACTIVE: MyLeagueDto['status'][] = ['regular', 'playoffs', 'finished'];

/**
 * Escolhe uma das ligas do usuário que já passaram do draft e mostra o
 * conteúdo dela (com os eventos da liga ligados).
 */
export function LeaguePicker({
  emptyTitle,
  initialLeagueId,
  children,
}: {
  emptyTitle: string;
  /** Liga que abre primeiro (ex.: vinda de uma notificação). */
  initialLeagueId?: string;
  children(league: MyLeagueDto & { teamId: string | null }): ReactNode;
}) {
  const me = useApi(() => api.meMe(), 'me');
  const [selected, setSelected] = useState<string | null>(initialLeagueId ?? lastLeagueId);

  if (!me.data) {
    return me.error ? (
      <EmptyState title={emptyTitle} description={`Não deu para carregar: ${me.error.message}`} />
    ) : (
      <ActivityIndicator />
    );
  }

  const leagues = me.data.leagues.filter((l) => ACTIVE.includes(l.status));
  if (leagues.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description="Nenhuma liga sua passou do draft ainda. Quando o draft terminar, ela aparece aqui."
      />
    );
  }

  const league = leagues.find((l) => l.id === selected) ?? leagues[0];

  return (
    <View style={styles.gap}>
      {leagues.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.chips}>
            {leagues.map((l) => (
              <Chip
                key={l.id}
                label={l.name}
                selected={l.id === league.id}
                onPress={() => {
                  lastLeagueId = l.id;
                  setSelected(l.id);
                }}
              />
            ))}
          </View>
        </ScrollView>
      ) : null}
      <LeagueLiveProvider key={league.id} leagueId={league.id}>
        {children(league)}
      </LeagueLiveProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  chips: { flexDirection: 'row', gap: Spacing.two },
});
