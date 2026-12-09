import type { RealtimeChannel } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

import { useLeagueLive } from '@/features/league/use-league-events';
import { supabase } from '@/lib/supabase';

const TRADE_EVENTS = [
  'trade_proposed',
  'trade_accepted',
  'trade_rejected',
  'trade_cancelled',
] as const;

/**
 * Sobe quando chega proposta, resposta ou cancelamento de troca no canal
 * privado team:{time}, ou quando a liga muda (inclui o GET periódico, que
 * cobre o modo sem Supabase).
 */
export function useTradeTick(teamId: string | null): number {
  const { tick } = useLeagueLive();
  const [own, setOwn] = useState(0);

  useEffect(() => {
    const client = supabase;
    if (!client || !teamId) return;
    let channel: RealtimeChannel | null = null;
    let cancelled = false;
    (async () => {
      await client.realtime.setAuth().catch(() => undefined);
      if (cancelled) return;
      channel = client.channel(`team:${teamId}`, { config: { private: true } });
      for (const event of TRADE_EVENTS) {
        channel.on('broadcast', { event }, () => setOwn((n) => n + 1));
      }
      channel.subscribe();
    })();
    return () => {
      cancelled = true;
      if (channel) void client.removeChannel(channel);
    };
  }, [teamId]);

  return tick + own;
}
