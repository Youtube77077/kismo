import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { BadgeCheck } from 'lucide-react-native';
import { memo } from 'react';
import { View } from 'react-native';

import { allInPrice } from '@/lib/fees';
import type { Creator, Draw, Show } from '@/sim/types';
import { fixed, fonts, makeStyles, radius, space, useTheme } from '@/theme';

import { Avatar } from './Avatar';
import { Countdown } from './Countdown';
import { ItemImage } from './ItemImage';
import { LiveBadge } from './LiveBadge';
import { Money } from './Money';
import { ProgressBar } from './ProgressBar';
import { Tap } from './Tap';
import { Txt } from './Txt';

export function CreatorLine({
  creator,
  size = 20,
  onMedia,
}: {
  creator: Creator | undefined;
  size?: number;
  onMedia?: boolean;
}) {
  const { c } = useTheme();
  if (!creator) return null;
  const color = onMedia ? fixed.white : c.muted;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 }}>
      <Avatar name={creator.name} size={size} />
      <Txt variant="caption" color={color} numberOfLines={1} style={{ flexShrink: 1 }}>
        {creator.handle}
      </Txt>
      {creator.verified ? (
        <BadgeCheck
          size={13}
          color={onMedia ? fixed.white : c.text}
          strokeWidth={2.2}
          accessibilityLabel="Verified"
        />
      ) : null}
    </View>
  );
}

export const ShowTile = memo(function ShowTile({
  next,
  show,
  current,
  creator,
  width,
}: {
  show: Show;
  current: Draw | undefined;
  next?: Draw;
  creator: Creator | undefined;
  width: number;
}) {
  const s = useStyles();
  const live = show.status === 'live';
  return (
    <Tap
      accessibilityLabel={`${creator?.name ?? 'Host'} live: ${show.title}. Open`}
      onPress={() => router.push(`/live/${show.id}`)}
      scaleTo={0.97}
      style={[s.showTile, { width, height: width * 1.42 }]}
      testID="show-tile"
    >
      <ItemImage
        image={current?.item.images[0]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />
      <LinearGradient
        colors={['rgba(11,11,11,0)', 'rgba(11,11,11,0.85)']}
        style={s.showGrad}
        pointerEvents="none"
      />
      <View style={s.showTop}>
        {live ? (
          <LiveBadge size="sm" viewers={show.viewers} />
        ) : (
          <View style={s.soonPill}>
            <Countdown to={show.startsAt} variant="label" color={fixed.white} prefix="IN" />
          </View>
        )}
      </View>
      <View style={s.showBottom}>
        <CreatorLine creator={creator} size={18} onMedia />
        <Txt variant="subheading" color={fixed.white} numberOfLines={2}>
          {show.title}
        </Txt>
        {current ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            {live ? <View style={s.sellDot} /> : null}
            <Money cents={allInPrice(current.ticketPrice)} variant="caption" color={fixed.lime} />
            <Txt
              variant="caption"
              color="rgba(255,255,255,0.85)"
              numberOfLines={1}
              style={{ flexShrink: 1 }}
            >
              {current.item.title}
            </Txt>
          </View>
        ) : null}
        {next && live ? (
          <Txt
            variant="label"
            color="rgba(255,255,255,0.6)"
            numberOfLines={1}
            style={{ letterSpacing: 0.3 }}
          >
            NEXT · {next.item.title}
          </Txt>
        ) : null}
      </View>
    </Tap>
  );
});

export const ListingTile = memo(function ListingTile({
  draw,
  creator,
  width,
}: {
  draw: Draw;
  creator: Creator | undefined;
  width: number;
}) {
  const s = useStyles();
  const left = draw.totalTickets - draw.ticketsSold;
  const finished = draw.status === 'complete' || draw.status === 'refunded';
  return (
    <Tap
      accessibilityLabel={`${draw.item.title}, ${draw.ticketsSold}${draw.openEnded ? '' : ` of ${draw.totalTickets}`} sold. Open`}
      onPress={() => router.push(`/draw/${draw.id}`)}
      scaleTo={0.97}
      style={{ width, gap: 6 }}
      testID="listing-tile"
    >
      <ItemImage image={draw.item.images[0]} style={[s.listImage, { width, height: width }]} />
      <Txt variant="bodyStrong" numberOfLines={2} style={{ minHeight: 42 }}>
        {draw.item.title}
      </Txt>
      <CreatorLine creator={creator} size={16} />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 4,
        }}
      >
        <Money cents={allInPrice(draw.ticketPrice)} variant="subheading" />
        <Txt variant="caption" tone="muted" numberOfLines={1} style={{ flexShrink: 1 }}>
          {draw.openEnded ? `${draw.ticketsSold} sold` : `${draw.ticketsSold}/${draw.totalTickets}`}
        </Txt>
      </View>
      {draw.openEnded ? null : (
        <ProgressBar value={draw.ticketsSold / draw.totalTickets} height={6} />
      )}
      {finished ? (
        <Txt variant="caption" tone="muted">
          {draw.status === 'refunded' ? 'Refunded' : `Ticket #${draw.winningTicket} won`}
        </Txt>
      ) : draw.status === 'live' &&
        !draw.openEnded &&
        left <= Math.max(3, draw.totalTickets * 0.12) ? (
        <Txt variant="caption" tone="pink">
          Only {left} left
        </Txt>
      ) : draw.status === 'live' ? (
        <Countdown to={draw.endsAt} variant="caption" prefix="Ends in" />
      ) : (
        <Txt variant="caption" tone="pink">
          Drawing now
        </Txt>
      )}
    </Tap>
  );
});

export const ListingRow = memo(function ListingRow({
  draw,
  creator,
  right,
  onPress,
}: {
  draw: Draw;
  creator: Creator | undefined;
  right?: React.ReactNode;
  onPress?: () => void;
}) {
  const s = useStyles();
  return (
    <Tap
      accessibilityLabel={`${draw.item.title}. Open`}
      onPress={onPress ?? (() => router.push(`/draw/${draw.id}`))}
      scaleTo={0.98}
      style={s.row}
    >
      <ItemImage image={draw.item.images[0]} style={s.thumb} />
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <Txt variant="subheading" numberOfLines={1}>
          {draw.item.title}
        </Txt>
        <CreatorLine creator={creator} size={16} />
        <Money cents={allInPrice(draw.ticketPrice)} variant="caption" />
      </View>
      {right}
    </Tap>
  );
});

const useStyles = makeStyles((c) => ({
  showTile: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: c.surface },
  showGrad: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '62%' },
  showTop: {
    position: 'absolute',
    top: space(1),
    left: space(1),
    right: space(1),
    flexDirection: 'row',
  },
  soonPill: {
    backgroundColor: 'rgba(11,11,11,0.72)',
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  showBottom: {
    position: 'absolute',
    left: space(1.25),
    right: space(1.25),
    bottom: space(1.25),
    gap: 4,
  },
  listImage: { borderRadius: radius.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(1.25),
  },
  thumb: { width: 64, height: 64, borderRadius: radius.sm },
  label: { fontFamily: fonts.bold },
  sellDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: fixed.pink },
}));
