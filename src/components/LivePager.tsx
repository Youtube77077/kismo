import { Radio } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, View, type LayoutChangeEvent } from 'react-native';

import { services, useDraws } from '@/services';
import type { Show } from '@/sim/types';
import { fixed, space, ThemeScope } from '@/theme';

import { Button } from './Button';
import { LiveRoom } from './LiveRoom';
import { Txt } from './Txt';

export function liveShowOrder(shows: Record<string, Show>, startId?: string): Show[] {
  const list = Object.values(shows)
    .filter((s) => s.status === 'live')
    .sort((a, b) => b.viewers - a.viewers);
  if (startId) {
    const start = shows[startId];
    if (start) return [start, ...list.filter((s) => s.id !== startId)];
  }
  return list;
}

export function LivePager({
  startId,
  topInset,
  bottomInset,
  onClose,
}: {
  startId?: string;
  topInset: number;
  bottomInset: number;
  onClose?: () => void;
}) {
  const { shows } = useDraws();
  const [height, setHeight] = useState(0);
  const [order, setOrder] = useState<string[]>(() =>
    liveShowOrder(shows, startId).map((s) => s.id),
  );
  const [active, setActive] = useState(0);
  const list = useRef<FlatList<string>>(null);

  const liveIds = useMemo(() => liveShowOrder(shows).map((s) => s.id), [shows]);
  const missing = liveIds.filter((id) => !order.includes(id));
  if (missing.length > 0) setOrder((o) => [...o, ...missing]);

  const data = useMemo(() => order.filter((id) => shows[id]), [order, shows]);
  const activeId = data[active];

  useEffect(() => {
    services.draws.watch(activeId ?? null);
    return () => services.draws.watch(null);
  }, [activeId]);

  const onViewable = useCallback(
    ({ viewableItems }: { viewableItems: { index: number | undefined }[]; changed: unknown[] }) => {
      const first = viewableItems[0];
      if (first?.index != null) setActive(first.index);
    },
    [],
  );

  const onLayout = (e: LayoutChangeEvent) => setHeight(e.nativeEvent.layout.height);

  const renderItem = useCallback(
    ({ item, index }: { item: string; index: number }) => {
      const show = shows[item];
      if (!show || !height) return <View style={{ height }} />;
      if (Math.abs(index - active) > 1)
        return <View style={{ height, backgroundColor: fixed.black }} />;
      return (
        <LiveRoom
          show={show}
          active={index === active}
          height={height}
          topInset={topInset}
          bottomInset={bottomInset}
          onClose={onClose}
        />
      );
    },
    [shows, height, active, topInset, bottomInset, onClose],
  );

  return (
    <ThemeScope scheme="dark">
      <View style={{ flex: 1, backgroundColor: fixed.black }} onLayout={onLayout}>
        {data.length === 0 ? (
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              gap: space(2),
              padding: space(3),
            }}
          >
            <Radio size={32} color={fixed.white} />
            <Txt variant="heading" color={fixed.white} align="center">
              No one is live right now
            </Txt>
            <Txt color="rgba(255,255,255,0.7)" align="center">
              New shows start every few minutes.
            </Txt>
            {onClose ? <Button label="Go back" variant="secondary" onPress={onClose} /> : null}
          </View>
        ) : height ? (
          <FlatList
            ref={list}
            data={data}
            keyExtractor={(id) => id}
            renderItem={renderItem}
            pagingEnabled
            showsVerticalScrollIndicator={false}
            onViewableItemsChanged={onViewable}
            viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
            getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
            windowSize={3}
            initialNumToRender={2}
            maxToRenderPerBatch={2}
            decelerationRate="fast"
            snapToInterval={height}
            snapToAlignment="start"
            testID="live-pager"
          />
        ) : null}
      </View>
    </ThemeScope>
  );
}
