import { router } from 'expo-router';
import { Search, SearchX, X } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { Coins } from '@/components/Coins';
import { DemoBadge } from '@/components/DemoBadge';
import { DrawCard, DrawRow } from '@/components/DrawCard';
import { Logo } from '@/components/Logo';
import { DrawCardSkeleton, Skeleton } from '@/components/Skeleton';
import { EmptyState } from '@/components/StateViews';
import { Tap } from '@/components/Tap';
import { Txt } from '@/components/Txt';
import { categories, categoryLabel } from '@/data/categories';
import { haptics } from '@/lib/haptics';
import { useDraws, useUser, useWallet } from '@/services';
import type { Category, Draw } from '@/sim/types';
import { colors, fonts, radius, space } from '@/theme';

type Filter = 'foryou' | 'all' | Category;

function greeting(now: number, name: string) {
  const h = new Date(now).getHours();
  const part =
    h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  return name ? `${part}, ${name}` : part;
}

function matches(d: Draw, q: string, creatorName: string) {
  if (!q) return true;
  const hay =
    `${d.item.title} ${d.item.detail} ${categoryLabel(d.item.category)} ${creatorName}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((w) => hay.includes(w));
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { draws, creators, now } = useDraws();
  const user = useUser();
  const { balance } = useWallet();
  const [filter, setFilter] = useState<Filter>(user.interests.length ? 'foryou' : 'all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 550);
    return () => clearTimeout(t);
  }, []);

  const { live, soon, finished } = useMemo(() => {
    const list = Object.values(draws).filter((d) => {
      const c = creators[d.creatorId];
      if (!matches(d, query.trim(), c?.name ?? '')) return false;
      if (filter === 'all') return true;
      if (filter === 'foryou')
        return (
          user.interests.length === 0 ||
          user.interests.includes(d.item.category) ||
          d.creatorId === 'me'
        );
      return d.item.category === filter;
    });
    const rank = (d: Draw) =>
      (d.creatorId === 'me' ? 2 : 0) +
      (user.interests.includes(d.item.category) ? 1 : 0) +
      d.ticketsSold / d.totalTickets;
    return {
      live: list
        .filter((d) => d.status === 'live' || d.status === 'closing' || d.status === 'drawing')
        .sort((a, b) => rank(b) - rank(a)),
      soon: list.filter((d) => d.status === 'scheduled').sort((a, b) => a.startsAt - b.startsAt),
      finished: list
        .filter((d) => d.status === 'complete')
        .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
        .slice(0, 4),
    };
  }, [draws, creators, filter, query, user.interests]);

  const chips: { id: Filter; label: string }[] = [
    ...(user.interests.length ? [{ id: 'foryou' as const, label: 'For you' }] : []),
    { id: 'all', label: 'All' },
    ...categories.map((c) => ({ id: c.id, label: c.label })),
  ];

  const nothing = live.length + soon.length + finished.length === 0;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Tap
          accessibilityLabel="Kismo"
          accessibilityHint="Hold to open the admin panel"
          onLongPress={() => {
            haptics.heavy();
            router.push('/admin');
          }}
          delayLongPress={700}
          scaleTo={0.97}
          style={styles.logoTap}
          testID="home-logo"
        >
          <Logo version="wordmark-white" height={24} />
          <DemoBadge />
        </Tap>
        <Tap
          accessibilityLabel={`Wallet balance. Open wallet`}
          onPress={() => router.navigate('/wallet')}
          style={styles.balance}
          haptic="tap"
        >
          <Coins cents={balance} variant="bodyStrong" />
        </Tap>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Txt variant="title" style={styles.greeting} numberOfLines={2}>
          {greeting(now, user.name.trim())}
        </Txt>

        <View style={styles.search}>
          <Search size={18} color={colors.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search watches, sneakers, creators"
            placeholderTextColor={colors.muted}
            style={styles.searchInput}
            accessibilityLabel="Search draws"
            returnKeyType="search"
            autoCorrect={false}
          />
          {query ? (
            <Tap
              accessibilityLabel="Clear search"
              onPress={() => setQuery('')}
              style={styles.clear}
            >
              <X size={16} color={colors.text} />
            </Tap>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          style={styles.chipScroll}
        >
          {chips.map((c) => (
            <Chip
              key={c.id}
              label={c.label}
              selected={filter === c.id}
              onPress={() => setFilter(c.id)}
            />
          ))}
        </ScrollView>

        {loading ? (
          <View style={{ gap: space(2) }}>
            <Skeleton width={120} height={22} />
            <DrawCardSkeleton />
            <DrawCardSkeleton />
          </View>
        ) : nothing ? (
          <EmptyState
            icon={SearchX}
            title={query ? `Nothing for “${query.trim()}”` : 'Quiet here right now'}
            body={
              query
                ? 'Try a shorter word, or look in every category.'
                : 'New draws start every few minutes.'
            }
            action="Show everything"
            onAction={() => {
              setQuery('');
              setFilter('all');
            }}
          />
        ) : (
          <>
            {live.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.sectionHead}>
                  <Txt variant="heading">Live now</Txt>
                  <Txt variant="caption" color={colors.muted}>
                    {live.length} draw{live.length === 1 ? '' : 's'}
                  </Txt>
                </View>
                {live.map((d, i) => (
                  <Animated.View
                    key={d.id}
                    entering={FadeInDown.delay(Math.min(i, 5) * 40).duration(260)}
                  >
                    <DrawCard draw={d} creator={creators[d.creatorId]} />
                  </Animated.View>
                ))}
              </View>
            ) : null}

            {soon.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.sectionHead}>
                  <Txt variant="heading">Starting soon</Txt>
                </View>
                {soon.map((d) => (
                  <DrawRow key={d.id} draw={d} creator={creators[d.creatorId]} />
                ))}
              </View>
            ) : null}

            {finished.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.sectionHead}>
                  <Txt variant="heading">Just won</Txt>
                </View>
                {finished.map((d) => (
                  <DrawRow
                    key={d.id}
                    draw={d}
                    creator={creators[d.creatorId]}
                    right={
                      <View style={{ alignItems: 'flex-end' }}>
                        <Txt variant="caption" color={colors.muted}>
                          Ticket
                        </Txt>
                        <Txt variant="number">#{d.winningTicket}</Txt>
                      </View>
                    }
                  />
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space(2),
    height: 56,
  },
  logoTap: { flexDirection: 'row', alignItems: 'center', gap: space(1), paddingVertical: space(1) },
  balance: {
    height: 40,
    paddingHorizontal: space(1.5),
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  content: { paddingHorizontal: space(2), paddingBottom: space(6), gap: space(2) },
  greeting: { marginTop: space(1) },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1),
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: space(1.5),
    height: 48,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 15,
    height: 48,
  },
  clear: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: colors.surfaceHigh,
  },
  chipScroll: { marginHorizontal: -space(2) },
  chips: { gap: space(1), paddingHorizontal: space(2) },
  section: { gap: space(1.5) },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: space(1),
  },
});
