import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import {
  BadgeCheck,
  ChevronDown,
  Eye,
  Lock,
  Send,
  Share2,
  ShieldCheck,
  Star,
  Ticket,
  Trophy,
  Undo2,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  SlideInLeft,
  SlideOutLeft,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Coins } from '@/components/Coins';
import { Confetti } from '@/components/Confetti';
import { Countdown } from '@/components/Countdown';
import { DrawReel } from '@/components/DrawReel';
import { ItemImage } from '@/components/ItemImage';
import { LiveBadge } from '@/components/LiveBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { ErrorState } from '@/components/StateViews';
import { Tap } from '@/components/Tap';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { haptics } from '@/lib/haptics';
import { formatCoins, formatCount } from '@/lib/money';
import { services, useDraws, useUser, useWallet } from '@/services';
import { ActionError, ticketsOf } from '@/sim/engine';
import { ME, type ChatMessage, type Draw } from '@/sim/types';
import { useApp } from '@/store';
import { colors, fonts, radius, space } from '@/theme';

const QUANTITIES = [1, 5, 10] as const;

function shortHash(h: string) {
  return `${h.slice(0, 6)}…${h.slice(-4)}`;
}

function myRanges(draw: Draw) {
  return draw.holders
    .filter((h) => h.buyer === ME)
    .map((h) => (h.count === 1 ? `#${h.first}` : `#${h.first}–${h.first + h.count - 1}`));
}

function ChatLine({ m }: { m: ChatMessage }) {
  const purchase = m.kind === 'purchase';
  const system = m.kind === 'system';
  const host = m.kind === 'host';
  return (
    <Animated.View entering={FadeInDown.duration(220)} style={styles.chatLine}>
      {system ? (
        <View style={styles.systemDot}>
          <Trophy size={12} color={colors.black} strokeWidth={2.6} />
        </View>
      ) : (
        <Avatar name={m.user} size={26} />
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt
          variant="caption"
          color={host ? colors.text : colors.muted}
          numberOfLines={1}
          style={{ fontFamily: fonts.semibold }}
        >
          {m.user}
          {host ? '  · host' : ''}
        </Txt>
        <View style={styles.chatTextRow}>
          {purchase ? <Ticket size={13} color={colors.lime} strokeWidth={2.4} /> : null}
          <Txt
            variant="caption"
            color={colors.text}
            numberOfLines={2}
            style={[{ flexShrink: 1 }, styles.chatShadow]}
          >
            {m.text}
          </Txt>
        </View>
      </View>
    </Animated.View>
  );
}

function PurchasePop({ drawId }: { drawId: string }) {
  const [pop, setPop] = useState<{ key: number; text: string } | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const off = services.draws.onEvents((events) => {
      const e = [...events]
        .reverse()
        .find((x) => x.type === 'purchase' && x.drawId === drawId && x.buyer !== ME);
      if (!e || e.type !== 'purchase') return;
      setPop({
        key: Date.now(),
        text: `${e.buyer} just bought ${e.quantity} ticket${e.quantity > 1 ? 's' : ''}`,
      });
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setPop(null), 2200);
    });
    return () => {
      off();
      if (timer) clearTimeout(timer);
    };
  }, [drawId]);
  if (!pop) return <View style={styles.popSlot} />;
  return (
    <View style={styles.popSlot}>
      <Animated.View
        key={pop.key}
        entering={SlideInLeft.springify().damping(16)}
        exiting={SlideOutLeft.duration(160)}
        style={styles.pop}
      >
        <Ticket size={14} color={colors.onLime} strokeWidth={2.6} />
        <Txt
          variant="caption"
          color={colors.onLime}
          numberOfLines={1}
          style={{ fontFamily: fonts.bold }}
        >
          {pop.text}
        </Txt>
      </Animated.View>
    </View>
  );
}

function TicketCounter({ draw }: { draw: Draw }) {
  const bump = useSharedValue(1);
  const prev = useRef(draw.ticketsSold);
  useEffect(() => {
    if (draw.ticketsSold !== prev.current) {
      prev.current = draw.ticketsSold;
      bump.set(
        withSequence(
          withTiming(1.12, { duration: 90 }),
          withSpring(1, { damping: 12, stiffness: 300 }),
        ),
      );
    }
  }, [draw.ticketsSold, bump]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));
  const left = draw.totalTickets - draw.ticketsSold;
  return (
    <View style={{ gap: space(1) }}>
      <View style={styles.counterRow}>
        <Animated.View style={[styles.counterNum, style]}>
          <Txt
            variant="title"
            style={{ fontVariant: ['tabular-nums'] }}
            accessibilityLabel={`${draw.ticketsSold} of ${draw.totalTickets} tickets sold`}
          >
            {draw.ticketsSold}
            <Txt variant="title" color={colors.muted}>
              /{draw.totalTickets}
            </Txt>
          </Txt>
        </Animated.View>
        <Txt
          variant="caption"
          color={left <= draw.totalTickets * 0.15 && left > 0 ? colors.pink : colors.muted}
        >
          {left > 0 ? `${left} left` : 'Sold out'}
        </Txt>
      </View>
      <ProgressBar
        value={draw.ticketsSold / draw.totalTickets}
        height={14}
        accessibilityLabel="Tickets sold"
      />
    </View>
  );
}

function BuySheet({
  draw,
  visible,
  onClose,
}: {
  draw: Draw;
  visible: boolean;
  onClose: () => void;
}) {
  const { balance, spentToday } = useWallet();
  const user = useUser();
  const [qty, setQty] = useState<number>(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ title: string; fix: string } | null>(null);
  const left = draw.totalTickets - draw.ticketsSold;
  const quantity = Math.min(qty, Math.max(1, left));
  const quote = services.wallet.quote(draw.ticketPrice, quantity);
  const limit = user.saferPlay.dailyLimit;

  const buy = async () => {
    setError(null);
    const coolOff = user.saferPlay.coolOffUntil != null && user.saferPlay.coolOffUntil > Date.now();
    if (user.saferPlay.selfExcluded || coolOff) {
      haptics.error();
      setError({
        title: user.saferPlay.selfExcluded
          ? 'You’ve paused ticket buying.'
          : 'You’re taking a break.',
        fix: 'You can change this in Safer play under More.',
      });
      return;
    }
    if (limit != null && spentToday + quote.total > limit) {
      haptics.error();
      setError({
        title: 'This goes over your daily limit.',
        fix: `You have ${formatCoins(Math.max(0, limit - spentToday))} left today. Pick fewer tickets or change your limit in Safer play.`,
      });
      return;
    }
    setBusy(true);
    try {
      await services.draws.buyTickets(draw.id, quantity);
      haptics.success();
      const latest = services.draws.getSnapshot().draws[draw.id];
      const ranges = latest ? myRanges(latest) : [];
      toast(`${quantity} ticket${quantity > 1 ? 's' : ''} bought`, {
        body: `Your numbers: ${ranges.slice(-1)[0] ?? ''}`,
      });
      onClose();
    } catch (e) {
      haptics.error();
      if (e instanceof ActionError) setError({ title: e.message, fix: e.fix });
      else
        setError({ title: 'That didn’t go through.', fix: 'Check your connection and try again.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} label="Buy tickets">
      <View style={{ gap: space(2) }}>
        <View style={styles.sheetHead}>
          <ItemImage image={draw.item.images[0]} style={styles.sheetThumb} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt variant="subheading" numberOfLines={1}>
              {draw.item.title}
            </Txt>
            <Txt variant="caption" color={colors.muted}>
              {left} of {draw.totalTickets} tickets left
            </Txt>
          </View>
        </View>

        <View
          style={styles.qtyRow}
          accessibilityRole="radiogroup"
          accessibilityLabel="How many tickets"
        >
          {QUANTITIES.map((q) => {
            const selected = quantity === q || (q === qty && left < q && quantity === left);
            const disabled = q > left && q !== 1;
            return (
              <Tap
                key={q}
                accessibilityLabel={`${q} ticket${q > 1 ? 's' : ''}`}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected, disabled }}
                onPress={() => {
                  setError(null);
                  setQty(q);
                }}
                haptic="tap"
                disabled={disabled}
                style={[styles.qty, selected && styles.qtySelected, disabled && { opacity: 0.35 }]}
              >
                <Txt variant="title" color={selected ? colors.black : colors.text}>
                  {q}
                </Txt>
                <Txt variant="caption" color={selected ? '#333333' : colors.muted}>
                  {q === 1 ? 'ticket' : 'tickets'}
                </Txt>
              </Tap>
            );
          })}
        </View>

        <View style={styles.breakdown}>
          <View style={styles.line}>
            <Txt color={colors.muted}>
              {quantity} × {formatCoins(draw.ticketPrice)}
            </Txt>
            <Coins
              cents={quote.subtotal}
              variant="bodyStrong"
              decimals={quote.subtotal % 100 !== 0}
            />
          </View>
          <View style={styles.line}>
            <Txt color={colors.muted}>Fees</Txt>
            <Coins cents={quote.fees} variant="bodyStrong" decimals />
          </View>
          <View style={styles.divider} />
          <View style={styles.line}>
            <Txt variant="subheading">Total</Txt>
            <Coins cents={quote.total} variant="heading" decimals />
          </View>
          <Txt variant="caption" color={colors.muted}>
            Balance after: {formatCoins(balance - quote.total, { forceDecimals: true })} · Demo
            coins, no real money
          </Txt>
        </View>

        {error ? (
          <Animated.View
            entering={FadeIn.duration(160)}
            style={styles.error}
            accessibilityRole="alert"
          >
            <Txt variant="bodyStrong">{error.title}</Txt>
            <Txt variant="caption" color={colors.muted}>
              {error.fix}
            </Txt>
          </Animated.View>
        ) : null}

        <Button
          label={`Pay ${formatCoins(quote.total, { forceDecimals: true })}`}
          loading={busy}
          loadingLabel="Buying tickets…"
          onPress={buy}
          testID="confirm-buy"
        />
        <View style={styles.fairNote}>
          <Lock size={13} color={colors.muted} />
          <Txt variant="caption" color={colors.muted}>
            Coins are held safely until the prize is delivered.
          </Txt>
        </View>
      </View>
    </Sheet>
  );
}

function ClosingOverlay({ draw, now, speed }: { draw: Draw; now: number; speed: number }) {
  const seconds = Math.max(
    1,
    Math.ceil(((draw.phaseEndsAt ?? now) - now) / Math.max(1, speed) / 1000),
  );
  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(150)}
      style={styles.centerOverlay}
    >
      <Txt variant="label" color={colors.pink}>
        SOLD OUT
      </Txt>
      <Txt variant="title" align="center">
        The draw starts in
      </Txt>
      <Animated.View key={seconds} entering={ZoomIn.springify().damping(10)}>
        <Txt style={styles.bigCount} color={colors.pink} accessibilityLiveRegion="polite">
          {seconds}
        </Txt>
      </Animated.View>
      <Txt variant="caption" color={colors.muted} align="center">
        Fingerprint locked: {shortHash(draw.seedHash)}
      </Txt>
    </Animated.View>
  );
}

function WinnerCard({ draw, mine }: { draw: Draw; mine: boolean }) {
  return (
    <Animated.View
      entering={ZoomIn.springify().damping(14)}
      style={[styles.winner, mine && styles.winnerMine]}
    >
      <Txt variant="label" color={mine ? colors.onLime : colors.muted}>
        {mine ? 'YOU WON' : 'WINNING TICKET'}
      </Txt>
      <Txt style={[styles.winnerNum, { color: mine ? colors.onLime : colors.text }]}>
        #{draw.winningTicket}
      </Txt>
      <View style={styles.winnerRow}>
        <Avatar name={draw.winner === ME ? 'You' : (draw.winner ?? '?')} size={28} />
        <Txt variant="subheading" color={mine ? colors.onLime : colors.text} numberOfLines={1}>
          {mine ? 'That’s you!' : draw.winner}
        </Txt>
      </View>
    </Animated.View>
  );
}

export default function DrawRoom() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { height: screenH } = useWindowDimensions();
  const compact = screenH < 760;
  const { draws, creators, chat, now } = useDraws();
  const speed = useApp((s) => s.world.speed);
  const user = useUser();
  const draw = id ? draws[id] : undefined;
  const creator = draw ? creators[draw.creatorId] : undefined;
  const [sheet, setSheet] = useState(false);
  const [message, setMessage] = useState('');
  const [landed, setLanded] = useState(false);
  const [reelActive, setReelActive] = useState(false);
  const [celebrate, setCelebrate] = useState(0);
  const chatRef = useRef<ScrollViewInstance>(null);
  const [seenStatus, setSeenStatus] = useState(draw?.status);
  if (draw && draw.status !== seenStatus) {
    setSeenStatus(draw.status);
    if (draw.status === 'drawing') {
      setLanded(false);
      setReelActive(true);
    }
  }

  useEffect(() => {
    if (!id) return;
    services.draws.watch(id);
    return () => services.draws.watch(null);
  }, [id]);

  const status = draw?.status;
  useEffect(() => {
    if (status === 'closing') haptics.warning();
  }, [status]);

  const onLanded = useCallback(() => {
    setLanded(true);
    setReelActive(false);
    setCelebrate((c) => c + 1);
  }, []);

  const messages = useMemo(() => (id ? (chat[id] ?? []).slice(-14) : []), [chat, id]);

  if (!draw) {
    return (
      <Screen style={{ justifyContent: 'center', padding: space(2) }}>
        <ErrorState
          title="This draw isn’t here anymore"
          fix="It may have finished a while ago. Head back to see what’s live."
          onRetry={() => router.replace('/home')}
        />
      </Screen>
    );
  }

  const isHost = draw.creatorId === ME;
  const myTickets = ticketsOf(draw, ME);
  const iWon = draw.status === 'complete' && draw.winner === ME;
  const showReel =
    reelActive && !landed && (draw.status === 'drawing' || draw.status === 'complete');
  const revealed =
    !!draw.winningTicket &&
    !showReel &&
    (draw.status === 'complete' || (draw.status === 'drawing' && landed));
  const reelMs =
    draw.status === 'drawing' ? ((draw.phaseEndsAt ?? now) - now) / Math.max(1, speed) - 300 : 800;
  const raised = draw.ticketsSold * draw.ticketPrice;

  const share = async () => {
    try {
      await Share.share({ message: `Join my draw on Kismo: ${draw.item.title}` });
    } catch {
      toast('Couldn’t open sharing', { body: 'Try again in a moment.', tone: 'error' });
    }
  };

  const sendChat = () => {
    const text = message.trim();
    if (!text) return;
    services.draws.postChat(draw.id, text);
    setMessage('');
    haptics.tap();
  };

  return (
    <View style={styles.root}>
      <ItemImage
        image={draw.item.images[0]}
        style={[styles.stream, compact && { height: '48%' }]}
        animated
        label={draw.item.title}
      />
      <LinearGradient
        colors={['rgba(11,11,11,0.85)', 'rgba(11,11,11,0)']}
        style={[styles.gradTop, { height: insets.top + 140 }]}
        pointerEvents="none"
      />
      <LinearGradient
        colors={['rgba(11,11,11,0)', 'rgba(11,11,11,0.88)', colors.bg]}
        locations={[0, 0.45, 1]}
        style={styles.gradBottom}
        pointerEvents="none"
      />

      <View style={[styles.top, { paddingTop: insets.top + space(1) }]}>
        <Tap
          accessibilityLabel={`Open ${creator?.name ?? 'host'} profile`}
          onPress={() => router.push(`/creator/${draw.creatorId}`)}
          style={styles.host}
        >
          <Avatar name={creator?.name ?? 'Host'} size={38} ring />
          <View style={{ minWidth: 0, flexShrink: 1 }}>
            <View style={styles.row4}>
              <Txt variant="subheading" numberOfLines={1} style={{ flexShrink: 1 }}>
                {isHost ? 'You’re hosting' : creator?.handle}
              </Txt>
              {creator?.verified ? (
                <BadgeCheck size={15} color={colors.text} strokeWidth={2.2} />
              ) : null}
            </View>
            {!isHost && creator?.rating ? (
              <View style={styles.row4}>
                <Star size={12} color={colors.text} fill={colors.text} />
                <Txt variant="caption">{creator.rating.toFixed(1)}</Txt>
              </View>
            ) : null}
          </View>
        </Tap>
        <View style={styles.row6}>
          {draw.status === 'live' || draw.status === 'closing' || draw.status === 'drawing' ? (
            <LiveBadge />
          ) : null}
          <View style={styles.viewers}>
            <Eye size={14} color={colors.text} />
            <Txt variant="caption" style={{ fontFamily: fonts.semibold }}>
              {formatCount(draw.viewers)}
            </Txt>
          </View>
          <Tap
            accessibilityLabel="Close draw"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
            style={styles.close}
            haptic="tap"
            testID="room-close"
          >
            <ChevronDown size={24} color={colors.text} />
          </Tap>
        </View>
      </View>

      <Tap
        accessibilityLabel="Verify this draw"
        onPress={() => router.push(`/verify/${draw.id}`)}
        style={[styles.fairChip, { top: insets.top + 64 }]}
        testID="verify-chip"
      >
        <ShieldCheck size={14} color={colors.text} />
        <Txt variant="caption" style={{ fontFamily: fonts.semibold }}>
          Provably fair · {shortHash(draw.seedHash)}
        </Txt>
      </Tap>

      {draw.status === 'closing' || showReel ? null : (
        <View style={[styles.rail, { top: insets.top + 120 }]}>
          <Tap accessibilityLabel="Share draw" onPress={share} style={styles.railBtn} haptic="tap">
            <Share2 size={22} color={colors.text} />
            <Txt variant="label" style={styles.railLabel}>
              Share
            </Txt>
          </Tap>
          <Tap
            accessibilityLabel="Verify draw"
            onPress={() => router.push(`/verify/${draw.id}`)}
            style={styles.railBtn}
            haptic="tap"
          >
            <ShieldCheck size={22} color={colors.text} />
            <Txt variant="label" style={styles.railLabel}>
              Verify
            </Txt>
          </Tap>
        </View>
      )}

      {draw.status === 'closing' ? <ClosingOverlay draw={draw} now={now} speed={speed} /> : null}

      {showReel && draw.winningTicket ? (
        <Animated.View entering={FadeIn.duration(220)} style={styles.centerOverlay}>
          <DrawReel
            total={draw.ticketsSold}
            winner={draw.winningTicket}
            durationMs={reelMs}
            seed={draw.id}
            onLanded={onLanded}
          />
        </Animated.View>
      ) : null}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.bottomWrap}
        pointerEvents="box-none"
      >
        <View style={[styles.bottom, { paddingBottom: insets.bottom + space(1.5) }]}>
          {draw.status === 'live' || draw.status === 'scheduled' ? (
            <>
              <ScrollView
                ref={chatRef}
                style={[styles.chat, compact && { maxHeight: 92 }]}
                contentContainerStyle={{ gap: space(1), paddingTop: space(2) }}
                onContentSizeChange={() => chatRef.current?.scrollToEnd({ animated: true })}
                showsVerticalScrollIndicator={false}
              >
                {messages.length === 0 ? (
                  <Txt variant="caption" color={colors.muted}>
                    Chat is warming up…
                  </Txt>
                ) : (
                  messages.map((m) => <ChatLine key={m.id} m={m} />)
                )}
              </ScrollView>
              <PurchasePop drawId={draw.id} />
            </>
          ) : null}

          {revealed ? (
            <View style={{ gap: space(1.5) }}>
              <WinnerCard draw={draw} mine={iWon} />
              {isHost ? (
                <Txt variant="caption" color={colors.muted} align="center">
                  Coins are held until the winner confirms delivery. Then they go to your wallet.
                </Txt>
              ) : null}
            </View>
          ) : null}

          {draw.status === 'refunded' ? (
            <View style={styles.panel}>
              <View style={styles.row6}>
                <Undo2 size={18} color={colors.text} />
                <Txt variant="subheading">Everyone got their coins back</Txt>
              </View>
              <Txt variant="caption" color={colors.muted}>
                This draw didn’t reach its minimum by the deadline, so it was refunded.
              </Txt>
            </View>
          ) : null}

          <View style={styles.panel}>
            <View style={styles.itemHead}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt variant="heading" numberOfLines={1}>
                  {draw.item.title}
                </Txt>
                <Txt variant="caption" color={colors.muted} numberOfLines={1}>
                  Worth {formatCoins(draw.item.value)}
                  {draw.item.detail ? ` · ${draw.item.detail}` : ''}
                </Txt>
              </View>
              {draw.status === 'scheduled' ? (
                <Countdown to={draw.startsAt} variant="heading" />
              ) : draw.status === 'live' ? (
                <Countdown to={draw.endsAt} variant="caption" prefix="Ends in" />
              ) : null}
            </View>
            <TicketCounter draw={draw} />
            {myTickets > 0 ? (
              <View style={styles.mine}>
                <Ticket size={14} color={colors.text} />
                <Txt variant="caption" numberOfLines={1} style={{ flexShrink: 1 }}>
                  You have {myTickets} · {myRanges(draw).join(', ')}
                </Txt>
              </View>
            ) : null}
            {isHost && (draw.status === 'live' || draw.status === 'closing') ? (
              <View style={styles.line}>
                <Txt variant="caption" color={colors.muted}>
                  Raised so far
                </Txt>
                <Coins cents={raised} variant="bodyStrong" />
              </View>
            ) : null}
          </View>

          {draw.status === 'live' && !isHost ? (
            <View style={{ gap: space(1) }}>
              <Button
                label={`Buy ticket · ${formatCoins(draw.ticketPrice)}`}
                icon={Ticket}
                onPress={() => setSheet(true)}
                testID="buy-ticket"
              />
              <View style={styles.chatInputRow}>
                <TextInput
                  value={message}
                  onChangeText={setMessage}
                  placeholder="Say something…"
                  placeholderTextColor={colors.muted}
                  style={styles.chatInput}
                  onSubmitEditing={sendChat}
                  returnKeyType="send"
                  accessibilityLabel="Chat message"
                  maxLength={120}
                />
                <Tap accessibilityLabel="Send message" onPress={sendChat} style={styles.send}>
                  <Send size={18} color={colors.text} />
                </Tap>
              </View>
            </View>
          ) : null}
          {draw.status === 'live' && isHost ? (
            <Button label="Share your draw" icon={Share2} onPress={share} />
          ) : null}
          {draw.status === 'scheduled' ? (
            <Button
              label={user.follows.includes(draw.id) ? 'Reminder set' : 'Remind me'}
              variant="secondary"
              onPress={() => {
                const set = user.follows.includes(draw.id);
                services.user.update({
                  follows: set
                    ? user.follows.filter((x) => x !== draw.id)
                    : [...user.follows, draw.id],
                });
                toast(set ? 'Reminder removed' : 'We’ll remind you', {
                  body: set ? undefined : 'Right before tickets go on sale.',
                });
              }}
            />
          ) : null}
          {revealed ? (
            iWon ? (
              <Button
                label="Track your prize"
                icon={Trophy}
                onPress={() => router.push(`/win/${draw.id}`)}
                testID="track-prize"
              />
            ) : (
              <Button
                label="Verify this draw"
                icon={ShieldCheck}
                variant="secondary"
                onPress={() => router.push(`/verify/${draw.id}`)}
                testID="verify-draw"
              />
            )
          ) : null}
          {revealed && iWon ? (
            <Tap
              accessibilityLabel="Verify this draw"
              onPress={() => router.push(`/verify/${draw.id}`)}
              style={styles.textLink}
            >
              <Txt variant="caption" color={colors.muted}>
                Verify this draw
              </Txt>
            </Tap>
          ) : null}
        </View>
      </KeyboardAvoidingView>

      {celebrate > 0 && revealed ? (
        <Confetti burstKey={`${draw.id}-${celebrate}`} count={iWon ? 110 : 70} />
      ) : null}
      <BuySheet draw={draw} visible={sheet} onClose={() => setSheet(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  stream: { position: 'absolute', top: 0, left: 0, right: 0, height: '66%' },
  gradTop: { position: 'absolute', top: 0, left: 0, right: 0 },
  gradBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '68%' },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space(2),
    gap: space(1),
  },
  host: { flexDirection: 'row', alignItems: 'center', gap: space(1), flexShrink: 1, minWidth: 0 },
  row4: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  row6: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  viewers: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.scrim,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fairChip: {
    position: 'absolute',
    left: space(2),
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.scrim,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    height: 32,
  },
  rail: { position: 'absolute', right: space(1.5), gap: space(2), alignItems: 'center' },
  railBtn: { alignItems: 'center', gap: 4, width: 52, paddingVertical: 4 },
  railLabel: { fontSize: 10, letterSpacing: 0.2 },
  centerOverlay: {
    position: 'absolute',
    left: space(2),
    right: space(2),
    top: '18%',
    alignItems: 'center',
    gap: space(1.5),
    backgroundColor: 'rgba(11,11,11,0.86)',
    borderRadius: radius.lg,
    padding: space(3),
  },
  bigCount: {
    fontFamily: fonts.bold,
    fontSize: 120,
    lineHeight: 128,
    fontVariant: ['tabular-nums'],
  },
  bottomWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bottom: {
    paddingHorizontal: space(2),
    gap: space(1.25),
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
  },
  chat: { maxHeight: 170, flexGrow: 0 },
  chatLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space(1),
    paddingRight: space(6),
  },
  chatTextRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  chatShadow: {
    textShadowColor: 'rgba(0,0,0,0.9)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 1 },
  },
  systemDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popSlot: { height: 34, justifyContent: 'center' },
  pop: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.lime,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    height: 32,
    maxWidth: '90%',
  },
  panel: {
    backgroundColor: 'rgba(22,22,22,0.92)',
    borderRadius: radius.lg,
    padding: space(2),
    gap: space(1.5),
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: space(1.5) },
  counterRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  counterNum: { transformOrigin: 'left bottom' },
  mine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceHigh,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chatInputRow: { flexDirection: 'row', alignItems: 'center', gap: space(1) },
  chatInput: {
    flex: 1,
    minWidth: 0,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: space(2),
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 14,
    backgroundColor: 'rgba(11,11,11,0.6)',
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  winner: {
    alignItems: 'center',
    gap: space(0.5),
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space(2.5),
    borderWidth: 1,
    borderColor: colors.border,
  },
  winnerMine: { backgroundColor: colors.lime, borderColor: colors.lime },
  winnerNum: {
    fontFamily: fonts.bold,
    fontSize: 64,
    lineHeight: 70,
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
  winnerRow: { flexDirection: 'row', alignItems: 'center', gap: space(1) },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: space(1.5) },
  sheetThumb: { width: 56, height: 56, borderRadius: radius.sm },
  qtyRow: { flexDirection: 'row', gap: space(1) },
  qty: {
    flex: 1,
    height: 84,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtySelected: { backgroundColor: colors.white, borderColor: colors.white },
  breakdown: {
    gap: space(1),
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    padding: space(2),
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.borderStrong,
    marginVertical: 2,
  },
  error: {
    backgroundColor: colors.surfaceHigh,
    borderRadius: radius.md,
    padding: space(1.5),
    gap: 2,
    borderLeftWidth: 3,
    borderLeftColor: colors.pink,
  },
  fairNote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  textLink: { height: 36, alignItems: 'center', justifyContent: 'center' },
});
