import type { FreeAgencyWindowDto } from '@/api/generated';
import { formatKickoff } from '@/features/league/format';

export function marketTitle(w: FreeAgencyWindowDto): string {
  return w.open ? 'Mercado aberto' : 'Mercado fechado';
}

/** Motivo ou horário, curto, para a faixa da liga e o selo. */
export function marketSummary(w: FreeAgencyWindowDto): string {
  if (w.open) {
    return w.closesAt ? `Fecha ${formatKickoff(w.closesAt)}` : 'Aberto até a trava da rodada';
  }
  switch (w.reason) {
    case 'ADMIN_CLOSED':
      return 'Pausado pela administração do jogo';
    case 'ROUND_IN_PROGRESS':
      return 'Rodada em andamento';
    case 'NOT_OPEN_YET':
      return w.opensAt ? `Abre ${formatKickoff(w.opensAt)}` : 'Abre às 10h depois da rodada';
    default:
      return 'Sem rodada aberta no calendário';
  }
}

/** O que dá e o que não dá para fazer agora, e quando muda. */
export function marketDetail(w: FreeAgencyWindowDto): string {
  if (w.open) {
    const until = w.closesAt
      ? ` até ${formatKickoff(w.closesAt)}, quando a rodada trava`
      : ' até a trava da rodada';
    return `Contratações, dispensas, trocas e escalação liberadas${until}.`;
  }
  switch (w.reason) {
    case 'ADMIN_CLOSED':
      return 'A administração do jogo pausou o mercado em todas as ligas: contratações, dispensas e aceites de troca voltam quando ela reabrir. Dá para propor trocas e mexer na escalação até a trava da rodada.';
    case 'ROUND_IN_PROGRESS':
      return w.mode === 'open'
        ? 'A rodada está em andamento: escalação, contratações e dispensas travadas. O mercado reabre assim que a rodada fechar.'
        : 'A rodada está em andamento: escalação, contratações e dispensas travadas. O mercado reabre às 10h do dia seguinte ao fechamento da rodada.';
    case 'NOT_OPEN_YET':
      return `A rodada fechou e o mercado abre ${
        w.opensAt ? formatKickoff(w.opensAt) : 'às 10h do dia seguinte'
      }. Até lá, dá para mexer na escalação, mas não contratar nem dispensar.`;
    default:
      return 'Não há próxima rodada no calendário, então contratações e dispensas estão fechadas.';
  }
}
