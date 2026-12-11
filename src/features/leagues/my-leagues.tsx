import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { api, toApiError } from '@/api/client';
import type { MyLeagueDto } from '@/api/generated';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Loading } from '@/components/loading';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const STATUS_LABELS: Record<MyLeagueDto['status'], string> = {
  setup: 'Antes do draft',
  drafting: 'Draft ao vivo',
  regular: 'Fase de liga',
  playoffs: 'Mata-mata',
  finished: 'Encerrada',
};

/** Ligas do usuário (GET /v1/me), com atalhos para a liga e o draft, e para criar ou entrar numa liga. */
export function MyLeagues() {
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
  if (!leagues) return <Loading rows={3} />;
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
        <LeagueCard key={l.id} league={l} />
      ))}
      {actions}
    </View>
  );
}

/** Iniciais da liga para o selo: "Liga dos Amigos" vira "LA", "família fc" vira "FF". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const capitalized = words.filter((w) => /^[\p{Lu}\d]/u.test(w));
  const picked = (capitalized.length ? capitalized : words).slice(0, 2);
  return picked.map((w) => w[0]!.toLocaleUpperCase('pt-BR')).join('') || '?';
}

function LeagueCard({ league: l }: { league: MyLeagueDto }) {
  const theme = useTheme();
  const live = l.status === 'drafting';
  const done = l.status === 'finished';
  const pillColor = live ? theme.danger : done ? theme.textSecondary : theme.primary;
  const openLeague = () => router.push({ pathname: '/liga/[id]', params: { id: l.id } });
  const openDraft = () => router.push({ pathname: '/liga/[id]/draft', params: { id: l.id } });

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={styles.cardHead}>
        <View style={[styles.avatar, { backgroundColor: theme.backgroundSelected }]}>
          <ThemedText type="smallBold" themeColor="primary">
            {initials(l.name)}
          </ThemedText>
        </View>
        <View style={styles.flex}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {l.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {l.teamName ?? 'Sem time'}
            {l.isCommissioner ? ' · comissário' : ''}
          </ThemedText>
        </View>
        <View style={[styles.pill, { borderColor: pillColor }]}>
          {live ? <View style={[styles.liveDot, { backgroundColor: pillColor }]} /> : null}
          <ThemedText style={[styles.pillText, { color: pillColor }]}>
            {STATUS_LABELS[l.status]}
          </ThemedText>
        </View>
      </View>
      <View style={styles.actions}>
        {l.status === 'drafting' ? (
          <Button title="Entrar no draft" size="small" style={styles.grow} onPress={openDraft} />
        ) : (
          <>
            <Button title="Abrir liga" size="small" style={styles.grow} onPress={openLeague} />
            {l.status !== 'setup' ? (
              <Button title="Draft" variant="secondary" size="small" onPress={openDraft} />
            ) : null}
          </>
        )}
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.two },
  newActions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginTop: Spacing.two },
  grow: { flexGrow: 1 },
  card: { gap: Spacing.three, padding: Spacing.three, borderRadius: Radius.medium },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
  },
  pillText: { fontSize: 12, lineHeight: 16, fontWeight: '700' },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  actions: { flexDirection: 'row', gap: Spacing.two },
});
