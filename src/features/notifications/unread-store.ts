import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { api } from '@/api/client';

/**
 * Contador de não lidas do sino, compartilhado pelo app inteiro: o sino lê,
 * a central atualiza ao marcar como lida. Sem Realtime para notificações:
 * o contador é refeito ao abrir o app, ao voltar para ele, a cada minuto e
 * quando chega um push com o app aberto.
 */
let unread = 0;
const listeners = new Set<() => void>();

function emit(next: number) {
  if (next === unread) return;
  unread = next;
  for (const l of listeners) l();
}

export function setUnread(next: number) {
  emit(Math.max(0, next));
}

export function decrementUnread() {
  emit(Math.max(0, unread - 1));
}

let inFlight: Promise<void> | null = null;

export function refreshUnread(): Promise<void> {
  inFlight ??= api
    .notificationsUnread()
    .then((r) => emit(r.unread))
    .catch(() => undefined)
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

export function useUnreadCount(): number {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => unread,
    () => unread,
  );
}

const POLL_MS = 60_000;

/** Mantém o contador em dia enquanto o usuário está logado. */
export function useUnreadPolling(enabled: boolean) {
  useEffect(() => {
    if (!enabled) {
      emit(0);
      return;
    }
    void refreshUnread();
    const timer = setInterval(() => void refreshUnread(), POLL_MS);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshUnread();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [enabled]);
}
