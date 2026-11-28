import { router } from 'expo-router';
import { Ticket, Trophy, Undo2 } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CreatorLine } from '@/components/DrawCard';
import { StageBar, StagePill } from '@/components/DeliveryTimeline';
import { ItemImage } from '@/components/ItemImage';
import { LiveBadge } from '@/components/LiveBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { EmptyState } from '@/components/StateViews';
import { Tap } from '@/components/Tap';
import { Txt } from '@/components/Txt';
import { formatAgo } from '@/lib/time';
import { useDraws } from '@/services';
import { ticketsOf } from '@/sim/engine';
import { ME, type Draw } from '@/sim/types';
import { colors, radius, space } from '@/theme';

type Tab = 'active' | 'past' | 'wins';

function ranges(d: Draw) {
  return d.holders
    .filter((h) => h.buyer === ME)
    .map((h) => (h.count === 1 ? `#${h.first}` : `#${h.first}–${h.first + h.count - 1}`))
    .join(', ');
}

export default function TicketsScreen() {
  const insets = useSafeAreaInsets();
  const { draws, creators, now } = useDraws();
  const [tab, setTab] = useState<Tab>('active');

  const { active, past, wins } = useMemo(() => {
    const mine = Object.values(draws).filter((d) => d.holders.some((h) => h.buyer === ME));
    return {
      active: mine
        .filter((d) => ['live', 'closing', 'drawing'].includes(d.status))
        .sort((a, b) => b.ticketsSold / b.totalTickets - a.ticketsSold / a.totalTickets),
      past: mine
        .filter((d) => (d.status === 'complete' && d.winner !== ME) || d.status === 'refunded')
        .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)),
      wins: mine
        .filter((d) => d.status === 'complete' && d.winner === ME)
        .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)),
    };
  }, [draws]);

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: 'active', label: 'Active', count: active.length },
    { id: 'past', label: 'Past', count: past.length },
    { id: 'wins', label: 'Wins', count: wins.length },
  ];
  const list = tab === 'active' ? active : tab === 'past' ? past : wins;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Txt variant="title">My tickets</Txt>
      </View>
      <View style={styles.segment} accessibilityRole="tablist">
        {tabs.map((t) => (
          <Tap
            key={t.id}
            accessibilityRole="tab"
            accessibilityLabel={`${t.label}, ${t.count}`}
            accessibilityState={{ selected: tab === t.id }}
            onPress={() => setTab(t.id)}
            style={[styles.segBtn, tab === t.id && styles.segOn]}
            haptic="tap"
            testID={`tickets-${t.id}`}
          >
            <Txt variant="bodyStrong" color={tab === t.id ? colors.black : colors.text}>
              {t.label}
            </Txt>
            {t.count > 0 ? (
              <View style={[styles.count, tab === t.id && { backgroundColor: colors.black }]}>
                <Txt variant="label" color={colors.text}>
                  {t.count}
                </Txt>
              </View>
            ) : null}
          </Tap>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {list.length === 0 ? (
          tab === 'active' ? (
            <EmptyState
              icon={Ticket}
              title="No tickets in play"
              body="Grab a ticket in a live draw and it shows up here."
              action="Find a live draw"
              onAction={() => router.navigate('/home')}
            />
          ) : tab === 'past' ? (
            <EmptyState
              icon={Undo2}
              title="No finished draws yet"
              body="Draws you joined land here once they’re done."
              action="Find a live draw"
              onAction={() => router.navigate('/home')}
            />
          ) : (
            <EmptyState
              icon={Trophy}
              title="No wins yet"
              body="Your luck’s loading. Every ticket is a real chance."
              action="Find a live draw"
              onAction={() => router.navigate('/home')}
            />
          )
        ) : null}

        {list.map((d, i) => {
          const n = ticketsOf(d, ME);
          return (
            <Animated.View
              key={d.id}
              entering={FadeInDown.delay(Math.min(i, 6) * 35).duration(240)}
            >
              <Tap
                accessibilityLabel={`${d.item.title}. Open`}
                onPress={() => router.push(tab === 'wins' ? `/win/${d.id}` : `/draw/${d.id}`)}
                style={styles.card}
                scaleTo={0.98}
              >
                <View style={styles.cardTop}>
                  <ItemImage image={d.item.images[0]} style={styles.thumb} />
                  <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                    <Txt variant="subheading" numberOfLines={1}>
                      {d.item.title}
                    </Txt>
                    <CreatorLine creator={creators[d.creatorId]} size={18} />
                    <Txt variant="caption" color={colors.muted} numberOfLines={1}>
                      {n} ticket{n === 1 ? '' : 's'} · {ranges(d)}
                    </Txt>
                  </View>
                  {tab === 'active' ? <LiveBadge size="sm" /> : null}
                </View>

                {tab === 'active' ? (
                  <View style={{ gap: 6 }}>
                    <ProgressBar value={d.ticketsSold / d.totalTickets} height={8} />
                    <View style={styles.line}>
                      <Txt variant="caption" color={colors.muted}>
                        Your chance: {n} in {d.totalTickets}
                      </Txt>
                      <Txt
                        variant="caption"
                        color={d.status === 'live' ? colors.muted : colors.pink}
                      >
                        {d.status === 'live'
                          ? `${d.totalTickets - d.ticketsSold} left`
                          : 'Drawing now'}
                      </Txt>
                    </View>
                  </View>
                ) : tab === 'past' ? (
                  <Txt variant="caption" color={colors.muted}>
                    {d.status === 'refunded'
                      ? 'Refunded in full'
                      : `Ticket #${d.winningTicket} won · not yours this time`}{' '}
                    · {formatAgo(now - (d.completedAt ?? now))}
                  </Txt>
                ) : d.delivery ? (
                  <View style={{ gap: space(1.5) }}>
                    <StagePill stage={d.delivery.stage} />
                    <StageBar stage={d.delivery.stage} />
                  </View>
                ) : null}
              </Tap>
            </Animated.View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: space(2), height: 56, justifyContent: 'center' },
  segment: {
    flexDirection: 'row',
    marginHorizontal: space(2),
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    padding: 4,
    marginBottom: space(1.5),
  },
  segBtn: {
    flex: 1,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  segOn: { backgroundColor: colors.white },
  count: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  content: { paddingHorizontal: space(2), paddingBottom: space(6), gap: space(1.5) },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space(1.5),
    gap: space(1.5),
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: space(1.5) },
  thumb: { width: 64, height: 64, borderRadius: radius.sm },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
});
