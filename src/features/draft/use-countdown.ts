import { useEffect, useState } from 'react';

/**
 * Milissegundos até o prazo, pelo relógio do servidor (offset = servidor -
 * aparelho). Null sem prazo. Atualiza algumas vezes por segundo.
 */
export function useCountdown(deadline: string | null | undefined, offsetMs: number): number | null {
  const target = deadline ? Date.parse(deadline) : NaN;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (Number.isNaN(target)) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [target]);

  if (Number.isNaN(target)) return null;
  return Math.max(0, target - (now + offsetMs));
}

export function formatSeconds(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m > 0 ? `${m}:${String(s).padStart(2, '0')}` : `${s}s`;
}
