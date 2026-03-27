import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { products, Product, ProductIngredient } from './productDatabase';

const { width } = Dimensions.get('window');

export default function ProductDetailScreen() {
  const { productId } = useLocalSearchParams();
  const product = products.find((p: Product) => p.id === productId);

  // ── Safety helpers ───────────────────────────────────────
  const getSafetyColor = (score: number): string => {
    if (score >= 85) return '#10B981';   
    if (score >= 70) return '#F59E0B';   
    return '#EF4444';                    
  };

  const getSafetyLabel = (score: number): string => {
    if (score >= 85) return 'Safe to Use';
    if (score >= 70) return 'Moderate Caution';
    return 'Use with Caution';
  };

  // isSafe derived from safetyScore (≥ 70 = recommended)
  const isSafe = (product?.safetyScore ?? 0) >= 70;

  // ── Ingredient helpers ───────────────────────────────────
  const getIngredientColor = (rating: ProductIngredient['safetyRating']): string => {
    switch (rating) {
      case 'safe':     return '#10B981';
      case 'moderate': return '#F59E0B';
      case 'caution':  return '#EF4444';
      default:         return '#94A3B8';
    }
  };

  const getIngredientIcon = (rating: ProductIngredient['safetyRating']): string => {
    switch (rating) {
      case 'safe':     return '✓';
      case 'moderate': return '⚠';
      case 'caution':  return '✕';
      default:         return '?';
    }
  };

  // ── Product not found ────────────────────────────────────
  if (!product) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={styles.gradient}>
          <View style={styles.errorContainer}>
            <Text style={styles.errorEmoji}>🔍</Text>
            <Text style={styles.errorText}>Product not found</Text>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
              <Text style={styles.backButtonText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>
    );
  }

  // ── Safety score ring colour ─────────────────────────────
  const scoreColor = getSafetyColor(product.safetyScore);

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={styles.gradient}>

        {/* ── Header ─────────────────────────────────────── */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerBackButton} onPress={() => router.back()}>
            <Text style={styles.headerBackText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Product Details</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>

          {/* ── Product Image ───────────────────────────── */}
          <Image
            source={{ uri: product.imageUrl }}   // ← was product.image
            style={styles.productImage}
            resizeMode="cover"
          />

          {/* ── Main Info Card ──────────────────────────── */}
          <View style={styles.mainCard}>
            <Text style={styles.productName}>{product.name}</Text>
            <Text style={styles.productBrand}>{product.brand}</Text>

            <View style={styles.metaRow}>
              <View style={styles.metaChip}>
                <Text style={styles.metaChipText}>{product.category}</Text>
              </View>
              <View style={styles.metaChip}>
                <Text style={styles.metaChipText}> {product.subCategory}</Text>
              </View>
            </View>

            <Text style={styles.productDescription}>{product.shortDescription}</Text>
          </View>

          {/* ── Safety Score Card ───────────────────────── */}
          <View style={styles.safetyCard}>
            <View style={styles.safetyHeader}>
              <Text style={styles.safetyTitle}>Safety Analysis</Text>
              <View style={[styles.scoreBadge, { backgroundColor: scoreColor + '22' }]}>
              </View>
            </View>

            {/* Score bar */}
            <View style={styles.scoreBarTrack}>
              <View
                style={[
                  styles.scoreBarFill,
                  {
                    width: `${product.safetyScore}%`,
                    backgroundColor: scoreColor,
                  },
                ]}
              />
            </View>

            <Text style={[styles.safetyVerdict, { color: scoreColor }]}>
              {getSafetyLabel(product.safetyScore)}
            </Text>

            {/* Benefits */}
            {product.benefits.length > 0 && (
              <View style={styles.listSection}>
                <Text style={styles.listTitle}>✓  Benefits</Text>
                {product.benefits.map((benefit, i) => (
                  <View key={i} style={styles.listItem}>
                    <View style={[styles.listDot, { backgroundColor: '#10B981' }]} />
                    <Text style={styles.listText}>{benefit}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Concerns */}
            {product.concerns.length > 0 && (
              <View style={styles.listSection}>
                <Text style={[styles.listTitle, { color: '#F59E0B' }]}>Concerns</Text>
                {product.concerns.map((concern, i) => (
                  <View key={i} style={styles.listItem}>
                    <View style={[styles.listDot, { backgroundColor: '#F59E0B' }]} />
                    <Text style={[styles.listText, { color: 'rgba(255,255,255,0.75)' }]}>
                      {concern}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* ── Ingredient Analysis Card ─────────────────── */}
          <View style={styles.ingredientsCard}>
            <Text style={styles.ingredientsTitle}>
               Ingredient Analysis ({product.ingredients.length})
            </Text>
            <Text style={styles.ingredientsSubtitle}>
              Detailed breakdown of all ingredients and their safety ratings
            </Text>

            {/* Legend */}
            <View style={styles.legend}>
              {[
                { rating: 'safe',     label: 'Safe',     color: '#10B981' },
                { rating: 'moderate', label: 'Moderate', color: '#F59E0B' },
                { rating: 'caution',  label: 'Caution',  color: '#EF4444' },
              ].map((l) => (
                <View key={l.rating} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: l.color }]} />
                  <Text style={styles.legendText}>{l.label}</Text>
                </View>
              ))}
            </View>

            {product.ingredients.map((ingredient: ProductIngredient, index: number) => {
              const ic = getIngredientColor(ingredient.safetyRating);
              return (
                <View key={index} style={styles.ingredientItem}>
                  {/* Ingredient header row */}
                  <View style={styles.ingredientHeader}>
                    <View style={[styles.ingredientIconBox, { backgroundColor: ic + '22' }]}>
                      <Text style={[styles.ingredientIconText, { color: ic }]}>
                        {getIngredientIcon(ingredient.safetyRating)}
                      </Text>
                    </View>

                    <View style={styles.ingredientInfo}>
                      <Text style={styles.ingredientName}>{ingredient.name}</Text>
                      <Text style={styles.ingredientPurpose}>{ingredient.purpose}</Text>
                    </View>

                    <View style={[styles.ratingBadge, { backgroundColor: ic + '22' }]}>
                      <Text style={[styles.ratingBadgeText, { color: ic }]}>
                        {ingredient.safetyRating.charAt(0).toUpperCase() +
                          ingredient.safetyRating.slice(1)}
                      </Text>
                    </View>
                  </View>

                  {/* Benefits */}
                  {ingredient.benefits && ingredient.benefits.length > 0 && (
                    <View style={styles.ingredientSection}>
                      <Text style={styles.ingredientSectionTitle}>Benefits:</Text>
                      {ingredient.benefits.map((b, i) => (
                        <Text key={i} style={styles.ingredientDetailText}>• {b}</Text>
                      ))}
                    </View>
                  )}

                  {/* Concerns */}
                  {ingredient.concerns && ingredient.concerns.length > 0 && (
                    <View style={styles.ingredientSection}>
                      <Text style={[styles.ingredientSectionTitle, { color: '#F59E0B' }]}>
                        Concerns:
                      </Text>
                      {ingredient.concerns.map((c, i) => (
                        <Text key={i} style={[styles.ingredientDetailText, { color: '#F59E0B' }]}>
                          • {c}
                        </Text>
                      ))}
                    </View>
                  )}
                </View>
              );
            })}
          </View>

          {/* ── Recommendation Card ──────────────────────── */}
          <View
            style={[
              styles.recommendationCard,
              {
                borderColor: isSafe ? 'rgba(16,185,129,0.35)' : 'rgba(245,158,11,0.35)',
                backgroundColor: isSafe ? 'rgba(16,185,129,0.08)' : 'rgba(245,158,11,0.08)',
              },
            ]}
          >
            {isSafe ? (
              <>
                <Text style={[styles.recommendationTitle, { color: '#10B981' }]}>
                  Recommended
                </Text>
                <Text style={styles.recommendationText}>
                  This product meets our safety standards and is suitable for regular use.
                </Text>
              </>
            ) : (
              <>
                <Text style={[styles.recommendationTitle, { color: '#F59E0B' }]}>
                   Consider Alternatives
                </Text>
                <Text style={styles.recommendationText}>
                  This product contains ingredients that may require caution. Consider looking
                  for safer alternatives in our recommendations.
                </Text>
                <TouchableOpacity
                  style={styles.alternativesButton}
                  onPress={() => router.push('/product-recommendation')}
                >
                  <Text style={styles.alternativesButtonText}>Find Safer Alternatives</Text>
                </TouchableOpacity>
              </>
            )}
          </View>

          <View style={{ height: 48 }} />
        </ScrollView>
      </LinearGradient>
    </View>
  );
}

// ── Styles ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container:   { flex: 1 },
  gradient:    { flex: 1 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 52,
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  headerBackButton: {
    width: 36, height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerBackText:  { fontSize: 20, color: '#FFFFFF' },
  headerTitle:     { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },

  scrollView: { flex: 1 },

  // Image
  productImage: {
    width,
    height: width * 0.75,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },

  // Main card
  mainCard: {
    margin: 20,
    padding: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  productName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  productBrand: {
    fontSize: 15,
    fontWeight: '600',
    color: '#00d4ff',
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  metaChip: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  metaChipText: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  priceChip:    { backgroundColor: 'rgba(16,185,129,0.15)' },
  priceChipText:{ fontSize: 12, color: '#10B981', fontWeight: '700' },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  starText:     { fontSize: 16, color: '#F59E0B', letterSpacing: 2 },
  ratingNumber: { fontSize: 14, fontWeight: '700', color: '#F59E0B' },
  productDescription: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    lineHeight: 22,
  },

  // Safety card
  safetyCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  safetyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  safetyTitle:  { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  scoreBadge: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 12,
  },
  scoreNumber:  { fontSize: 17, fontWeight: '800' },
  scoreBarTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginBottom: 12,
    overflow: 'hidden',
  },
  scoreBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  safetyVerdict: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 4,
  },
  listSection:  { marginTop: 16 },
  listTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 10,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  listDot: {
    width: 6, height: 6,
    borderRadius: 3,
    marginTop: 7,
    marginRight: 10,
  },
  listText: {
    flex: 1,
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    lineHeight: 20,
  },

  // Ingredients card
  ingredientsCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  ingredientsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  ingredientsSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.5)',
    marginBottom: 14,
  },
  legend: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  legendItem:   { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot:    { width: 8, height: 8, borderRadius: 4 },
  legendText:   { fontSize: 12, color: 'rgba(255,255,255,0.6)' },

  ingredientItem: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  ingredientHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  ingredientIconBox: {
    width: 32, height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  ingredientIconText: { fontSize: 15, fontWeight: '700' },
  ingredientInfo:     { flex: 1, marginRight: 8 },
  ingredientName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  ingredientPurpose: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.55)',
  },
  ratingBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  ratingBadgeText: { fontSize: 11, fontWeight: '700' },

  ingredientSection: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  ingredientSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#10B981',
    marginBottom: 4,
  },
  ingredientDetailText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    lineHeight: 18,
    marginLeft: 6,
    marginBottom: 2,
  },

  // Recommendation card
  recommendationCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
  },
  recommendationTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 8,
  },
  recommendationText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.75)',
    lineHeight: 22,
  },
  alternativesButton: {
    marginTop: 16,
    backgroundColor: '#00d4ff',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  alternativesButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Error state
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  errorEmoji:  { fontSize: 48 },
  errorText:   { fontSize: 18, color: '#FFFFFF', fontWeight: '600' },
  backButton: {
    backgroundColor: '#00d4ff',
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: 12,
  },
  backButtonText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
});