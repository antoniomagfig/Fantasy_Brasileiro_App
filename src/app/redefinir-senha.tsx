import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Loading } from '@/components/loading';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAuth } from '@/providers/auth-provider';

const MIN_LENGTH = 6;

/**
 * Aberta pelo link do email de "Esqueci minha senha" (rota na web, deep link
 * no celular). O AuthProvider já transformou o link numa sessão de recuperação.
 */
export default function ResetPasswordScreen() {
  const { recovery, recovering, session, loading, signedIn, updatePassword, finishRecovery } =
    useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (password.length < MIN_LENGTH) {
      setError(`A senha precisa ter pelo menos ${MIN_LENGTH} caracteres.`);
      return;
    }
    if (password !== confirm) {
      setError('As senhas não conferem.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updatePassword(password);
      // Já está logado com a sessão do link: segue direto para o app.
      finishRecovery();
      router.replace('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo deu errado.');
    } finally {
      setBusy(false);
    }
  }

  function leave() {
    finishRecovery();
    router.replace(signedIn ? '/' : '/esqueci-senha');
  }

  let content;
  if (loading) {
    content = <Loading variant="text" />;
  } else if (recovering) {
    content = (
      <>
        <View style={styles.header}>
          <ThemedText type="title">Nova senha</ThemedText>
          <ThemedText themeColor="textSecondary">
            Escolha a nova senha{session?.user.email ? ` de ${session.user.email}` : ''}.
          </ThemedText>
        </View>
        <TextField
          label="Nova senha"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          autoFocus
        />
        <TextField
          label="Repita a nova senha"
          value={confirm}
          onChangeText={setConfirm}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          onSubmitEditing={submit}
        />
        {error && (
          <ThemedText type="small" themeColor="danger">
            {error}
          </ThemedText>
        )}
        <Button title="Salvar nova senha" onPress={submit} loading={busy} />
      </>
    );
  } else {
    const message =
      recovery.status === 'error'
        ? recovery.message
        : 'Este link não é válido ou já expirou. Peça um novo.';
    content = (
      <>
        <View style={styles.header}>
          <ThemedText type="title">Link inválido</ThemedText>
          <ThemedText themeColor="textSecondary">{message}</ThemedText>
        </View>
        <Button title={signedIn ? 'Voltar ao início' : 'Pedir novo link'} onPress={leave} />
      </>
    );
  }

  return (
    <ThemedView style={styles.flex}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.container}>{content}</View>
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
