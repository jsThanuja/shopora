import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { GreenHouseBrand } from '../components/ShoporaBrand';
import { colors } from '../theme/colors';
import { apiRequest } from '../services/api';

export type Plant = { _id: string; name: string; category: string; description: string; price: number; imageUrl: string; stock: number };

export function CatalogScreen({ userName, onLogout }: { userName: string; onLogout: () => void }) {
  const [plants, setPlants] = useState<Plant[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [saved, setSaved] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { width } = useWindowDimensions();
  const columns = width >= 900 ? 4 : width >= 600 ? 3 : 2;

  useEffect(() => { void loadCatalog(); }, []);

  async function loadCatalog() {
    setLoading(true);
    setError('');
    try {
      const [plantResponse, categoryResponse] = await Promise.all([
        apiRequest<{ data: Plant[] }>('/plants'),
        apiRequest<{ data: string[] }>('/plants/categories'),
      ]);
      setPlants(plantResponse.data);
      setCategories(categoryResponse.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load plants.');
    } finally {
      setLoading(false);
    }
  }

  const filteredPlants = useMemo(() => plants.filter((plant) => {
    const categoryMatch = category === 'All' || plant.category === category;
    const searchMatch = plant.name.toLowerCase().includes(search.trim().toLowerCase());
    return categoryMatch && searchMatch;
  }), [plants, category, search]);

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <GreenHouseBrand compact />
        <View style={styles.headerRight}><Text style={styles.greeting}>Hi, {userName.split(' ')[0]}</Text><Pressable onPress={onLogout} accessibilityRole="button"><Text style={styles.logout}>Logout</Text></Pressable></View>
      </View>

      <View style={styles.content}>
        <View style={styles.hero}><View style={styles.heroText}><Text style={styles.eyebrow}>FRESH FROM THE GREENHOUSE</Text><Text style={styles.heroTitle}>Bring nature closer to home</Text><Text style={styles.heroCopy}>Find beautiful plants for every room and garden.</Text></View><Text style={styles.heroPlant}>🪴</Text></View>

        <TextInput value={search} onChangeText={setSearch} placeholder="Search plants" placeholderTextColor="#989D94" style={styles.search} />
        <View style={styles.categoryRow}>
          {['All', ...categories].map((item) => <Pressable key={item} onPress={() => setCategory(item)} style={[styles.category, category === item && styles.categoryActive]}><Text style={[styles.categoryText, category === item && styles.categoryTextActive]}>{item}</Text></Pressable>)}
        </View>

        {loading ? <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} /> : error ? <View style={styles.errorState}><Text style={styles.errorText}>{error}</Text><Pressable onPress={loadCatalog}><Text style={styles.retry}>Try again</Text></Pressable></View> : (
          <FlatList
            key={columns}
            data={filteredPlants}
            keyExtractor={(item) => item._id}
            numColumns={columns}
            columnWrapperStyle={columns > 1 ? styles.row : undefined}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={<View style={styles.empty}><Text style={styles.emptyText}>No plants match your search.</Text></View>}
            renderItem={({ item }) => (
              <View style={[styles.card, { width: `${100 / columns - 2}%` }]}>
                <View style={styles.imageBox}><Text style={styles.plantEmoji}>{item.category === 'Herbs' ? '🌿' : item.category === 'Vegetables' ? '🥬' : '🪴'}</Text></View>
                <Pressable onPress={() => setSaved((current) => current.includes(item._id) ? current.filter((id) => id !== item._id) : [...current, item._id])} style={styles.saveButton} accessibilityRole="button"><Text style={styles.saveText}>{saved.includes(item._id) ? '♥' : '♡'}</Text></Pressable>
                <Text style={styles.categoryLabel}>{item.category}</Text><Text style={styles.plantName}>{item.name}</Text><Text style={styles.price}>${item.price.toFixed(2)}</Text>
              </View>
            )}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7F8F5' }, header: { minHeight: 72, backgroundColor: '#FFFFFF', paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#ECEFE8' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 }, greeting: { color: colors.textMuted, maxWidth: 140 }, logout: { color: colors.primary, fontWeight: '800' },
  content: { flex: 1, width: '100%', maxWidth: 1100, alignSelf: 'center', paddingHorizontal: 16 }, hero: { minHeight: 190, marginTop: 16, marginBottom: 16, borderRadius: 24, backgroundColor: '#DDEECD', flexDirection: 'row', alignItems: 'center', overflow: 'hidden', paddingHorizontal: 24 },
  heroText: { flex: 1, zIndex: 1 }, eyebrow: { color: '#55724A', fontSize: 11, fontWeight: '800', letterSpacing: 1 }, heroTitle: { color: '#253626', fontSize: 30, lineHeight: 36, fontWeight: '800', marginTop: 8, maxWidth: 520 }, heroCopy: { color: '#55724A', marginTop: 8, maxWidth: 450 }, heroPlant: { fontSize: 72, marginLeft: 10 },
  search: { minHeight: 52, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E3E8DE', paddingHorizontal: 16, color: colors.text, marginBottom: 12 },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }, category: { borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E3E8DE', paddingHorizontal: 14, paddingVertical: 9 }, categoryActive: { backgroundColor: '#4F7144', borderColor: '#4F7144' }, categoryText: { color: colors.textMuted, fontWeight: '700' }, categoryTextActive: { color: '#FFFFFF' },
  list: { paddingBottom: 30 }, row: { justifyContent: 'space-between', marginBottom: 14 }, card: { minHeight: 230, backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: '#ECEFE8', padding: 10, marginBottom: 14 },
  imageBox: { height: 145, borderRadius: 13, backgroundColor: '#EDF4E8', alignItems: 'center', justifyContent: 'center' }, plantEmoji: { fontSize: 58 }, saveButton: { position: 'absolute', right: 18, top: 18, width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }, saveText: { color: '#4F7144', fontSize: 20 }, categoryLabel: { color: '#7A8175', fontSize: 11, marginTop: 10 }, plantName: { color: colors.text, fontSize: 15, fontWeight: '800', marginTop: 3 }, price: { color: '#4F7144', fontWeight: '800', marginTop: 5 },
  errorState: { alignItems: 'center', marginTop: 40 }, errorText: { color: colors.error }, retry: { color: colors.primary, fontWeight: '800', marginTop: 10 }, empty: { alignItems: 'center', paddingTop: 40 }, emptyText: { color: colors.textMuted },
});
