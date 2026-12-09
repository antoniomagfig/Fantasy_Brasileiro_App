import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { api, toApiError } from '@/api/client';
import type { MyLeagueDto } from '@/api/generated';
import { Button } from '@/components/button';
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

/** Ligas do usuário (GET /v1/me), com atalhos para a liga e o draft, e para criar ou entrar numa liga. */
export function MyLeagues() {
  const theme = useTheme();
  const [leagues, setLeagues] = useState<MyLeagueDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Recarrega ao voltar para a aba (depois de criar, entrar ou sair de uma liga).
  useFocusEffect(
    useCallback(() => {
      let active = true;
      api
        .meMe()
        .then((me) => {
          if (!active) return;
          setLeagues(me.leagues);
          setError(null);
        })
        .catch((err: unknown) => active && setError(toApiError(err).message));
      return () => {
        active = false;
      };
    }, []),
  );

  const actions = (
    <View style={styles.newActions}>
      <Button title="Criar liga" style={styles.grow} onPress={() => router.push('/liga/nova')} />
      <Button
        title="Entrar com convite"
        variant="secondary"
        style={styles.grow}
        onPress={() => router.push('/liga/entrar')}
      />
    </View>
  );

  if (error && !leagues) {
    return (
      <View style={styles.list}>
        <EmptyState title="Suas ligas" description={`Não deu para carregar: ${error}`} />
        {actions}
      </View>
    );
  }
  if (!leagues) return <ActivityIndicator />;
  if (leagues.length === 0) {
    return (
      <View style={styles.list}>
        <EmptyState
          title="Suas ligas"
          description="Você ainda não está em nenhuma liga. Crie uma e chame os amigos, ou entre com o código que o comissário te mandou."
        />
        {actions}
      </View>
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
          {l.status === 'setup' ? (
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
          ) : l.status === 'drafting' ? (
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push({ pathname: '/liga/[id]/draft', params: { id: l.id } })}
              style={({ pressed }) => [
                styles.action,
                { backgroundColor: theme.primary },
                pressed && styles.pressed,
              ]}>
              <ThemedText type="smallBold" style={{ color: theme.onPrimary }}>
                Entrar no draft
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
      {actions}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.two },
  newActions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginTop: Spacing.two },
  grow: { flexGrow: 1 },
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
