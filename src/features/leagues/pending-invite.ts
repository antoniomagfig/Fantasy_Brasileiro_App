import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';

/** Código do link /liga/entrar?codigo=X, se o link for de convite. */
export function inviteCodeFromUrl(url: string | null): string | null {
  if (!url) return null;
  const { path, queryParams } = Linking.parse(url);
  const codigo = queryParams?.codigo;
  if (!path || !/(^|\/)liga\/entrar\/?$/.test(path) || typeof codigo !== 'string') return null;
  return codigo || null;
}

/**
 * Link de convite aberto por quem ainda não entrou: a tela de login aparece
 * no lugar e o código se perderia. Guarda o código e abre a tela de entrar
 * na liga logo depois do login.
 */
export function usePendingInvite(signedIn: boolean) {
  const url = Linking.useLinkingURL();
  const pending = useRef<string | null>(null);

  useEffect(() => {
    const code = inviteCodeFromUrl(url);
    if (code && !signedIn) pending.current = code;
  }, [url, signedIn]);

  useEffect(() => {
    if (!signedIn || !pending.current) return;
    // Espera o Stack trocar para as telas de quem está logado.
    const timer = setTimeout(() => {
      const codigo = pending.current;
      pending.current = null;
      if (codigo) router.push({ pathname: '/liga/entrar', params: { codigo } });
    }, 0);
    return () => clearTimeout(timer);
  }, [signedIn]);
}
