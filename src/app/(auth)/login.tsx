import { useState } from 'react';
import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { isSupabaseConfigured } from '@/lib/env';
import { useAuth } from '@/providers/auth-provider';

type Mode = 'signIn' | 'signUp';

export default function LoginScreen() {
  const { signIn, signUp, enterDevMode } = useAuth();
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [teamName, setTeamName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);

  async function submit() {
    if (!email.trim() || !password) {
      setMessage({ kind: 'error', text: 'Preencha e-mail e senha.' });
      return;
    }
    if (mode === 'signUp' && (!displayName.trim() || !teamName.trim())) {
      setMessage({ kind: 'error', text: 'Preencha seu nome e o nome do seu time.' });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      if (mode === 'signIn') {
        await signIn(email.trim(), password);
      } else {
        const { needsConfirmation } = await signUp(email.trim(), password, {
          displayName: displayName.trim(),
          teamName: teamName.trim(),
        });
        if (needsConfirmation) {
          setMessage({
            kind: 'info',
            text: 'Conta criada. Confirme pelo link enviado ao seu e-mail.',
          });
          setMode('signIn');
        }
      }
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof Error ? err.message : 'Algo deu errado.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <ThemedView style={styles.flex}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.container}>
          <View style={styles.header}>
            <ThemedText type="title">Fantasy Brasileirão</ThemedText>
            <ThemedText themeColor="textSecondary">
              {mode === 'signIn' ? 'Entre para ver suas ligas.' : 'Crie sua conta.'}
            </ThemedText>
          </View>

          {!isSupabaseConfigured && (
            <ThemedView type="backgroundElement" style={styles.notice}>
              <ThemedText type="smallBold">Supabase não configurado</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Preencha EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY no .env
                para o login funcionar.
              </ThemedText>
            </ThemedView>
          )}

          {mode === 'signUp' && (
            <>
              <TextField
                label="Seu nome"
                value={displayName}
                onChangeText={setDisplayName}
                autoComplete="name"
                textContentType="name"
                maxLength={40}
                placeholder="Como os outros times vão te ver"
              />
              <TextField
                label="Nome do seu time"
                value={teamName}
                onChangeText={setTeamName}
                maxLength={30}
                placeholder="Ex.: Os Boleiros"
              />
            </>
          )}
          <TextField
            label="E-mail"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            placeholder="voce@exemplo.com"
          />
          <TextField
            label="Senha"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
            textContentType={mode === 'signIn' ? 'password' : 'newPassword'}
            onSubmitEditing={submit}
          />
          {mode === 'signIn' && (
            <Pressable
              accessibilityRole="link"
              hitSlop={8}
              style={styles.forgot}
              onPress={() =>
                router.push({ pathname: '/esqueci-senha', params: { email: email.trim() } })
              }>
              <ThemedText type="small" themeColor="primary">
                Esqueci minha senha
              </ThemedText>
            </Pressable>
          )}

          {message && (
            <ThemedText type="small" themeColor={message.kind === 'error' ? 'danger' : 'primary'}>
              {message.text}
            </ThemedText>
          )}

          <Button
            title={mode === 'signIn' ? 'Entrar' : 'Criar conta'}
            onPress={submit}
            loading={busy}
            disabled={!isSupabaseConfigured}
          />
          <Button
            variant="secondary"
            title={mode === 'signIn' ? 'Não tenho conta' : 'Já tenho conta'}
            onPress={() => {
              setMode(mode === 'signIn' ? 'signUp' : 'signIn');
              setMessage(null);
            }}
          />

          {__DEV__ && !isSupabaseConfigured && (
            <Button
              variant="secondary"
              title="Entrar sem conta (modo dev)"
              onPress={enterDevMode}
            />
          )}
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
  forgot: { alignSelf: 'flex-end' },
  notice: { padding: Spacing.three, borderRadius: Radius.medium, gap: Spacing.one },
});
