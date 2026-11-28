import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';

import { palettes, type Palette } from './palette';

export type Scheme = 'dark' | 'light';
export type Appearance = Scheme | 'system';

type ThemeValue = { scheme: Scheme; c: Palette };

const ThemeContext = createContext<ThemeValue>({ scheme: 'dark', c: palettes.dark });

export function ThemeProvider({
  appearance,
  children,
}: {
  appearance: Appearance;
  children: ReactNode;
}) {
  const system = useColorScheme();
  const scheme: Scheme =
    appearance === 'system' ? (system === 'light' ? 'light' : 'dark') : appearance;
  const value = useMemo(() => ({ scheme, c: palettes[scheme] }), [scheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function ThemeScope({ scheme, children }: { scheme: Scheme; children: ReactNode }) {
  const value = useMemo(() => ({ scheme, c: palettes[scheme] }), [scheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  return useContext(ThemeContext);
}

type StyleMap = Parameters<typeof StyleSheet.create>[0];

export function makeStyles<T extends StyleMap>(
  build: (c: Palette) => T & StyleMap,
): () => Readonly<T> {
  const cache: Partial<Record<Scheme, Readonly<T>>> = {};
  return function useStyles() {
    const { scheme, c } = useContext(ThemeContext);
    let styles = cache[scheme];
    if (!styles) {
      styles = StyleSheet.create(build(c));
      cache[scheme] = styles;
    }
    return styles;
  };
}
