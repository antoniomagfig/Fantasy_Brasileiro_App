import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { api, toApiError } from '@/api/client';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { LeagueSettingsForm } from './league-settings-form';
import { DEFAULT_SETTINGS, type LeagueSettingsInput } from './settings';
import { useTeamName } from './use-team-name';

type SeasonState = { loaded: false } | { loaded: true; nextRound: number | null; replay: boolean };

/** Formulário de criar liga. Quem cria vira comissário e ganha o primeiro time. */
export function CreateLeague() {
  const theme = useTheme();
  const [name, setName] = useState('');
  const [teamName, setTeamName] = useTeamName();
  const [settings, setSettings] = useState<LeagueSettingsInput>(DEFAULT_SETTINGS);
  const [season, setSeason] = useState<SeasonState>({ loaded: false });
  const nextRound = season.loaded ? season.nextRound : null;
  // Temporada encerrada (ou calendário ainda não publicado): nenhuma rodada
  // aberta, então o servidor recusaria qualquer rodada de início.
  const noOpenRound = season.loaded && season.nextRound === null;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .sportsCurrentSeason()
      .then(
        (s) =>
          active &&
          setSeason({ loaded: true, nextRound: s.nextRound?.number ?? null, replay: s.replay }),
      )
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const nameOk = name.trim().length >= 3;
  const teamOk = teamName.trim().length >= 1;

  async function submit() {
    if (!nameOk || !teamOk) {
      setError(
        !nameOk ? 'O nome da liga precisa de 3 letras ou mais.' : 'Dê um nome para o seu time.',
      );
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const league = await api.leaguesCreate({
        name: name.trim(),
        teamName: teamName.trim(),
        size: settings.size,
        pickSeconds: settings.pickSeconds,
        playoffFormat: settings.playoffFormat,
        rosterSize: settings.rosterSize,
        draftRoundBreak: settings.draftRoundBreak,
        ...(settings.startRound === null ? {} : { startRound: settings.startRound }),
      });
      router.replace({ pathname: '/liga/[id]', params: { id: league.id } });
    } catch (err) {
      setError(toApiError(err).message);
      setSaving(false);
    }
  }

  return (
    <View style={styles.page}>
      {noOpenRound ? (
        <ThemedView type="backgroundElement" style={styles.card}>
          <ThemedText type="subtitle">Nenhuma rodada aberta</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            A temporada do Brasileirão acabou (ou o calendário da próxima ainda não saiu), então não
            há rodada para a liga começar. Dá para criar ligas assim que a próxima temporada abrir.
          </ThemedText>
        </ThemedView>
      ) : null}
      {season.loaded && season.replay ? (
        <ThemedText type="small" style={{ color: theme.accent }}>
          Modo de teste: as rodadas são de uma temporada passada, jogadas uma a uma pelo servidor.
        </ThemedText>
      ) : null}
      <View style={styles.section}>
        <TextField
          label="Nome da liga"
          placeholder="Liga dos Amigos"
          value={name}
          onChangeText={setName}
          maxLength={40}
          autoCapitalize="words"
          returnKeyType="next"
        />
        <TextField
          label="Nome do seu time"
          placeholder="Os Boleiros"
          value={teamName}
          onChangeText={setTeamName}
          maxLength={30}
          autoCapitalize="words"
        />
      </View>

      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText type="subtitle">Regras da liga</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Você é o comissário e pode mudar tudo isso (e os pontos de cada scout) até o draft
          começar.
        </ThemedText>
        <LeagueSettingsForm value={settings} onChange={setSettings} nextRound={nextRound} />
      </ThemedView>

      {error ? <ThemedText style={{ color: theme.danger }}>{error}</ThemedText> : null}
      <Button
        title="Criar liga"
        loading={saving}
        disabled={noOpenRound}
        onPress={() => void submit()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: Spacing.four, paddingBottom: Spacing.five },
  section: { gap: Spacing.three },
  card: { padding: Spacing.three, borderRadius: Radius.large, gap: Spacing.three },
});
