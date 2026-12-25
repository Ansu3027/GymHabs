import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

import { Palette } from '@/constants/Theme';

export type ThemeMode = 'system' | 'dark' | 'light';

export const ACCENT_PRESETS = [
  { id: 'blue', name: 'Azul Eléctrico', hex: '#3B82F6' },
  { id: 'emerald', name: 'Esmeralda', hex: '#22C55E' },
  { id: 'violet', name: 'Violeta', hex: '#8B5CF6' },
  { id: 'orange', name: 'Naranja Fuego', hex: '#F97316' },
  { id: 'pink', name: 'Rosa Neón', hex: '#EC4899' },
  { id: 'cyan', name: 'Cian', hex: '#06B6D4' },
  { id: 'red', name: 'Rojo Fuerza', hex: '#EF4444' },
] as const;

const MODE_KEY = '@gymhabs_theme_mode';
const ACCENT_KEY = '@gymhabs_accent_color';

interface AppThemeContextValue {
  themeMode: ThemeMode;
  scheme: 'dark' | 'light';
  theme: typeof Palette.dark | typeof Palette.light;
  accent: string;
  setThemeMode: (mode: ThemeMode) => void;
  setAccentColor: (hex: string) => void;
}

const AppThemeContext = createContext<AppThemeContextValue | undefined>(undefined);

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useRNColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('dark');
  const [accent, setAccentState] = useState<string>(Palette.gym);

  useEffect(() => {
    Promise.all([AsyncStorage.getItem(MODE_KEY), AsyncStorage.getItem(ACCENT_KEY)])
      .then(([savedMode, savedAccent]) => {
        if (savedMode === 'system' || savedMode === 'dark' || savedMode === 'light') {
          setThemeModeState(savedMode);
        }
        if (savedAccent && savedAccent.startsWith('#')) {
          setAccentState(savedAccent);
        }
      })
      .catch(() => {});
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    AsyncStorage.setItem(MODE_KEY, mode).catch(() => {});
  }, []);

  const setAccentColor = useCallback((hex: string) => {
    setAccentState(hex);
    AsyncStorage.setItem(ACCENT_KEY, hex).catch(() => {});
  }, []);

  const scheme: 'dark' | 'light' =
    themeMode === 'system' ? (systemScheme === 'light' ? 'light' : 'dark') : themeMode;

  const value = useMemo<AppThemeContextValue>(
    () => ({
      themeMode,
      scheme,
      theme: Palette[scheme],
      accent,
      setThemeMode,
      setAccentColor,
    }),
    [themeMode, scheme, accent, setThemeMode, setAccentColor]
  );

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
}

const DEFAULT_THEME_VALUE: AppThemeContextValue = {
  themeMode: 'dark',
  scheme: 'dark',
  theme: Palette.dark,
  accent: Palette.gym,
  setThemeMode: () => {},
  setAccentColor: () => {},
};

export function useAppTheme(): AppThemeContextValue {
  const ctx = useContext(AppThemeContext);
  return ctx ?? DEFAULT_THEME_VALUE;
}
