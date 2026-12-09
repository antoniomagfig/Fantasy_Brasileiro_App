import { useCallback, useEffect, useRef, useState } from 'react';

import { api, toApiError, type ApiError } from '@/api/client';
import type { LineupDto } from '@/api/generated';

import {
  applyFormation,
  sameLineup,
  swapPlayers,
  type FormationCode,
  type LineupDraft,
} from './lineup-rules';
import { useLeagueLive, type RealtimeStatus } from './use-league-events';

export type LineupState = {
  /** Última escalação lida do servidor. */
  server: LineupDto | null;
  /** Escalação na tela (com as mudanças ainda não salvas). */
  draft: LineupDraft | null;
  /** Há mudanças não salvas. */
  dirty: boolean;
  /**
   * A escalação mudou no servidor (outro aparelho) depois que esta tela
   * começou a editar: salvar daria 409. O app pede para recarregar.
   */
  outdated: boolean;
  /** A trava passou pelo relógio do aparelho, antes de o GET confirmar. */
  lockedByClock: boolean;
  loading: boolean;
  saving: boolean;
  error: ApiError | null;
  saveError: string | null;
  realtime: RealtimeStatus;
  refresh(): Promise<void>;
  /** Descarta o que não foi salvo e mostra a versão do servidor. */
  reload(): void;
  setFormation(formation: FormationCode): void;
  swap(starterId: string, benchId: string): void;
  save(): Promise<void>;
};

function toDraft(dto: LineupDto): LineupDraft {
  return { formation: dto.formation, starters: dto.starters, bench: dto.bench };
}

function errorCode(err: ApiError): string | undefined {
  const data = err.data as { code?: unknown } | undefined;
  return typeof data?.code === 'string' ? data.code : undefined;
}

/**
 * Escalação do time: GET, edição local, PUT com lineupVersion. Se outro
 * aparelho salvou no meio (lineupVersion mudou ou o PUT deu 409), marca
 * como desatualizada em vez de sobrescrever o que o dono está fazendo.
 */
export function useLineup(teamId: string): LineupState {
  const [server, setServer] = useState<LineupDto | null>(null);
  /** Versão sobre a qual a edição começou (vai no PUT). */
  const [base, setBase] = useState<LineupDto | null>(null);
  const [draft, setDraft] = useState<LineupDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [lockedByClock, setLockedByClock] = useState(false);

  const dirty = Boolean(base && draft && !sameLineup(toDraft(base), draft));
  const dirtyRef = useRef(dirty);
  const baseRef = useRef(base);
  useEffect(() => {
    dirtyRef.current = dirty;
    baseRef.current = base;
  });

  const adopt = useCallback((dto: LineupDto) => {
    setServer(dto);
    setBase(dto);
    setDraft(toDraft(dto));
    setLockedByClock(false);
  }, []);

  const refresh = useCallback((): Promise<void> => {
    return (async () => {
      try {
        const dto = await api.lineupGet(teamId);
        setError(null);
        const current = baseRef.current;
        const changedElsewhere = current !== null && dto.lineupVersion !== current.lineupVersion;
        if (dirtyRef.current && !dto.editable) {
          // Travou antes de salvar: vale a última versão salva.
          setSaveError('A escalação travou antes de você salvar. Vale a última versão salva.');
          adopt(dto);
        } else if (dirtyRef.current && changedElsewhere) {
          // Guarda a edição local; o aviso pede para recarregar.
          setServer(dto);
          setLockedByClock(false);
        } else {
          adopt(dto);
        }
      } catch (err) {
        setError(toApiError(err));
      } finally {
        setLoading(false);
      }
    })();
  }, [teamId, adopt]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Trava, fechamento, reconexão ou GET periódico (placar ao vivo não muda a escalação).
  const { realtime, roundTick } = useLeagueLive();
  useEffect(() => {
    if (roundTick > 0) void refresh();
  }, [roundTick, refresh]);

  // Trava pelo relógio do aparelho: desliga a edição na hora e confere.
  const locksAt = server?.editable ? server.nextRound?.locksAt : null;
  useEffect(() => {
    if (!locksAt) return;
    const wait = Date.parse(locksAt) - Date.now();
    if (Number.isNaN(wait)) return;
    const timer = setTimeout(
      () => {
        setLockedByClock(true);
        void refresh();
      },
      Math.max(wait, 0),
    );
    return () => clearTimeout(timer);
  }, [locksAt, refresh]);

  const reload = useCallback(() => {
    setSaveError(null);
    if (server) adopt(server);
    void refresh();
  }, [server, adopt, refresh]);

  const setFormation = useCallback((formation: FormationCode) => {
    setSaveError(null);
    setDraft((prev) => (prev ? applyFormation(prev, formation) : prev));
  }, []);

  const swap = useCallback((starterId: string, benchId: string) => {
    setSaveError(null);
    setDraft((prev) => (prev ? swapPlayers(prev, starterId, benchId) : prev));
  }, []);

  const save = useCallback(async () => {
    if (!draft || !base) return;
    setSaving(true);
    setSaveError(null);
    try {
      const dto = await api.lineupSave(teamId, {
        formation: draft.formation,
        starters: draft.starters.map((p) => p.playerId),
        version: base.lineupVersion,
      });
      adopt(dto);
    } catch (err) {
      const apiError = toApiError(err);
      const code = errorCode(apiError);
      if (code === 'LINEUP_VERSION_CONFLICT') {
        // Busca a versão nova; como há edição local, vira "desatualizada".
        await refresh();
      } else if (code === 'ROUND_LOCKED' || code === 'TEAM_FROZEN') {
        setSaveError(apiError.message);
        await refresh();
      } else {
        setSaveError(apiError.message);
      }
    } finally {
      setSaving(false);
    }
  }, [draft, base, teamId, adopt, refresh]);

  const outdated = Boolean(dirty && server && base && server.lineupVersion !== base.lineupVersion);

  return {
    server,
    draft,
    dirty,
    outdated,
    lockedByClock,
    loading,
    saving,
    error,
    saveError,
    realtime,
    refresh,
    reload,
    setFormation,
    swap,
    save,
  };
}
