import { router } from 'expo-router';
import {
  Activity,
  BadgeCheck,
  Check,
  Gauge,
  Lock,
  RotateCcw,
  Ticket,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';

import { Screen, TopBar } from '@/components/Screen';
import { EmptyState } from '@/components/StateViews';
import { Tap } from '@/components/Tap';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { categoryLabel } from '@/data/categories';
import { haptics } from '@/lib/haptics';
import { formatMoney, formatMoneyCompact, formatCount } from '@/lib/money';
import { formatAgo, formatDay } from '@/lib/time';
import { services, usePlatform } from '@/services';
import type { Creator } from '@/sim/types';
import { fixed, fonts, makeStyles, radius, space, useTheme } from '@/theme';
import { economics } from '@config/economics';

const SPEEDS = [1, 2, 5, 10, 20];
const CHART_H = 168;

function Kpi({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: typeof Ticket;
  label: string;
  value: string;
  sub?: string;
}) {
  const styles = useStyles();
  const { c } = useTheme();
  return (
    <View
      style={styles.kpi}
      accessible
      accessibilityLabel={`${label}: ${value}${sub ? `, ${sub}` : ''}`}
    >
      <View style={styles.kpiHead}>
        <Icon size={15} color={c.muted} />
        <Txt variant="caption" color={c.muted} numberOfLines={1} style={{ flexShrink: 1 }}>
          {label}
        </Txt>
      </View>
      <Txt
        variant="title"
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ fontVariant: ['tabular-nums'] }}
      >
        {value}
      </Txt>
      {sub ? (
        <Txt variant="caption" color={c.muted} numberOfLines={1}>
          {sub}
        </Txt>
      ) : null}
    </View>
  );
}

function RevenueChart({
  daily,
}: {
  daily: { day: number; revenue: number; sales: number; draws: number }[];
}) {
  const styles = useStyles();
  const { c } = useTheme();
  const data = daily.slice(-14);
  const [selected, setSelected] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.revenue));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const ticks = [top, top / 2, 0];
  const focus = selected != null ? data[selected] : data[data.length - 1];
  const focusIndex = selected ?? data.length - 1;

  return (
    <View style={styles.chartCard}>
      <View style={styles.chartHead}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="subheading">Revenue per day</Txt>
          <Txt variant="caption" color={c.muted}>
            Last 14 days · tap a bar
          </Txt>
        </View>
        {focus ? (
          <View style={styles.tooltip} accessibilityLiveRegion="polite">
            <Txt variant="caption" color={c.muted}>
              {focusIndex === data.length - 1 ? 'Today, live' : formatDay(focus.day)}
            </Txt>
            <Txt variant="heading" style={{ fontVariant: ['tabular-nums'] }}>
              {formatMoney(focus.revenue)}
            </Txt>
            <Txt variant="caption" color={c.muted}>
              {formatMoneyCompact(focus.sales)} sales · {focus.draws} draws
            </Txt>
          </View>
        ) : null}
      </View>
      <View style={styles.plot}>
        <View style={styles.yAxis}>
          {ticks.map((t) => (
            <Txt key={t} variant="label" color={c.muted} style={styles.yLabel}>
              {formatMoneyCompact(t)}
            </Txt>
          ))}
        </View>
        <View style={styles.bars}>
          {ticks.map((t, i) => (
            <View
              key={t}
              pointerEvents="none"
              style={[styles.grid, { top: (i / (ticks.length - 1)) * CHART_H }]}
            />
          ))}
          {data.map((d, i) => {
            const h = Math.max(3, (d.revenue / top) * CHART_H);
            const isToday = i === data.length - 1;
            const isFocus = i === focusIndex;
            return (
              <Tap
                key={d.day}
                accessibilityLabel={`${isToday ? 'Today' : formatDay(d.day)}: ${formatMoney(d.revenue)} revenue`}
                onPress={() => setSelected(i === selected ? null : i)}
                scaleTo={1}
                style={styles.barHit}
              >
                <View
                  style={[
                    styles.bar,
                    {
                      height: h,
                      backgroundColor: isToday ? fixed.lime : c.text,
                      opacity: isFocus || selected == null ? 1 : 0.45,
                    },
                  ]}
                />
              </Tap>
            );
          })}
        </View>
      </View>
      <View style={styles.xAxis}>
        <Txt variant="label" color={c.muted}>
          {data[0] ? formatDay(data[0].day) : ''}
        </Txt>
        <Txt variant="label" color={c.muted}>
          Today
        </Txt>
      </View>
    </View>
  );
}

function niceStep(max: number) {
  const raw = max / 2;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
}

function Split({ sellerFees, buyerFees }: { sellerFees: number; buyerFees: number }) {
  const styles = useStyles();
  const { c } = useTheme();
  const total = Math.max(1, sellerFees + buyerFees);
  const a = sellerFees / total;
  return (
    <View style={styles.chartCard}>
      <Txt variant="subheading">Where revenue comes from</Txt>
      <View
        style={styles.splitBar}
        accessible
        accessibilityLabel={`Seller fees ${Math.round(a * 100)} percent, buyer fees ${Math.round((1 - a) * 100)} percent`}
      >
        <View
          style={[
            styles.splitSeg,
            {
              flex: a,
              backgroundColor: fixed.lime,
              borderTopLeftRadius: 6,
              borderBottomLeftRadius: 6,
            },
          ]}
        />
        <View style={{ width: 2 }} />
        <View
          style={[
            styles.splitSeg,
            {
              flex: 1 - a,
              backgroundColor: c.text,
              borderTopRightRadius: 6,
              borderBottomRightRadius: 6,
            },
          ]}
        />
      </View>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: fixed.lime }]} />
          <View>
            <Txt variant="caption" color={c.muted}>
              Seller fees · {Math.round(economics.sellerRate * 1000) / 10}%
            </Txt>
            <Txt variant="bodyStrong">
              {formatMoney(sellerFees)} · {Math.round(a * 100)}%
            </Txt>
          </View>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: c.text }]} />
          <View>
            <Txt variant="caption" color={c.muted}>
              Buyer fees · {formatMoney(economics.buyerFee.low, { forceDecimals: true })}–
              {formatMoney(economics.buyerFee.high, { forceDecimals: true })} per ticket
            </Txt>
            <Txt variant="bodyStrong">
              {formatMoney(buyerFees)} · {Math.round((1 - a) * 100)}%
            </Txt>
          </View>
        </View>
      </View>
    </View>
  );
}

function CreatorRow({ cr, now, reviewed }: { cr: Creator; now: number; reviewed?: boolean }) {
  const styles = useStyles();
  const { c } = useTheme();
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);
  const act = async (status: Creator['status']) => {
    setBusy(status === 'approved' ? 'approve' : 'reject');
    await services.admin.setCreatorStatus(cr.id, status);
    setBusy(null);
    haptics.success();
    toast(
      status === 'approved'
        ? `${cr.name} approved`
        : status === 'rejected'
          ? `${cr.name} declined`
          : `${cr.name} moved back to review`,
      {
        body:
          status === 'approved'
            ? 'They can go live now.'
            : status === 'rejected'
              ? 'They’ll get an email with the reason.'
              : undefined,
        tone: status === 'approved' ? 'success' : 'info',
      },
    );
  };
  return (
    <Animated.View entering={FadeIn.duration(200)} style={styles.creator}>
      <View style={styles.creatorTop}>
        <Avatar name={cr.name} size={44} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="subheading" numberOfLines={1}>
            {cr.name}
          </Txt>
          <Txt variant="caption" color={c.muted} numberOfLines={1}>
            @{cr.handle} · {cr.city} · {cr.categories.map(categoryLabel).join(', ')}
          </Txt>
        </View>
        {reviewed ? (
          <View style={[styles.status, cr.status === 'approved' && styles.statusOn]}>
            {cr.status === 'approved' ? (
              <Check size={12} color={c.inverse} strokeWidth={3} />
            ) : (
              <X size={12} color={c.text} strokeWidth={3} />
            )}
            <Txt variant="label" color={cr.status === 'approved' ? c.inverse : c.text}>
              {cr.status === 'approved' ? 'APPROVED' : 'DECLINED'}
            </Txt>
          </View>
        ) : (
          <Txt variant="caption" color={c.muted}>
            {formatAgo(now - (cr.appliedAt ?? now))}
          </Txt>
        )}
      </View>
      {!reviewed ? (
        <>
          <Txt variant="caption" color={c.text}>
            {cr.bio}
          </Txt>
          <View style={styles.checks}>
            <View style={styles.checkItem}>
              <BadgeCheck size={14} color={c.text} />
              <Txt variant="caption">ID checked</Txt>
            </View>
            <View style={styles.checkItem}>
              <UserCheck size={14} color={c.text} />
              <Txt variant="caption">{formatCount(cr.followers)} followers</Txt>
            </View>
          </View>
          <View style={styles.actions}>
            <Button
              label="Approve"
              size="sm"
              variant="inverse"
              icon={Check}
              loading={busy === 'approve'}
              onPress={() => act('approved')}
              style={{ flex: 1 }}
            />
            <Button
              label="Decline"
              size="sm"
              variant="ghost"
              loading={busy === 'reject'}
              onPress={() => act('rejected')}
            />
          </View>
        </>
      ) : (
        <Tap
          accessibilityLabel={`Undo decision for ${cr.name}`}
          onPress={() => act('pending')}
          style={styles.undo}
        >
          <Txt variant="caption" color={c.muted}>
            Undo
          </Txt>
        </Tap>
      )}
    </Animated.View>
  );
}

export default function Admin() {
  const styles = useStyles();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const p = usePlatform();

  const growth = useMemo(() => {
    const d = p.daily;
    const last = d.slice(-8, -1).reduce((s, x) => s + x.revenue, 0);
    const prev = d.slice(-15, -8).reduce((s, x) => s + x.revenue, 0);
    return prev > 0 ? (last - prev) / prev : 0;
  }, [p.daily]);
  const takeRate = p.ticketSales > 0 ? p.revenue / p.ticketSales : 0;

  const reset = () => {
    const run = () => {
      services.user.resetDemo();
      router.replace('/onboarding');
    };
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.('Start over? This clears your answers, tickets and balance.')) run();
      return;
    }
    Alert.alert('Start over?', 'This clears your answers, tickets and balance.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: run },
    ]);
  };

  return (
    <Screen>
      <TopBar title="Admin" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space(4) }]}
      >
        <Animated.View entering={FadeInDown.duration(280)} style={styles.hero}>
          <View style={styles.row6}>
            <Lock size={13} color={c.muted} />
            <Txt variant="label" color={c.muted}>
              PLATFORM REVENUE · 30 DAYS
            </Txt>
          </View>
          <View style={styles.heroValue}>
            <Txt style={styles.heroNum} numberOfLines={1} adjustsFontSizeToFit>
              {formatMoney(Math.round(p.revenue / 100) * 100)}
            </Txt>
          </View>
          <View style={styles.row6}>
            <View style={styles.growth}>
              <Txt variant="caption" color={c.inverse} style={{ fontFamily: fonts.bold }}>
                {growth >= 0 ? '▲' : '▼'} {Math.abs(Math.round(growth * 100))}%
              </Txt>
            </View>
            <Txt variant="caption" color={c.muted}>
              last 7 days vs the 7 before
            </Txt>
          </View>
        </Animated.View>

        <View style={styles.grid2}>
          <Kpi
            icon={Ticket}
            label="Ticket sales"
            value={formatMoneyCompact(p.ticketSales)}
            sub={`Take rate ${(takeRate * 100).toFixed(1)}%`}
          />
          <Kpi
            icon={Trophy}
            label="Draws completed"
            value={formatCount(p.drawsCompleted)}
            sub="Last 30 days"
          />
          <Kpi
            icon={Activity}
            label="Live right now"
            value={`${p.liveDraws}`}
            sub={`${formatCount(p.viewers)} watching`}
          />
          <Kpi
            icon={Lock}
            label="Held until delivery"
            value={formatMoneyCompact(p.held)}
            sub={`${formatMoneyCompact(p.paidToSellers)} paid to sellers`}
          />
        </View>

        <RevenueChart daily={p.daily} />
        <Split sellerFees={p.sellerFees} buyerFees={p.buyerFees} />

        <View style={styles.chartCard}>
          <View style={styles.speedHead}>
            <View style={styles.row6}>
              <Gauge size={18} color={c.text} />
              <Txt variant="subheading">Simulator speed</Txt>
            </View>
            <Txt variant="heading" style={{ fontVariant: ['tabular-nums'] }}>
              {p.speed}×
            </Txt>
          </View>
          <View style={styles.speedRow} accessibilityRole="radiogroup">
            {SPEEDS.map((v) => {
              const on = v === p.speed;
              return (
                <Tap
                  key={v}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${v} times speed`}
                  onPress={() => services.admin.setSpeed(v)}
                  haptic="tap"
                  style={[styles.speedBtn, on && styles.speedOn]}
                >
                  <Txt variant="bodyStrong" color={on ? c.inverse : c.text}>
                    {v}×
                  </Txt>
                </Tap>
              );
            })}
          </View>
          <Txt variant="caption" color={c.muted}>
            Speeds up buyers, chat and deliveries for presentations. The draw animation always runs
            in real time.
          </Txt>
        </View>

        <View style={styles.sectionHead}>
          <Txt variant="heading">Creators to review</Txt>
          {p.pending.length ? (
            <View style={styles.countPill}>
              <Txt variant="label" color={fixed.black}>
                {p.pending.length}
              </Txt>
            </View>
          ) : null}
        </View>
        {p.pending.length === 0 ? (
          <EmptyState
            icon={UserCheck}
            title="All caught up"
            body="New creator applications show up here."
          />
        ) : null}
        {p.pending.map((c) => (
          <CreatorRow key={c.id} cr={c} now={p.now} />
        ))}
        {p.reviewed.length > 0 ? (
          <>
            <Txt variant="subheading" color={c.muted} style={{ marginTop: space(1) }}>
              Reviewed
            </Txt>
            {p.reviewed.map((c) => (
              <CreatorRow key={c.id} cr={c} now={p.now} reviewed />
            ))}
          </>
        ) : null}

        <Tap accessibilityLabel="Start over" onPress={reset} style={styles.reset}>
          <RotateCcw size={14} color={c.muted} />
          <Txt variant="caption" color={c.muted}>
            Start over
          </Txt>
        </Tap>
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  speedRow: { flexDirection: 'row', gap: space(1) },
  speedBtn: {
    flex: 1,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: c.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speedOn: { backgroundColor: c.text },
  content: { paddingHorizontal: space(2), gap: space(1.5) },
  row6: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  hero: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(2.5),
    gap: space(1),
    borderWidth: 1,
    borderColor: c.border,
  },
  heroValue: { flexDirection: 'row', alignItems: 'center', gap: space(1) },
  heroNum: {
    fontFamily: fonts.bold,
    fontSize: 42,
    lineHeight: 48,
    letterSpacing: -1.5,
    color: c.text,
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  growth: {
    backgroundColor: fixed.lime,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: space(1.5) },
  kpi: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(2),
    gap: 4,
    minWidth: 0,
  },
  kpiHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chartCard: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(2),
    gap: space(1.5),
  },
  chartHead: { flexDirection: 'row', alignItems: 'flex-start', gap: space(1) },
  tooltip: {
    alignItems: 'flex-end',
    backgroundColor: c.bg,
    borderRadius: radius.sm,
    paddingHorizontal: space(1.25),
    paddingVertical: space(0.75),
  },
  plot: { flexDirection: 'row', height: CHART_H, gap: space(1) },
  yAxis: { justifyContent: 'space-between', width: 46 },
  yLabel: { fontSize: 10, marginTop: -6, marginBottom: -6 },
  bars: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  grid: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: c.borderStrong,
  },
  barHit: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  bar: { borderTopLeftRadius: 4, borderTopRightRadius: 4, width: '100%' },
  xAxis: { flexDirection: 'row', justifyContent: 'space-between', paddingLeft: 54 },
  splitBar: { flexDirection: 'row', height: 20 },
  splitSeg: { height: 20 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  legendItem: { flexDirection: 'row', alignItems: 'flex-start', gap: space(1), flexGrow: 1 },
  swatch: { width: 12, height: 12, borderRadius: 3, marginTop: 3 },
  speedHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  speedLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -space(1) },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: space(1), marginTop: space(1.5) },
  countPill: {
    backgroundColor: fixed.pink,
    borderRadius: radius.pill,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  creator: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(2),
    gap: space(1.25),
  },
  creatorTop: { flexDirection: 'row', alignItems: 'center', gap: space(1.5) },
  checks: { flexDirection: 'row', gap: space(2) },
  checkItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space(1) },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.borderStrong,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusOn: { backgroundColor: c.text, borderColor: c.text },
  undo: { alignSelf: 'flex-start', height: 32, justifyContent: 'center' },
  reset: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 48,
    marginTop: space(2),
  },
}));
