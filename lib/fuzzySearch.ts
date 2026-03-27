import { Ingredient, ScanResult } from '../types';
import ingredientsData from '../constants/ingredients.json';

// ============================================================================
// CONFIGURATION
// ============================================================================
const CONFIG = {
  MAX_PHRASES: 50,
  MAX_PHRASE_LENGTH: 3,
  MIN_CONFIDENCE: 70,
  MAX_RESULTS: 15,
  MIN_TEXT_LENGTH: 3,
  SIMILARITY_THRESHOLD: 70,
  PARTIAL_MATCH_SIMILARITY: 85,
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

const getRiskLabel = (riskLevel: number): 'high' | 'medium' | 'low' => {
  if (riskLevel >= 4) return 'high';
  if (riskLevel === 3) return 'medium';
  return 'low';
};

const normalizeText = (text: string): string => {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const generateFuzzyVariants = (text: string): string[] => {
  const variants = new Set<string>();
  const normalized = normalizeText(text);
  
  variants.add(normalized);
  
  const noSpaces = normalized.replace(/\s/g, '');
  if (noSpaces.length >= 3) {
    variants.add(noSpaces);
  }
  
  const withHyphens = normalized.replace(/\s/g, '-');
  if (withHyphens !== normalized) {
    variants.add(withHyphens);
  }
  
  return Array.from(variants);
};

const quickDistanceCheck = (str1: string, str2: string): boolean => {
  const lenDiff = Math.abs(str1.length - str2.length);
  if (lenDiff > 3) return false;
  
  let mismatches = 0;
  const maxLen = Math.max(str1.length, str2.length);
  for (let i = 0; i < maxLen; i++) {
    if (str1[i] !== str2[i]) mismatches++;
    if (mismatches > 3) return false;
  }
  return true;
};

const levenshteinDistance = (str1: string, str2: string): number => {
  const m = str1.length, n = str2.length;
  const dp: number[][] = Array(m + 1).fill(0).map(() => Array(n + 1).fill(0));
  
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(
          dp[i - 1][j],
          dp[i][j - 1],
          dp[i - 1][j - 1]
        );
      }
    }
  }
  return dp[m][n];
};

const calculateSimilarity = (str1: string, str2: string): number => {
  const distance = levenshteinDistance(str1, str2);
  const maxLength = Math.max(str1.length, str2.length);
  return maxLength === 0 ? 100 : Math.round((1 - distance / maxLength) * 100);
};

const generatePhrases = (words: string[], maxLength: number = CONFIG.MAX_PHRASE_LENGTH): string[] => {
  const phrases: string[] = [];
  const wordCount = words.length;
  
  for (let i = 0; i < wordCount && phrases.length < CONFIG.MAX_PHRASES; i++) {
    for (let length = 1; length <= maxLength && i + length <= wordCount; length++) {
      const phrase = words.slice(i, i + length).join(' ');
      phrases.push(phrase);
      if (phrases.length >= CONFIG.MAX_PHRASES) break;
    }
  }
  
  return phrases;
};

const buildIngredientIndex = (ingredients: Ingredient[]): Map<string, Ingredient[]> => {
  const index = new Map<string, Ingredient[]>();
  
  for (const ingredient of ingredients) {
    for (const variant of ingredient.searchVariants) {
      const normalized = normalizeText(variant);
      if (normalized.length < 2) continue;
      
      const key = normalized.substring(0, 2);
      if (!index.has(key)) {
        index.set(key, []);
      }
      index.get(key)!.push(ingredient);
    }
  }
  
  return index;
};

// ✅ NEW: Find the original OCR text that matched
const findOriginalOCRText = (
  scannedText: string, 
  matchedPhrase: string, 
  normalizedInput: string
): string => {
  // Try to find the original text in the raw scanned text
  const words = scannedText.split(/[\s,;]+/);
  
  for (const word of words) {
    const normalized = normalizeText(word);
    if (normalized === matchedPhrase || normalized.includes(matchedPhrase) || matchedPhrase.includes(normalized)) {
      return word.trim();
    }
  }
  
  // Fallback: return the matched phrase
  return matchedPhrase;
};

// ============================================================================
// MAIN SEARCH FUNCTION
// ============================================================================

export const searchIngredients = (
  scannedText: string,
  onProgress?: (result: ScanResult) => void
): { harmful: ScanResult[], safe: string[], allScanned: string[] } => {
  
  const normalizedInput = normalizeText(scannedText);
  const words = normalizedInput.split(' ').filter(w => w.length > 0);
  
  if (words.length === 0) {
    return { harmful: [], safe: [], allScanned: [] };
  }
  
  const allScanned = scannedText
    .split(/[\n,;]+/)
    .map(s => s.trim())
    .filter(s => s.length > 2);
  
  const phrases = generatePhrases(words);
  const harmfulResults: ScanResult[] = [];
  const foundIds = new Set<string>();
  const matchedPhrases = new Set<string>();
  
  const ingredients = ingredientsData as Ingredient[];
  
  const sortedIngredients = [...ingredients].sort((a, b) => {
    const aRisk = typeof a.riskLevel === 'string' ? parseInt(a.riskLevel) : (a.riskLevel || 0);
    const bRisk = typeof b.riskLevel === 'string' ? parseInt(b.riskLevel) : (b.riskLevel || 0);
    return bRisk - aRisk;
  });
  
  const index = buildIngredientIndex(sortedIngredients);
  
  const candidateIngredients = new Set<Ingredient>();
  for (const phrase of phrases) {
    if (phrase.length < 2) continue;
    const key = phrase.substring(0, 2);
    const matches = index.get(key);
    if (matches) {
      matches.forEach(ing => candidateIngredients.add(ing));
    }
  }
  
  const ingredientsToCheck = candidateIngredients.size > 0 
    ? Array.from(candidateIngredients) 
    : sortedIngredients;
  
  console.log(`🔍 Checking ${ingredientsToCheck.length}/${sortedIngredients.length} ingredients`);
  
  for (const ingredient of ingredientsToCheck) {
    if (foundIds.has(ingredient.id)) continue;
    
    let bestMatch = { confidence: 0, matchedText: '', matchedPhrase: '', detectedText: '' };
    
    for (const variant of ingredient.searchVariants) {
      const normalizedVariant = normalizeText(variant);
      
      if (normalizedVariant.length < CONFIG.MIN_TEXT_LENGTH) continue;
      
      const variantForms = generateFuzzyVariants(variant);
      
      for (const form of variantForms) {
        if (normalizedInput.includes(form)) {
          const originalText = findOriginalOCRText(scannedText, form, normalizedInput);
          bestMatch = { 
            confidence: 100, 
            matchedText: variant, 
            matchedPhrase: form,
            detectedText: originalText // ✅ Store original OCR text
          };
          break;
        }
      }
      
      if (bestMatch.confidence === 100) break;
      
      for (const phrase of phrases) {
        if (phrase.length < CONFIG.MIN_TEXT_LENGTH) continue;
        
        if (phrase === normalizedVariant) {
          const originalText = findOriginalOCRText(scannedText, phrase, normalizedInput);
          bestMatch = { 
            confidence: 100, 
            matchedText: variant, 
            matchedPhrase: phrase,
            detectedText: originalText // ✅ Store original OCR text
          };
          break;
        }
        
        if (quickDistanceCheck(phrase, normalizedVariant)) {
          const similarity = calculateSimilarity(phrase, normalizedVariant);
          
          if (similarity >= CONFIG.SIMILARITY_THRESHOLD && similarity > bestMatch.confidence) {
            const originalText = findOriginalOCRText(scannedText, phrase, normalizedInput);
            bestMatch = { 
              confidence: similarity, 
              matchedText: variant, 
              matchedPhrase: phrase,
              detectedText: originalText // ✅ Store original OCR text
            };
          }
        }
      }
      
      if (bestMatch.confidence === 100) break;
      
      if (normalizedVariant.length > 4) {
        for (const phrase of phrases) {
          if (phrase.length > 6 && phrase.includes(normalizedVariant)) {
            const similarity = CONFIG.PARTIAL_MATCH_SIMILARITY;
            if (similarity > bestMatch.confidence) {
              const originalText = findOriginalOCRText(scannedText, phrase, normalizedInput);
              bestMatch = { 
                confidence: similarity, 
                matchedText: variant, 
                matchedPhrase: phrase,
                detectedText: originalText // ✅ Store original OCR text
              };
            }
            break;
          }
        }
      }
    }
    
    if (bestMatch.confidence >= CONFIG.MIN_CONFIDENCE && !foundIds.has(ingredient.id)) {
      const numericRisk = typeof ingredient.riskLevel === 'string' 
        ? parseInt(ingredient.riskLevel) 
        : (ingredient.riskLevel || 1);
      
      const result: ScanResult = {
        ingredient: {
          ...ingredient,
          riskLevel: getRiskLabel(numericRisk)
        },
        confidence: bestMatch.confidence,
        matchedText: bestMatch.matchedText,
        detectedText: bestMatch.detectedText // ✅ Include detected text
      };
      
      harmfulResults.push(result);
      foundIds.add(ingredient.id);
      matchedPhrases.add(bestMatch.matchedPhrase);
      
      if (onProgress) {
        onProgress(result);
      }
      
      if (harmfulResults.length >= CONFIG.MAX_RESULTS) {
        console.log(`⚡ Found ${CONFIG.MAX_RESULTS} ingredients, stopping early`);
        break;
      }
    }
  }
  
  const safeIngredients = allScanned.filter(scanned => {
    const norm = normalizeText(scanned);
    
    for (const matched of matchedPhrases) {
      if (matched.includes(norm) || norm.includes(matched)) {
        return false;
      }
    }
    return true;
  });
  
  console.log(`✅ Found ${harmfulResults.length} harmful, ${safeIngredients.length} safe`);
  
  const sortedHarmful = harmfulResults.sort((a, b) => {
    const getRiskOrder = (risk: string): number => {
      if (risk === 'high') return 0;
      if (risk === 'medium') return 1;
      if (risk === 'low') return 2;
      return 999;
    };
    
    const riskDiff = getRiskOrder(a.ingredient.riskLevel) - getRiskOrder(b.ingredient.riskLevel);
    if (riskDiff !== 0) return riskDiff;
    return b.confidence - a.confidence;
  });
  
  return {
    harmful: sortedHarmful,
    safe: safeIngredients,
    allScanned: allScanned
  };
};