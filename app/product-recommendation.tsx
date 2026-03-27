import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { products, Product } from './productDatabase';

const { width } = Dimensions.get('window');

// ── Trending search chips ────────────────────────────────────────────────────
const TRENDING_SEARCHES = [
  'Fragrance-Free',
  'Ceramides',
  'Oily Skin',
  'Dry Skin',
  'Sunscreen',
  'CeraVe',
  'La Roche-Posay',
  'Neutrogena',
  'Body Wash',
  'Cleanser',
];

export default function ProductRecommendationScreen() {
  const [searchQuery, setSearchQuery]         = useState('');
  const [filteredProducts, setFilteredProducts] = useState<Product[]>(products);
  const [recentSearches, setRecentSearches]   = useState<string[]>([]);
  const [isLoading, setIsLoading]             = useState(false);

  useEffect(() => { loadRecentSearches(); }, []);
  useEffect(() => { handleSearch(searchQuery); }, [searchQuery]);

  // ── AsyncStorage helpers ───────────────────────────────────────────────────
  const loadRecentSearches = async () => {
    try {
      const stored = await AsyncStorage.getItem('recentSearches');
      if (stored) setRecentSearches(JSON.parse(stored));
    } catch (e) {
      console.error('Error loading recent searches:', e);
    }
  };

  const saveRecentSearch = async (query: string) => {
    try {
      const trimmed = query.trim();
      if (!trimmed) return;
      let updated = [trimmed, ...recentSearches.filter(s => s !== trimmed)].slice(0, 5);
      setRecentSearches(updated);
      await AsyncStorage.setItem('recentSearches', JSON.stringify(updated));
    } catch (e) {
      console.error('Error saving recent search:', e);
    }
  };

  // ── Search ─────────────────────────────────────────────────────────────────
  const handleSearch = (query: string) => {
    setIsLoading(true);
    setTimeout(() => {
      if (!query.trim()) {
        setFilteredProducts(products);           // ← was PRODUCT_DATABASE
      } else {
        const q = query.toLowerCase();
        setFilteredProducts(
          products.filter(                       // ← was PRODUCT_DATABASE
            (p) =>
              p.name.toLowerCase().includes(q) ||
              p.brand.toLowerCase().includes(q) ||
              p.category.toLowerCase().includes(q) ||
              p.subCategory.toLowerCase().includes(q) ||
              p.shortDescription.toLowerCase().includes(q)
          )
        );
      }
      setIsLoading(false);
    }, 300);
  };

  const handleSearchSubmit = () => {
    if (searchQuery.trim()) saveRecentSearch(searchQuery);
  };

  const handleQuickSearch = (query: string) => {
    setSearchQuery(query);
    saveRecentSearch(query);
  };

  // ── Safety badge helpers ───────────────────────────────────────────────────
  const getSafetyColor = (score: number): string => {
    if (score >= 85) return '#10B981';
    if (score >= 70) return '#F59E0B';
    return '#EF4444';
  };

  const getSafetyLabel = (score: number): string => {
    if (score >= 85) return 'Safe';
    if (score >= 70) return 'Moderate';
    return 'Caution';
  };

  // ── Category grouping for section headers ──────────────────────────────────
  const grouped = React.useMemo(() => {
    const map: Record<string, Product[]> = {};
    filteredProducts.forEach((p) => {
      const key = p.subCategory ? `${p.category} — ${p.subCategory}` : p.category;
      if (!map[key]) map[key] = [];
      map[key].push(p);
    });
    return map;
  }, [filteredProducts]);

  const showGrouped = searchQuery.trim() === '';

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={styles.gradient}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Product Recommendations</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Text style={styles.searchIcon}></Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search by product, brand, category..."
              placeholderTextColor="rgba(255,255,255,0.45)"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearchSubmit}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Text style={styles.clearButton}>×</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Quick-access chips */}
        {searchQuery === '' && (
          <View style={styles.chipsWrapper}>
            <Text style={styles.chipsLabel}>
              {recentSearches.length > 0 ? '🕐 Recent' : '🔥 Trending'}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {(recentSearches.length > 0 ? recentSearches : TRENDING_SEARCHES).map(
                (item, i) => (
                  <TouchableOpacity
                    key={i}
                    style={styles.chip}
                    onPress={() => handleQuickSearch(item)}
                  >
                    <Text style={styles.chipText}>{item}</Text>
                  </TouchableOpacity>
                )
              )}
            </ScrollView>
          </View>
        )}

        {/* Results count when searching */}
        {searchQuery !== '' && (
          <View style={styles.resultsHeader}>
            <Text style={styles.resultsCount}>
              {filteredProducts.length}{' '}
              {filteredProducts.length === 1 ? 'result' : 'results'} for "{searchQuery}"
            </Text>
          </View>
        )}

        {/* Product list */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.productList}
          showsVerticalScrollIndicator={false}
        >
          {isLoading ? (
            <View style={styles.centreBox}>
              <ActivityIndicator size="large" color="#00d4ff" />
              <Text style={styles.centreText}>Searching...</Text>
            </View>
          ) : filteredProducts.length === 0 ? (
            <View style={styles.centreBox}>
              <Text style={styles.emptyEmoji}></Text>
              <Text style={styles.emptyTitle}>No products found</Text>
              <Text style={styles.emptySubtitle}>Try a different search term</Text>
            </View>
          ) : showGrouped ? (
            // ── Grouped by category when not searching ──────────────────────
            Object.entries(grouped).map(([categoryLabel, categoryProducts]) => (
              <View key={categoryLabel}>
                <View style={styles.categoryHeader}>
                  <Text style={styles.categoryLabel}>{categoryLabel}</Text>
                  <Text style={styles.categoryCount}>{categoryProducts.length}</Text>
                </View>
                {categoryProducts.map((product) =>
                  renderCard(product, getSafetyColor, getSafetyLabel)
                )}
              </View>
            ))
          ) : (
            // ── Flat list when searching ─────────────────────────────────────
            filteredProducts.map((product) =>
              renderCard(product, getSafetyColor, getSafetyLabel)
            )
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      </LinearGradient>
    </View>
  );
}

// ── Product card (extracted to keep JSX clean) ───────────────────────────────
function renderCard(
  product: Product,
  getSafetyColor: (n: number) => string,
  getSafetyLabel: (n: number) => string
) {
  const color = getSafetyColor(product.safetyScore);
  return (
    <TouchableOpacity
      key={product.id}
      style={styles.productCard}
      onPress={() =>
        router.push({
          pathname: '/product-detail',
          params: { productId: product.id },
        })
      }
      activeOpacity={0.75}
    >
      {/* Thumbnail */}
      <Image
        source={{ uri: product.imageUrl }}    // ← was product.image
        style={styles.productImage}
        resizeMode="cover"
      />

      {/* Info */}
      <View style={styles.productInfo}>
        <View style={styles.productTopRow}>
          <Text style={styles.productName} numberOfLines={1}>
            {product.name}
          </Text>
          <View style={[styles.safetyBadge, { backgroundColor: color + '22' }]}>
            <Text style={[styles.safetyBadgeText, { color }]}>
              {getSafetyLabel(product.safetyScore)}
            </Text>
          </View>
        </View>

        <Text style={styles.productBrand}>{product.brand}</Text>


        <Text style={styles.productDescription} numberOfLines={2}>
          {product.shortDescription}
        </Text>

        {/* Score bar */}
        <View style={styles.scoreBarTrack}>
          <View
            style={[
              styles.scoreBarFill,
              { width: `${product.safetyScore}%`, backgroundColor: color },
            ]}
          />
        </View>
      </View>

      {/* Arrow */}
      <View style={styles.arrowBox}>
        <Text style={styles.arrowText}>›</Text>
      </View>
    </TouchableOpacity>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1 },
  gradient:  { flex: 1 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 52,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  backButton: {
    width: 36, height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: { fontSize: 20, color: '#FFFFFF' },
  headerTitle:    { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },

  // Search
  searchContainer: { paddingHorizontal: 20, marginBottom: 12 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  searchIcon:  { fontSize: 16, marginRight: 8 },
  searchInput: { flex: 1, fontSize: 15, color: '#FFFFFF' },
  clearButton: { fontSize: 22, color: 'rgba(255,255,255,0.5)', paddingLeft: 8 },

  // Chips
  chipsWrapper: { paddingHorizontal: 20, marginBottom: 10 },
  chipsLabel:   { fontSize: 12, color: 'rgba(255,255,255,0.45)', marginBottom: 8 },
  chip: {
    backgroundColor: 'rgba(0,212,255,0.12)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(0,212,255,0.28)',
  },
  chipText: { color: '#00d4ff', fontSize: 13, fontWeight: '500' },

  // Results header
  resultsHeader:  { paddingHorizontal: 20, marginBottom: 10 },
  resultsCount:   { fontSize: 13, color: 'rgba(255,255,255,0.55)' },

  // Category grouping
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 10,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,212,255,0.2)',
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#00d4ff',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  categoryCount: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.4)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },

  // List
  scrollView:  { flex: 1 },
  productList: { paddingHorizontal: 20, paddingBottom: 20 },

  // Empty / loading
  centreBox: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 10,
  },
  centreText:    { fontSize: 15, color: 'rgba(255,255,255,0.55)', marginTop: 10 },
  emptyEmoji:    { fontSize: 40 },
  emptyTitle:    { fontSize: 18, fontWeight: '600', color: '#FFFFFF' },
  emptySubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.5)' },

  // Card
  productCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 14,
    marginBottom: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  productImage: {
    width: 88,
    height: 120,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  productInfo:  { flex: 1, padding: 12 },
  productTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 3,
  },
  productName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    flex: 1,
    marginRight: 8,
  },
  safetyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  safetyBadgeText: { fontSize: 11, fontWeight: '700' },
  productBrand:    { fontSize: 12, color: '#00d4ff', fontWeight: '500', marginBottom: 2 },
  productPrice:    { fontSize: 12, color: '#10B981', fontWeight: '600', marginBottom: 4 },
  productDescription: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
    lineHeight: 17,
    marginBottom: 8,
  },
  scoreBarTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginBottom: 3,
    overflow: 'hidden',
  },
  scoreBarFill: { height: '100%', borderRadius: 2 },
  scoreText:    { fontSize: 10, fontWeight: '600' },

  // Arrow
  arrowBox:  { justifyContent: 'center', paddingRight: 10 },
  arrowText: { fontSize: 28, color: 'rgba(255,255,255,0.3)', fontWeight: '300' },
});