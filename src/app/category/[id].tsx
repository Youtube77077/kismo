import { useLocalSearchParams } from 'expo-router';
import { PackageSearch } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ListingTile, ShowTile } from '@/components/Cards';
import { Chip } from '@/components/Chip';
import { Screen, TopBar } from '@/components/Screen';
import { EmptyState } from '@/components/StateViews';
import { Txt } from '@/components/Txt';
import { categories, type CategoryId } from '@/data/categories';
import { useDraws } from '@/services';
import { currentDrawOf, nextItemOf } from '@/sim/engine';
import { space } from '@/theme';

export default function CategoryPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { draws, shows, creators } = useDraws();
  const cat = categories.find((x) => x.id === id) ?? categories[0]!;
  const [sub, setSub] = useState<string | 'all'>('all');
  const tileW = (Math.min(width, 640) - space(4) - space(1.5)) / 2;

  const { live, listings } = useMemo(() => {
    const ok = (category: CategoryId, s: string) =>
      category === cat.id && (sub === 'all' || s === sub);
    return {
      live: Object.values(shows)
        .filter((sh) => {
          if (sh.status !== 'live') return false;
          const cur = currentDrawOf(sh, draws);
          return (
            sh.drawIds.some((d) => draws[d] && ok(draws[d]!.item.category, draws[d]!.item.sub)) ||
            (cur ? ok(cur.item.category, cur.item.sub) : false)
          );
        })
        .sort((a, b) => b.viewers - a.viewers),
      listings: Object.values(draws)
        .filter(
          (d) =>
            d.showId == null &&
            (d.status === 'live' || d.status === 'closing' || d.status === 'drawing') &&
            ok(d.item.category, d.item.sub),
        )
        .sort((a, b) => a.endsAt - b.endsAt),
    };
  }, [draws, shows, cat.id, sub]);

  return (
    <Screen>
      <TopBar title={cat.label} fallback="/categories" />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          gap: space(1),
          paddingHorizontal: space(2),
          paddingBottom: space(1.5),
        }}
        style={{ flexGrow: 0 }}
      >
        <Chip small label="All" selected={sub === 'all'} onPress={() => setSub('all')} />
        {cat.subs.map((x) => (
          <Chip
            key={x.id}
            small
            label={x.label}
            selected={sub === x.id}
            onPress={() => setSub(x.id)}
          />
        ))}
      </ScrollView>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: space(2),
          paddingTop: space(1),
          paddingBottom: insets.bottom + space(4),
          gap: space(2.5),
          maxWidth: 640,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        {live.length === 0 && listings.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title="Nothing here right now"
            body="New shows and listings start every few minutes."
            action="Show all of this category"
            onAction={() => setSub('all')}
          />
        ) : null}
        {live.length > 0 ? (
          <View style={{ gap: space(1.5) }}>
            <Txt variant="heading">Live shows</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(1.5) }}>
              {live.map((sh) => (
                <ShowTile
                  key={sh.id}
                  show={sh}
                  current={currentDrawOf(sh, draws)}
                  next={nextItemOf(sh, draws)}
                  creator={creators[sh.creatorId]}
                  width={tileW}
                />
              ))}
            </View>
          </View>
        ) : null}
        {listings.length > 0 ? (
          <View style={{ gap: space(1.5) }}>
            <Txt variant="heading">Listings</Txt>
            <View
              style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(1.5), rowGap: space(2) }}
            >
              {listings.map((d) => (
                <ListingTile key={d.id} draw={d} creator={creators[d.creatorId]} width={tileW} />
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
