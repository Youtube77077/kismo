import { Check, Plus, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Animated, {
  FadeInDown,
  FadeOutDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { haptics } from '@/lib/haptics';
import { formatMoney } from '@/lib/money';
import { services, useDraws, useUser, useWallet } from '@/services';
import { ActionError, capFor, ticketRanges, ticketsOf } from '@/sim/engine';
import { ME, type Draw } from '@/sim/types';
import { fixed, fonts, makeStyles, radius, space, useTheme } from '@/theme';

import { Tap } from './Tap';
import { toast } from './Toast';
import { Txt } from './Txt';

const PICKS = [2, 5, 10, 20];

function myRanges(draw: Draw) {
  return ticketRanges(draw, ME);
}

export function BuyButton({ draw, testID = 'buy-ticket' }: { draw: Draw; testID?: string }) {
  const { c } = useTheme();
  const s = useStyles();
  const user = useUser();
  const { creators } = useDraws();
  const crossCurrency = (creators[draw.creatorId]?.currency ?? 'EUR') !== user.currency;
  const { spentToday } = useWallet();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(null), 1400);
    return () => clearTimeout(t);
  }, [done]);

  const cap = capFor(draw);
  const held = ticketsOf(draw, ME);
  const room = Math.max(0, Math.min(cap - held, draw.totalTickets - draw.ticketsSold));
  const picks = [
    ...new Set([
      ...PICKS.filter((q) => q <= room),
      ...(room > 1 && !PICKS.includes(room) ? [room] : []),
    ]),
  ]
    .sort((a, b) => a - b)
    .slice(0, 4);
  const feeOne = services.wallet.quote(draw.ticketPrice, 1).fees;
  const oneTotal = services.wallet.quote(draw.ticketPrice, 1, { crossCurrency }).total;

  const fail = (title: string, fix: string) => {
    haptics.error();
    shake.set(
      withSequence(
        withTiming(-8, { duration: 50 }),
        withTiming(8, { duration: 50 }),
        withTiming(-4, { duration: 50 }),
        withTiming(0, { duration: 50 }),
      ),
    );
    toast(title, { body: fix, tone: 'error' });
  };

  const buy = async (quantity: number) => {
    if (busy) return;
    const sp = user.saferPlay;
    const quote = services.wallet.quote(draw.ticketPrice, quantity, { crossCurrency });
    if (
      sp.selfExcluded ||
      (sp.coolOffUntil != null && sp.coolOffUntil > services.draws.getSnapshot().now)
    ) {
      return fail(
        sp.selfExcluded ? 'You’ve paused ticket buying.' : 'You’re taking a break.',
        'You can change this in Safer play in your profile.',
      );
    }
    if (sp.dailyLimit != null && spentToday + quote.total > sp.dailyLimit) {
      return fail(
        'This goes over your daily limit.',
        `You have ${formatMoney(Math.max(0, sp.dailyLimit - spentToday), { forceDecimals: true })} left today.`,
      );
    }
    setBusy(true);
    setOpen(false);
    try {
      await services.draws.buyTickets(draw.id, quantity);
      haptics.success();
      const latest = services.draws.getSnapshot().draws[draw.id];
      const last = latest ? myRanges(latest).slice(-1)[0] : undefined;
      setDone(last ?? 'Done');
      toast(
        `${quantity} ticket${quantity > 1 ? 's' : ''} · ${formatMoney(quote.total, { forceDecimals: true })}`,
        {
          body: `${last ? `Your number${quantity > 1 ? 's' : ''}: ${last}` : ''}${quote.discount > 0 ? ` · saved ${formatMoney(quote.discount, { forceDecimals: true })}` : ''}`,
        },
      );
    } catch (e) {
      if (e instanceof ActionError) fail(e.message, e.fix);
      else fail('That didn’t go through.', 'Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const soldOut = draw.status !== 'live';
  const atCap = room === 0 && !soldOut;

  return (
    <View style={{ gap: space(1) }}>
      {open ? (
        <Animated.View
          entering={FadeInDown.duration(180)}
          exiting={FadeOutDown.duration(120)}
          style={s.picker}
          accessibilityViewIsModal
        >
          <View style={s.pickerHead}>
            <Txt variant="caption" tone="muted">
              Buy more · max {cap} per person{held ? ` · you have ${held}` : ''}
            </Txt>
            <Tap accessibilityLabel="Close" onPress={() => setOpen(false)} style={s.pickerClose}>
              <X size={16} color={c.text} />
            </Tap>
          </View>
          <View style={s.picks}>
            {picks.length === 0 ? (
              <Txt variant="caption">You’ve reached the limit for this draw.</Txt>
            ) : (
              picks.map((q) => {
                const quote = services.wallet.quote(draw.ticketPrice, q, { crossCurrency });
                return (
                  <Tap
                    key={q}
                    accessibilityLabel={`Buy ${q} tickets for ${formatMoney(quote.total, { forceDecimals: true })}`}
                    onPress={() => buy(q)}
                    haptic="light"
                    style={s.pick}
                    testID={`buy-${q}`}
                  >
                    <Txt variant="heading">{q}</Txt>
                    <Txt variant="caption" style={{ fontFamily: fonts.semibold }}>
                      {formatMoney(quote.total, { forceDecimals: quote.total % 100 !== 0 })}
                    </Txt>
                    {quote.discountRate > 0 ? (
                      <View style={s.save}>
                        <Txt variant="label" color={fixed.black}>
                          −{Math.round(quote.discountRate * 100)}%
                        </Txt>
                      </View>
                    ) : (
                      <View style={{ height: 18 }} />
                    )}
                  </Tap>
                );
              })
            )}
          </View>
          <Txt variant="caption" tone="muted">
            Prices include a {formatMoney(feeOne, { forceDecimals: true })} fee per ticket
            {crossCurrency ? ' and 1.5% currency exchange' : ''}. Money is held safely until
            delivery.
          </Txt>
        </Animated.View>
      ) : null}
      <Animated.View style={[s.row, shakeStyle]}>
        <Tap
          testID={testID}
          accessibilityLabel={
            soldOut
              ? 'Sales closed'
              : atCap
                ? 'Ticket limit reached'
                : `Buy 1 ticket for ${formatMoney(oneTotal)}`
          }
          accessibilityHint="Hold to buy more than one"
          onPress={
            soldOut || atCap
              ? () =>
                  fail(
                    soldOut
                      ? 'Ticket sales have closed.'
                      : `You can have up to ${cap} tickets here.`,
                    soldOut ? 'Watch the draw, or try the next item.' : 'Try another draw.',
                  )
              : () => buy(1)
          }
          onLongPress={
            soldOut || atCap
              ? undefined
              : () => {
                  haptics.medium();
                  setOpen(true);
                }
          }
          delayLongPress={280}
          haptic="light"
          scaleTo={0.97}
          style={[s.main, (soldOut || atCap) && s.mainOff]}
        >
          {busy ? (
            <ActivityIndicator color={fixed.black} />
          ) : done ? (
            <View style={s.mainInner}>
              <Check size={22} color={fixed.black} strokeWidth={3} />
              <Txt variant="heading" color={fixed.black}>
                {done}
              </Txt>
            </View>
          ) : (
            <View style={s.mainInner}>
              <Txt style={s.price} color={fixed.black}>
                {soldOut ? 'Sold out' : atCap ? 'Limit reached' : formatMoney(oneTotal)}
              </Txt>
              {soldOut || atCap ? null : (
                <Txt variant="caption" color={fixed.black} style={{ opacity: 0.7 }}>
                  1 ticket
                </Txt>
              )}
            </View>
          )}
        </Tap>
        <Tap
          accessibilityLabel="More ticket options"
          onPress={() => setOpen((v) => !v)}
          haptic="tap"
          style={s.more}
          testID={`${testID}-more`}
        >
          {open ? (
            <X size={22} color={c.text} strokeWidth={2.4} />
          ) : (
            <Plus size={24} color={c.text} strokeWidth={2.4} />
          )}
        </Tap>
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: { flexDirection: 'row', gap: space(1) },
  main: {
    flex: 1,
    height: 58,
    borderRadius: radius.md,
    backgroundColor: c.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainOff: { opacity: 0.45 },
  mainInner: { flexDirection: 'row', alignItems: 'center', gap: space(1) },
  price: {
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: 0,
    fontVariant: ['tabular-nums'],
  },
  more: {
    width: 58,
    height: 58,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: c.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.bg,
  },
  picker: {
    backgroundColor: c.bg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.borderStrong,
    padding: space(1.5),
    gap: space(1.25),
  },
  pickerHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pickerClose: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  picks: { flexDirection: 'row', gap: space(1) },
  pick: {
    flex: 1,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: c.borderStrong,
    alignItems: 'center',
    paddingVertical: space(1),
    gap: 2,
  },
  save: {
    backgroundColor: fixed.lime,
    borderRadius: radius.pill,
    paddingHorizontal: 6,
    height: 18,
    justifyContent: 'center',
  },
}));
