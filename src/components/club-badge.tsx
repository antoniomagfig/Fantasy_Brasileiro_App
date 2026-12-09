import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

type ClubBadgeProps = {
  /** URL do escudo; sem ela (ou se não carregar), mostra a sigla. */
  url?: string | null;
  shortName?: string | null;
  size?: number;
};

/** Escudo do clube, com a sigla no lugar quando não há imagem. */
export function ClubBadge({ url, shortName, size = 20 }: ClubBadgeProps) {
  const theme = useTheme();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const label = shortName ?? '—';

  if (url && failedUrl !== url) {
    return (
      <Image
        source={{ uri: url }}
        style={{ width: size, height: size }}
        contentFit="contain"
        cachePolicy="memory-disk"
        accessibilityLabel={label}
        onError={() => setFailedUrl(url)}
      />
    );
  }

  return (
    <View
      accessibilityLabel={label}
      style={[
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: theme.backgroundElement,
          borderColor: theme.border,
        },
      ]}>
      <ThemedText
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.text, { fontSize: Math.max(7, size * 0.32), lineHeight: size * 0.42 }]}>
        {label.slice(0, 3)}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  text: { fontWeight: '700' },
});
