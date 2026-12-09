import { useCallback, useEffect, useRef, useState } from 'react';

import { toApiError, type ApiError } from '@/api/client';

export type ApiData<T> = {
  data: T | null;
  loading: boolean;
  error: ApiError | null;
  refresh(): Promise<void>;
};

type Loaded<T> = { key: string; data: T | null; error: ApiError | null };

/**
 * GET simples com recarga: carrega quando `key` muda (o que era de outra
 * key some na hora) e recarrega sem limpar quando `tick` sobe (eventos da
 * liga). Respostas atrasadas de pedidos antigos são descartadas.
 */
export function useApi<T>(
  load: (() => Promise<T>) | null,
  /** O que se pede (ids, rodada). */
  key: string,
  tick = 0,
): ApiData<T> {
  const [state, setState] = useState<Loaded<T> | null>(null);
  const seq = useRef(0);
  const loader = useRef(load);
  useEffect(() => {
    loader.current = load;
  });

  const refresh = useCallback((): Promise<void> => {
    return (async () => {
      const fn = loader.current;
      if (!fn) return;
      const mine = ++seq.current;
      try {
        const data = await fn();
        if (mine === seq.current) setState({ key, data, error: null });
      } catch (err) {
        if (mine === seq.current) {
          setState((prev) => ({
            key,
            data: prev?.key === key ? prev.data : null,
            error: toApiError(err),
          }));
        }
      }
    })();
  }, [key]);

  useEffect(() => {
    void refresh();
  }, [refresh, tick]);

  const current = state?.key === key ? state : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    loading: Boolean(load) && !current,
    refresh,
  };
}
