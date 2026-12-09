import type { MatchupDto } from '@/api/generated';

export type RoundOption = {
  number: number;
  /** Pior caso entre os confrontos: scheduled antes da trava, live, final. */
  status: MatchupDto['status'];
};

/** Rodadas da tabela da liga, em ordem, com o status de cada uma. */
export function roundOptions(schedule: readonly MatchupDto[]): RoundOption[] {
  const byRound = new Map<number, MatchupDto['status']>();
  for (const m of schedule) {
    const prev = byRound.get(m.round);
    // Uma rodada está "live" se algum confronto está; "final" só se todos estão.
    if (!prev || m.status === 'live' || (prev === 'final' && m.status !== 'final')) {
      byRound.set(m.round, m.status);
    }
  }
  return [...byRound.entries()]
    .sort(([a], [b]) => a - b)
    .map(([number, status]) => ({ number, status }));
}

/**
 * Rodada para abrir a tela: a ao vivo; senão, para confrontos ("next") a
 * próxima a jogar e para pontuação ("last") a última fechada.
 */
export function defaultRound(
  options: readonly RoundOption[],
  prefer: 'next' | 'last',
): number | null {
  const live = options.find((o) => o.status === 'live');
  if (live) return live.number;
  const finals = options.filter((o) => o.status === 'final');
  const next = options.find((o) => o.status === 'scheduled');
  const pick =
    prefer === 'next' ? (next ?? finals[finals.length - 1]) : (finals[finals.length - 1] ?? next);
  return pick?.number ?? null;
}

export const MATCHUP_STATUS_TEXT: Record<MatchupDto['status'], string> = {
  scheduled: 'Antes da trava',
  live: 'Ao vivo',
  final: 'Final',
};

export const STAGE_TEXT: Record<MatchupDto['stage'], string> = {
  league: 'Fase de liga',
  quarter: 'Quartas de final',
  semi: 'Semifinal',
  final: 'Final',
};
