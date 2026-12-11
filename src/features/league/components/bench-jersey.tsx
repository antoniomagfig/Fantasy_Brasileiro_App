import { StyleSheet, View } from 'react-native';

import { ClubBadge } from '@/components/club-badge';
import { Jersey } from '@/components/jersey';

/** Camisa pequena do clube com a posição e o escudo no canto, para as linhas do banco. */
export function BenchJersey({
  position,
  clubShortName,
}: {
  position: string;
  clubShortName?: string | null;
}) {
  return (
    <View>
      <Jersey label={position} clubShortName={clubShortName} size={40} />
      <View style={styles.crest}>
        <ClubBadge shortName={clubShortName} size={15} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  crest: { position: 'absolute', bottom: -3, left: -5 },
});
