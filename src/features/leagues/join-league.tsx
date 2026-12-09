import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { api, toApiError } from '@/api/client';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { useTeamName } from './use-team-name';

/** Só letras e números, em maiúsculas (o convite é do tipo K7QM4ZPA). */
export function cleanCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Entrar numa liga com o convite (time novo) ou com um código de repasse (assume um time). */
export function JoinLeague({ initialCode }: { initialCode?: string }) {
  const theme = useTheme();
  const [code, setCode] = useState(cleanCode(initialCode ?? ''));
  const [teamName, setTeamName] = useTeamName();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (code.length < 6) {
      setError('O código tem pelo menos 6 letras e números.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const result = await api.leaguesJoin({
        inviteCode: code,
        // Vazio: o backend usa o nome do time do perfil. Com código de repasse é ignorado.
        ...(teamName.trim() ? { teamName: teamName.trim() } : {}),
      });
      router.replace({ pathname: '/liga/[id]', params: { id: result.leagueId } });
    } catch (err) {
      setError(toApiError(err).message);
      setSaving(false);
    }
  }

  return (
    <View style={styles.page}>
      <ThemedText themeColor="textSecondary">
        Peça o código para o comissário da liga. Se ele repassou um time para você, use o código de
        repasse: você assume o time como está.
      </ThemedText>
      <TextField
        label="Código"
        placeholder="K7QM4ZPA"
        value={code}
        onChangeText={(t) => setCode(cleanCode(t))}
        maxLength={20}
        autoCapitalize="characters"
        autoCorrect={false}
        style={styles.code}
      />
      <TextField
        label="Nome do seu time"
        placeholder="Furacão do Bairro"
        value={teamName}
        onChangeText={setTeamName}
        maxLength={30}
        autoCapitalize="words"
        onSubmitEditing={() => void submit()}
      />
      <ThemedText type="small" themeColor="textSecondary">
        Só dá para entrar com time novo antes do draft. Com código de repasse o nome é ignorado.
      </ThemedText>
      {error ? <ThemedText style={{ color: theme.danger }}>{error}</ThemedText> : null}
      <Button title="Entrar na liga" loading={saving} onPress={() => void submit()} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: Spacing.three },
  code: { fontSize: 22, letterSpacing: 4, fontWeight: '700' },
});
