import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { api, toApiError } from '@/api/client';
import type { PlayerDto, QueueItemDto } from '@/api/generated';

/** Mesmo limite do backend (ReplaceQueueDto). */
export const MAX_QUEUE = 200;

export type QueuePlayer = Pick<
  PlayerDto,
  'id' | 'name' | 'position' | 'clubShortName' | 'clubBadgeUrl'
>;

export type DraftQueue = {
  items: QueueItemDto[];
  ids: ReadonlySet<string>;
  loading: boolean;
  saving: boolean;
  error: string | null;
  add(player: QueuePlayer): void;
  remove(playerId: string): void;
  /**
   * Sobe (-1) ou desce (+1) uma posição. Com `within`, troca de lugar com o
   * vizinho mais próximo que passa no filtro (ex.: só goleiros), e os outros
   * ficam onde estão.
   */
  move(playerId: string, delta: -1 | 1, within?: (item: QueueItemDto) => boolean): void;
  toggle(player: QueuePlayer): void;
};

/**
 * Fila de favoritos do meu time (GET/PUT /v1/teams/:id/draft-queue). A tela
 * muda na hora e manda a fila inteira; se o servidor recusar, volta ao que ele
 * tem. `version` muda a cada escolha do draft: o servidor tira da fila quem
 * já foi escolhido, então relemos.
 */
export function useDraftQueue(teamId: string | null, version: number): DraftQueue {
  const [items, setItems] = useState<QueueItemDto[]>([]);
  const [loading, setLoading] = useState(Boolean(teamId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const itemsRef = useRef<QueueItemDto[]>([]);
  /** Conta os PUTs: só o último atualiza a tela. */
  const saveSeq = useRef(0);

  const setBoth = useCallback((next: QueueItemDto[]) => {
    itemsRef.current = next;
    setItems(next);
  }, []);

  useEffect(() => {
    if (!teamId) return;
    let active = true;
    const seqAtStart = saveSeq.current;
    api
      .draftQueue(teamId)
      .then((q) => {
        // Um PUT começou no meio do caminho: a resposta dele vale mais.
        if (active && seqAtStart === saveSeq.current) {
          setBoth(q.items);
          setError(null);
        }
      })
      .catch((err: unknown) => active && setError(toApiError(err).message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [teamId, version, setBoth]);

  const save = useCallback(
    (next: QueueItemDto[]) => {
      if (!teamId) return;
      const previous = itemsRef.current;
      setBoth(next.map((item, i) => ({ ...item, rank: i + 1 })));
      const seq = ++saveSeq.current;
      setSaving(true);
      setError(null);
      api
        .draftReplaceQueue(teamId, { playerIds: next.map((i) => i.playerId) })
        .then((q) => seq === saveSeq.current && setBoth(q.items))
        .catch((err: unknown) => {
          if (seq !== saveSeq.current) return;
          setBoth(previous);
          setError(toApiError(err).message);
        })
        .finally(() => seq === saveSeq.current && setSaving(false));
    },
    [teamId, setBoth],
  );

  const add = useCallback(
    (player: QueuePlayer) => {
      const current = itemsRef.current;
      if (current.some((i) => i.playerId === player.id)) return;
      if (current.length >= MAX_QUEUE) {
        setError(`A fila aceita até ${MAX_QUEUE} jogadores.`);
        return;
      }
      save([
        ...current,
        {
          rank: current.length + 1,
          playerId: player.id,
          name: player.name,
          position: player.position as QueueItemDto['position'],
          clubShortName: player.clubShortName,
          clubBadgeUrl: player.clubBadgeUrl,
        },
      ]);
    },
    [save],
  );

  const remove = useCallback(
    (playerId: string) => save(itemsRef.current.filter((i) => i.playerId !== playerId)),
    [save],
  );

  const move = useCallback(
    (playerId: string, delta: -1 | 1, within?: (item: QueueItemDto) => boolean) => {
      const current = [...itemsRef.current];
      const from = current.findIndex((i) => i.playerId === playerId);
      if (from < 0) return;
      let to = from + delta;
      while (to >= 0 && to < current.length && within && !within(current[to])) to += delta;
      if (to < 0 || to >= current.length) return;
      [current[from], current[to]] = [current[to], current[from]];
      save(current);
    },
    [save],
  );

  const toggle = useCallback(
    (player: QueuePlayer) =>
      itemsRef.current.some((i) => i.playerId === player.id) ? remove(player.id) : add(player),
    [add, remove],
  );

  const ids = useMemo(() => new Set(items.map((i) => i.playerId)), [items]);

  return {
    items,
    ids,
    loading: Boolean(teamId) && loading,
    saving,
    error,
    add,
    remove,
    move,
    toggle,
  };
}
