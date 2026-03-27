import { Ingredient, ScanResult } from '../types';
import ingredientsData from '../data/ingredients.json';

// Levenshtein distance algorithm for fuzzy matching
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
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }
  return dp[m][n];
};

// Normalize text for better matching
const normalizeText = (text: string): string => {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '') // Remove special chars
    .replace(/\s+/g, ' ') // Normalize spaces
    .trim();
};

// Calculate similarity score (0-100)
const calculateSimilarity = (str1: string, str2: string): number => {
  const distance = levenshteinDistance(str1, str2);
  const maxLength = Math.max(str1.length, str2.length);
  return maxLength === 0 ? 100 : Math.round((1 - distance / maxLength) * 100);
};

// Search for ingredients in scanned text
export const searchIngredients = (scannedText: string): ScanResult[] => {
  const normalizedInput = normalizeText(scannedText);
  const words = normalizedInput.split(' ');
  const results: ScanResult[] = [];
  const foundIds = new Set<string>();

  const ingredients = ingredientsData as Ingredient[];

  // Check each ingredient against the scanned text
  for (const ingredient of ingredients) {
    let bestMatch = { confidence: 0, matchedText: '' };

    // Try exact match with all search variants
    for (const variant of ingredient.searchVariants) {
      const normalizedVariant = normalizeText(variant);
      
      // Exact match in full text
      if (normalizedInput.includes(normalizedVariant)) {
        bestMatch = { confidence: 100, matchedText: variant };
        break;
      }

      // Check individual words for partial matches
      for (const word of words) {
        if (word.length < 3) continue; // Skip very short words
        
        // Exact word match
        if (word === normalizedVariant) {
          if (100 > bestMatch.confidence) {
            bestMatch = { confidence: 100, matchedText: variant };
          }
        } 
        // Fuzzy match for similar words
        else {
          const similarity = calculateSimilarity(word, normalizedVariant);
          
          // Accept matches with >70% similarity
          if (similarity >= 70 && similarity > bestMatch.confidence) {
            bestMatch = { confidence: similarity, matchedText: variant };
          }
        }
      }

      // Also check if variant is contained in any word (for compound words)
      for (const word of words) {
        if (word.length > 5 && word.includes(normalizedVariant)) {
          const similarity = 85; // Partial containment gets 85% confidence
          if (similarity > bestMatch.confidence) {
            bestMatch = { confidence: similarity, matchedText: variant };
          }
        }
      }
    }

    // Add to results if confidence is high enough and not already found
    if (bestMatch.confidence >= 70 && !foundIds.has(ingredient.id)) {
      results.push({
        ingredient,
        confidence: bestMatch.confidence,
        matchedText: bestMatch.matchedText
      });
      foundIds.add(ingredient.id);
    }
  }

  // Sort by confidence (highest first)
  return results.sort((a, b) => b.confidence - a.confidence);
};

// Get all ingredients (for browsing)
export const getAllIngredients = (): Ingredient[] => {
  return ingredientsData as Ingredient[];
};

// Get ingredient by ID
export const getIngredientById = (id: string): Ingredient | undefined => {
  const ingredients = ingredientsData as Ingredient[];
  return ingredients.find(ing => ing.id === id);
};