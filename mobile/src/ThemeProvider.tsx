import { createContext, use, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { StyleSheet, useColorScheme, type TextStyle } from 'react-native';

import { getItem, setItem } from '@/offline/storage';

import { palettes, type Colors } from './theme';

export type ThemeChoice = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'theme';

type Theme = {
  colors: Colors;
  isDark: boolean;
  choice: ThemeChoice;
  setChoice: (choice: ThemeChoice) => void;
};

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: PropsWithChildren) {
  const system = useColorScheme();
  const [choice, setChoice] = useState<ThemeChoice | null>(null);

  useEffect(() => {
    getItem(STORAGE_KEY)
      .then((saved) => setChoice((saved as ThemeChoice | null) ?? 'system'))
      .catch(() => setChoice('system'));
  }, []);

  const value = useMemo(() => {
    const current = choice ?? 'system';
    const isDark = current === 'system' ? system === 'dark' : current === 'dark';
    return {
      colors: palettes[isDark ? 'dark' : 'light'],
      isDark,
      choice: current,
      setChoice: (next: ThemeChoice) => {
        setChoice(next);
        void setItem(STORAGE_KEY, next);
      },
    };
  }, [choice, system]);

  // Wait for the saved choice, so the app does not flash the wrong theme.
  if (choice === null) return null;
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme() {
  const theme = use(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside ThemeProvider');
  return theme;
}

/** Create a hook that builds styles from the current colours. Each palette is built once. */
export function makeStyles<T extends Record<string, TextStyle>>(build: (colors: Colors) => T) {
  const cache = new Map<Colors, T>();
  return function useStyles(): T {
    const { colors } = useTheme();
    const cached = cache.get(colors);
    if (cached) return cached;
    const styles = StyleSheet.create(build(colors)) as T;
    cache.set(colors, styles);
    return styles;
  };
}
