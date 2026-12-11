import { toApiError } from '@/api/client';
import { formatKickoff } from '@/features/league/format';

/** Por que a janela da free agency está fechada (FreeAgencyWindowDto.reason). */
export function windowClosedText(
  reason: string | null,
  opensAt: string | null,
  closesAt: string | null,
): string {
  switch (reason) {
    case 'ADMIN_CLOSED':
      return 'O mercado está fechado pela administração do jogo. Contratações, dispensas e aceites de troca voltam quando ele reabrir.';
    case 'ROUND_IN_PROGRESS':
      return 'A rodada está em andamento. A free agency reabre 10h depois que a rodada fechar.';
    case 'NOT_OPEN_YET':
      return opensAt
        ? `A rodada fechou. A free agency abre ${formatKickoff(opensAt)}.`
        : 'A rodada fechou. A free agency abre 10h depois do fechamento.';
    case 'NO_OPEN_ROUND':
      return closesAt
        ? 'A próxima rodada já devia ter travado. Tente de novo em instantes.'
        : 'Não há próxima rodada no calendário, então a free agency está fechada.';
    default:
      return 'A free agency está fechada agora.';
  }
}

function firstDetail(data: unknown): Record<string, unknown> | null {
  if (!data || typeof data !== 'object' || !('details' in data)) return null;
  const details = (data as { details?: unknown }).details;
  if (!Array.isArray(details) || !details[0] || typeof details[0] !== 'object') return null;
  return details[0] as Record<string, unknown>;
}

function code(data: unknown): string | null {
  if (!data || typeof data !== 'object' || !('code' in data)) return null;
  const value = (data as { code?: unknown }).code;
  return typeof value === 'string' ? value : null;
}

const str = (v: unknown) => (typeof v === 'string' ? v : null);

/**
 * Mensagem clara para os erros de contratar, dispensar e trocar. O backend
 * já responde em português, mas com datas em ISO; aqui elas viram horário
 * local e cada código ganha uma explicação do que fazer.
 */
export function rosterErrorMessage(error: unknown, rosterSize?: number): string {
  const err = toApiError(error);
  const detail = firstDetail(err.data);
  switch (code(err.data)) {
    case 'WINDOW_CLOSED':
      return windowClosedText(str(detail?.reason), str(detail?.opensAt), str(detail?.closesAt));
    case 'PLAYER_BLOCKED': {
      const until = str(detail?.blockedUntil);
      return until
        ? `Você dispensou esse jogador há menos de 24 h. Ele só pode voltar para o seu time ${formatKickoff(until)}.`
        : 'Você dispensou esse jogador há menos de 24 h e ainda não pode contratá-lo de novo.';
    }
    case 'PLAYER_TAKEN':
      return err.message.includes('antes')
        ? 'Outro time contratou esse jogador antes de você.'
        : err.message;
    case 'ROSTER_FULL':
      // Nas trocas, o backend diz qual elenco estouraria.
      if (err.message.includes('tamanho máximo')) {
        return `${err.message}. Equilibre o número de jogadores de cada lado.`;
      }
      return `Elenco cheio${rosterSize ? ` (${rosterSize} jogadores)` : ''}. Escolha alguém para dispensar na mesma operação.`;
    case 'PLAYER_NOT_AVAILABLE':
      return 'Esse jogador não está disponível (fora da Série A ou time sem dono).';
    case 'NOT_ON_ROSTER':
      return 'Algum jogador já não está mais no elenco. Atualize a tela e tente de novo.';
    case 'TEAM_FROZEN':
      return 'Seu time foi eliminado: o elenco está congelado até o fim da liga.';
    case 'LEAGUE_NOT_ACTIVE':
      return 'A liga não está em andamento, então o elenco não muda.';
    case 'TRADES_CLOSED':
      return 'Trocas só valem na fase de liga. No mata-mata, só a free agency.';
    case 'ROUND_LOCKED':
      return 'A rodada está em andamento. A troca só pode ser aceita depois que ela fechar.';
    case 'TRADE_NOT_PENDING':
      return 'Essa proposta não está mais pendente. A lista foi atualizada.';
    case 'TRADE_INVALID':
      return 'Um dos jogadores saiu do elenco, então a proposta foi invalidada.';
    case 'PHASE_NOT_ALLOWED':
      return 'Essa movimentação não vale na fase atual da liga.';
    default:
      return err.message;
  }
}
