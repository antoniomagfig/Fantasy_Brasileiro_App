import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

import { api, toApiError } from '@/api/client';
import { Radius, Spacing } from '@/constants/theme';
import { env } from '@/lib/env';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

type Status = 'checking' | 'ok' | 'offline';

/** Mostra se o app alcança a API (GET /health). Serve de exemplo do cliente da API. */
export function ApiStatus() {
  const [status, setStatus] = useState<Status>('checking');
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    api
      .healthCheck()
      .then((data) => active && setStatus(data.status === 'ok' ? 'ok' : 'offline'))
      .catch((err: unknown) => {
        if (!active) return;
        setStatus('offline');
        setError(toApiError(err).message);
      });
    return () => {
      active = false;
    };
  }, []);

  const label = { checking: 'Verificando…', ok: 'Conectado', offline: 'Sem conexão' }[status];

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="smallBold">API: {label}</ThemedText>
      <ThemedText type="code" themeColor="textSecondary">
        {env.apiUrl}
      </ThemedText>
      {error ? (
        <ThemedText type="small" themeColor="textSecondary">
          {error}
        </ThemedText>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.three, borderRadius: Radius.medium, gap: Spacing.one },
});
