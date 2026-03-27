import AsyncStorage from '@react-native-async-storage/async-storage';
import { ScanHistory } from '../types';

const STORAGE_KEYS = {
  SCAN_HISTORY: '@cosmetic_scan_history',
  SETTINGS: '@cosmetic_settings',
};

// Save scan to history
export const saveScanHistory = async (history: ScanHistory): Promise<void> => {
  try {
    const existing = await getScanHistory();
    const updated = [history, ...existing].slice(0, 50); // Keep last 50 scans
    await AsyncStorage.setItem(STORAGE_KEYS.SCAN_HISTORY, JSON.stringify(updated));
  } catch (error) {
    console.error('Error saving scan history:', error);
  }
};

// Get all scan history
export const getScanHistory = async (): Promise<ScanHistory[]> => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.SCAN_HISTORY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error getting scan history:', error);
    return [];
  }
};

// Clear all history
export const clearScanHistory = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.SCAN_HISTORY);
  } catch (error) {
    console.error('Error clearing scan history:', error);
  }
};

// Delete specific scan
export const deleteScan = async (scanId: string): Promise<void> => {
  try {
    const existing = await getScanHistory();
    const updated = existing.filter(scan => scan.id !== scanId);
    await AsyncStorage.setItem(STORAGE_KEYS.SCAN_HISTORY, JSON.stringify(updated));
  } catch (error) {
    console.error('Error deleting scan:', error);
  }
};