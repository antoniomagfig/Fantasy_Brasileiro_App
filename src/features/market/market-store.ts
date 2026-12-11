import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { api } from '@/api/client';
import type { FreeAgencyWindowDto } from '@/api/generated';

/**
 * Estado efetivo do mercado (GET /v1/market), compartilhado pelo app
 * inteiro: vale para todas as ligas, então o selo do cabeçalho e a faixa da
 * liga leem daqui. Refeito ao entrar, ao voltar para o app, a cada minuto,
 * no horário em que o mercado abre ou fecha, e quando chega market_changed,
 * round_locked ou round_closed no canal de uma liga aberta.
 */
let market: FreeAgencyWindowDto | null = null;
const listeners = new Set<() => void>();

function emit(next: FreeAgencyWindowDto | null) {
  market = next;
  for (const l of listeners) l();
}

const POLL_MS = 60_000;
/** Folga depois do horário, para o relógio do servidor já ter passado. */
const EDGE_SLACK_MS = 3_000;
/** setTimeout estoura acima de ~24 dias; o GET a cada minuto cobre o resto. */
const MAX_TIMER_MS = 2_000_000_000;

let edgeTimer: ReturnType<typeof setTimeout> | null = null;

/** Agenda um GET para o instante em que o mercado abre ou fecha sozinho. */
function scheduleEdge(w: FreeAgencyWindowDto) {
  if (edgeTimer) clearTimeout(edgeTimer);
  edgeTimer = null;
  const edge = w.open ? w.closesAt : w.opensAt;
  if (!edge) return;
  // Mede pelo relógio do servidor, que pode diferir do aparelho.
  const wait = Date.parse(edge) - Date.parse(w.serverNow) + EDGE_SLACK_MS;
  if (!Number.isFinite(wait) || wait <= 0 || wait > MAX_TIMER_MS) return;
  edgeTimer = setTimeout(() => void refreshMarket(), wait);
}

let inFlight: Promise<void> | null = null;

export function refreshMarket(): Promise<void> {
  inFlight ??= api
    .freeAgencyMarketState()
    .then((w) => {
      emit(w);
      scheduleEdge(w);
    })
    // Sem temporada sincronizada (409) ou sem rede: o selo some até dar certo.
    .catch(() => undefined)
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

export function useMarketStatus(): FreeAgencyWindowDto | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => market,
    () => market,
  );
}

/** Mantém o estado em dia enquanto o usuário está logado. */
export function useMarketPolling(enabled: boolean) {
  useEffect(() => {
    if (!enabled) {
      if (edgeTimer) clearTimeout(edgeTimer);
      edgeTimer = null;
      emit(null);
      return;
    }
    void refreshMarket();
    const timer = setInterval(() => void refreshMarket(), POLL_MS);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshMarket();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [enabled]);
}
