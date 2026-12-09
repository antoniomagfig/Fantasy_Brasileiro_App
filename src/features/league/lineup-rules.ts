/**
 * Regras da escalação que a tela aplica sem perguntar ao servidor: trocar
 * a formação e trocar titular por reserva da mesma posição. Espelham
 * checkLineup do backend (src/competition/competition-rules.ts); quem decide
 * de verdade é o PUT (INVALID_LINEUP).
 */
import { LineupDtoFormation, type LineupPlayerDto } from '@/api/generated';
import { FORMATIONS, POSITIONS, type Position } from '@/features/draft/rules';

export type FormationCode = LineupDtoFormation;
export const FORMATION_CODES = Object.values(LineupDtoFormation);

export type LineupDraft = {
  formation: FormationCode;
  starters: LineupPlayerDto[];
  bench: LineupPlayerDto[];
};

/** Status que tiram o jogador da rodada com certeza ou quase. */
const STATUS_RANK: Record<LineupPlayerDto['status'], number> = {
  active: 0,
  doubtful: 1,
  suspended: 2,
  injured: 2,
  left: 3,
};

/**
 * Muda a formação mantendo quem já era titular sempre que der. Se a posição
 * pede mais gente, sobe do banco quem está em melhores condições; se pede
 * menos, desce o último titular da posição.
 */
export function applyFormation(lineup: LineupDraft, formation: FormationCode): LineupDraft {
  const need = FORMATIONS[formation];
  const starters: LineupPlayerDto[] = [];
  let bench = [...lineup.bench];
  const demoted: LineupPlayerDto[] = [];

  for (const pos of POSITIONS) {
    const current = lineup.starters.filter((p) => p.position === pos);
    const keep = current.slice(0, need[pos]);
    demoted.push(...current.slice(need[pos]));
    const candidates = bench
      .filter((p) => p.position === pos)
      .sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status]);
    const promoted = candidates.slice(0, Math.max(0, need[pos] - keep.length));
    const promotedIds = new Set(promoted.map((p) => p.playerId));
    bench = bench.filter((p) => !promotedIds.has(p.playerId));
    starters.push(...keep, ...promoted);
  }
  return { formation, starters, bench: [...bench, ...demoted] };
}

/** Troca um titular por um reserva (mesma posição). */
export function swapPlayers(lineup: LineupDraft, starterId: string, benchId: string): LineupDraft {
  const starter = lineup.starters.find((p) => p.playerId === starterId);
  const reserve = lineup.bench.find((p) => p.playerId === benchId);
  if (!starter || !reserve || starter.position !== reserve.position) return lineup;
  return {
    formation: lineup.formation,
    starters: lineup.starters.map((p) => (p.playerId === starterId ? reserve : p)),
    bench: lineup.bench.map((p) => (p.playerId === benchId ? starter : p)),
  };
}

/**
 * Titulares de uma posição na ordem em que aparecem, com null nos buracos
 * (o elenco não tem gente suficiente da posição: o buraco pontua 0).
 */
export function slotsFor(lineup: LineupDraft, position: Position): (LineupPlayerDto | null)[] {
  const players = lineup.starters.filter((p) => p.position === position);
  const need = FORMATIONS[lineup.formation][position];
  return Array.from({ length: Math.max(need, players.length) }, (_, i) => players[i] ?? null);
}

/** Avisos que não impedem salvar: titular contundido, suspenso, fora do clube. */
export function lineupWarnings(lineup: LineupDraft): string[] {
  const out: string[] = [];
  for (const p of lineup.starters) {
    if (p.status === 'injured') out.push(`${p.name} está contundido.`);
    else if (p.status === 'suspended') out.push(`${p.name} está suspenso.`);
    else if (p.status === 'left') out.push(`${p.name} saiu do clube.`);
  }
  const holes = POSITIONS.reduce(
    (n, pos) => n + slotsFor(lineup, pos).filter((s) => s === null).length,
    0,
  );
  if (holes > 0) {
    out.push(
      holes === 1
        ? 'Falta 1 titular: o elenco não tem jogador da posição (vale 0).'
        : `Faltam ${holes} titulares: o elenco não tem jogadores das posições (valem 0).`,
    );
  }
  return out;
}

export function sameLineup(a: LineupDraft, b: LineupDraft): boolean {
  if (a.formation !== b.formation || a.starters.length !== b.starters.length) return false;
  const ids = new Set(a.starters.map((p) => p.playerId));
  return b.starters.every((p) => ids.has(p.playerId));
}
