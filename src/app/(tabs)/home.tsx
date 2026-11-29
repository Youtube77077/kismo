import { router } from 'expo-router';
import { ChevronRight, Flame, MessageCircle, Search, SearchX, X } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ListingTile, ShowTile } from '@/components/Cards';
import { Chip } from '@/components/Chip';
import { Logo } from '@/components/Logo';
import { Money } from '@/components/Money';
import { TileSkeleton } from '@/components/Skeleton';
import { EmptyState } from '@/components/StateViews';
import { Tap } from '@/components/Tap';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { categories, categoryLabel, subLabel, type CategoryId } from '@/data/categories';
import { haptics } from '@/lib/haptics';
import { requestCount, unreadCount } from '@/lib/social';
import { services, useDraws, useUser, useWallet } from '@/services';
import { currentDrawOf, demandSize, nextItemOf } from '@/sim/engine';
import type { Draw, Show } from '@/sim/types';
import { fixed, fonts, makeStyles, radius, space, useTheme } from '@/theme';

type Filter = 'foryou' | 'all' | CategoryId;

function matches(text: string, q: string) {
  if (!q) return true;
  const hay = text.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((w) => hay.includes(w));
}

function Section({
  title,
  subtitle,
  onMore,
  children,
}: {
  title: string;
  subtitle?: string;
  onMore?: () => void;
  children: React.ReactNode;
}) {
  const s = useStyles();
  const { c } = useTheme();
  return (
    <View style={{ gap: space(1.5) }}>
      <View style={s.sectionHead}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="heading">{title}</Txt>
          {subtitle ? (
            <Txt variant="caption" tone="muted">
              {subtitle}
            </Txt>
          ) : null}
        </View>
        {onMore ? (
          <Tap accessibilityLabel={`See all ${title}`} onPress={onMore} style={s.more}>
            <Txt variant="caption" tone="muted" style={{ fontFamily: fonts.semibold }}>
              See all
            </Txt>
            <ChevronRight size={16} color={c.muted} />
          </Tap>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const s = useStyles();
  const { c } = useTheme();
  const { draws, shows, creators } = useDraws();
  const user = useUser();
  const { balance } = useWallet();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const inboxCount = unreadCount(user.threads) + requestCount(user.threads);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 450);
    return () => clearTimeout(t);
  }, []);

  const contentW = Math.min(width, 640) - space(4);
  const tileW = (contentW - space(1.5)) / 2;

  const inFilter = (cat: CategoryId) =>
    filter === 'all'
      ? true
      : filter === 'foryou'
        ? user.interests.length === 0 || user.interests.includes(cat)
        : cat === filter;

  const { liveShows, soonShows, ending, forYou } = useMemo(() => {
    const q = query.trim();
    const showMatches = (sh: Show) => {
      const cur = currentDrawOf(sh, draws);
      const cr = creators[sh.creatorId];
      const cats = sh.drawIds.map((id) => draws[id]?.item.category).filter(Boolean) as CategoryId[];
      const text = `${sh.title} ${cr?.name} ${cr?.handle} ${sh.drawIds.map((id) => draws[id]?.item.title).join(' ')} ${cats.map(categoryLabel).join(' ')}`;
      return matches(text, q) && (cats.some(inFilter) || (cur && inFilter(cur.item.category)));
    };
    const listingMatches = (d: Draw) => {
      const cr = creators[d.creatorId];
      return (
        matches(
          `${d.item.title} ${d.item.detail} ${categoryLabel(d.item.category)} ${subLabel(d.item.category, d.item.sub)} ${cr?.name} ${cr?.handle}`,
          q,
        ) && inFilter(d.item.category)
      );
    };
    const all = Object.values(shows);
    const listings = Object.values(draws).filter(
      (d) => d.showId == null && d.status === 'live' && listingMatches(d),
    );
    return {
      liveShows: all
        .filter((x) => x.status === 'live' && showMatches(x))
        .sort((a, b) => b.viewers - a.viewers),
      soonShows: all
        .filter((x) => x.status === 'scheduled' && showMatches(x))
        .sort((a, b) => a.startsAt - b.startsAt),
      ending: [...listings].sort((a, b) => a.endsAt - b.endsAt).slice(0, 8),
      forYou: [...listings].sort(
        (a, b) => b.ticketsSold / demandSize(b) - a.ticketsSold / demandSize(a),
      ),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draws, shows, creators, query, filter, user.interests]);

  const refresh = () => {
    setRefreshing(true);
    haptics.light();
    setTimeout(() => setRefreshing(false), 700);
  };

  const chips: { id: Filter; label: string }[] = [
    { id: 'all', label: 'All' },
    ...(user.interests.length ? [{ id: 'foryou' as const, label: 'For you' }] : []),
    ...categories.map((x) => ({ id: x.id, label: x.label })),
  ];
  const nothing = liveShows.length + soonShows.length + forYou.length === 0;

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Tap
          accessibilityLabel="Kismo"
          accessibilityHint="Hold to open the admin panel"
          onLongPress={() => {
            haptics.heavy();
            router.push('/admin');
          }}
          delayLongPress={700}
          scaleTo={0.97}
          style={s.logo}
          testID="home-logo"
        >
          <Logo version="wordmark" height={22} />
        </Tap>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(1) }}>
          {user.streak.days > 0 ? (
            <Tap
              accessibilityLabel={`${user.streak.days} day watch streak`}
              onPress={() =>
                toast(`${user.streak.days}-day streak`, {
                  body: 'Watch any live show once a day to keep it going. No buying needed.',
                })
              }
              style={s.streak}
              haptic="tap"
            >
              <Flame size={16} color={c.pinkText} fill={c.pinkText} />
              <Txt variant="bodyStrong">{user.streak.days}</Txt>
            </Tap>
          ) : null}
          <Tap
            accessibilityLabel={inboxCount ? `Messages, ${inboxCount} new` : 'Messages'}
            onPress={() => router.push('/messages')}
            style={s.inboxBtn}
            haptic="tap"
            testID="open-messages"
          >
            <MessageCircle size={22} color={c.text} />
            {inboxCount ? (
              <View style={s.inboxBadge}>
                <Txt variant="label" color={fixed.white} style={{ fontSize: 10, lineHeight: 12 }}>
                  {inboxCount > 9 ? '9+' : inboxCount}
                </Txt>
              </View>
            ) : null}
          </Tap>
          <Tap
            accessibilityLabel="Your balance. Open profile"
            onPress={() => router.navigate('/profile')}
            style={s.balance}
            haptic="tap"
          >
            <Money cents={balance} variant="bodyStrong" />
          </Tap>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={c.text}
            colors={[c.text]}
          />
        }
      >
        <View style={s.search}>
          <Search size={18} color={c.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search sneakers, vinyl, watches…"
            placeholderTextColor={c.muted}
            style={s.searchInput}
            accessibilityLabel="Search"
            returnKeyType="search"
            autoCorrect={false}
          />
          {query ? (
            <Tap accessibilityLabel="Clear search" onPress={() => setQuery('')} style={s.clear}>
              <X size={16} color={c.text} />
            </Tap>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.chips}
          style={s.chipScroll}
        >
          {chips.map((x) => (
            <Chip
              key={x.id}
              label={x.label}
              small
              selected={filter === x.id}
              onPress={() => setFilter(x.id)}
            />
          ))}
        </ScrollView>

        {!user.seenHomeTip ? (
          <View style={s.tip} testID="home-tip">
            <View style={{ flex: 1, gap: 4 }}>
              <Txt variant="bodyStrong">How Kismo works</Txt>
              <Txt variant="caption" tone="muted">
                Pick an item, buy a ticket for a few euros, and one ticket wins it. Every ticket has
                a fair, random chance.
              </Txt>
            </View>
            <Tap
              accessibilityLabel="Got it"
              onPress={() => services.user.update({ seenHomeTip: true })}
              style={s.tipBtn}
              testID="home-tip-close"
            >
              <Txt variant="caption" color={c.inverse} style={{ fontFamily: fonts.bold }}>
                Got it
              </Txt>
            </Tap>
          </View>
        ) : null}

        {loading ? (
          <View style={{ flexDirection: 'row', gap: space(1.5) }}>
            <TileSkeleton />
            <TileSkeleton />
          </View>
        ) : nothing ? (
          <EmptyState
            icon={SearchX}
            title={query ? `Nothing for “${query.trim()}”` : 'Quiet in this category'}
            body={
              query
                ? 'Try a shorter word, or look in every category.'
                : 'New shows and listings start every few minutes.'
            }
            action="Show everything"
            onAction={() => {
              setQuery('');
              setFilter('all');
            }}
          />
        ) : (
          <>
            {liveShows.length > 0 ? (
              <Section
                title="Live now"
                subtitle="Tap a show to watch and buy tickets"
                onMore={() => router.navigate('/lives')}
              >
                <View style={s.grid}>
                  {liveShows.slice(0, 6).map((sh, i) => (
                    <Animated.View key={sh.id} entering={FadeInDown.delay(i * 40).duration(240)}>
                      <ShowTile
                        show={sh}
                        current={currentDrawOf(sh, draws)}
                        next={nextItemOf(sh, draws)}
                        creator={creators[sh.creatorId]}
                        width={tileW}
                      />
                    </Animated.View>
                  ))}
                </View>
              </Section>
            ) : null}

            {soonShows.length > 0 ? (
              <Section title="Starting soon">
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={s.hRow}
                  style={s.chipScroll}
                >
                  {soonShows.map((sh) => (
                    <ShowTile
                      key={sh.id}
                      show={sh}
                      current={currentDrawOf(sh, draws)}
                      next={nextItemOf(sh, draws)}
                      creator={creators[sh.creatorId]}
                      width={150}
                    />
                  ))}
                </ScrollView>
              </Section>
            ) : null}

            {forYou.length > 0 ? (
              <Section
                title="More to win"
                subtitle="Buy a ticket anytime. The winner is picked when time runs out."
              >
                <View style={s.grid}>
                  {ending.map((d) => (
                    <ListingTile
                      key={d.id}
                      draw={d}
                      creator={creators[d.creatorId]}
                      width={tileW}
                    />
                  ))}
                </View>
              </Section>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space(2),
    height: 52,
  },
  logo: { flexDirection: 'row', alignItems: 'center', gap: space(1), paddingVertical: space(1) },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 38,
    paddingHorizontal: space(1.25),
    borderRadius: radius.pill,
    backgroundColor: c.surface,
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(2),
  },
  tipBtn: {
    height: 36,
    paddingHorizontal: space(1.75),
    borderRadius: radius.pill,
    backgroundColor: c.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inboxBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  inboxBadge: {
    position: 'absolute',
    top: 2,
    right: 0,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: fixed.pink,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: c.bg,
  },
  balance: {
    height: 38,
    paddingHorizontal: space(1.5),
    borderRadius: radius.pill,
    backgroundColor: c.surface,
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: space(2),
    paddingBottom: space(6),
    gap: space(2.5),
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1),
    backgroundColor: c.surface,
    borderRadius: radius.pill,
    paddingHorizontal: space(2),
    height: 46,
    marginTop: space(0.5),
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: c.text,
    fontFamily: fonts.medium,
    fontSize: 15,
    height: 46,
  },
  clear: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: c.surfaceHigh,
  },
  chipScroll: { marginHorizontal: -space(2), marginTop: -space(1) },
  chips: { gap: space(1), paddingHorizontal: space(2) },
  hRow: { gap: space(1.5), paddingHorizontal: space(2) },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space(1.5), rowGap: space(2) },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  more: { flexDirection: 'row', alignItems: 'center', gap: 2, height: 32 },
}));
