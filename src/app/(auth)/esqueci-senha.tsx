import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { isSupabaseConfigured } from '@/lib/env';
import { useAuth } from '@/providers/auth-provider';

export default function ForgotPasswordScreen() {
  const { requestPasswordReset } = useAuth();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const value = email.trim();
    if (!value) {
      setError('Informe o e-mail da sua conta.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await requestPasswordReset(value);
      setSentTo(value);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo deu errado.');
    } finally {
      setBusy(false);
    }
  }

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/login');
  }

  return (
    <ThemedView style={styles.flex}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.container}>
          <View style={styles.header}>
            <ThemedText type="title">Esqueci minha senha</ThemedText>
            <ThemedText themeColor="textSecondary">
              {sentTo
                ? 'Confira sua caixa de entrada.'
                : 'Informe seu e-mail e enviaremos um link para você criar uma nova senha.'}
            </ThemedText>
          </View>

          {sentTo ? (
            <ThemedText>
              Se existir uma conta com {sentTo}, enviamos um link para redefinir a senha. Abra o
              link neste aparelho. Se não chegar em alguns minutos, olhe o spam.
            </ThemedText>
          ) : (
            <>
              <TextField
                label="E-mail"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                placeholder="voce@exemplo.com"
                onSubmitEditing={submit}
                autoFocus={!email}
              />
              {error && (
                <ThemedText type="small" themeColor="danger">
                  {error}
                </ThemedText>
              )}
              <Button
                title="Enviar link"
                onPress={submit}
                loading={busy}
                disabled={!isSupabaseConfigured}
              />
            </>
          )}

          {sentTo && (
            <Button
              variant="secondary"
              title="Enviar de novo"
              onPress={() => {
                setSentTo(null);
                setError(null);
              }}
            />
          )}
          <Button variant="secondary" title="Voltar para o login" onPress={back} />
        </View>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth / 1.6,
    alignSelf: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
  header: { gap: Spacing.one, marginBottom: Spacing.two },
});
