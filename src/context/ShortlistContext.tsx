import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { KEYS, readList, writeList } from '../services/storageService';

export const MAX_COMPARE = 3;

interface ShortlistValue {
  favorites: string[];
  compare: string[];
  isFavorite: (id: string) => boolean;
  isCompared: (id: string) => boolean;
  toggleFavorite: (id: string) => boolean;
  toggleCompare: (id: string) => 'added' | 'removed' | 'full';
  removeCompare: (id: string) => void;
  clearCompare: () => void;
}

const ShortlistContext = createContext<ShortlistValue | null>(null);

function loadIds(key: (typeof KEYS)['favorites'] | (typeof KEYS)['compare']): string[] {
  const list = readList<string>(key);
  return Array.isArray(list) ? list.filter((item) => typeof item === 'string') : [];
}

export function ShortlistProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<string[]>(() => loadIds(KEYS.favorites));
  const [compare, setCompare] = useState<string[]>(() => loadIds(KEYS.compare));

  const toggleFavorite = useCallback((id: string): boolean => {
    let added = false;
    setFavorites((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      added = !current.includes(id);
      writeList(KEYS.favorites, next);
      return next;
    });
    return added;
  }, []);

  const toggleCompare = useCallback((id: string): 'added' | 'removed' | 'full' => {
    if (compare.includes(id)) {
      const next = compare.filter((item) => item !== id);
      setCompare(next);
      writeList(KEYS.compare, next);
      return 'removed';
    }
    if (compare.length >= MAX_COMPARE) return 'full';
    const next = [...compare, id];
    setCompare(next);
    writeList(KEYS.compare, next);
    return 'added';
  }, [compare]);

  const removeCompare = useCallback((id: string) => {
    setCompare((current) => {
      const next = current.filter((item) => item !== id);
      writeList(KEYS.compare, next);
      return next;
    });
  }, []);

  const clearCompare = useCallback(() => {
    setCompare([]);
    writeList(KEYS.compare, []);
  }, []);

  const value = useMemo<ShortlistValue>(
    () => ({
      favorites,
      compare,
      isFavorite: (id) => favorites.includes(id),
      isCompared: (id) => compare.includes(id),
      toggleFavorite,
      toggleCompare,
      removeCompare,
      clearCompare,
    }),
    [favorites, compare, toggleFavorite, toggleCompare, removeCompare, clearCompare],
  );

  return <ShortlistContext.Provider value={value}>{children}</ShortlistContext.Provider>;
}

export function useShortlist(): ShortlistValue {
  const context = useContext(ShortlistContext);
  if (!context) throw new Error('useShortlist must be used inside ShortlistProvider');
  return context;
}
