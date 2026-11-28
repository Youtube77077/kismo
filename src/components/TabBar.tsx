import { router, type Tabs } from 'expo-router';
import { Home, Menu, Plus, Ticket, Wallet, Zap, type LucideIcon } from 'lucide-react-native';
import { useState, type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptics } from '@/lib/haptics';
import { services, useUser } from '@/services';
import { colors, radius, space } from '@/theme';

import { Tap } from './Tap';
import { Txt } from './Txt';

type BarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const meta: Record<string, { label: string; icon: LucideIcon }> = {
  home: { label: 'Home', icon: Home },
  tickets: { label: 'Tickets', icon: Ticket },
  wallet: { label: 'Wallet', icon: Wallet },
  more: { label: 'More', icon: Menu },
};

export function hottestLiveDraw() {
  const { draws } = services.draws.getSnapshot();
  const live = Object.values(draws)
    .filter((d) => d.status === 'live' && d.creatorId !== 'me')
    .sort((a, b) => b.ticketsSold / b.totalTickets - a.ticketsSold / a.totalTickets);
  return live[0];
}

export function TabBar({ state, navigateToTab }: BarProps) {
  const insets = useSafeAreaInsets();
  const user = useUser();
  const [menu, setMenu] = useState(false);
  const sellerFirst = user.goal === 'sell';

  const startDraw = () => {
    setMenu(false);
    router.push('/create');
  };
  const joinHottest = () => {
    setMenu(false);
    const d = hottestLiveDraw();
    if (d) router.push(`/draw/${d.id}`);
  };
  const primary = sellerFirst ? startDraw : joinHottest;
  const CenterIcon = menu ? Plus : sellerFirst ? Plus : Zap;
  const rotate = useAnimatedStyle(() => ({
    transform: [{ rotate: withSpring(menu ? '45deg' : '0deg', { damping: 14 }) }],
  }));

  const tabs = state.routes.filter((r) => meta[r.name]);
  const left = tabs.slice(0, 2);
  const right = tabs.slice(2);

  const renderTab = (route: (typeof tabs)[number]) => {
    const index = state.routes.findIndex((r) => r.key === route.key);
    const focused = state.index === index;
    const m = meta[route.name]!;
    const Icon = m.icon;
    return (
      <Tap
        key={route.key}
        accessibilityLabel={m.label}
        accessibilityState={{ selected: focused }}
        accessibilityRole="tab"
        scaleTo={0.92}
        onPress={() => {
          setMenu(false);
          if (!focused) navigateToTab(route.key);
        }}
        style={styles.tab}
        testID={`tab-${route.name}`}
      >
        <Icon
          size={24}
          color={focused ? colors.text : colors.muted}
          strokeWidth={focused ? 2.4 : 1.9}
        />
        <Txt variant="label" color={focused ? colors.text : colors.muted} style={styles.tabLabel}>
          {m.label}
        </Txt>
      </Tap>
    );
  };

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, space(1)) }]}>
      {menu ? (
        <Animated.View
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(120)}
          style={styles.menu}
        >
          <Tap
            accessibilityLabel="Start a draw"
            onPress={startDraw}
            style={styles.menuRow}
            haptic="tap"
          >
            <Plus size={20} color={colors.text} />
            <Txt variant="bodyStrong">Start a draw</Txt>
          </Tap>
          <View style={styles.divider} />
          <Tap
            accessibilityLabel="Join the hottest draw"
            onPress={joinHottest}
            style={styles.menuRow}
            haptic="tap"
          >
            <Zap size={20} color={colors.text} />
            <Txt variant="bodyStrong">Join the hottest draw</Txt>
          </Tap>
        </Animated.View>
      ) : null}
      <View style={styles.bar}>
        {left.map(renderTab)}
        <View style={styles.centerSlot}>
          <Tap
            accessibilityLabel={sellerFirst ? 'Start a draw' : 'Join the hottest draw'}
            accessibilityHint="Hold for more options"
            onPress={menu ? () => setMenu(false) : primary}
            onLongPress={() => {
              haptics.medium();
              setMenu(true);
            }}
            delayLongPress={300}
            haptic="light"
            scaleTo={0.9}
            style={styles.center}
            testID="tab-center"
          >
            <Animated.View style={rotate}>
              <CenterIcon size={28} color={colors.onLime} strokeWidth={2.6} />
            </Animated.View>
          </Tap>
        </View>
        {right.map(renderTab)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderStrong,
  },
  bar: { flexDirection: 'row', alignItems: 'center', height: 60, paddingHorizontal: space(1) },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, height: 56 },
  tabLabel: { letterSpacing: 0.2, fontSize: 10 },
  centerSlot: { flex: 1, alignItems: 'center' },
  center: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    shadowColor: colors.lime,
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  menu: {
    position: 'absolute',
    bottom: '100%',
    alignSelf: 'center',
    marginBottom: space(1.5),
    backgroundColor: colors.surfaceHigh,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingVertical: space(0.5),
    minWidth: 240,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    paddingHorizontal: space(2),
    height: 52,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.borderStrong,
    marginHorizontal: space(2),
  },
});
