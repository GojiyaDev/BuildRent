import { DEFAULT_SETTINGS } from '../data/constants';
import type { CompanySettings } from '../types';
import { KEYS, readLocal, writeLocal } from './storageService';

export function getSettings(): CompanySettings {
  const stored = readLocal<Partial<CompanySettings> | null>(KEYS.settings, null);
  return { ...DEFAULT_SETTINGS, ...(stored ?? {}) };
}

export function saveSettings(settings: CompanySettings): void {
  writeLocal(KEYS.settings, settings);
}
