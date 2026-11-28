import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  ReceiptText,
  Ticket,
  Trophy,
  Undo2,
  type LucideIcon,
} from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CreatorLine } from '@/components/Cards';
import { StageBar, StagePill } from '@/components/DeliveryTimeline';
import { ItemImage } from '@/components/ItemImage';
import { Money } from '@/components/Money';
import { ProgressBar } from '@/components/ProgressBar';
import { SaleTimer } from '@/components/SaleTimer';
import { EmptyState } from '@/components/StateViews';
import { Tap } from '@/components/Tap';
import { Txt } from '@/components/Txt';
import { formatMoney } from '@/lib/money';
import { formatAgo } from '@/lib/time';
import { services, useDraws, useUser, useWallet, type Transaction } from '@/services';
import { ticketsOf } from '@/sim/engine';
import { ME, type Draw } from '@/sim/types';
import { fonts, makeStyles, radius, space, useTheme } from '@/theme';

type Tab = 'active' | 'wins' | 'past' | 'payments';

function ranges(d: Draw) {
  return d.holders
    .filter((h) => h.buyer === ME)
    .map((h) => (h.count === 1 ? `#${h.first}` : `#${h.first}–${h.first + h.count - 1}`))
    .join(', ');
}

const kindMeta: Record<
  Transaction['kind'],
  { icon: LucideIcon; label: (t: Transaction) => string }
> = {
  tickets: {
    icon: Ticket,
    label: (t) => `${t.quantity ?? ''} ticket${t.quantity === 1 ? '' : 's'}`.trim(),
  },
  refund: { icon: Undo2, label: () => 'Refund' },
  topup: { icon: Plus, label: () => 'Added' },
  payout: { icon: ArrowDownLeft, label: () => 'Payout' },
  win: { icon: Trophy, label: () => 'You won' },
  cashout: { icon: ArrowUpRight, label: () => 'Cash out' },
};

export default function ActivityScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const insets = useSafeAreaInsets();
  const s = useStyles();
  const { c } = useTheme();
  const { draws, creators, now } = useDraws();
  const { transactions } = useWallet();
  const [tab, setTab] = useState<Tab>((params.tab as Tab) ?? 'active');

  const { active, wins, past } = useMemo(() => {
    const mine = Object.values(draws).filter((d) => d.holders.some((h) => h.buyer === ME));
    return {
      active: mine.filter((d) => ['live', 'closing', 'drawing'].includes(d.status)),
      wins: mine
        .filter((d) => d.status === 'complete' && d.winner === ME)
        .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)),
      past: mine
        .filter((d) => (d.status === 'complete' && d.winner !== ME) || d.status === 'refunded')
        .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)),
    };
  }, [draws]);

  const finishedIds = [...wins, ...past].map((d) => d.id).join(',');
  const user = useUser();
  const seen = user.seenDraws;
  useFocusEffect(
    useCallback(() => {
      const ids = finishedIds ? finishedIds.split(',') : [];
      const fresh = ids.filter((id) => !seen.includes(id));
      if (fresh.length) services.user.update({ seenDraws: [...seen, ...fresh].slice(-300) });
    }, [finishedIds, seen]),
  );

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'active', label: 'Active', count: active.length },
    { id: 'wins', label: 'Wins', count: wins.length },
    { id: 'past', label: 'Past' },
    { id: 'payments', label: 'Payments' },
  ];
  const list = tab === 'active' ? active : tab === 'wins' ? wins : past;

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Txt variant="title">My activity</Txt>
      </View>
      <View style={s.segment} accessibilityRole="tablist">
        {tabs.map((t) => (
          <Tap
            key={t.id}
            accessibilityRole="tab"
            accessibilityLabel={t.label}
            accessibilityState={{ selected: tab === t.id }}
            onPress={() => setTab(t.id)}
            style={[s.segBtn, tab === t.id && s.segOn]}
            haptic="tap"
            testID={`activity-${t.id}`}
          >
            <Txt
              variant="caption"
              color={tab === t.id ? c.inverse : c.text}
              style={{ fontFamily: fonts.bold }}
            >
              {t.label}
              {t.count ? ` ${t.count}` : ''}
            </Txt>
          </Tap>
        ))}
      </View>

      <ScrollView contentContainerStyle={s.content}>
        {tab === 'payments' ? (
          transactions.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title="No payments yet"
              body="Tickets, refunds and payouts show up here."
            />
          ) : (
            transactions.slice(0, 80).map((t, i) => {
              const m = kindMeta[t.kind];
              const Icon = m.icon;
              return (
                <Animated.View
                  key={t.id}
                  entering={FadeInDown.delay(Math.min(i, 8) * 25).duration(200)}
                >
                  <Tap
                    accessibilityLabel={`${m.label(t)} ${t.title}`}
                    onPress={() =>
                      t.drawId
                        ? router.push(t.kind === 'win' ? `/win/${t.drawId}` : `/draw/${t.drawId}`)
                        : undefined
                    }
                    style={s.row}
                    scaleTo={0.98}
                  >
                    <View style={s.rowIcon}>
                      <Icon size={18} color={c.text} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Txt variant="bodyStrong" numberOfLines={1}>
                        {t.title}
                      </Txt>
                      <Txt variant="caption" tone="muted" numberOfLines={1}>
                        {m.label(t)}
                        {t.fees > 0
                          ? ` · incl. ${formatMoney(t.fees, { forceDecimals: true })} fees`
                          : ''}{' '}
                        · {formatAgo(now - t.ts)}
                      </Txt>
                    </View>
                    {t.kind === 'win' ? (
                      <Txt variant="caption">Prize</Txt>
                    ) : (
                      <Money
                        cents={t.amount}
                        sign
                        variant="bodyStrong"
                        tone={t.amount > 0 ? 'text' : 'muted'}
                      />
                    )}
                  </Tap>
                </Animated.View>
              );
            })
          )
        ) : list.length === 0 ? (
          tab === 'active' ? (
            <EmptyState
              icon={Ticket}
              title="No tickets in play"
              body="Tap a price in any live show and it shows up here."
              action="Watch a live show"
              onAction={() => router.navigate('/lives')}
            />
          ) : tab === 'wins' ? (
            <EmptyState
              icon={Trophy}
              title="No wins yet"
              body="Every ticket is a real chance."
              action="Watch a live show"
              onAction={() => router.navigate('/lives')}
            />
          ) : (
            <EmptyState
              icon={Undo2}
              title="Nothing finished yet"
              body="Draws you joined land here once they’re done."
            />
          )
        ) : (
          list.map((d, i) => {
            const n = ticketsOf(d, ME);
            return (
              <Animated.View
                key={d.id}
                entering={FadeInDown.delay(Math.min(i, 6) * 35).duration(220)}
              >
                <Tap
                  accessibilityLabel={`${d.item.title}. Open`}
                  onPress={() =>
                    router.push(
                      tab === 'wins'
                        ? `/win/${d.id}`
                        : d.showId
                          ? `/live/${d.showId}`
                          : `/draw/${d.id}`,
                    )
                  }
                  style={s.card}
                  scaleTo={0.98}
                >
                  <View style={s.cardTop}>
                    <ItemImage image={d.item.images[0]} style={s.thumb} />
                    <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                      <Txt variant="subheading" numberOfLines={1}>
                        {d.item.title}
                      </Txt>
                      <CreatorLine creator={creators[d.creatorId]} size={16} />
                      <Txt variant="caption" tone="muted" numberOfLines={1}>
                        {n} ticket{n === 1 ? '' : 's'} · {ranges(d)}
                      </Txt>
                    </View>
                    {tab === 'active' ? <SaleTimer draw={d} /> : null}
                  </View>
                  {tab === 'active' ? (
                    <View style={{ gap: 6 }}>
                      <ProgressBar value={d.ticketsSold / d.totalTickets} height={8} />
                      <View style={s.line}>
                        <Txt variant="caption" tone="muted">
                          Your chance: {n} in {d.totalTickets}
                        </Txt>
                        <Txt variant="caption" tone={d.status === 'live' ? 'muted' : 'pink'}>
                          {d.status === 'live'
                            ? `${d.totalTickets - d.ticketsSold} left`
                            : 'Drawing now'}
                        </Txt>
                      </View>
                    </View>
                  ) : tab === 'past' ? (
                    <Txt variant="caption" tone="muted">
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
          })
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.bg },
  header: { paddingHorizontal: space(2), height: 52, justifyContent: 'center' },
  segment: {
    flexDirection: 'row',
    marginHorizontal: space(2),
    backgroundColor: c.surface,
    borderRadius: radius.pill,
    padding: 4,
    marginBottom: space(1.5),
  },
  segBtn: {
    flex: 1,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segOn: { backgroundColor: c.text },
  content: {
    paddingHorizontal: space(2),
    paddingBottom: space(6),
    gap: space(1.25),
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(1.5),
    gap: space(1.5),
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: space(1.5) },
  thumb: { width: 60, height: 60, borderRadius: radius.sm },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(1.5),
    minHeight: 64,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: c.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
