/**
 * Cores dos clubes para o escudo genérico (ClubBadge). O provedor (Cartola)
 * não manda cores, então a tabela é nossa, pela sigla que ele usa. Nada de
 * escudo oficial: são marcas registradas dos clubes.
 *
 * Série A 2026 primeiro, depois clubes que costumam subir.
 */

/** Desenho do escudo: liso, listras verticais, faixas horizontais, faixa diagonal ou meio a meio. */
export type ClubPattern = 'solid' | 'stripes' | 'hoops' | 'sash' | 'half';

export type ClubColors = {
  /** Cor de fundo do escudo e da faixa onde vai a sigla. */
  primary: string;
  /** Cor do desenho (listras, faixa) e do contorno. */
  secondary: string;
  /** Cor da sigla, sobre a primary. */
  ink: string;
  pattern: ClubPattern;
};

const BLACK = '#111111';
const WHITE = '#FFFFFF';

const c = (
  primary: string,
  secondary: string,
  ink: string,
  pattern: ClubPattern = 'solid',
): ClubColors => ({ primary, secondary, ink, pattern });

export const CLUB_COLORS: Record<string, ClubColors> = {
  // Série A 2026
  CAM: c(BLACK, WHITE, WHITE, 'stripes'), // Atlético-MG
  CAP: c('#C8102E', BLACK, WHITE, 'hoops'), // Athletico-PR
  BAH: c('#0055A4', '#E30613', WHITE, 'half'),
  BOT: c(BLACK, WHITE, WHITE, 'stripes'),
  CHA: c('#00843D', WHITE, WHITE), // Chapecoense
  COR: c(WHITE, BLACK, BLACK),
  CFC: c(WHITE, '#00573F', '#00573F', 'hoops'), // Coritiba
  CRU: c('#0038A8', WHITE, WHITE),
  FLA: c('#C8102E', BLACK, WHITE, 'hoops'),
  FLU: c('#7B1C2E', '#00663D', WHITE, 'stripes'),
  GRE: c('#0D80BF', BLACK, WHITE, 'stripes'),
  INT: c('#D50000', WHITE, WHITE),
  MIR: c('#F7D417', '#00843D', '#00843D'), // Mirassol
  PAL: c('#006437', WHITE, WHITE),
  RBB: c(WHITE, '#D6001C', '#D6001C'), // Red Bull Bragantino
  REM: c('#0A1F44', WHITE, WHITE), // Remo
  SAN: c(WHITE, BLACK, BLACK),
  SAO: c(WHITE, '#E30613', BLACK, 'hoops'),
  VAS: c(BLACK, WHITE, WHITE, 'sash'),
  VIT: c('#E30613', BLACK, WHITE, 'hoops'),
  // Outros que passam pela Série A
  ACG: c('#D50000', BLACK, WHITE, 'stripes'), // Atlético-GO
  AME: c('#00843D', BLACK, WHITE), // América-MG
  AVA: c('#0055A4', WHITE, WHITE, 'stripes'), // Avaí
  CEA: c(BLACK, WHITE, WHITE, 'stripes'),
  CRI: c('#F7D417', BLACK, BLACK), // Criciúma
  CUI: c('#00843D', '#F7D417', '#F7D417'), // Cuiabá
  FOR: c('#0033A0', '#E30613', WHITE, 'hoops'),
  GOI: c('#00843D', WHITE, WHITE),
  JUV: c('#00843D', WHITE, WHITE),
  PAY: c('#4FA4DC', WHITE, WHITE, 'stripes'), // Paysandu
  SPT: c('#D50000', BLACK, WHITE, 'hoops'), // Sport
};

/** Cores do clube pela sigla; null se não estiver na tabela. */
export function clubColors(shortName?: string | null): ClubColors | null {
  if (!shortName) return null;
  return CLUB_COLORS[shortName.trim().toUpperCase()] ?? null;
}
