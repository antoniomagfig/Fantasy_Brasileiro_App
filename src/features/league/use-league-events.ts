import type { RealtimeChannel } from '@supabase/supabase-js';
import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import { refreshMarket } from '@/features/market/market-store';
import { supabase } from '@/lib/supabase';

/**
 * Eventos da competição (veja GET /v1/leagues/{id}/matchups no Swagger):
 * round_locked e round_closed no canal league:{liga}; scores_updated no
 * canal live:{liga}. Os dois são privados (só membros da liga). Os
 * movimentos de elenco (player_added, player_dropped, trade_accepted) e o
 * mata-mata (playoffs_updated, league_finished) também chegam no league:{liga},
 * assim como league_deleted (o comissário excluiu a liga: o GET dá 404) e
 * market_changed (o admin abriu ou fechou o mercado de todas as ligas).
 */
export type LeagueEvent =
  | 'round_locked'
  | 'round_closed'
  | 'scores_updated'
  | 'player_added'
  | 'player_dropped'
  | 'trade_accepted'
  | 'playoffs_updated'
  | 'league_finished'
  | 'league_deleted'
  | 'market_changed';

const LEAGUE_CHANNEL_EVENTS = [
  'round_locked',
  'round_closed',
  'player_added',
  'player_dropped',
  'trade_accepted',
  'playoffs_updated',
  'league_finished',
  'league_deleted',
  'market_changed',
] as const;

export type RealtimeStatus = 'off' | 'connecting' | 'on' | 'error';

/** Sem tempo real, refaz o GET neste intervalo. */
const POLL_MS = 20_000;
/** Com tempo real, um GET de vez em quando, por garantia. */
const SAFETY_POLL_MS = 60_000;

/**
 * Chama onChange quando algo da liga pode ter mudado: evento do Realtime,
 * reconexão do canal, app de volta para a frente ou o GET periódico (mais
 * espaçado quando o Realtime está de pé). Sem Supabase (modo dev), só o GET
 * periódico.
 */
export function useLeagueEvents(
  leagueId: string | null,
  onChange: (event: LeagueEvent | 'poll') => void,
): RealtimeStatus {
  const [realtime, setRealtime] = useState<RealtimeStatus>(supabase ? 'connecting' : 'off');
  const handler = useRef(onChange);
  useEffect(() => {
    handler.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const client = supabase;
    if (!client || !leagueId) return;
    const channels: RealtimeChannel[] = [];
    let cancelled = false;

    (async () => {
      await client.realtime.setAuth().catch(() => undefined);
      if (cancelled) return;
      const league = client.channel(`league:${leagueId}`, { config: { private: true } });
      for (const event of LEAGUE_CHANNEL_EVENTS) {
        league.on('broadcast', { event }, () => handler.current(event));
      }
      const live = client
        .channel(`live:${leagueId}`, { config: { private: true } })
        .on('broadcast', { event: 'scores_updated' }, () => handler.current('scores_updated'));
      channels.push(league, live);
      league.subscribe((status) => {
        if (cancelled) return;
        if (status === 'SUBSCRIBED') {
          setRealtime('on');
          // Pode ter perdido eventos enquanto conectava.
          handler.current('poll');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setRealtime('error');
        } else if (status === 'CLOSED') {
          setRealtime('connecting');
        }
      });
      live.subscribe();
    })();

    return () => {
      cancelled = true;
      for (const channel of channels) void client.removeChannel(channel);
    };
  }, [leagueId]);

  useEffect(() => {
    if (!leagueId) return;
    const every = realtime === 'on' ? SAFETY_POLL_MS : POLL_MS;
    const timer = setInterval(() => handler.current('poll'), every);
    return () => clearInterval(timer);
  }, [leagueId, realtime]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') handler.current('poll');
    });
    return () => sub.remove();
  }, []);

  return realtime;
}

type LeagueLive = {
  realtime: RealtimeStatus;
  /** Sobe a cada mudança possível da liga (evento, reconexão, GET periódico). */
  tick: number;
  /** Sobe só quando muda escalação ou rodada (não no placar ao vivo). */
  roundTick: number;
};

const LeagueLiveContext = createContext<LeagueLive>({ realtime: 'off', tick: 0, roundTick: 0 });

/**
 * Um par de canais por liga para a tela inteira: as partes da tela leem
 * tick/roundTick com useLeagueLive e refazem o GET quando sobem.
 */
export function LeagueLiveProvider({
  leagueId,
  children,
}: {
  leagueId: string;
  children: ReactNode;
}) {
  const [tick, setTick] = useState(0);
  const [roundTick, setRoundTick] = useState(0);
  const realtime = useLeagueEvents(leagueId, (event) => {
    // O mercado é global, mas o aviso de que ele mudou chega pelo canal da liga.
    if (event === 'market_changed' || event === 'round_locked' || event === 'round_closed') {
      void refreshMarket();
    }
    setTick((n) => n + 1);
    if (event !== 'scores_updated') setRoundTick((n) => n + 1);
  });
  const value = useMemo(() => ({ realtime, tick, roundTick }), [realtime, tick, roundTick]);
  return createElement(LeagueLiveContext.Provider, { value }, children);
}

export function useLeagueLive(): LeagueLive {
  return useContext(LeagueLiveContext);
}
