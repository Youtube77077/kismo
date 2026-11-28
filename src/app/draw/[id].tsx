import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Clock, Lock, ShieldCheck, Ticket, Trophy, Users } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { BuyButton } from '@/components/BuyButton';
import { CreatorLine } from '@/components/Cards';
import { Confetti } from '@/components/Confetti';
import { Countdown } from '@/components/Countdown';
import { DrawReel } from '@/components/DrawReel';
import { ItemImage } from '@/components/ItemImage';
import { Money } from '@/components/Money';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen, TopBar } from '@/components/Screen';
import { ErrorState } from '@/components/StateViews';
import { Tap } from '@/components/Tap';
import { Txt } from '@/components/Txt';
import { categoryLabel, subLabel } from '@/data/categories';
import { allInPrice } from '@/lib/fees';
import { displayCurrency, formatIn, formatMoney } from '@/lib/money';
import { services, useDraws } from '@/services';
import { capFor, ticketsOf } from '@/sim/engine';
import { ME } from '@/sim/types';
import { useApp } from '@/store';
import { fixed, fonts, makeStyles, radius, space, useTheme } from '@/theme';
import type { CurrencyCode } from '@config/currencies';

export default function ListingPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const s = useStyles();
  const { c } = useTheme();
  const { draws, creators, now } = useDraws();
  const speed = useApp((st) => st.world.speed);
  const draw = id ? draws[id] : undefined;
  const [reel, setReel] = useState(false);
  const [landed, setLanded] = useState(false);
  const [party, setParty] = useState(0);

  const [seen, setSeen] = useState(draw?.status);
  if (draw && draw.status !== seen) {
    setSeen(draw.status);
    if (draw.status === 'drawing') {
      setReel(true);
      setLanded(false);
    }
  }
  const onLanded = useCallback(() => {
    setLanded(true);
    setReel(false);
    setParty((p) => p + 1);
  }, []);

  if (draw?.showId) return <Redirect href={`/live/${draw.showId}`} />;
  if (!draw) {
    return (
      <Screen>
        <TopBar />
        <View style={{ padding: space(2) }}>
          <ErrorState
            title="This listing isn’t here anymore"
            fix="It may have finished a while ago. Head back to see what’s on."
            onRetry={() => router.replace('/home')}
          />
        </View>
      </Screen>
    );
  }

  const creator = creators[draw.creatorId];
  const mine = ticketsOf(draw, ME);
  const cap = capFor(draw);
  const fee = services.wallet.quote(draw.ticketPrice, 1).fees;
  const showReel = reel && (draw.status === 'drawing' || draw.status === 'complete');
  const revealed = !!draw.winningTicket && !showReel && (draw.status === 'complete' || landed);
  const iWon = revealed && draw.winner === ME;
  const isHost = draw.creatorId === ME;
  const reelMs =
    draw.status === 'drawing' ? ((draw.phaseEndsAt ?? now) - now) / Math.max(1, speed) - 300 : 800;
  const ranges = draw.holders
    .filter((h) => h.buyer === ME)
    .map((h) => (h.count === 1 ? `#${h.first}` : `#${h.first}–${h.first + h.count - 1}`));

  return (
    <Screen>
      <TopBar title={categoryLabel(draw.item.category)} fallback="/home" />
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: space(4) }]}>
        <View>
          <ItemImage image={draw.item.images[0]} style={s.hero} label={draw.item.title} />
          {draw.status === 'closing' ? (
            <Animated.View entering={FadeIn} style={s.heroOverlay}>
              <Txt variant="label" color={fixed.pink}>
                SALES CLOSED
              </Txt>
              <Txt variant="title" color={fixed.white}>
                Drawing in{' '}
                {Math.max(
                  1,
                  Math.ceil(((draw.phaseEndsAt ?? now) - now) / Math.max(1, speed) / 1000),
                )}
              </Txt>
            </Animated.View>
          ) : null}
          {showReel && draw.winningTicket ? (
            <View style={s.heroOverlay}>
              <DrawReel
                total={draw.ticketsSold}
                winner={draw.winningTicket}
                durationMs={reelMs}
                seed={draw.id}
                onLanded={onLanded}
              />
            </View>
          ) : null}
        </View>

        <View style={{ gap: space(1) }}>
          <Txt variant="label" tone="muted">
            {categoryLabel(draw.item.category).toUpperCase()} ·{' '}
            {subLabel(draw.item.category, draw.item.sub).toUpperCase()}
          </Txt>
          <Txt variant="title">{draw.item.title}</Txt>
          {draw.item.detail ? <Txt tone="muted">{draw.item.detail}</Txt> : null}
          <Tap
            accessibilityLabel="Open seller profile"
            onPress={() => router.push(`/creator/${draw.creatorId}`)}
            style={{ alignSelf: 'flex-start', paddingVertical: 4 }}
          >
            <CreatorLine creator={creator} size={22} />
          </Tap>
        </View>

        {revealed ? (
          <Animated.View
            entering={ZoomIn.springify().damping(14)}
            style={[s.winner, iWon && { backgroundColor: fixed.lime, borderColor: fixed.lime }]}
          >
            <Txt variant="label" color={iWon ? fixed.black : c.muted}>
              {iWon ? 'YOU WON' : 'WINNING TICKET'}
            </Txt>
            <Txt style={s.winnerNum} color={iWon ? fixed.black : c.text}>
              #{draw.winningTicket}
            </Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(1) }}>
              <Avatar name={draw.winner === ME ? 'You' : (draw.winner ?? '?')} size={24} />
              <Txt variant="subheading" color={iWon ? fixed.black : c.text}>
                {iWon ? 'That’s you!' : draw.winner}
              </Txt>
            </View>
          </Animated.View>
        ) : null}

        <View style={s.card}>
          <View style={s.line}>
            <View style={{ gap: 2 }}>
              <Txt variant="caption" tone="muted">
                Per ticket
              </Txt>
              <Money cents={allInPrice(draw.ticketPrice)} variant="title" />
            </View>
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <Txt variant="caption" tone="muted">
                Worth
              </Txt>
              <Money cents={draw.item.value} variant="heading" />
            </View>
          </View>
          <View style={s.line}>
            <Txt variant="number">
              {draw.ticketsSold}
              <Txt variant="number" tone="muted">
                /{draw.totalTickets} sold
              </Txt>
            </Txt>
            {draw.status === 'live' ? (
              <Countdown to={draw.endsAt} variant="caption" prefix="Ends in" />
            ) : null}
          </View>
          <ProgressBar value={draw.ticketsSold / draw.totalTickets} height={12} />
          {mine > 0 ? (
            <View style={s.mine}>
              <Ticket size={14} color={c.text} />
              <Txt variant="caption" numberOfLines={1} style={{ flexShrink: 1 }}>
                You have {mine} · {ranges.join(', ')}
              </Txt>
            </View>
          ) : null}
        </View>

        {creator?.currency && creator.currency !== displayCurrency() ? (
          <Txt variant="caption" tone="muted">
            Seller’s price:{' '}
            {formatIn(draw.ticketPrice, creator.currency as CurrencyCode, { forceDecimals: true })}{' '}
            per ticket · shown in your currency
          </Txt>
        ) : null}
        <View style={s.rules}>
          <View style={s.rule}>
            <Users size={16} color={c.muted} />
            <Txt variant="caption" tone="muted" style={{ flex: 1 }}>
              Max {cap} tickets per person. Buy 5+ and save a little.
            </Txt>
          </View>
          <View style={s.rule}>
            <Clock size={16} color={c.muted} />
            <Txt variant="caption" tone="muted" style={{ flex: 1 }}>
              Draws automatically when it sells out or time runs out.
            </Txt>
          </View>
          <View style={s.rule}>
            <Lock size={16} color={c.muted} />
            <Txt variant="caption" tone="muted" style={{ flex: 1 }}>
              Fees {formatMoney(fee, { forceDecimals: true })} per ticket. Money is held safely
              until delivery.
            </Txt>
          </View>
          <Tap
            accessibilityLabel="Verify this draw"
            onPress={() => router.push(`/verify/${draw.id}`)}
            style={s.rule}
          >
            <ShieldCheck size={16} color={c.text} />
            <Txt variant="caption" style={{ flex: 1, fontFamily: fonts.semibold }}>
              Provably fair · check the proof
            </Txt>
          </Tap>
        </View>
      </ScrollView>

      <View style={[s.footer, { paddingBottom: insets.bottom + space(1.5) }]}>
        {iWon ? (
          <Tap
            accessibilityLabel="Track your prize"
            onPress={() => router.push(`/win/${draw.id}`)}
            style={s.track}
          >
            <Trophy size={20} color={fixed.black} />
            <Txt variant="subheading" color={fixed.black} style={{ fontFamily: fonts.bold }}>
              Track your prize
            </Txt>
          </Tap>
        ) : isHost ? (
          <Txt tone="muted" align="center">
            This is your listing. Raised so far: {formatMoney(draw.ticketsSold * draw.ticketPrice)}
          </Txt>
        ) : draw.status === 'live' ? (
          <BuyButton draw={draw} />
        ) : (
          <Tap
            accessibilityLabel="Verify this draw"
            onPress={() => router.push(`/verify/${draw.id}`)}
            style={s.secondary}
          >
            <ShieldCheck size={18} color={c.text} />
            <Txt variant="subheading">Verify this draw</Txt>
          </Tap>
        )}
      </View>
      {party > 0 && revealed ? (
        <Confetti burstKey={`${draw.id}-${party}`} count={iWon ? 110 : 60} />
      ) : null}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  content: {
    paddingHorizontal: space(2),
    gap: space(2),
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  hero: { width: '100%', aspectRatio: 1.15, borderRadius: radius.lg },
  heroOverlay: {
    position: 'absolute',
    left: space(1.5),
    right: space(1.5),
    top: space(1.5),
    bottom: space(1.5),
    borderRadius: radius.lg,
    backgroundColor: 'rgba(11,11,11,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space(2),
    gap: space(1),
  },
  card: { backgroundColor: c.surface, borderRadius: radius.lg, padding: space(2), gap: space(1.5) },
  line: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  mine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: c.bg,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  rules: { gap: space(1.25), paddingHorizontal: space(0.5) },
  rule: { flexDirection: 'row', alignItems: 'center', gap: space(1.25) },
  winner: {
    alignItems: 'center',
    gap: 4,
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(2),
    borderWidth: 1,
    borderColor: c.border,
  },
  winnerNum: {
    fontFamily: fonts.bold,
    fontSize: 52,
    lineHeight: 58,
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
  footer: {
    paddingHorizontal: space(2),
    paddingTop: space(1.5),
    borderTopWidth: 1,
    borderTopColor: c.border,
    backgroundColor: c.bg,
  },
  track: {
    height: 58,
    borderRadius: radius.md,
    backgroundColor: fixed.lime,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(1),
  },
  secondary: {
    height: 56,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: c.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(1),
  },
}));
