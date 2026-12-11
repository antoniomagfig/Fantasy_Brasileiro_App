/**
 * Cores dos clubes para o escudo genérico (ClubBadge) e a camisa (Jersey). O provedor (Cartola)
 * não manda cores, então a tabela é nossa, pela sigla que ele usa. Nada de
 * escudo oficial, logo de fornecedor ou patrocinador: só cores e desenho.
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
  /** Camisa 1 do clube, desenhada na escalação. */
  kit: Kit;
};

/**
 * Padrão da camisa: lisa, listras verticais, faixas horizontais no corpo todo,
 * faixa(s) só no peito, meio a meio, faixa diagonal ou faixas nas laterais.
 */
export type KitPattern = 'solid' | 'stripes' | 'hoops' | 'chest' | 'half' | 'sash' | 'sides';

export type Kit = {
  /** Cor de fundo da camisa. */
  body: string;
  pattern: KitPattern;
  /**
   * Cores do desenho, na ordem em que aparecem (listras se alternam com o
   * fundo; em `chest` cada cor é uma faixa do peito).
   */
  trim: string[];
  collar: string;
  cuffs: string;
  /** Largura de cada listra/faixa (viewBox 48x44), para diferenciar camisas parecidas. */
  width?: number;
};

const BLACK = '#111111';
const WHITE = '#FFFFFF';

const kit = (
  body: string,
  pattern: KitPattern,
  trim: string[],
  collar: string,
  cuffs: string = collar,
  width?: number,
): Kit => ({ body, pattern, trim, collar, cuffs, width });

const c = (
  primary: string,
  secondary: string,
  ink: string,
  pattern: ClubPattern = 'solid',
  shirt?: Kit,
): ClubColors => ({
  primary,
  secondary,
  ink,
  pattern,
  // Sem camisa própria na tabela: a do escudo serve (cores e desenho iguais).
  kit: shirt ?? kitFromBadge(primary, secondary, pattern),
});

function kitFromBadge(primary: string, secondary: string, pattern: ClubPattern): Kit {
  return kit(primary, pattern, [secondary], secondary);
}

// Pares parecidos ficam diferentes de propósito: COR escudo branco liso x SAN
// escudo listrado (como o de verdade) e camisa com laterais pretas; CAM x BOT
// (escudo listrado x preto liso, listras largas x finas); FLA x CAP x VIT
// (faixas médias, largas com fundo preto, finas); PAL x CHA (lisa x laterais).
export const CLUB_COLORS: Record<string, ClubColors> = {
  // Série A 2026
  CAM: c(BLACK, WHITE, WHITE, 'stripes', kit(WHITE, 'stripes', [BLACK], BLACK)), // Atlético-MG
  CAP: c(
    '#C8102E',
    BLACK,
    WHITE,
    'half',
    kit(BLACK, 'hoops', ['#C8102E'], '#C8102E', '#C8102E', 6),
  ), // Athletico-PR
  BAH: c('#0055A4', '#E30613', WHITE, 'half', kit(WHITE, 'solid', [], '#0055A4', '#E30613')),
  BOT: c(BLACK, WHITE, WHITE, 'solid', kit(WHITE, 'stripes', [BLACK], BLACK, BLACK, 3)),
  CHA: c('#00843D', WHITE, WHITE, 'hoops', kit('#00843D', 'sides', [WHITE], WHITE)), // Chapecoense
  COR: c(WHITE, BLACK, BLACK, 'solid', kit(WHITE, 'solid', [], BLACK)),
  CFC: c(
    WHITE,
    '#00573F',
    '#00573F',
    'hoops',
    kit(WHITE, 'chest', ['#00573F', '#00573F'], '#00573F'),
  ), // Coritiba
  CRU: c('#0038A8', WHITE, WHITE, 'solid', kit('#0038A8', 'solid', [], WHITE)),
  FLA: c('#C8102E', BLACK, WHITE, 'hoops', kit('#C8102E', 'hoops', [BLACK], BLACK)),
  FLU: c(
    '#7B1C2E',
    '#00663D',
    WHITE,
    'stripes',
    kit('#7B1C2E', 'stripes', [WHITE, '#00663D', WHITE], WHITE),
  ),
  GRE: c(
    '#0D80BF',
    BLACK,
    WHITE,
    'stripes',
    kit('#0D80BF', 'stripes', [BLACK, WHITE, BLACK], BLACK),
  ),
  INT: c('#D50000', WHITE, WHITE, 'solid', kit('#D50000', 'solid', [], WHITE)),
  MIR: c('#F7D417', '#00843D', '#00843D', 'solid', kit('#F7D417', 'solid', [], '#00843D')), // Mirassol
  PAL: c('#006437', WHITE, WHITE, 'solid', kit('#006437', 'solid', [], WHITE)),
  RBB: c(WHITE, '#D6001C', '#D6001C', 'solid', kit(WHITE, 'solid', [], '#D6001C')), // Red Bull Bragantino
  REM: c('#0A1F44', WHITE, WHITE, 'solid', kit('#0A1F44', 'solid', [], WHITE)), // Remo
  SAN: c(WHITE, BLACK, BLACK, 'stripes', kit(WHITE, 'sides', [BLACK], WHITE, BLACK)),
  SAO: c(
    WHITE,
    '#E30613',
    BLACK,
    'hoops',
    kit(WHITE, 'chest', ['#E30613', BLACK], BLACK, '#E30613'),
  ),
  VAS: c(BLACK, WHITE, WHITE, 'sash', kit(BLACK, 'sash', [WHITE], WHITE)),
  VIT: c('#E30613', BLACK, WHITE, 'stripes', kit('#E30613', 'hoops', [BLACK], BLACK, BLACK, 3)),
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

/** Luminância relativa (WCAG) de uma cor #RRGGBB. */
export function luminance(hex: string): number {
  const n = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(n.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razão de contraste (WCAG) entre duas cores. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const INK_DARK = '#111111';
const INK_LIGHT = '#FFFFFF';

/**
 * Cor do número/posição estampado na camisa e, se a camisa tem desenho, a do
 * contorno em volta dele. O número segue o fundo (branco ou preto, o que der
 * mais contraste); o contorno é a cor oposta, para continuar legível quando
 * uma listra ou faixa passa por trás.
 */
export function kitInk(k: Kit): { ink: string; halo: string | null } {
  const light = contrast(INK_LIGHT, k.body) >= contrast(INK_DARK, k.body);
  const [ink, other] = light ? [INK_LIGHT, INK_DARK] : [INK_DARK, INK_LIGHT];
  return { ink, halo: k.pattern === 'solid' ? null : other };
}
