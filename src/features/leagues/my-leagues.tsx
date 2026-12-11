import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { api, toApiError } from '@/api/client';
import type { MyLeagueDto } from '@/api/generated';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { Icon } from '@/components/icon';
import { LeagueCrest } from '@/components/league-crest';
import { ThemedText } from '@/components/themed-text';
import { Loading } from '@/components/loading';
import { Spacing } from '@/constants/theme';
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
          icon="trophy"
          title="Suas ligas"
          description="Você ainda não está em nenhuma liga. Crie uma e chame os amigos, ou entre com o código que o comissário te mandou."
        />
        {actions}
      </View>
    );
  }

  return (
    <View style={styles.list}>
      <ThemedText type="title">Suas ligas</ThemedText>
      {leagues.map((l) => (
        <LeagueCard key={l.id} league={l} />
      ))}
      {actions}
    </View>
  );
}

export { initials } from '@/components/league-crest';

function LeagueCard({ league: l }: { league: MyLeagueDto }) {
  const theme = useTheme();
  const live = l.status === 'drafting';
  const done = l.status === 'finished';
  const statusColor = live ? theme.danger : done ? theme.textSecondary : theme.primary;
  const openLeague = () => router.push({ pathname: '/liga/[id]', params: { id: l.id } });
  const openDraft = () => router.push({ pathname: '/liga/[id]/draft', params: { id: l.id } });

  // A linha inteira abre a liga (ou o draft, se estiver rolando). O atalho do
  // draft fica fora dela: botão dentro de botão quebra na web.
  return (
    <View style={[styles.card, { borderBottomColor: theme.border }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${live ? 'Entrar no draft da' : 'Abrir'} liga ${l.name}`}
        onPress={live ? openDraft : openLeague}
        style={({ pressed }) => [styles.cardHead, pressed && styles.pressed]}>
        <LeagueCrest name={l.name} />
        <View style={styles.flex}>
          <ThemedText type="subtitle" numberOfLines={1}>
            {l.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {l.teamName ?? 'Sem time'}
            {l.isCommissioner ? ', você é o comissário' : ''}
          </ThemedText>
          <View style={styles.status}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <ThemedText type="smallBold" style={{ color: statusColor }}>
              {STATUS_LABELS[l.status]}
            </ThemedText>
          </View>
        </View>
        <Icon name="chevronRight" size={22} color={theme.textSecondary} />
      </Pressable>
      {live ? (
        <Button title="Entrar no draft" onPress={openDraft} />
      ) : l.status !== 'setup' ? (
        <Button
          title="Ver o draft"
          variant="ghost"
          size="small"
          style={styles.draftLink}
          onPress={openDraft}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.two },
  newActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
  grow: { flexGrow: 1 },
  card: {
    gap: Spacing.two,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  pressed: { opacity: 0.7 },
  flex: { flex: 1, gap: 2 },
  status: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, marginTop: 2 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  draftLink: { alignSelf: 'flex-start', marginLeft: 44 + Spacing.three - Spacing.two },
});
