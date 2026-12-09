import { StyleSheet, View } from 'react-native';

import { Chip } from '@/components/chip';
import { Stepper } from '@/components/stepper';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

import {
  canHaveQuarters,
  describeLength,
  latestStartRound,
  MAX_FA_ADDS_PER_ROUND,
  MAX_PICK_SECONDS,
  MAX_TEAMS,
  MIN_PICK_SECONDS,
  MIN_TEAMS,
  normalizeSettings,
  PICK_SECONDS_STEP,
  type LeagueSettingsInput,
} from './settings';

type Props = {
  value: LeagueSettingsInput;
  onChange(value: LeagueSettingsInput): void;
  /** Primeira rodada ainda aberta da temporada (null se não deu para saber). */
  nextRound: number | null;
  /** Times que já entraram: o tamanho não pode ficar abaixo disso. */
  minSize?: number;
  disabled?: boolean;
};

/** Opções do comissário: tamanho, tempo por escolha, mata-mata, rodada de início e contratações. */
export function LeagueSettingsForm({ value, onChange, nextRound, minSize, disabled }: Props) {
  const set = (patch: Partial<LeagueSettingsInput>) =>
    onChange(normalizeSettings({ ...value, ...patch }));
  const quartersOk = canHaveQuarters(value.size);
  const latest = latestStartRound(value.size, value.playoffFormat);
  const firstRound = Math.min(nextRound ?? 1, latest);
  const shownStart = value.startRound ?? firstRound;
  const tooLate = nextRound !== null && nextRound > latest;

  return (
    <View style={styles.form}>
      <Stepper
        label="Times"
        hint="De 4 a 12, contando o seu."
        value={value.size}
        min={Math.max(MIN_TEAMS, minSize ?? MIN_TEAMS)}
        max={MAX_TEAMS}
        disabled={disabled}
        onChange={(size) => set({ size })}
      />
      <Stepper
        label="Tempo por escolha no draft"
        value={value.pickSeconds}
        min={MIN_PICK_SECONDS}
        max={MAX_PICK_SECONDS}
        step={PICK_SECONDS_STEP}
        format={(s) => `${s} s`}
        disabled={disabled}
        onChange={(pickSeconds) => set({ pickSeconds })}
      />

      <View style={styles.group}>
        <ThemedText type="smallBold">Mata-mata</ThemedText>
        <View style={styles.chips}>
          <Chip
            grow
            label="Semifinal (top 4)"
            selected={value.playoffFormat === 'semi'}
            onPress={disabled ? undefined : () => set({ playoffFormat: 'semi' })}
          />
          <Chip
            grow
            label="Quartas (top 8)"
            selected={value.playoffFormat === 'quarters'}
            onPress={disabled || !quartersOk ? undefined : () => set({ playoffFormat: 'quarters' })}
          />
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {quartersOk ? '' : 'Quartas só com 8 times ou mais. '}
          {describeLength(value.size, value.playoffFormat)}
        </ThemedText>
      </View>

      <Stepper
        label="Rodada de início"
        hint={
          tooLate
            ? `Com esse tamanho a liga não cabe mais na temporada (precisa começar até a rodada ${latest}).`
            : value.startRound === null
              ? 'A primeira rodada ainda aberta do Brasileirão.'
              : `Termina na rodada ${shownStart + (38 - latest)}.`
        }
        value={shownStart}
        min={firstRound}
        max={latest}
        format={(r) => `${r}ª`}
        disabled={disabled}
        onChange={(startRound) => set({ startRound })}
      />
      <Stepper
        label="Contratações por rodada"
        hint="Limite de free agents por time a cada rodada."
        value={value.faAddsPerRound}
        min={0}
        max={MAX_FA_ADDS_PER_ROUND}
        disabled={disabled}
        onChange={(faAddsPerRound) => set({ faAddsPerRound })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.three },
  group: { gap: Spacing.one },
  chips: { flexDirection: 'row', gap: Spacing.two },
});
