import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { ScanResult } from '../types';

const { width } = Dimensions.get('window');

export default function ResultsScreen() {
  const params = useLocalSearchParams();
  const harmful: ScanResult[] = params.harmful ? JSON.parse(params.harmful as string) : [];
  const safe: string[] = params.safe ? JSON.parse(params.safe as string) : [];
  const allScanned: string[] = params.allScanned ? JSON.parse(params.allScanned as string) : [];

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'high': return ['#ff4444', '#cc0000'];
      case 'medium': return ['#ffaa00', '#ff8800'];
      case 'low': return ['#00cc88', '#009966'];
      default: return ['#666666', '#444444'];
    }
  };

  const getRiskEmoji = (riskLevel: string) => {
    switch (riskLevel) {
      case 'high': return '⚠️';
      case 'medium': return '⚡';
      case 'low': return '✓';
      default: return '•';
    }
  };

  const highRiskCount = harmful.filter(r => r.ingredient.riskLevel === 'high').length;
  const mediumRiskCount = harmful.filter(r => r.ingredient.riskLevel === 'medium').length;
  const lowRiskCount = harmful.filter(r => r.ingredient.riskLevel === 'low').length;

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={styles.gradient}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Scan Results</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Summary Card */}
          <View style={styles.summaryCard}>
            <LinearGradient
              colors={['rgba(0, 212, 255, 0.12)', 'rgba(0, 212, 255, 0.06)']}
              style={styles.summaryGradient}
            >
              <View style={styles.summaryRow}>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Total Scanned</Text>
                  <Text style={styles.summaryCount}>{allScanned.length}</Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>❌ Harmful</Text>
                  <Text style={[styles.summaryCount, { color: '#ff4444' }]}>{harmful.length}</Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>✅ Safe</Text>
                  <Text style={[styles.summaryCount, { color: '#00cc88' }]}>{safe.length}</Text>
                </View>
              </View>
              
              {harmful.length > 0 && (
                <View style={styles.riskBreakdown}>
                  {highRiskCount > 0 && (
                    <View style={styles.riskItem}>
                      <View style={[styles.riskDot, { backgroundColor: '#ff4444' }]} />
                      <Text style={styles.riskLabel}>High Risk</Text>
                      <Text style={styles.riskCount}>{highRiskCount}</Text>
                    </View>
                  )}
                  {mediumRiskCount > 0 && (
                    <View style={styles.riskItem}>
                      <View style={[styles.riskDot, { backgroundColor: '#ffaa00' }]} />
                      <Text style={styles.riskLabel}>Medium Risk</Text>
                      <Text style={styles.riskCount}>{mediumRiskCount}</Text>
                    </View>
                  )}
                  {lowRiskCount > 0 && (
                    <View style={styles.riskItem}>
                      <View style={[styles.riskDot, { backgroundColor: '#00cc88' }]} />
                      <Text style={styles.riskLabel}>Low Risk</Text>
                      <Text style={styles.riskCount}>{lowRiskCount}</Text>
                    </View>
                  )}
                </View>
              )}
            </LinearGradient>
          </View>

          {/* Harmful Ingredients List */}
          <View style={styles.resultsList}>
            {harmful.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>🎉</Text>
                <Text style={styles.emptyText}>No harmful ingredients detected!</Text>
                <Text style={styles.emptySubtext}>This product appears to be safe</Text>
              </View>
            ) : (
              <>
                <Text style={styles.sectionTitle}>Harmful Ingredients Found</Text>
                {harmful.map((result, index) => (
                  <View key={result.ingredient.id} style={styles.resultCard}>
                    <View style={styles.cardTop}>
                      <View style={styles.ingredientHeader}>
                        <Text style={styles.ingredientEmoji}>
                          {getRiskEmoji(result.ingredient.riskLevel)}
                        </Text>
                        <Text style={styles.ingredientName} numberOfLines={2}>
                          {result.ingredient.name}
                        </Text>
                      </View>
                      
                      <LinearGradient
                        colors={getRiskColor(result.ingredient.riskLevel)}
                        style={styles.riskPill}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                      >
                        <Text style={styles.riskPillText}>
                          {result.ingredient.riskLevel.toUpperCase()}
                        </Text>
                      </LinearGradient>
                    </View>

                    {/* Detected Text Section */}
                    <View style={styles.detectedSection}>
                      <Text style={styles.detectedLabel}>📋 Detected in scan:</Text>
                      <Text style={styles.detectedText}>"{result.detectedText}"</Text>
                    </View>

                    {/* Confidence Bar */}
                    <View style={styles.confidenceBar}>
                      <Text style={styles.confidenceLabel}>Match Confidence</Text>
                      <Text style={styles.confidenceValue}>{result.confidence}%</Text>
                    </View>
                    <View style={styles.progressBarBg}>
                      <View style={[styles.progressBarFill, { width: `${result.confidence}%` }]} />
                    </View>

                    {/* Health Concerns */}
                    <Text style={styles.effectsLabel}>Health Concerns:</Text>
                    <Text style={styles.effectsText}>
                      {result.ingredient.adverseEffects}
                    </Text>

                    {/* Safer Alternatives */}
                    {result.ingredient.saferAlternatives && result.ingredient.saferAlternatives.length > 0 && (
                      <View style={styles.alternativesSection}>
                        <View style={styles.alternativesHeader}>
                          <Text style={styles.alternativesIcon}>💡</Text>
                          <Text style={styles.alternativesTitle}>Safer Alternatives</Text>
                        </View>
                        <View style={styles.alternativesList}>
                          {result.ingredient.saferAlternatives.map((alt, i) => (
                            <View key={i} style={styles.alternativeItem}>
                              <Text style={styles.alternativeBullet}>✓</Text>
                              <Text style={styles.alternativeText}>{alt}</Text>
                            </View>
                          ))}
                        </View>
                      </View>
                    )}

                    {/* Product Types */}
                    <View style={styles.productTypesContainer}>
                      <Text style={styles.productTypesLabel}>Common in:</Text>
                      <View style={styles.productTags}>
                        {result.ingredient.productTypes.slice(0, 3).map((type, i) => (
                          <View key={i} style={styles.productTag}>
                            <Text style={styles.productTagText}>{type}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  </View>
                ))}
              </>
            )}
          </View>

          {/* Action Buttons */}
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => router.push('/camera')}
            >
              <LinearGradient
                colors={['#00d4ff', '#0099cc']}
                style={styles.buttonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={styles.primaryButtonText}>Scan Another Product</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => router.push('/')}
            >
              <Text style={styles.secondaryButtonText}>Back to Home</Text>
            </TouchableOpacity>
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 32,
    color: '#00d4ff',
    fontWeight: '300',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  scrollView: {
    flex: 1,
  },
  summaryCard: {
    margin: 20,
    marginBottom: 16,
    borderRadius: 20,
    overflow: 'hidden',
  },
  summaryGradient: {
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(0, 212, 255, 0.2)',
    borderRadius: 20,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
    marginBottom: 8,
    fontWeight: '600',
  },
  summaryCount: {
    fontSize: 36,
    fontWeight: '800',
    color: '#00d4ff',
  },
  summaryDivider: {
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  riskBreakdown: {
    gap: 12,
  },
  riskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  riskDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 12,
  },
  riskLabel: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
    flex: 1,
  },
  riskCount: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  resultsList: {
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 16,
    letterSpacing: 0.3,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },
  resultCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  ingredientHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  ingredientEmoji: {
    fontSize: 24,
    marginRight: 12,
  },
  ingredientName: {
    fontSize: 19,
    fontWeight: '700',
    color: '#FFFFFF',
    flex: 1,
  },
  riskPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  riskPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  detectedSection: {
    backgroundColor: 'rgba(0, 212, 255, 0.08)',
    borderLeftWidth: 3,
    borderLeftColor: '#00d4ff',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  detectedLabel: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  detectedText: {
    fontSize: 14,
    color: '#00d4ff',
    fontWeight: '600',
    fontStyle: 'italic',
  },
  confidenceBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  confidenceLabel: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '500',
  },
  confidenceValue: {
    fontSize: 14,
    color: '#00d4ff',
    fontWeight: '700',
  },
  progressBarBg: {
    height: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#00d4ff',
    borderRadius: 3,
  },
  effectsLabel: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '600',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  effectsText: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: 22,
    marginBottom: 16,
  },
  alternativesSection: {
    backgroundColor: 'rgba(0, 204, 136, 0.08)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 204, 136, 0.2)',
  },
  alternativesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  alternativesIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  alternativesTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#00cc88',
    textTransform: 'uppercase',
  },
  alternativesList: {
    gap: 8,
  },
  alternativeItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  alternativeBullet: {
    fontSize: 14,
    color: '#00cc88',
    marginRight: 8,
  },
  alternativeText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 20,
    flex: 1,
  },
  productTypesContainer: {
    marginTop: 4,
  },
  productTypesLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.4)',
    marginBottom: 8,
    fontWeight: '500',
  },
  productTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  productTag: {
    backgroundColor: 'rgba(0, 212, 255, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 212, 255, 0.3)',
  },
  productTagText: {
    fontSize: 12,
    color: '#00d4ff',
    fontWeight: '600',
  },
  actionsContainer: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  primaryButton: {
    height: 60,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
  },
  buttonGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryButton: {
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  secondaryButtonText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '600',
  },
});