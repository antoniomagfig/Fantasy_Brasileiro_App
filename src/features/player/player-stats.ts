import type { PlayerDetailDto } from '@/api/generated';

import { formatPoints } from '@/features/league/components/player-badge';

export type StatItem = { label: string; value: string };

type Totals = PlayerDetailDto['scoutTotals'];

const sum = (totals: Totals, ...codes: string[]) =>
  totals.filter((t) => codes.includes(t.code)).reduce((n, t) => n + t.qty, 0);

/**
 * Números da temporada que mais dizem sobre cada posição, só das rodadas já
 * disputadas: goleiro por defesas e jogos sem sofrer gol; defensor por
 * desarmes e saldo; meia e atacante por gols, assistências e finalizações.
 */
export function positionStats(position: string, totals: Totals): StatItem[] {
  const n = (...codes: string[]) => String(sum(totals, ...codes));
  switch (position) {
    case 'GOL':
      return [
        { label: 'Defesas', value: n('SAVE') },
        { label: 'Sem sofrer gol', value: n('CLEAN_SHEET') },
        { label: 'Gols sofridos', value: n('GOAL_CONCEDED') },
        { label: 'Pênaltis def.', value: n('PENALTY_SAVE') },
      ];
    case 'ZAG':
    case 'LAT':
      return [
        { label: 'Desarmes', value: n('TACKLE') },
        { label: 'Sem sofrer gol', value: n('CLEAN_SHEET') },
        { label: 'Gols', value: n('GOAL') },
        { label: 'Assistências', value: n('ASSIST') },
      ];
    case 'MEI':
      return [
        { label: 'Gols', value: n('GOAL') },
        { label: 'Assistências', value: n('ASSIST') },
        { label: 'Desarmes', value: n('TACKLE') },
        { label: 'Faltas sofridas', value: n('FOUL_DRAWN') },
      ];
    default:
      return [
        { label: 'Gols', value: n('GOAL') },
        { label: 'Assistências', value: n('ASSIST') },
        {
          label: 'Finalizações',
          value: n('GOAL', 'SHOT_ON_TARGET', 'SHOT_OFF_TARGET', 'SHOT_ON_POST'),
        },
        { label: 'Faltas sofridas', value: n('FOUL_DRAWN') },
      ];
  }
}

/** Pontos, média e jogos: o resumo de cima da ficha. */
export function summaryStats(data: PlayerDetailDto): StatItem[] {
  return [
    { label: 'Pontos', value: formatPoints(data.totalPoints) },
    { label: 'Média', value: formatPoints(data.average) },
    { label: 'Jogos', value: String(data.roundsPlayed) },
  ];
}
