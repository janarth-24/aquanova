import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { Product } from '@shared/types';
import { useMobileAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';
import { fetchProductById, formatINR } from '@/services/productService';

export default function ProductDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isApprovedDealer } = useMobileAuth();
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addedNotice, setAddedNotice] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const item = await fetchProductById(id ?? '');
        if (mounted) setProduct(item);
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Unable to load product.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0284c7" />
      </View>
    );
  }

  if (error || !product) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error ?? 'Product not found.'}</Text>
      </View>
    );
  }

  const customSpecs = Object.entries(product.specifications ?? {});
  const specRows: [string, string][] =
    customSpecs.length > 0
      ? customSpecs
      : [
          ['Brand', 'Califnco Water Systems'],
          ['Model Code', product.slug.toUpperCase()],
          ['Availability', product.stock > 0 ? `${product.stock} Units Ready` : 'Out of Stock'],
          ['Wholesale Min Qty', `${product.minBulkQuantity} Units`],
          ['Warranty', '1-Year Manufacturer Warranty'],
          ['Service Support', 'Doorstep Installation & AMC Available'],
        ];

  const activeUnitPrice =
    isApprovedDealer && quantity >= product.minBulkQuantity
      ? product.wholesalePrice
      : product.retailPrice;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      {product.imageUrls[0] ? (
        <Image source={{ uri: product.imageUrls[0] }} style={styles.heroImage} />
      ) : (
        <View style={styles.heroPlaceholder}>
          <Text style={styles.heroPlaceholderText}>AquaNova Water Purifier</Text>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.brandLabel}>AQUANOVA GENUINE PRODUCT</Text>
        <Text style={styles.title}>{product.name}</Text>

        <View style={styles.priceBox}>
          <Text style={styles.price}>{formatINR(activeUnitPrice)}</Text>
          <Text style={styles.taxNote}>
            Inclusive of standard warranty · 18% GST & delivery calculated at checkout (Free delivery ₹5,000+)
          </Text>
          {isApprovedDealer ? (
            <Text style={styles.dealerNote}>
              Wholesale rate {formatINR(product.wholesalePrice)} applies for {product.minBulkQuantity}+ units
              (Retail: {formatINR(product.retailPrice)})
            </Text>
          ) : (
            <Text style={styles.bulkInfo}>
              Dealer bulk pricing available for {product.minBulkQuantity}+ units via Dealer Portal
            </Text>
          )}
        </View>

        <Text style={product.stock > 0 ? styles.inStock : styles.outStock}>
          {product.stock > 0 ? `In Stock (${product.stock} available)` : 'Currently Out of Stock'}
        </Text>

        <Text style={styles.sectionTitle}>Product Overview</Text>
        <Text style={styles.body}>{product.description}</Text>

        <Text style={styles.sectionTitle}>Key Highlights</Text>
        <View style={styles.highlightBox}>
          <Text style={styles.highlightItem}>• Genuine Califnco food-grade filtration components</Text>
          <Text style={styles.highlightItem}>• Tested for Indian municipal, borewell, and tanker water</Text>
          <Text style={styles.highlightItem}>• Doorstep installation & scheduled AMC service support</Text>
          <Text style={styles.highlightItem}>• Secure checkout with Razorpay Test Mode & live order tracking</Text>
        </View>

        <Text style={styles.sectionTitle}>Specifications</Text>
        <View style={styles.specTable}>
          {specRows.map(([key, value]) => (
            <View key={key} style={styles.specRow}>
              <Text style={styles.specKey}>{key}</Text>
              <Text style={styles.specVal}>{value}</Text>
            </View>
          ))}
        </View>

        {product.stock > 0 && (
          <View style={styles.qtyRow}>
            <Text style={styles.qtyLabel}>Select Quantity</Text>
            <View style={styles.qtyControls}>
              <Pressable
                style={styles.qtyBtn}
                onPress={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Text style={styles.qtyBtnText}>-</Text>
              </Pressable>
              <Text style={styles.qtyValue}>{quantity}</Text>
              <Pressable
                style={styles.qtyBtn}
                onPress={() => setQuantity((q) => Math.min(product.stock, q + 1))}
              >
                <Text style={styles.qtyBtnText}>+</Text>
              </Pressable>
            </View>
          </View>
        )}

        <Pressable
          style={[styles.addBtn, product.stock <= 0 && styles.disabledBtn]}
          disabled={product.stock <= 0}
          onPress={() => {
            addItem(product, quantity);
            setAddedNotice(true);
            if (Platform.OS !== 'web') {
              Alert.alert('Added to Cart', `${quantity} × ${product.name} added to your cart.`, [
                { text: 'Continue Shopping', style: 'cancel' },
                { text: 'View Cart', onPress: () => router.push('/(tabs)/cart') },
              ]);
            }
          }}
        >
          <Text style={styles.addBtnText}>
            {product.stock > 0
              ? `Add ${quantity} to Cart · ${formatINR(activeUnitPrice * quantity)}`
              : 'Out of Stock'}
          </Text>
        </Pressable>

        {addedNotice && (
          <View style={styles.addedBanner}>
            <Text style={styles.addedText}>
              Added {quantity} × {product.name} to your cart!
            </Text>
            <Pressable style={styles.viewCartBtn} onPress={() => router.push('/(tabs)/cart')}>
              <Text style={styles.viewCartText}>View Cart →</Text>
            </Pressable>
          </View>
        )}

        <Pressable style={styles.serviceBtn} onPress={() => router.push('/services')}>
          <Text style={styles.serviceBtnText}>Book Installation or AMC Service</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f1f5f9' },
  container: {
    padding: 16,
    gap: 14,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  errorText: { fontSize: 15, color: '#b91c1c' },
  heroImage: {
    width: '100%',
    height: 280,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  heroPlaceholder: {
    width: '100%',
    height: 220,
    borderRadius: 16,
    backgroundColor: '#e0f2fe',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroPlaceholderText: { fontSize: 16, fontWeight: '700', color: '#0284c7' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 10,
  },
  brandLabel: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontWeight: '700',
    color: '#0284c7',
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  title: { fontSize: 22, fontWeight: '700', color: '#0f172a' },
  priceBox: { gap: 4 },
  price: { fontSize: 24, fontWeight: '800', color: '#0284c7' },
  taxNote: { fontSize: 12, color: '#64748b' },
  dealerNote: { fontSize: 13, color: '#047857', fontWeight: '600' },
  bulkInfo: { fontSize: 12, color: '#475569' },
  inStock: { fontSize: 13, fontWeight: '600', color: '#047857' },
  outStock: { fontSize: 13, fontWeight: '600', color: '#dc2626' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginTop: 6 },
  body: { fontSize: 14, color: '#334155', lineHeight: 22 },
  highlightBox: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  highlightItem: { fontSize: 13, color: '#334155', lineHeight: 20 },
  specTable: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    overflow: 'hidden',
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    gap: 12,
  },
  specKey: { fontSize: 13, fontWeight: '600', color: '#334155' },
  specVal: { fontSize: 13, color: '#475569', textAlign: 'right', flex: 1 },
  qtyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  qtyLabel: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qtyBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fafc',
  },
  qtyBtnText: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  qtyValue: { fontSize: 16, fontWeight: '700', color: '#0f172a', minWidth: 20, textAlign: 'center' },
  addBtn: {
    marginTop: 10,
    backgroundColor: '#0284c7',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  disabledBtn: { backgroundColor: '#94a3b8' },
  addBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  addedBanner: {
    marginTop: 6,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  addedText: { fontSize: 13, fontWeight: '600', color: '#047857', flex: 1 },
  viewCartBtn: {
    backgroundColor: '#047857',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  viewCartText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  serviceBtn: {
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  serviceBtnText: { color: '#0f172a', fontSize: 14, fontWeight: '600' },
});
