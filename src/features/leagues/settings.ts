/**
 * Limites da configuração da liga, os mesmos do backend (league-rules.ts).
 * O servidor confere tudo de novo; aqui servem para o formulário não deixar
 * mandar o que vai voltar com erro.
 */

export const ROUNDS_PER_SEASON = 38;
export const MIN_TEAMS = 4;
export const MAX_TEAMS = 12;
export const DEFAULT_TEAMS = 10;
export const MIN_PICK_SECONDS = 15;
export const MAX_PICK_SECONDS = 60;
export const DEFAULT_PICK_SECONDS = 30;
export const PICK_SECONDS_STEP = 5;
export const STARTERS = 11;
/** Elenco: 11 titulares + 4 a 7 reservas, todos escolhidos no draft. */
export const MIN_ROSTER_SIZE = 15;
export const MAX_ROSTER_SIZE = 18;
export const DEFAULT_ROSTER_SIZE = 18;

export type PlayoffFormat = 'semi' | 'quarters';

export type LeagueSettingsInput = {
  size: number;
  pickSeconds: number;
  playoffFormat: PlayoffFormat;
  /** null = a primeira rodada ainda aberta (o servidor escolhe). */
  startRound: number | null;
  rosterSize: number;
  /** Pausa no fim de cada rodada do draft; a próxima começa pelo comissário ou com todos prontos. */
  draftRoundBreak: boolean;
};

export const DEFAULT_SETTINGS: LeagueSettingsInput = {
  size: DEFAULT_TEAMS,
  pickSeconds: DEFAULT_PICK_SECONDS,
  playoffFormat: 'semi',
  startRound: null,
  rosterSize: DEFAULT_ROSTER_SIZE,
  draftRoundBreak: true,
};

/** Fase de liga só ida: N-1 rodadas, ou N quando N é ímpar (folga). */
export function leaguePhaseRounds(size: number): number {
  return size % 2 === 0 ? size - 1 : size;
}

export function totalRounds(size: number, format: PlayoffFormat): number {
  return leaguePhaseRounds(size) + (format === 'quarters' ? 3 : 2);
}

/** Última rodada em que a liga pode começar para terminar até a 38. */
export function latestStartRound(size: number, format: PlayoffFormat): number {
  return ROUNDS_PER_SEASON - totalRounds(size, format) + 1;
}

/** Quartas só com 8 times ou mais. */
export function canHaveQuarters(size: number): boolean {
  return size >= 8;
}

/** Ajusta campos que deixaram de valer depois de uma mudança (ex.: 6 times com quartas). */
export function normalizeSettings(s: LeagueSettingsInput): LeagueSettingsInput {
  const playoffFormat = canHaveQuarters(s.size) ? s.playoffFormat : 'semi';
  const latest = latestStartRound(s.size, playoffFormat);
  const startRound = s.startRound === null ? null : Math.min(s.startRound, latest);
  return { ...s, playoffFormat, startRound };
}

/** "9 rodadas de fase de liga + semifinal e final". */
export function describeLength(size: number, format: PlayoffFormat): string {
  const phase = leaguePhaseRounds(size);
  const bye = size % 2 === 1 ? ' (cada time folga uma)' : '';
  const playoffs = format === 'quarters' ? 'quartas, semifinal e final' : 'semifinal e final';
  return `${phase} rodadas de fase de liga${bye} + ${playoffs}: ${totalRounds(size, format)} rodadas no total.`;
}

/** "Elenco de 18 (11 titulares + 7 reservas)". */
export function describeRoster(rosterSize: number): string {
  return `Elenco de ${rosterSize} (${STARTERS} titulares + ${rosterSize - STARTERS} reservas)`;
}
