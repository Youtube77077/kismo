import { CheckCircle2, Info, AlertCircle } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, space } from '@/theme';

import { Txt } from './Txt';

type Tone = 'success' | 'info' | 'error';
type ToastItem = { id: number; title: string; body?: string; tone: Tone };

let nextId = 1;
const listeners = new Set<(t: ToastItem) => void>();

export function toast(title: string, opts: { body?: string; tone?: Tone } = {}) {
  const item = { id: nextId++, title, body: opts.body, tone: opts.tone ?? 'success' };
  listeners.forEach((l) => l(item));
}

export function ToastHost() {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    const l = (t: ToastItem) => {
      setItems((prev) => [...prev.slice(-1), t]);
      setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== t.id)), 2800);
    };
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return (
    <View pointerEvents="none" style={[styles.host, { top: insets.top + space(1) }]}>
      {items.map((t) => {
        const Icon = t.tone === 'success' ? CheckCircle2 : t.tone === 'error' ? AlertCircle : Info;
        return (
          <Animated.View
            key={t.id}
            entering={FadeInUp.duration(220)}
            exiting={FadeOutUp.duration(160)}
            style={styles.toast}
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
          >
            <Icon
              size={20}
              color={t.tone === 'success' ? colors.lime : colors.text}
              strokeWidth={2.2}
            />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt variant="bodyStrong" numberOfLines={2}>
                {t.title}
              </Txt>
              {t.body ? (
                <Txt variant="caption" color={colors.muted} numberOfLines={2}>
                  {t.body}
                </Txt>
              ) : null}
            </View>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: space(2), right: space(2), gap: space(1), zIndex: 1000 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    backgroundColor: colors.surfaceHigh,
    borderRadius: radius.md,
    paddingVertical: space(1.5),
    paddingHorizontal: space(2),
    borderWidth: 1,
    borderColor: colors.borderStrong,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
});
