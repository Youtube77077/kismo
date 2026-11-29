import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Plus,
  ReceiptText,
  Ticket,
  Trophy,
  Undo2,
  type LucideIcon,
} from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StageBar, StagePill } from '@/components/DeliveryTimeline';
import { ItemImage } from '@/components/ItemImage';
import { Money } from '@/components/Money';
import { SaleTimer } from '@/components/SaleTimer';
import { EmptyState } from '@/components/StateViews';
import { Tap } from '@/components/Tap';
import { Txt } from '@/components/Txt';
import { formatMoney } from '@/lib/money';
import { formatDay } from '@/lib/time';
import { services, useDraws, useUser, useWallet, type Transaction } from '@/services';
import { DAY, ticketsOf } from '@/sim/engine';
import { ME, type Draw } from '@/sim/types';
import { fonts, makeStyles, radius, space, useTheme } from '@/theme';

type Tab = 'tickets' | 'wins' | 'payments';

type PaymentGroup = {
  key: string;
  kind: Transaction['kind'];
  title: string;
  drawId?: string;
  amount: number;
  fees: number;
  quantity: number;
  buys: number;
  ts: number;
};

const kindMeta: Record<
  Transaction['kind'],
  { icon: LucideIcon; label: (g: PaymentGroup) => string }
> = {
  tickets: {
    icon: Ticket,
    label: (g) =>
      `${g.quantity} ticket${g.quantity === 1 ? '' : 's'}${g.buys > 1 ? ` in ${g.buys} buys` : ''}`,
  },
  refund: { icon: Undo2, label: () => 'Refunded' },
  topup: { icon: Plus, label: () => 'Added to balance' },
  payout: { icon: ArrowDownLeft, label: () => 'Paid to you' },
  win: { icon: Trophy, label: () => 'You won this' },
  cashout: { icon: ArrowUpRight, label: () => 'Cashed out' },
};

function dayLabel(ts: number, now: number) {
  const days = Math.floor(now / DAY) - Math.floor(ts / DAY);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return formatDay(ts);
}

function groupPayments(list: Transaction[], now: number) {
  const days: { label: string; items: PaymentGroup[] }[] = [];
  for (const t of list) {
    const label = dayLabel(t.ts, now);
    let day = days[days.length - 1];
    if (!day || day.label !== label) {
      day = { label, items: [] };
      days.push(day);
    }
    const same =
      t.kind === 'tickets' && t.drawId
        ? day.items.find((g) => g.kind === 'tickets' && g.drawId === t.drawId)
        : undefined;
    if (same) {
      same.amount += t.amount;
      same.fees += t.fees;
      same.quantity += t.quantity ?? 0;
      same.buys += 1;
    } else {
      day.items.push({
        key: t.id,
        kind: t.kind,
        title: t.title,
        drawId: t.drawId,
        amount: t.amount,
        fees: t.fees,
        quantity: t.quantity ?? 0,
        buys: 1,
        ts: t.ts,
      });
    }
  }
  return days;
}

function chance(d: Draw, mine: number) {
  if (!mine || !d.ticketsSold) return null;
  return Math.max(1, Math.round(d.ticketsSold / mine));
}

export default function ActivityScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const insets = useSafeAreaInsets();
  const s = useStyles();
  const { c } = useTheme();
  const { draws, now } = useDraws();
  const { transactions } = useWallet();
  const initial: Tab = params.tab === 'wins' || params.tab === 'payments' ? params.tab : 'tickets';
  const [tab, setTab] = useState<Tab>(initial);
  const [lastParam, setLastParam] = useState(params.tab);
  if (params.tab !== lastParam) {
    setLastParam(params.tab);
    setTab(initial);
  }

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

  const payments = useMemo(
    () => groupPayments(transactions.slice(0, 200), now),
    [transactions, now],
  );
  const spentMonth = useMemo(
    () =>
      transactions
        .filter((t) => t.kind === 'tickets' && now - t.ts < 30 * DAY)
        .reduce((sum, t) => sum - t.amount, 0),
    [transactions, now],
  );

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
    { id: 'tickets', label: 'Tickets', count: active.length },
    { id: 'wins', label: 'Wins', count: wins.length },
    { id: 'payments', label: 'Payments' },
  ];

  const open = (d: Draw) =>
    router.push(
      d.winner === ME && d.status === 'complete'
        ? `/win/${d.id}`
        : d.showId
          ? `/live/${d.showId}`
          : `/draw/${d.id}`,
    );

  const ticketCard = (d: Draw) => {
    const n = ticketsOf(d, ME);
    const odds = chance(d, n);
    const inPlay = ['live', 'closing', 'drawing'].includes(d.status);
    return (
      <Tap
        key={d.id}
        accessibilityLabel={`${d.item.title}. ${n} tickets. Open`}
        onPress={() => open(d)}
        style={s.card}
        scaleTo={0.98}
      >
        <ItemImage image={d.item.images[0]} style={s.thumb} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Txt variant="bodyStrong" numberOfLines={1}>
            {d.item.title}
          </Txt>
          <Txt variant="caption" tone="muted" numberOfLines={1}>
            {n} {n === 1 ? 'ticket' : 'tickets'}
            {inPlay && odds ? ` · 1 in ${odds} chance` : ''}
          </Txt>
          {inPlay ? (
            <Txt variant="caption" tone={d.status === 'live' ? 'muted' : 'pink'}>
              {d.status === 'live' ? `${d.ticketsSold} sold so far` : 'Picking a winner now'}
            </Txt>
          ) : (
            <Txt variant="caption" tone="muted" numberOfLines={1}>
              {d.status === 'refunded'
                ? 'Refunded in full'
                : `Ticket #${d.winningTicket} won · not yours this time`}
            </Txt>
          )}
        </View>
        {inPlay && d.status === 'live' ? (
          <SaleTimer draw={d} />
        ) : (
          <ChevronRight size={18} color={c.muted} />
        )}
      </Tap>
    );
  };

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
            accessibilityLabel={t.count ? `${t.label}, ${t.count}` : t.label}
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
              {t.count ? ` · ${t.count}` : ''}
            </Txt>
          </Tap>
        ))}
      </View>

      <ScrollView contentContainerStyle={s.content}>
        {tab === 'tickets' ? (
          active.length + past.length === 0 ? (
            <EmptyState
              icon={Ticket}
              title="No tickets yet"
              body="Tap a price in any live show. Your tickets show up here."
              action="Watch a live show"
              onAction={() => router.navigate('/lives')}
            />
          ) : (
            <>
              {active.length ? (
                <>
                  <Txt variant="label" tone="muted" style={s.section}>
                    IN PLAY
                  </Txt>
                  {active.map(ticketCard)}
                </>
              ) : null}
              {past.length ? (
                <>
                  <Txt variant="label" tone="muted" style={s.section}>
                    FINISHED
                  </Txt>
                  {past.slice(0, 30).map(ticketCard)}
                </>
              ) : null}
            </>
          )
        ) : tab === 'wins' ? (
          wins.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="No wins yet"
              body="Items you win show up here, with delivery tracking."
              action="Watch a live show"
              onAction={() => router.navigate('/lives')}
            />
          ) : (
            wins.map((d) => (
              <Tap
                key={d.id}
                accessibilityLabel={`${d.item.title}. Track delivery`}
                onPress={() => router.push(`/win/${d.id}`)}
                style={[s.card, s.cardColumn]}
                scaleTo={0.98}
              >
                <View style={s.cardRow}>
                  <ItemImage image={d.item.images[0]} style={s.thumb} />
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <Txt variant="bodyStrong" numberOfLines={1}>
                      {d.item.title}
                    </Txt>
                    <Txt variant="caption" tone="muted">
                      Ticket #{d.winningTicket} · worth {formatMoney(d.item.value)}
                    </Txt>
                  </View>
                  <ChevronRight size={18} color={c.muted} />
                </View>
                {d.delivery ? (
                  <View style={{ gap: space(1) }}>
                    <StagePill stage={d.delivery.stage} />
                    <StageBar stage={d.delivery.stage} />
                  </View>
                ) : null}
              </Tap>
            ))
          )
        ) : payments.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No payments yet"
            body="Tickets, refunds and payouts show up here."
          />
        ) : (
          <>
            <View style={s.summary}>
              <Txt variant="caption" tone="muted">
                Spent on tickets, last 30 days
              </Txt>
              <Money cents={spentMonth} variant="title" />
            </View>
            {payments.map((day) => (
              <View key={day.label} style={{ gap: space(1) }}>
                <Txt variant="label" tone="muted" style={s.section}>
                  {day.label.toUpperCase()}
                </Txt>
                <View style={s.group}>
                  {day.items.map((g, i) => {
                    const m = kindMeta[g.kind];
                    const Icon = m.icon;
                    return (
                      <Tap
                        key={g.key}
                        accessibilityLabel={`${g.title}. ${m.label(g)}`}
                        onPress={() =>
                          g.drawId
                            ? router.push(
                                g.kind === 'win' ? `/win/${g.drawId}` : `/draw/${g.drawId}`,
                              )
                            : undefined
                        }
                        style={[s.payRow, i > 0 && s.payDivider]}
                        scaleTo={0.99}
                      >
                        <View style={s.rowIcon}>
                          <Icon size={18} color={c.text} />
                        </View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Txt variant="bodyStrong" numberOfLines={1}>
                            {g.title}
                          </Txt>
                          <Txt variant="caption" tone="muted" numberOfLines={1}>
                            {m.label(g)}
                            {g.fees > 0
                              ? ` · incl. ${formatMoney(g.fees, { forceDecimals: true })} fees`
                              : ''}
                          </Txt>
                        </View>
                        {g.kind === 'win' ? (
                          <Txt variant="caption">Prize</Txt>
                        ) : (
                          <Money
                            cents={g.amount}
                            sign
                            variant="bodyStrong"
                            tone={g.amount > 0 ? 'text' : 'muted'}
                          />
                        )}
                      </Tap>
                    );
                  })}
                </View>
              </View>
            ))}
          </>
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
    marginBottom: space(1),
  },
  segBtn: {
    flex: 1,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segOn: { backgroundColor: c.text },
  content: {
    paddingHorizontal: space(2),
    paddingBottom: space(6),
    gap: space(1),
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  section: { marginTop: space(1.5), marginBottom: 2 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(1.25),
  },
  cardColumn: { flexDirection: 'column', alignItems: 'stretch' },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: space(1.5) },
  thumb: { width: 56, height: 56, borderRadius: radius.sm },
  summary: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(2),
    gap: 2,
    marginTop: space(0.5),
  },
  group: { backgroundColor: c.surface, borderRadius: radius.lg, overflow: 'hidden' },
  payRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    paddingHorizontal: space(1.5),
    minHeight: 64,
  },
  payDivider: { borderTopWidth: 1, borderTopColor: c.border },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
