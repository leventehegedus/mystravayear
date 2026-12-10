import { useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, type Settings } from './types';

const KEY = 'fp_settings';

/** Display settings (no personal data) persisted in localStorage. */
export function useSettings(): [Settings, (s: Settings) => void] {
  const [s, setS] = useState<Settings>(() => {
    try {
      return { ...DEFAULT_SETTINGS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>) };
    } catch {
      return DEFAULT_SETTINGS;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      /* private mode */
    }
  }, [s]);
  return [s, setS];
}
