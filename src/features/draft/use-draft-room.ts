import type { RealtimeChannel } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { api, toApiError, type ApiError } from '@/api/client';
import type { CurrentPickDto, DraftPickDto, DraftStateDto, LeagueDto } from '@/api/generated';
import { supabase } from '@/lib/supabase';

/** Eventos do canal draft:{league_id} (veja a descrição do GET do draft no Swagger). */
const DRAFT_EVENTS = [
  'draft_scheduled',
  'draft_order_drawn',
  'draft_ready_changed',
  'draft_started',
  'pick_made',
  'auto_draft_changed',
  'draft_paused',
  'draft_resumed',
  'draft_finished',
] as const;
type DraftEvent = (typeof DRAFT_EVENTS)[number];

type EventPayload = {
  leagueId?: string;
  version?: number;
  status?: DraftStateDto['status'];
  serverNow?: string;
  currentPick?: CurrentPickDto | null;
  pick?: Omit<DraftPickDto, 'pickedAt'>;
  teamId?: string;
  autoDraft?: boolean;
  /** auto_draft_changed: todos os times estão no automático (draft simulado). */
  simulated?: boolean;
  ready?: boolean;
  readyAt?: string | null;
};

/** Sem tempo real (sem Supabase ou canal caído), refaz o GET neste intervalo. */
const POLL_MS = 3_000;
/** Com tempo real, um GET de vez em quando, por garantia. */
const SAFETY_POLL_MS = 30_000;

export type RealtimeStatus = 'off' | 'connecting' | 'on' | 'error';

export type DraftRoom = {
  league: LeagueDto | null;
  draft: DraftStateDto | null;
  loading: boolean;
  error: ApiError | null;
  realtime: RealtimeStatus;
  /** Times com alguém com a sala aberta agora (Presence do Realtime); null = sem como saber. */
  onlineTeamIds: ReadonlySet<string> | null;
  /** Diferença (ms) entre o relógio do servidor e o do aparelho. */
  clockOffsetMs: number;
  refresh(): Promise<void>;
  /** Aplica na hora uma escolha que a própria API devolveu. */
  applyPick(pick: DraftPickDto): void;
  /** Atualiza o estado com a resposta de start, pause ou resume. */
  applyState(state: DraftStateDto): void;
};

/**
 * Estado da sala do draft: GET inicial, eventos do Supabase Realtime e GET de
 * novo quando um evento chega fora de ordem, o canal reconecta ou o app volta
 * para a frente. Sem Supabase (modo dev), fica no GET periódico.
 */
export function useDraftRoom(leagueId: string): DraftRoom {
  const [league, setLeague] = useState<LeagueDto | null>(null);
  const [draft, setDraft] = useState<DraftStateDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [realtime, setRealtime] = useState<RealtimeStatus>(supabase ? 'connecting' : 'off');
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [onlineTeamIds, setOnlineTeamIds] = useState<ReadonlySet<string> | null>(null);
  const myTeamId = league?.teams.find((t) => t.isMine)?.id ?? null;

  /** Última version de evento aplicada; null = ainda não sabemos. */
  const versionRef = useRef<number | null>(null);
  const inFlight = useRef<Promise<void> | null>(null);

  const syncClock = useCallback((serverNow: string | undefined) => {
    const server = serverNow ? Date.parse(serverNow) : NaN;
    if (!Number.isNaN(server)) setClockOffsetMs(server - Date.now());
  }, []);

  const applyState = useCallback(
    (state: DraftStateDto) => {
      setDraft(state);
      syncClock(state.serverNow);
    },
    [syncClock],
  );

  const refresh = useCallback((): Promise<void> => {
    // Junta pedidos simultâneos num GET só.
    if (inFlight.current) return inFlight.current;
    const run = (async () => {
      try {
        const [nextLeague, nextDraft] = await Promise.all([
          api.leaguesGet(leagueId),
          api.draftState(leagueId),
        ]);
        setLeague(nextLeague);
        applyState(nextDraft);
        setError(null);
      } catch (err) {
        setError(toApiError(err));
      } finally {
        setLoading(false);
        inFlight.current = null;
      }
    })();
    inFlight.current = run;
    return run;
  }, [leagueId, applyState]);

  const applyPick = useCallback((pick: DraftPickDto) => {
    setDraft((prev) => (prev ? withPick(prev, pick) : prev));
  }, []);

  const onEvent = useCallback(
    (event: DraftEvent, payload: EventPayload) => {
      if (payload.leagueId && payload.leagueId !== leagueId) return;
      const version = payload.version;
      const known = versionRef.current;

      if (typeof version === 'number') {
        if (known !== null && version <= known) return; // evento velho ou repetido
        versionRef.current = version;
      }

      // Eventos que mudam a ordem ou o resto do estado, ou um buraco na
      // sequência de versions: refaz o GET.
      const gap = typeof version !== 'number' || known === null || version > known + 1;
      const needsFullState =
        event === 'draft_started' ||
        event === 'draft_finished' ||
        event === 'draft_scheduled' ||
        event === 'draft_order_drawn';

      syncClock(payload.serverNow);
      setDraft((prev) => {
        if (!prev) return prev;
        let next: DraftStateDto = {
          ...prev,
          status: payload.status ?? prev.status,
          currentPick: payload.currentPick !== undefined ? payload.currentPick : prev.currentPick,
          pausedRemainingMs: event === 'draft_resumed' ? null : prev.pausedRemainingMs,
          pauseReason: event === 'draft_resumed' ? null : prev.pauseReason,
          serverNow: payload.serverNow ?? prev.serverNow,
        };
        if (event === 'pick_made' && payload.pick) {
          next = withPick(next, { ...payload.pick, pickedAt: payload.serverNow ?? '' });
        }
        if (event === 'auto_draft_changed' && payload.teamId) {
          const autoDraft = Boolean(payload.autoDraft);
          next.order = next.order.map((o) =>
            o.teamId === payload.teamId ? { ...o, autoDraft } : o,
          );
          next.teams = next.teams.map((t) =>
            t.teamId === payload.teamId ? { ...t, autoDraft } : t,
          );
          if (typeof payload.simulated === 'boolean') next.simulated = payload.simulated;
        }
        if (event === 'draft_ready_changed' && payload.teamId) {
          next.teams = next.teams.map((t) =>
            t.teamId === payload.teamId
              ? { ...t, ready: Boolean(payload.ready), readyAt: payload.readyAt ?? null }
              : t,
          );
        }
        return next;
      });

      // Pausa traz o tempo que sobrou (e o motivo) só no GET; a retomada
      // depois do intervalo zera os "pronto".
      if (gap || needsFullState || event === 'draft_paused' || event === 'draft_resumed') {
        void refresh();
      }
    },
    [leagueId, refresh, syncClock],
  );

  // Carga inicial.
  useEffect(() => {
    versionRef.current = null;
    void refresh();
  }, [refresh]);

  // Canal do Supabase Realtime.
  useEffect(() => {
    const client = supabase;
    if (!client) return; // estado inicial já é 'off'
    let channel: RealtimeChannel | null = null;
    let cancelled = false;

    (async () => {
      // Canal privado: o Realtime confere o JWT do usuário (membro da liga).
      await client.realtime.setAuth().catch(() => undefined);
      if (cancelled) return;
      channel = client.channel(`draft:${leagueId}`, {
        config: { private: true, presence: { key: myTeamId ?? 'visitante' } },
      });
      const ch = channel;
      ch.on('presence', { event: 'sync' }, () => {
        const ids = Object.keys(ch.presenceState()).filter((k) => k !== 'visitante');
        setOnlineTeamIds(new Set(ids));
      });
      for (const event of DRAFT_EVENTS) {
        channel.on('broadcast', { event }, (message: { payload?: EventPayload }) =>
          onEvent(event, message.payload ?? {}),
        );
      }
      channel.subscribe((status) => {
        if (cancelled) return;
        if (status === 'SUBSCRIBED') {
          setRealtime('on');
          // Aparece como online para os outros. Sem permissão, só não aparece.
          if (myTeamId) void ch.track({ teamId: myTeamId }).catch(() => undefined);
          // Pode ter perdido eventos enquanto conectava.
          versionRef.current = null;
          void refresh();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setRealtime('error');
        } else if (status === 'CLOSED') {
          setRealtime('connecting');
        }
      });
    })();

    return () => {
      cancelled = true;
      if (channel) void client.removeChannel(channel);
      setOnlineTeamIds(null);
    };
  }, [leagueId, myTeamId, onEvent, refresh]);

  // GET periódico: rápido sem tempo real, lento com ele. Só com o draft em aberto.
  const status = draft?.status;
  useEffect(() => {
    if (status === 'done' || status === undefined) return;
    const every = realtime === 'on' ? SAFETY_POLL_MS : POLL_MS;
    const timer = setInterval(() => void refresh(), every);
    return () => clearInterval(timer);
  }, [status, realtime, refresh]);

  // Prazo estourou: o servidor escolhe sozinho em ~1 s. Confere logo depois,
  // caso o evento não chegue.
  const deadline = draft?.currentPick?.deadline;
  useEffect(() => {
    if (!deadline || status !== 'live') return;
    const wait = Date.parse(deadline) - (Date.now() + clockOffsetMs) + 1_500;
    const timer = setTimeout(() => void refresh(), Math.max(wait, 500));
    return () => clearTimeout(timer);
  }, [deadline, status, clockOffsetMs, refresh]);

  // Voltou para o app: atualiza.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  return {
    league,
    draft,
    loading,
    error,
    realtime,
    onlineTeamIds,
    clockOffsetMs,
    refresh,
    applyPick,
    applyState,
  };
}

function withPick(state: DraftStateDto, pick: DraftPickDto): DraftStateDto {
  if (state.picks.some((p) => p.pickNo === pick.pickNo)) return state;
  const picks = [...state.picks, pick].sort((a, b) => a.pickNo - b.pickNo);
  // Se ninguém mandou a vez seguinte ainda, avança sem prazo (o GET traz o prazo).
  const currentPick =
    state.currentPick && state.currentPick.pickNo <= pick.pickNo ? null : state.currentPick;
  return { ...state, picks, currentPick };
}
