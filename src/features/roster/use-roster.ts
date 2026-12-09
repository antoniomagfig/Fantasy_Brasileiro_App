import { useMemo } from 'react';

import { api } from '@/api/client';
import type { LineupPlayerDto } from '@/api/generated';
import { useApi } from '@/features/league/use-api';
import { useLeagueLive } from '@/features/league/use-league-events';

export type RosterPlayer = LineupPlayerDto & { role: 'starter' | 'bench' };

const ORDER: Record<string, number> = { GOL: 0, LAT: 1, ZAG: 2, MEI: 3, ATA: 4 };

/**
 * Elenco de um time (titulares + banco, pela escalação, que qualquer membro
 * da liga vê). Recarrega quando o elenco ou a rodada mudam.
 */
export function useRoster(teamId: string | null) {
  const { roundTick } = useLeagueLive();
  const lineup = useApi(
    teamId ? () => api.lineupGet(teamId) : null,
    `roster:${teamId ?? ''}`,
    roundTick,
  );
  const players = useMemo<RosterPlayer[]>(() => {
    if (!lineup.data) return [];
    return [
      ...lineup.data.starters.map((p) => ({ ...p, role: 'starter' as const })),
      ...lineup.data.bench.map((p) => ({ ...p, role: 'bench' as const })),
    ].sort(
      (a, b) => (ORDER[a.position] ?? 9) - (ORDER[b.position] ?? 9) || a.name.localeCompare(b.name),
    );
  }, [lineup.data]);
  return { ...lineup, players };
}
