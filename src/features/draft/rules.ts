/**
 * Regras do draft que a tela precisa saber sem perguntar ao servidor:
 * ordem snake e quais posições ainda deixam o elenco fechar uma formação.
 * Espelham src/draft/draft-rules.ts do backend; quem decide de verdade é o
 * servidor (FORMATION_IMPOSSIBLE), isto só evita o toque inútil.
 */

export const POSITIONS = ['GOL', 'LAT', 'ZAG', 'MEI', 'ATA'] as const;
export type Position = (typeof POSITIONS)[number];
export type PositionCounts = Record<Position, number>;

export const POSITION_LABELS: Record<Position, string> = {
  GOL: 'Goleiro',
  LAT: 'Lateral',
  ZAG: 'Zagueiro',
  MEI: 'Meia',
  ATA: 'Atacante',
};

/** Formações do Cartola (iguais às de GET /v1/formations). */
export const FORMATIONS: Record<string, PositionCounts> = {
  '3-4-3': { GOL: 1, ZAG: 3, LAT: 0, MEI: 4, ATA: 3 },
  '3-5-2': { GOL: 1, ZAG: 3, LAT: 0, MEI: 5, ATA: 2 },
  '4-3-3': { GOL: 1, ZAG: 2, LAT: 2, MEI: 3, ATA: 3 },
  '4-4-2': { GOL: 1, ZAG: 2, LAT: 2, MEI: 4, ATA: 2 },
  '4-5-1': { GOL: 1, ZAG: 2, LAT: 2, MEI: 5, ATA: 1 },
  '5-3-2': { GOL: 1, ZAG: 3, LAT: 2, MEI: 3, ATA: 2 },
  '5-4-1': { GOL: 1, ZAG: 3, LAT: 2, MEI: 4, ATA: 1 },
};

export function isPosition(value: string): value is Position {
  return (POSITIONS as readonly string[]).includes(value);
}

export function countPositions(positions: Iterable<string>): PositionCounts {
  const counts: PositionCounts = { GOL: 0, LAT: 0, ZAG: 0, MEI: 0, ATA: 0 };
  for (const p of positions) if (isPosition(p)) counts[p]++;
  return counts;
}

/** Rodada do draft (1 a 18) de uma escolha. */
export function draftRound(pickNo: number, teams: number): number {
  return Math.ceil(pickNo / teams);
}

/** Snake: rodada ímpar vai do slot 1 ao N; a par volta do N ao 1. */
export function slotForPick(pickNo: number, teams: number): number {
  const round = draftRound(pickNo, teams);
  const index = (pickNo - 1) % teams;
  return round % 2 === 1 ? index + 1 : teams - index;
}

/** "3.07": rodada 3, sétima escolha da rodada. */
export function pickLabel(pickNo: number, teams: number): string {
  const inRound = ((pickNo - 1) % teams) + 1;
  return `${draftRound(pickNo, teams)}.${String(inRound).padStart(2, '0')}`;
}

/** Próximas escolhas do time a partir de fromPickNo (inclusive). */
export function nextPicksForSlot(
  slot: number,
  teams: number,
  fromPickNo: number,
  totalPicks: number,
  limit = 2,
): number[] {
  const out: number[] = [];
  for (let n = fromPickNo; n <= totalPicks && out.length < limit; n++) {
    if (slotForPick(n, teams) === slot) out.push(n);
  }
  return out;
}

function missingFor(formation: PositionCounts, counts: PositionCounts): number {
  let missing = 0;
  for (const p of POSITIONS) missing += Math.max(0, formation[p] - counts[p]);
  return missing;
}

/** Formações que o elenco ainda consegue fechar com as escolhas que faltam. */
export function possibleFormations(counts: PositionCounts, picksLeft: number): string[] {
  return Object.entries(FORMATIONS)
    .filter(([, need]) => missingFor(need, counts) <= picksLeft)
    .map(([code]) => code);
}

/** Posições que o time pode escolher agora sem travar a formação. */
export function allowedPositions(
  counts: PositionCounts,
  picksMade: number,
  rosterSize: number,
): Position[] {
  const picksLeftAfter = rosterSize - picksMade - 1;
  if (picksLeftAfter < 0) return [];
  return POSITIONS.filter(
    (p) => possibleFormations({ ...counts, [p]: counts[p] + 1 }, picksLeftAfter).length > 0,
  );
}
