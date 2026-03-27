export interface Ingredient {
  id: string;
  name: string;
  productTypes: string[];
  adverseEffects: string;
  riskLevel: string | number;
  searchVariants: string[];
  saferAlternatives?: string[];
}

export interface ScanResult {
  ingredient: Ingredient & { riskLevel: 'high' | 'medium' | 'low' };
  confidence: number;
  matchedText: string;
  detectedText: string; // ✅ NEW: The actual OCR text that was found
}

export interface ScanHistory {
  id: string;
  timestamp: number;
  scannedText: string;
  results: ScanResult[];
  imageUri?: string;
}

export type RootStackParamList = {
  Welcome: undefined;
  Camera: undefined;
  Results: { results: ScanResult[]; scannedText: string };
  Detail: { ingredient: Ingredient };
  History: undefined;
};