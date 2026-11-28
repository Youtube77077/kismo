import type { Tabs } from 'expo-router';
import {
  Activity,
  House,
  LayoutGrid,
  Radio,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';
import type { ComponentProps } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { services, useDraws } from '@/services';
import { fixed, makeStyles, space, ThemeScope, useTheme } from '@/theme';

import { Tap } from './Tap';
import { Txt } from './Txt';

type BarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const meta: Record<string, { label: string; icon: LucideIcon }> = {
  home: { label: 'Home', icon: House },
  categories: { label: 'Categories', icon: LayoutGrid },
  lives: { label: 'Lives', icon: Radio },
  activity: { label: 'My activity', icon: Activity },
  profile: { label: 'Profile', icon: UserRound },
};

export function hottestLiveShow() {
  const { shows } = services.draws.getSnapshot();
  return Object.values(shows)
    .filter((s) => s.status === 'live')
    .sort((a, b) => b.viewers - a.viewers)[0];
}

function Bar({ state, navigateToTab }: BarProps) {
  const insets = useSafeAreaInsets();
  const { c } = useTheme();
  const s = useStyles();
  const { shows } = useDraws();
  const liveCount = Object.values(shows).filter((x) => x.status === 'live').length;
  return (
    <View style={[s.wrap, { paddingBottom: Math.max(insets.bottom, space(1)) }]}>
      {state.routes
        .filter((r) => meta[r.name])
        .map((route) => {
          const index = state.routes.findIndex((r) => r.key === route.key);
          const focused = state.index === index;
          const m = meta[route.name]!;
          const Icon = m.icon;
          const isLives = route.name === 'lives';
          return (
            <Tap
              key={route.key}
              accessibilityLabel={isLives ? `${m.label}, ${liveCount} live now` : m.label}
              accessibilityState={{ selected: focused }}
              accessibilityRole="tab"
              scaleTo={0.92}
              onPress={() => {
                if (!focused) navigateToTab(route.key);
              }}
              style={s.tab}
              testID={`tab-${route.name}`}
            >
              <View>
                <Icon
                  size={24}
                  color={focused ? c.text : c.muted}
                  strokeWidth={focused ? 2.4 : 1.9}
                />
                {isLives && liveCount > 0 ? <View style={s.dot} /> : null}
              </View>
              <Txt
                variant="label"
                color={focused ? c.text : c.muted}
                style={s.label}
                numberOfLines={1}
              >
                {m.label}
              </Txt>
            </Tap>
          );
        })}
    </View>
  );
}

export function TabBar(props: BarProps) {
  const current = props.state.routes[props.state.index]?.name;
  if (current === 'lives') {
    return (
      <ThemeScope scheme="dark">
        <Bar {...props} />
      </ThemeScope>
    );
  }
  return <Bar {...props} />;
}

const useStyles = makeStyles((c) => ({
  wrap: {
    flexDirection: 'row',
    backgroundColor: c.bg,
    borderTopWidth: 1,
    borderTopColor: c.border,
    paddingTop: 6,
    paddingHorizontal: space(0.5),
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, height: 52 },
  label: { letterSpacing: 0.1, fontSize: 10 },
  dot: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: fixed.pink,
    borderWidth: 1.5,
    borderColor: c.bg,
  },
}));
