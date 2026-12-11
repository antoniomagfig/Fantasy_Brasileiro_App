import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import type { FreeAgencyWindowDto } from '@/api/generated';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { useMarketStatus } from './market-store';
import { marketDetail, marketSummary, marketTitle } from './market-text';

function useMarketColor(w: FreeAgencyWindowDto) {
  const theme = useTheme();
  return w.open ? theme.success : theme.danger;
}

/** Bolinha verde (aberto) ou cadeado vermelho (fechado). */
function MarketMark({ w, size = 14 }: { w: FreeAgencyWindowDto; size?: number }) {
  const color = useMarketColor(w);
  return w.open ? (
    <View
      style={[
        styles.dot,
        { width: size - 6, height: size - 6, borderRadius: size, backgroundColor: color },
      ]}
    />
  ) : (
    <Icon name="lock" size={size} color={color} />
  );
}

/**
 * Selo do cabeçalho das abas: "Mercado aberto" ou "Mercado fechado". O
 * mercado é global (todas as ligas); tocar mostra o motivo e quando muda.
 */
export function MarketBadge() {
  const theme = useTheme();
  const w = useMarketStatus();
  const [open, setOpen] = useState(false);
  if (!w) return null;
  const color = w.open ? theme.success : theme.danger;
  const title = marketTitle(w);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${marketSummary(w)}`}
        hitSlop={6}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.badge,
          { borderColor: color, backgroundColor: theme.backgroundElement },
          pressed && styles.pressed,
        ]}>
        <MarketMark w={w} size={12} />
        <ThemedText type="label" style={[styles.badgeText, { color }]}>
          {title.toUpperCase()}
        </ThemedText>
      </Pressable>
      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          accessibilityLabel="Fechar"
          style={styles.backdrop}
          onPress={() => setOpen(false)}>
          <View
            style={[
              styles.popover,
              { backgroundColor: theme.backgroundElement, borderColor: theme.border },
            ]}>
            <MarketStatusBody w={w} />
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

function MarketStatusBody({ w }: { w: FreeAgencyWindowDto }) {
  const color = useMarketColor(w);
  return (
    <View style={[styles.body, { borderLeftColor: color }]}>
      <View style={styles.titleRow}>
        <MarketMark w={w} />
        <ThemedText type="subtitle" style={{ color }}>
          {marketTitle(w)}
        </ThemedText>
      </View>
      <ThemedText type="smallBold">{marketSummary(w)}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {marketDetail(w)}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Vale para todas as suas ligas.
      </ThemedText>
    </View>
  );
}

/**
 * Faixa da página da liga, acima das abas: estado do mercado (global), o
 * motivo e quando abre ou fecha.
 */
export function MarketStrip() {
  const theme = useTheme();
  const w = useMarketStatus();
  const [expanded, setExpanded] = useState(false);
  if (!w) return null;
  const color = w.open ? theme.success : theme.danger;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      accessibilityLabel={`${marketTitle(w)}. ${marketSummary(w)}`}
      onPress={() => setExpanded((v) => !v)}
      style={({ pressed }) => [
        styles.strip,
        { backgroundColor: theme.backgroundElement, borderLeftColor: color },
        pressed && styles.pressed,
      ]}>
      <View style={styles.stripRow}>
        <MarketMark w={w} />
        <ThemedText type="label" style={[styles.stripTitle, { color }]}>
          {marketTitle(w).toUpperCase()}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.fill} numberOfLines={1}>
          {marketSummary(w)}
        </ThemedText>
        <Icon name={expanded ? 'chevronUp' : 'chevronDown'} size={14} color={theme.textSecondary} />
      </View>
      {expanded ? (
        <ThemedText type="small" themeColor="textSecondary">
          {marketDetail(w)} Vale para todas as suas ligas.
        </ThemedText>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + Spacing.half,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderWidth: 1,
    borderRadius: Radius.small,
    marginRight: Spacing.one,
  },
  badgeText: { fontSize: 13, lineHeight: 16, letterSpacing: 0.6 },
  pressed: { opacity: 0.7 },
  dot: { margin: 3 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 6, 26, 0.6)',
    alignItems: 'flex-end',
    paddingTop: 96,
    paddingHorizontal: Spacing.three,
  },
  popover: {
    width: '100%',
    maxWidth: 360,
    borderWidth: 1,
    borderRadius: Radius.large,
    overflow: 'hidden',
  },
  body: { padding: Spacing.three, gap: Spacing.two, borderLeftWidth: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  strip: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.one,
    borderLeftWidth: 3,
    borderRadius: Radius.small,
  },
  stripRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  stripTitle: { letterSpacing: 0.6 },
  fill: { flex: 1 },
});
