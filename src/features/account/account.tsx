import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { api, toApiError } from '@/api/client';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { Icon } from '@/components/icon';
import { ChevronIcons } from '@/components/icon-button';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Loading } from '@/components/loading';
import { Radius, Spacing } from '@/constants/theme';
import { useApi } from '@/features/league/use-api';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/providers/auth-provider';

const MIN_PASSWORD = 6;

/** Perfil: nome, nome do time padrão, senha, times, atalho do admin e sair. */
export function Account() {
  const theme = useTheme();
  const { session, devMode, signOut } = useAuth();
  const me = useApi(() => api.meMe(), 'me');
  const [signingOut, setSigningOut] = useState(false);

  async function leave() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  }

  if (!me.data) {
    return me.error ? (
      <View style={styles.stack}>
        <EmptyState title="Sua conta" description={`Não deu para carregar: ${me.error.message}`} />
        <Button title="Tentar de novo" onPress={() => void me.refresh()} />
      </View>
    ) : (
      <Loading variant="card" />
    );
  }

  const email = session?.user.email ?? null;

  return (
    <View style={styles.stack}>
      <ProfileCard
        key={`${me.data.profile.displayName}|${me.data.profile.defaultTeamName ?? ''}`}
        displayName={me.data.profile.displayName}
        defaultTeamName={me.data.profile.defaultTeamName}
        email={email}
        devMode={devMode}
        onSaved={() => void me.refresh()}
      />
      {session && email ? <PasswordCard email={email} /> : null}

      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText type="subtitle">Seus times</ThemedText>
        {me.data.leagues.length === 0 ? (
          <ThemedText themeColor="textSecondary">Você ainda não está em nenhuma liga.</ThemedText>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            Toque num time para mudar o nome ou sair da liga.
          </ThemedText>
        )}
        {me.data.leagues.map((league) => (
          <Pressable
            key={league.id}
            accessibilityRole="button"
            onPress={() =>
              router.push({ pathname: '/liga/[id]/ajustes', params: { id: league.id } })
            }
            style={({ pressed }) => [
              styles.teamRow,
              { borderTopColor: theme.border },
              pressed && styles.pressed,
            ]}>
            <View style={styles.flex}>
              <ThemedText type="smallBold">{league.teamName ?? 'Sem time'}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {league.name}
                {league.isCommissioner ? ' · comissário' : ''}
              </ThemedText>
            </View>
            <SymbolView name={ChevronIcons.right} size={18} tintColor={theme.textSecondary} />
          </Pressable>
        ))}
      </ThemedView>

      {me.data.isAdmin ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/admin')}
          style={({ pressed }) => [
            styles.card,
            styles.adminRow,
            { backgroundColor: theme.backgroundElement, borderLeftColor: theme.primary },
            pressed && styles.pressed,
          ]}>
          <Icon name="settings" size={22} color={theme.primary} />
          <View style={styles.flex}>
            <ThemedText type="subtitle">Administração do jogo</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Mercado, rodadas, sincronização e estado do servidor.
            </ThemedText>
          </View>
          <SymbolView name={ChevronIcons.right} size={18} tintColor={theme.textSecondary} />
        </Pressable>
      ) : null}

      <Button
        title="Sair da conta"
        variant="secondary"
        loading={signingOut}
        onPress={() => void leave()}
      />
    </View>
  );
}

function ProfileCard({
  displayName,
  defaultTeamName,
  email,
  devMode,
  onSaved,
}: {
  displayName: string;
  defaultTeamName: string | null;
  email: string | null;
  devMode: boolean;
  onSaved(): void;
}) {
  const theme = useTheme();
  const [name, setName] = useState(displayName);
  const [teamName, setTeamName] = useState(defaultTeamName ?? '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const trimmed = name.trim();
  const trimmedTeam = teamName.trim();
  const changed =
    (trimmed.length > 0 && trimmed !== displayName) || trimmedTeam !== (defaultTeamName ?? '');

  async function save() {
    if (!trimmed || !changed) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await api.meUpdate({ displayName: trimmed, defaultTeamName: trimmedTeam || null });
      setMessage('Perfil salvo.');
      onSaved();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="subtitle">Seus dados</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {email ? `Conta ${email}. ` : devMode ? 'Modo dev, sem conta. ' : ''}O seu nome aparece para
        os outros times da liga.
      </ThemedText>
      <TextField
        label="Seu nome"
        value={name}
        onChangeText={(t) => {
          setName(t);
          setMessage(null);
        }}
        maxLength={40}
        autoComplete="name"
      />
      <TextField
        label="Nome do time"
        value={teamName}
        onChangeText={(t) => {
          setTeamName(t);
          setMessage(null);
        }}
        maxLength={30}
        placeholder="Ex.: Os Boleiros"
        onSubmitEditing={() => void save()}
      />
      <ThemedText type="small" themeColor="textSecondary">
        O nome do time já vem preenchido quando você cria ou entra numa liga. Em cada liga dá para
        trocar só lá, em Ajustes.
      </ThemedText>
      <Button
        title="Salvar perfil"
        loading={saving}
        disabled={!trimmed || !changed}
        onPress={() => void save()}
      />
      {message ? (
        <ThemedText type="small" themeColor="textSecondary">
          {message}
        </ThemedText>
      ) : null}
      {error ? <ThemedText style={{ color: theme.danger }}>{error}</ThemedText> : null}
    </ThemedView>
  );
}

function PasswordCard({ email }: { email: string }) {
  const theme = useTheme();
  const { signIn, updatePassword } = useAuth();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function reset() {
    setCurrent('');
    setPassword('');
    setConfirm('');
    setError(null);
  }

  async function submit() {
    if (!current) {
      setError('Digite a senha atual.');
      return;
    }
    if (password.length < MIN_PASSWORD) {
      setError(`A nova senha precisa ter pelo menos ${MIN_PASSWORD} caracteres.`);
      return;
    }
    if (password !== confirm) {
      setError('As senhas novas não conferem.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      // Confere a senha atual entrando de novo com ela.
      try {
        await signIn(email, current);
      } catch {
        setError('Senha atual incorreta.');
        return;
      }
      await updatePassword(password);
      reset();
      setOpen(false);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo deu errado.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={styles.headerRow}>
        <ThemedText type="subtitle" style={styles.flex}>
          Senha
        </ThemedText>
        {open ? null : (
          <Button
            title="Trocar senha"
            variant="secondary"
            onPress={() => {
              setDone(false);
              setOpen(true);
            }}
          />
        )}
      </View>
      {done ? (
        <ThemedText type="small" themeColor="textSecondary">
          Senha trocada.
        </ThemedText>
      ) : null}
      {open ? (
        <>
          <TextField
            label="Senha atual"
            value={current}
            onChangeText={setCurrent}
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
          />
          <TextField
            label="Nova senha"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
          />
          <TextField
            label="Repita a nova senha"
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            onSubmitEditing={() => void submit()}
          />
          {error ? <ThemedText style={{ color: theme.danger }}>{error}</ThemedText> : null}
          <View style={styles.wrap}>
            <Button title="Salvar nova senha" loading={busy} onPress={() => void submit()} />
            <Button
              title="Cancelar"
              variant="secondary"
              onPress={() => {
                reset();
                setOpen(false);
              }}
            />
          </View>
        </>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Spacing.three },
  card: { padding: Spacing.three, borderRadius: Radius.large, gap: Spacing.two },
  flex: { flex: 1, minWidth: 120 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'center' },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pressed: { opacity: 0.7 },
  adminRow: { flexDirection: 'row', alignItems: 'center', borderLeftWidth: 3 },
});
