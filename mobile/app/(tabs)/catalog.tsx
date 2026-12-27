import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import type { Category, Product } from '@shared/types';
import { useMobileAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';
import { isFirebaseConfigured } from '@/services/firebase';
import {
  fetchActiveCategories,
  formatINR,
  subscribeActiveProducts,
} from '@/services/productService';

export default function CatalogScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { isApprovedDealer } = useMobileAuth();
  const { addItem, itemCount } = useCart();

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'name'>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const numColumns = width >= 760 ? 3 : width >= 500 ? 2 : 1;

  const loadCategories = useCallback(async () => {
    try {
      setCategories(await fetchActiveCategories());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load categories.');
    }
  }, []);

  useEffect(() => {
    void loadCategories();
    const unsubscribe = subscribeActiveProducts(
      (list) => {
        setProducts(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [loadCategories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = products.filter((product) => {
      const matchesCategory =
        selectedCategoryId === 'all' || product.categoryId === selectedCategoryId;
      const matchesSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });

    const priceOf = (p: Product) => (isApprovedDealer ? p.wholesalePrice : p.retailPrice);
    if (sortBy === 'price_asc') return [...filtered].sort((a, b) => priceOf(a) - priceOf(b));
    if (sortBy === 'price_desc') return [...filtered].sort((a, b) => priceOf(b) - priceOf(a));
    if (sortBy === 'name') return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    return filtered;
  }, [products, selectedCategoryId, searchQuery, sortBy, isApprovedDealer]);

  return (
    <View style={styles.screen}>
      {/* Amazon / Flipkart inspired top store bar */}
      <View style={styles.storeHeader}>
        <View style={styles.headerInner}>
          <View style={styles.headerTopRow}>
            <Text style={styles.storeBrand}>AquaNova Store</Text>
            <Pressable style={styles.cartPill} onPress={() => router.push('/(tabs)/cart')}>
              <Text style={styles.cartPillText}>Cart ({itemCount})</Text>
            </Pressable>
          </View>

          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search AquaNova RO, UV, Filters, Commercial..."
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.filterBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          <Pressable
            style={[styles.chip, selectedCategoryId === 'all' && styles.chipActive]}
            onPress={() => setSelectedCategoryId('all')}
          >
            <Text
              style={[
                styles.chipText,
                selectedCategoryId === 'all' && styles.chipTextActive,
              ]}
            >
              All ({products.length})
            </Text>
          </Pressable>

          {categories.map((cat) => (
            <Pressable
              key={cat.id}
              style={[styles.chip, selectedCategoryId === cat.id && styles.chipActive]}
              onPress={() => setSelectedCategoryId(cat.id)}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedCategoryId === cat.id && styles.chipTextActive,
                ]}
              >
                {cat.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {(
            [
              { key: 'newest', label: 'Featured' },
              { key: 'price_asc', label: 'Price: Low to High' },
              { key: 'price_desc', label: 'Price: High to Low' },
              { key: 'name', label: 'Name: A to Z' },
            ] as const
          ).map((opt) => (
            <Pressable
              key={opt.key}
              style={[styles.sortChip, sortBy === opt.key && styles.sortChipActive]}
              onPress={() => setSortBy(opt.key)}
            >
              <Text style={[styles.sortText, sortBy === opt.key && styles.sortTextActive]}>
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {!isFirebaseConfigured && (
        <View style={styles.infoBanner}>
          <Text style={styles.infoText}>
            Connect Firebase in mobile/.env to load live water purifiers from Firestore.
          </Text>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2874f0" />
          <Text style={styles.muted}>Loading Califnco catalog...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={() => void loadCategories()}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          key={`cols-${numColumns}`}
          data={filteredProducts}
          numColumns={numColumns}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={numColumns > 1 ? styles.columnRow : undefined}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No purifiers found</Text>
              <Text style={styles.muted}>
                Try clearing your search or selecting another category.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const activePrice = isApprovedDealer ? item.wholesalePrice : item.retailPrice;
            const mrp = Math.round(item.retailPrice * 1.18);
            const discountPct = Math.max(
              5,
              Math.round(((mrp - activePrice) / mrp) * 100)
            );
            const isAdded = justAddedId === item.id;

            return (
              <Pressable
                style={[styles.productCard, numColumns > 1 && styles.gridCard]}
                onPress={() => router.push(`/product/${item.id}`)}
              >
                <View style={styles.imageWrap}>
                  {item.imageUrls[0] ? (
                    <Image
                      source={{ uri: item.imageUrls[0] }}
                      style={styles.thumb}
                      resizeMode="contain"
                    />
                  ) : (
                    <View style={styles.thumbPlaceholder}>
                      <Text style={styles.thumbText}>AquaNova</Text>
                    </View>
                  )}
                  <View style={styles.dealBadge}>
                    <Text style={styles.dealBadgeText}>{discountPct}% OFF</Text>
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <Text style={styles.brandTag}>AquaNova Assured</Text>
                  <Text style={styles.productName} numberOfLines={2}>
                    {item.name}
                  </Text>
                  <Text style={styles.productDesc} numberOfLines={2}>
                    {item.description}
                  </Text>

                  <View style={styles.priceRow}>
                    <Text style={styles.price}>{formatINR(activePrice)}</Text>
                    <Text style={styles.mrpText}>{formatINR(mrp)}</Text>
                  </View>

                  {isApprovedDealer && (
                    <Text style={styles.wholesaleBadge}>
                      Dealer Bulk (Min {item.minBulkQuantity})
                    </Text>
                  )}

                  <Text style={styles.deliveryTag}>
                    {activePrice >= 5000 ? 'FREE Delivery' : 'Fast Delivery'} ·{' '}
                    <Text style={item.stock > 0 ? styles.inStock : styles.outStock}>
                      {item.stock > 0 ? 'In Stock' : 'Out of Stock'}
                    </Text>
                  </Text>

                  <Pressable
                    style={[
                      styles.addToCartBtn,
                      item.stock <= 0 && styles.disabledBtn,
                      isAdded && styles.addedBtn,
                    ]}
                    disabled={item.stock <= 0}
                    onPress={(e) => {
                      e.stopPropagation();
                      addItem(item, 1);
                      setJustAddedId(item.id);
                    }}
                  >
                    <Text style={styles.addToCartText}>
                      {item.stock <= 0
                        ? 'Out of Stock'
                        : isAdded
                          ? 'Added to Cart'
                          : 'Add to Cart'}
                    </Text>
                  </Pressable>
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f4f7fa' },
  storeHeader: {
    backgroundColor: '#0b3954',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
  },
  headerInner: {
    width: '100%',
    maxWidth: 1060,
    alignSelf: 'center',
    gap: 10,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  storeBrand: { color: '#ffffff', fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  cartPill: {
    backgroundColor: '#0ea5e9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  cartPillText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  searchInput: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
  },
  filterBar: {
    backgroundColor: '#ffffff',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    gap: 8,
  },
  chipRow: { gap: 8, paddingHorizontal: 2 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  chipActive: { backgroundColor: '#2874f0', borderColor: '#2874f0' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  chipTextActive: { color: '#ffffff' },
  sortChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  sortChipActive: { backgroundColor: '#eff6ff', borderColor: '#2874f0' },
  sortText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  sortTextActive: { color: '#2874f0' },
  infoBanner: {
    margin: 12,
    marginBottom: 0,
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 10,
    padding: 10,
  },
  infoText: { fontSize: 13, color: '#92400e' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, gap: 10 },
  muted: { fontSize: 14, color: '#64748b', textAlign: 'center' },
  errorText: { fontSize: 14, color: '#b91c1c', textAlign: 'center' },
  retryBtn: {
    backgroundColor: '#2874f0',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryText: { color: '#ffffff', fontWeight: '600' },
  listContent: {
    padding: 12,
    gap: 12,
    width: '100%',
    maxWidth: 1060,
    alignSelf: 'center',
  },
  columnRow: { gap: 12 },
  emptyBox: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 6,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  productCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
    shadowColor: '#0f172a',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  gridCard: { flex: 1 },
  imageWrap: {
    backgroundColor: '#ffffff',
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    position: 'relative',
  },
  thumb: { width: '100%', height: 150 },
  thumbPlaceholder: {
    width: '100%',
    height: 150,
    backgroundColor: '#e0f2fe',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  thumbText: { fontSize: 14, fontWeight: '700', color: '#2874f0' },
  dealBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#e11d48',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  dealBadgeText: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
  cardBody: { padding: 12, gap: 5, flex: 1, justifyContent: 'space-between' },
  brandTag: { fontSize: 11, fontWeight: '700', color: '#0284c7' },
  productName: { fontSize: 15, fontWeight: '700', color: '#0f172a', lineHeight: 20 },
  productDesc: { fontSize: 12, color: '#475569', lineHeight: 17 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 4 },
  price: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  mrpText: {
    fontSize: 12,
    color: '#64748b',
    textDecorationLine: 'line-through',
  },
  wholesaleBadge: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  deliveryTag: { fontSize: 12, color: '#334155', fontWeight: '500' },
  inStock: { fontWeight: '700', color: '#047857' },
  outStock: { fontWeight: '700', color: '#dc2626' },
  addToCartBtn: {
    marginTop: 8,
    backgroundColor: '#0284c7',
    borderColor: '#0284c7',
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 9,
    alignItems: 'center',
  },
  addedBtn: { backgroundColor: '#059669', borderColor: '#059669' },
  disabledBtn: { backgroundColor: '#cbd5e1', borderColor: '#cbd5e1' },
  addToCartText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
});
