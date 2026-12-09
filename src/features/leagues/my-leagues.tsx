import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { api, toApiError } from '@/api/client';
import type { MyLeagueDto } from '@/api/generated';
import { EmptyState } from '@/components/empty-state';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const STATUS_LABELS: Record<MyLeagueDto['status'], string> = {
  setup: 'Esperando o draft',
  drafting: 'Draft em andamento',
  regular: 'Fase de liga',
  playoffs: 'Mata-mata',
  finished: 'Encerrada',
};

/** Ligas do usuário (GET /v1/me), com atalho para a sala do draft e para a página da liga. */
export function MyLeagues() {
  const theme = useTheme();
  const [leagues, setLeagues] = useState<MyLeagueDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .meMe()
      .then((me) => active && setLeagues(me.leagues))
      .catch((err: unknown) => active && setError(toApiError(err).message));
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return <EmptyState title="Suas ligas" description={`Não deu para carregar: ${error}`} />;
  }
  if (!leagues) return <ActivityIndicator />;
  if (leagues.length === 0) {
    return (
      <EmptyState
        title="Suas ligas"
        description="Você ainda não está em nenhuma liga. Crie uma ou entre com um convite."
      />
    );
  }

  return (
    <View style={styles.list}>
      <ThemedText type="subtitle">Suas ligas</ThemedText>
      {leagues.map((l) => (
        <ThemedView key={l.id} type="backgroundElement" style={styles.card}>
          <View style={styles.flex}>
            <ThemedText type="smallBold">{l.name}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {l.teamName ?? 'Sem time'} · {STATUS_LABELS[l.status]}
              {l.isCommissioner ? ' · comissário' : ''}
            </ThemedText>
          </View>
          {l.status === 'setup' || l.status === 'drafting' ? (
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push({ pathname: '/liga/[id]/draft', params: { id: l.id } })}
              style={({ pressed }) => [
                styles.action,
                { backgroundColor: theme.primary },
                pressed && styles.pressed,
              ]}>
              <ThemedText type="smallBold" style={{ color: theme.onPrimary }}>
                {l.status === 'drafting' ? 'Entrar no draft' : 'Sala do draft'}
              </ThemedText>
            </Pressable>
          ) : (
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push({ pathname: '/liga/[id]/draft', params: { id: l.id } })}
                style={({ pressed }) => [
                  styles.action,
                  { borderColor: theme.primary, borderWidth: 1 },
                  pressed && styles.pressed,
                ]}>
                <ThemedText type="smallBold" style={{ color: theme.primary }}>
                  Draft
                </ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push({ pathname: '/liga/[id]', params: { id: l.id } })}
                style={({ pressed }) => [
                  styles.action,
                  { backgroundColor: theme.primary },
                  pressed && styles.pressed,
                ]}>
                <ThemedText type="smallBold" style={{ color: theme.onPrimary }}>
                  Abrir liga
                </ThemedText>
              </Pressable>
            </View>
          )}
        </ThemedView>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.two },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.medium,
  },
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  actions: { flexDirection: 'row', gap: Spacing.two },
  action: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.medium,
  },
});
