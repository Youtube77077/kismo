import { router } from 'expo-router';
import { Search, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ItemImage } from '@/components/ItemImage';
import { Tap } from '@/components/Tap';
import { Txt } from '@/components/Txt';
import { categories, type CategoryId } from '@/data/categories';
import { formatCount } from '@/lib/money';
import { useDraws, useUser } from '@/services';
import { currentDrawOf } from '@/sim/engine';
import type { ImageRef } from '@/sim/types';
import { fixed, fonts, makeStyles, radius, space, useTheme } from '@/theme';

export default function CategoriesScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const s = useStyles();
  const { c } = useTheme();
  const { draws, shows } = useDraws();
  const user = useUser();
  const [query, setQuery] = useState('');
  const tileW = (Math.min(width, 640) - space(4) - space(1.5)) / 2;

  const stats = useMemo(() => {
    const out = new Map<
      CategoryId,
      { live: number; viewers: number; listings: number; photo?: ImageRef }
    >();
    for (const cat of categories) out.set(cat.id, { live: 0, viewers: 0, listings: 0 });
    for (const sh of Object.values(shows)) {
      if (sh.status !== 'live') continue;
      const cur = currentDrawOf(sh, draws);
      if (!cur) continue;
      const st = out.get(cur.item.category)!;
      st.live += 1;
      st.viewers += sh.viewers;
      st.photo ??= cur.item.images[0];
    }
    for (const d of Object.values(draws))
      if (d.showId == null && d.status === 'live') {
        const st = out.get(d.item.category)!;
        st.listings += 1;
        st.photo ??= d.item.images[0];
      }
    return out;
  }, [draws, shows]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = categories.filter(
      (x) =>
        !q ||
        x.label.toLowerCase().includes(q) ||
        x.subs.some((sub) => sub.label.toLowerCase().includes(q)),
    );
    const score = (id: CategoryId) => {
      const st = stats.get(id)!;
      return st.live * 1000 + st.listings * 100 + (user.interests.includes(id) ? 10 : 0);
    };
    return [...filtered].sort((a, b) => score(b.id as CategoryId) - score(a.id as CategoryId));
  }, [query, stats, user.interests]);

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Txt variant="title">Categories</Txt>
      </View>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <View style={s.search}>
          <Search size={18} color={c.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Find a category"
            placeholderTextColor={c.muted}
            style={s.searchInput}
            accessibilityLabel="Find a category"
          />
          {query ? (
            <Tap accessibilityLabel="Clear" onPress={() => setQuery('')} style={s.clear}>
              <X size={16} color={c.text} />
            </Tap>
          ) : null}
        </View>
        <View style={s.grid}>
          {list.map((cat, i) => {
            const st = stats.get(cat.id)!;
            const Icon = cat.icon;
            return (
              <Animated.View
                key={cat.id}
                entering={FadeInDown.delay(Math.min(i, 8) * 30).duration(220)}
              >
                <Tap
                  accessibilityLabel={`${cat.label}. ${st.live} live, ${st.listings} listings`}
                  onPress={() => router.push(`/category/${cat.id}`)}
                  scaleTo={0.97}
                  style={[s.tile, { width: tileW }]}
                  testID={`category-${cat.id}`}
                >
                  <ItemImage
                    image={st.photo ?? { kind: 'art', art: cat.art }}
                    style={[s.tileImage, { height: tileW * 0.72 }]}
                  />
                  {st.live > 0 ? (
                    <View style={s.liveTag}>
                      <View style={s.liveDot} />
                      <Txt variant="label" color={fixed.black}>
                        {st.live} LIVE
                      </Txt>
                    </View>
                  ) : null}
                  <View style={s.tileBody}>
                    <View style={s.tileTitle}>
                      <Icon size={16} color={c.text} />
                      <Txt variant="subheading" numberOfLines={1} style={{ flexShrink: 1 }}>
                        {cat.label}
                      </Txt>
                    </View>
                    <Txt variant="caption" tone="muted" numberOfLines={1}>
                      {st.live
                        ? `${st.live} live now · ${formatCount(st.viewers)} watching`
                        : st.listings
                          ? `${st.listings} to win`
                          : 'Nothing right now'}
                    </Txt>
                  </View>
                </Tap>
              </Animated.View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.bg },
  header: { paddingHorizontal: space(2), height: 52, justifyContent: 'center' },
  content: {
    paddingHorizontal: space(2),
    paddingBottom: space(6),
    gap: space(1.5),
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
  sorts: { flexDirection: 'row', gap: space(1) },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space(1.5) },
  tile: { backgroundColor: c.surface, borderRadius: radius.lg, overflow: 'hidden' },
  tileImage: { width: '100%' },
  tileBody: { padding: space(1.5), gap: 2 },
  tileTitle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveTag: {
    position: 'absolute',
    top: space(1),
    left: space(1),
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: fixed.pink,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: fixed.black },
}));
