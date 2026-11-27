import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

export function GreenHouseBrand({ compact = false }: { compact?: boolean }) {
  return (
    <View style={styles.brandRow} accessibilityRole="header">
      <View style={[styles.brandMark, compact && styles.compactMark]}>
        <Text style={[styles.brandMarkText, compact && styles.compactMarkText]}>🌿</Text>
      </View>
      <Text style={[styles.brandName, compact && styles.compactName]}>Green House</Text>
    </View>
  );
}

export function ShoporaBrand() {
  return <GreenHouseBrand />;
}

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  brandMark: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  compactMark: { width: 34, height: 34, borderRadius: 11 },
  brandMarkText: { fontSize: 22 },
  compactMarkText: { fontSize: 18 },
  brandName: { color: colors.text, fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -0.8 },
  compactName: { fontSize: 20, lineHeight: 24 },
});
