import { router } from 'expo-router';
import { BadgeCheck, Eye, Trophy } from 'lucide-react-native';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatCount } from '@/lib/money';
import type { Creator, Draw } from '@/sim/types';
import { colors, radius, space } from '@/theme';

import { Avatar } from './Avatar';
import { Coins } from './Coins';
import { Countdown } from './Countdown';
import { ItemImage } from './ItemImage';
import { LiveBadge } from './LiveBadge';
import { ProgressBar } from './ProgressBar';
import { Tap } from './Tap';
import { Txt } from './Txt';

export function CreatorLine({
  creator,
  size = 22,
}: {
  creator: Creator | undefined;
  size?: number;
}) {
  if (!creator) return null;
  return (
    <View style={styles.creator}>
      <Avatar name={creator.name} size={size} />
      <Txt variant="caption" color={colors.muted} numberOfLines={1} style={{ flexShrink: 1 }}>
        {creator.name}
      </Txt>
      {creator.verified ? (
        <BadgeCheck size={14} color={colors.text} strokeWidth={2.2} accessibilityLabel="Verified" />
      ) : null}
    </View>
  );
}

function statusLine(draw: Draw) {
  if (draw.status === 'closing') return 'Sold out · draw starting';
  if (draw.status === 'drawing') return 'Drawing the winner…';
  if (draw.status === 'complete') return `Ticket #${draw.winningTicket} won`;
  if (draw.status === 'refunded') return 'Refunded';
  return null;
}

export const DrawCard = memo(function DrawCard({
  draw,
  creator,
}: {
  draw: Draw;
  creator: Creator | undefined;
}) {
  const live = draw.status === 'live' || draw.status === 'closing' || draw.status === 'drawing';
  const left = draw.totalTickets - draw.ticketsSold;
  const special = statusLine(draw);
  return (
    <Tap
      accessibilityLabel={`${draw.item.title}. ${draw.ticketsSold} of ${draw.totalTickets} tickets sold. Open draw`}
      onPress={() => router.push(`/draw/${draw.id}`)}
      scaleTo={0.98}
      style={styles.card}
      testID="draw-card"
    >
      <View style={styles.media}>
        <ItemImage image={draw.item.images[0]} style={StyleSheet.absoluteFill} />
        <View style={styles.overlayTop}>
          {live ? (
            <View style={styles.row6}>
              <LiveBadge size="sm" />
              <View style={styles.pill}>
                <Eye size={13} color={colors.text} strokeWidth={2.2} />
                <Txt variant="caption" style={styles.pillText}>
                  {formatCount(draw.viewers)}
                </Txt>
              </View>
            </View>
          ) : draw.status === 'scheduled' ? (
            <View style={styles.pill}>
              <Countdown to={draw.startsAt} variant="caption" prefix="Starts in" />
            </View>
          ) : (
            <View style={styles.pill}>
              <Trophy size={13} color={colors.text} strokeWidth={2.2} />
              <Txt variant="caption" style={styles.pillText}>
                Finished
              </Txt>
            </View>
          )}
          <View style={styles.worth}>
            <Txt
              variant="caption"
              color={colors.black}
              style={{ fontFamily: 'SpaceGrotesk_700Bold' }}
            >
              Worth {formatCount(Math.round(draw.item.value / 100))}
            </Txt>
          </View>
        </View>
      </View>
      <View style={styles.body}>
        <Txt variant="heading" numberOfLines={2}>
          {draw.item.title}
        </Txt>
        <CreatorLine creator={creator} />
        <View style={styles.meta}>
          <View style={styles.row6}>
            <Coins cents={draw.ticketPrice} variant="bodyStrong" />
            <Txt variant="caption" color={colors.muted}>
              per ticket
            </Txt>
          </View>
          <Txt
            variant="number"
            accessibilityLabel={`${draw.ticketsSold} of ${draw.totalTickets} sold`}
          >
            {draw.ticketsSold}
            <Txt variant="number" color={colors.muted}>
              /{draw.totalTickets}
            </Txt>
          </Txt>
        </View>
        <ProgressBar value={draw.ticketsSold / draw.totalTickets} height={10} />
        {special ? (
          <Txt variant="caption" color={draw.status === 'closing' ? colors.pink : colors.muted}>
            {special}
          </Txt>
        ) : draw.status === 'live' && left <= draw.totalTickets * 0.15 ? (
          <Txt variant="caption" color={colors.pink}>
            Only {left} left
          </Txt>
        ) : null}
      </View>
    </Tap>
  );
});

export const DrawRow = memo(function DrawRow({
  draw,
  creator,
  right,
}: {
  draw: Draw;
  creator: Creator | undefined;
  right?: React.ReactNode;
}) {
  return (
    <Tap
      accessibilityLabel={`${draw.item.title}. Open draw`}
      onPress={() => router.push(`/draw/${draw.id}`)}
      scaleTo={0.98}
      style={styles.rowCard}
    >
      <ItemImage image={draw.item.images[0]} style={styles.thumb} />
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <Txt variant="subheading" numberOfLines={1}>
          {draw.item.title}
        </Txt>
        <CreatorLine creator={creator} size={18} />
        <View style={styles.row6}>
          <Coins cents={draw.ticketPrice} variant="caption" />
          <Txt variant="caption" color={colors.muted}>
            · {draw.totalTickets} tickets
          </Txt>
        </View>
      </View>
      {right ??
        (draw.status === 'scheduled' ? <Countdown to={draw.startsAt} variant="number" /> : null)}
    </Tap>
  );
});

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' },
  media: { height: 210, backgroundColor: colors.surfaceHigh },
  overlayTop: {
    position: 'absolute',
    top: space(1.5),
    left: space(1.5),
    right: space(1.5),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  row6: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.scrim,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillText: { fontFamily: 'SpaceGrotesk_600SemiBold' },
  worth: {
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  body: { padding: space(2), gap: space(1) },
  creator: { flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 },
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space(1.25),
  },
  thumb: { width: 72, height: 72, borderRadius: radius.sm },
});
