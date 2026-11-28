import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  Heart,
  Layers,
  Send,
  Share2,
  ShieldCheck,
  Star,
  Ticket,
  Trophy,
} from 'lucide-react-native';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, Share, TextInput, View, type ScrollViewInstance } from 'react-native';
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

import { haptics } from '@/lib/haptics';
import { useAppActive } from '@/lib/useAppActive';
import { formatMoney } from '@/lib/money';
import { services, useDraws, useUser } from '@/services';
import { capFor, currentDrawOf, nextItemOf, nextItemStartsAt, ticketsOf } from '@/sim/engine';
import { ME, type ChatMessage, type Draw, type Show } from '@/sim/types';
import { useApp } from '@/store';
import { fixed, fonts, makeStyles, radius, space, ThemeScope } from '@/theme';
import { economics } from '@config/economics';

import { Avatar } from './Avatar';
import { BuyButton } from './BuyButton';
import { Confetti } from './Confetti';
import { FloatingHearts, type FloatingHeartsHandle } from './FloatingHearts';
import { Countdown } from './Countdown';
import { DrawReel } from './DrawReel';
import { ItemImage } from './ItemImage';
import { LiveBadge } from './LiveBadge';
import { Money } from './Money';
import { ProgressBar } from './ProgressBar';
import { SaleTimer } from './SaleTimer';
import { Sheet } from './Sheet';
import { Tap } from './Tap';
import { toast } from './Toast';
import { Txt } from './Txt';

function shortHash(h: string) {
  return `${h.slice(0, 6)}…${h.slice(-4)}`;
}

const ChatLine = memo(function ChatLine({ m }: { m: ChatMessage }) {
  const s = useStyles();
  const purchase = m.kind === 'purchase';
  const system = m.kind === 'system';
  const host = m.kind === 'host';
  return (
    <Animated.View entering={FadeInDown.duration(200)} style={s.chatLine}>
      {system ? (
        <View style={s.systemDot}>
          <Trophy size={12} color={fixed.black} strokeWidth={2.6} />
        </View>
      ) : (
        <Avatar name={m.user} size={24} />
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt
          variant="caption"
          color={host ? fixed.white : 'rgba(255,255,255,0.7)'}
          numberOfLines={1}
          style={[{ fontFamily: fonts.semibold }, s.shadow]}
        >
          {m.user}
          {host ? '  · host' : ''}
        </Txt>
        <View style={s.chatTextRow}>
          {purchase ? <Ticket size={13} color={fixed.lime} strokeWidth={2.4} /> : null}
          <Txt
            variant="caption"
            color={fixed.white}
            numberOfLines={2}
            style={[{ flexShrink: 1 }, s.shadow]}
          >
            {m.text}
          </Txt>
        </View>
      </View>
    </Animated.View>
  );
});

function PurchasePop({ drawIds }: { drawIds: string[] }) {
  const s = useStyles();
  const [pop, setPop] = useState<{ key: number; text: string } | null>(null);
  const key = drawIds.join(',');
  useEffect(() => {
    const ids = new Set(key.split(','));
    let timer: ReturnType<typeof setTimeout> | undefined;
    const off = services.draws.onEvents((events) => {
      const e = [...events]
        .reverse()
        .find((x) => x.type === 'purchase' && ids.has(x.drawId) && x.buyer !== ME);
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
  }, [key]);
  return (
    <View style={s.popSlot}>
      {pop ? (
        <Animated.View
          key={pop.key}
          entering={SlideInLeft.springify().damping(16)}
          exiting={SlideOutLeft.duration(160)}
          style={s.pop}
        >
          <Ticket size={14} color={fixed.black} strokeWidth={2.6} />
          <Txt
            variant="caption"
            color={fixed.black}
            numberOfLines={1}
            style={{ fontFamily: fonts.bold }}
          >
            {pop.text}
          </Txt>
        </Animated.View>
      ) : null}
    </View>
  );
}

function Counter({ draw }: { draw: Draw }) {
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
  return (
    <Animated.View style={[{ transformOrigin: 'left bottom' }, style]}>
      <Txt
        variant="heading"
        color={fixed.white}
        style={{ fontVariant: ['tabular-nums'] }}
        accessibilityLabel={`${draw.ticketsSold} of ${draw.totalTickets} tickets sold`}
      >
        {draw.ticketsSold}
        <Txt variant="heading" color="rgba(255,255,255,0.55)">
          /{draw.totalTickets}
        </Txt>
      </Txt>
    </Animated.View>
  );
}

function ItemsSheet({
  show,
  draws,
  visible,
  onClose,
}: {
  show: Show;
  draws: Record<string, Draw>;
  visible: boolean;
  onClose: () => void;
}) {
  const s = useStyles();
  const isHost = show.creatorId === ME;
  const firstQueued = show.drawIds.findIndex((id) => draws[id]?.status === 'queued');
  const queuedOrder = show.drawIds.filter((id) => draws[id]?.status === 'queued');
  return (
    <Sheet visible={visible} onClose={onClose} label="Items in this show">
      <View style={{ gap: space(1.25) }}>
        <Txt variant="heading">In this show</Txt>
        {isHost ? (
          <Txt variant="caption" tone="muted">
            Use the arrows to change what sells next.
          </Txt>
        ) : null}
        {show.drawIds.map((id, i) => {
          const d = draws[id];
          if (!d) return null;
          const queued = d.status === 'queued';
          const queuedSeen = queuedOrder.indexOf(id) + 1;
          const label =
            d.status === 'live'
              ? 'Selling now'
              : queued
                ? queuedSeen === 1
                  ? 'Up next'
                  : `In ${queuedSeen} items`
                : d.status === 'complete'
                  ? `#${d.winningTicket} won`
                  : d.status === 'refunded'
                    ? 'Refunded'
                    : 'Drawing';
          const canUp = isHost && queued && i > firstQueued;
          const canDown = isHost && queued && draws[show.drawIds[i + 1] ?? '']?.status === 'queued';
          return (
            <View key={id} style={s.itemRow}>
              <ItemImage image={d.item.images[0]} style={s.itemThumb} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt variant="bodyStrong" numberOfLines={1}>
                  {d.item.title}
                </Txt>
                <Txt variant="caption" tone="muted" numberOfLines={1}>
                  {formatMoney(d.ticketPrice)} · {d.totalTickets} tickets · worth{' '}
                  {formatMoney(d.item.value)}
                </Txt>
                <Txt variant="caption" tone={d.status === 'live' ? 'pink' : 'muted'}>
                  {label}
                </Txt>
              </View>
              {isHost && queued ? (
                <View style={s.moveCol}>
                  <Tap
                    accessibilityLabel={`Move ${d.item.title} earlier`}
                    disabled={!canUp}
                    onPress={() => services.draws.moveItem(show.id, id, -1)}
                    style={[s.moveBtn, !canUp && { opacity: 0.3 }]}
                    haptic="tap"
                  >
                    <ChevronUp size={18} color={fixed.white} />
                  </Tap>
                  <Tap
                    accessibilityLabel={`Move ${d.item.title} later`}
                    disabled={!canDown}
                    onPress={() => services.draws.moveItem(show.id, id, 1)}
                    style={[s.moveBtn, !canDown && { opacity: 0.3 }]}
                    haptic="tap"
                  >
                    <ChevronDown size={18} color={fixed.white} />
                  </Tap>
                </View>
              ) : null}
            </View>
          );
        })}
        {isHost ? (
          <Tap
            accessibilityLabel="Show viewers when the next item starts"
            accessibilityRole="switch"
            accessibilityState={{ checked: show.nextCountdown }}
            onPress={() => services.draws.setNextCountdown(show.id, !show.nextCountdown)}
            style={s.toggleRow}
          >
            <View style={{ flex: 1 }}>
              <Txt variant="bodyStrong">Show “up next” countdown</Txt>
              <Txt variant="caption" tone="muted">
                Only works when the current item has a time limit.
              </Txt>
            </View>
            <View style={[s.toggle, show.nextCountdown && s.toggleOn]}>
              <View style={[s.knob, show.nextCountdown && s.knobOn]} />
            </View>
          </Tap>
        ) : null}
      </View>
    </Sheet>
  );
}

function UpNext({
  show,
  draws,
  speed,
  onPress,
}: {
  show: Show;
  draws: Record<string, Draw>;
  speed: number;
  onPress: () => void;
}) {
  const s = useStyles();
  const next = nextItemOf(show, draws);
  const startsAt = nextItemStartsAt(show, draws, speed);
  if (!next) return null;
  return (
    <Tap
      accessibilityLabel={`Up next: ${next.item.title}. See all items`}
      onPress={onPress}
      style={s.upNext}
      testID="up-next"
    >
      <ItemImage image={next.item.images[0]} style={s.upNextThumb} />
      <Txt variant="label" color="rgba(255,255,255,0.7)">
        UP NEXT
      </Txt>
      <Txt
        variant="caption"
        color={fixed.white}
        numberOfLines={1}
        style={{ flex: 1, minWidth: 0, fontFamily: fonts.semibold }}
      >
        {next.item.title} · {formatMoney(next.ticketPrice)}
      </Txt>
      {startsAt != null ? (
        <Countdown to={startsAt} variant="label" color={fixed.white} prefix="IN" />
      ) : null}
    </Tap>
  );
}

type Props = {
  show: Show;
  active: boolean;
  height: number;
  bottomInset: number;
  topInset: number;
  onClose?: () => void;
};

function Room({ show, active: visible, height, bottomInset, topInset, onClose }: Props) {
  const appActive = useAppActive();
  const active = visible && appActive;
  const [hd, setHd] = useState(economics.video.defaultQuality !== '480p');
  const s = useStyles();
  const { draws, creators, chat, now } = useDraws();
  const speed = useApp((st) => st.world.speed);
  const creator = creators[show.creatorId];
  const draw = currentDrawOf(show, draws);
  const isHost = show.creatorId === ME;
  const [items, setItems] = useState(false);
  const [message, setMessage] = useState('');
  const [landed, setLanded] = useState<string | null>(null);
  const [reelFor, setReelFor] = useState<string | null>(null);
  const [celebrate, setCelebrate] = useState(0);
  const chatRef = useRef<ScrollViewInstance>(null);
  const hearts = useRef<FloatingHeartsHandle>(null);
  const user = useUser();
  const following = user.follows.includes(`creator:${show.creatorId}`);

  useEffect(() => {
    if (!active) return;
    const watchTimer = setTimeout(() => services.user.markWatched(show.id), 8000);
    const ambient = setInterval(() => {
      if (Math.random() < 0.55) hearts.current?.burst(false);
    }, 900);
    return () => {
      clearTimeout(watchTimer);
      clearInterval(ambient);
    };
  }, [active, show.id]);

  const toggleFollow = () => {
    haptics.light();
    const key = `creator:${show.creatorId}`;
    services.user.update({
      follows: following ? user.follows.filter((f) => f !== key) : [...user.follows, key],
    });
    if (!following)
      toast(`You’re following ${creator?.name.split(' ')[0] ?? 'them'}`, {
        body: 'We’ll let you know when they go live.',
      });
  };

  const sendHeart = () => {
    hearts.current?.burst(true);
    haptics.tap();
    services.user.update({ hearts: user.hearts + 1 });
  };

  const [seen, setSeen] = useState(draw ? `${draw.id}:${draw.status}` : '');
  const key = draw ? `${draw.id}:${draw.status}` : '';
  if (draw && key !== seen) {
    setSeen(key);
    if (draw.status === 'drawing' && active) setReelFor(draw.id);
  }

  const status = draw?.status;
  useEffect(() => {
    if (active && status === 'closing') haptics.warning();
  }, [status, active]);

  const onLanded = useCallback(() => {
    setLanded(reelFor);
    setReelFor(null);
    setCelebrate((x) => x + 1);
  }, [reelFor]);

  const messages = useMemo(() => (chat[show.id] ?? []).slice(-12), [chat, show.id]);

  if (!draw) {
    return (
      <View style={[s.room, { height, alignItems: 'center', justifyContent: 'center' }]}>
        <Txt color={fixed.white}>This show has ended.</Txt>
      </View>
    );
  }

  const position = show.drawIds.indexOf(draw.id) + 1;
  const showReel = reelFor === draw.id && (draw.status === 'drawing' || draw.status === 'complete');
  const revealed =
    !!draw.winningTicket &&
    !showReel &&
    (draw.status === 'complete' || (draw.status === 'drawing' && landed === draw.id));
  const iWon = revealed && draw.winner === ME;
  const myTickets = ticketsOf(draw, ME);
  const nextItem = show.drawIds.map((id) => draws[id]).find((d) => d?.status === 'queued');
  const reelMs =
    draw.status === 'drawing' ? ((draw.phaseEndsAt ?? now) - now) / Math.max(1, speed) - 300 : 800;
  const closingSecs = Math.max(
    1,
    Math.ceil(((draw.phaseEndsAt ?? now) - now) / Math.max(1, speed) / 1000),
  );

  const share = async () => {
    try {
      await Share.share({
        message: `${creator?.name ?? 'A creator'} is live on Kismo: ${show.title}`,
      });
    } catch {
      toast('Couldn’t open sharing', { body: 'Try again in a moment.', tone: 'error' });
    }
  };
  const send = () => {
    const text = message.trim();
    if (!text) return;
    services.draws.postChat(show.id, text);
    setMessage('');
    haptics.tap();
  };

  return (
    <View style={[s.room, { height }]}>
      <ItemImage
        image={draw.item.images[0]}
        style={s.stream}
        animated={active}
        label={draw.item.title}
      />
      <LinearGradient
        colors={['rgba(11,11,11,0.85)', 'rgba(11,11,11,0)']}
        style={[s.gradTop, { height: topInset + 150 }]}
        pointerEvents="none"
      />
      <LinearGradient
        colors={['rgba(11,11,11,0)', 'rgba(11,11,11,0.9)', '#0B0B0B']}
        locations={[0, 0.5, 1]}
        style={s.gradBottom}
        pointerEvents="none"
      />

      <View style={[s.top, { paddingTop: topInset + space(1) }]}>
        <Tap
          accessibilityLabel={`Open ${creator?.name ?? 'host'} profile`}
          onPress={() => router.push(`/creator/${show.creatorId}`)}
          style={s.host}
        >
          <Avatar name={creator?.name ?? 'Host'} size={38} ring />
          <View style={{ minWidth: 0, flexShrink: 1 }}>
            <View style={s.row4}>
              <Txt
                variant="subheading"
                color={fixed.white}
                numberOfLines={1}
                style={{ flexShrink: 1 }}
              >
                {isHost ? 'You’re live' : creator?.handle}
              </Txt>
              {creator?.verified ? (
                <BadgeCheck size={15} color={fixed.white} strokeWidth={2.2} />
              ) : null}
            </View>
            {!isHost && creator?.rating ? (
              <View style={s.row4}>
                <Star size={12} color={fixed.white} fill={fixed.white} />
                <Txt variant="caption" color={fixed.white}>
                  {creator.rating.toFixed(1)}
                </Txt>
              </View>
            ) : null}
          </View>
        </Tap>
        {!isHost ? (
          <Tap
            accessibilityLabel={following ? 'Following' : 'Follow'}
            onPress={toggleFollow}
            style={[s.follow, following && s.following]}
            haptic="none"
            testID="follow"
          >
            <Txt variant="label" color={following ? fixed.white : fixed.black}>
              {following ? 'FOLLOWING' : 'FOLLOW'}
            </Txt>
          </Tap>
        ) : null}
        <View style={s.row6}>
          <LiveBadge viewers={show.viewers} />
          {onClose ? (
            <Tap
              accessibilityLabel="Close"
              onPress={onClose}
              style={s.close}
              haptic="tap"
              testID="room-close"
            >
              <ChevronDown size={24} color={fixed.white} />
            </Tap>
          ) : null}
        </View>
      </View>

      <View style={[s.subTop, { top: topInset + 64 }]}>
        <Txt
          variant="caption"
          color={fixed.white}
          numberOfLines={1}
          style={[{ fontFamily: fonts.semibold, flexShrink: 1 }, s.shadow]}
        >
          {show.title}
        </Txt>
        <Tap
          accessibilityLabel={hd ? 'Video in HD. Tap for data saver' : 'Video in 480p. Tap for HD'}
          onPress={() => setHd((v) => !v)}
          style={s.qualityChip}
          haptic="tap"
          testID="video-quality"
        >
          <Txt variant="label" color={fixed.white}>
            {hd ? 'HD' : '480p'}
          </Txt>
        </Tap>
        <Tap
          accessibilityLabel="Verify this draw"
          onPress={() => router.push(`/verify/${draw.id}`)}
          style={s.fairChip}
        >
          <ShieldCheck size={13} color={fixed.white} />
          <Txt variant="label" color={fixed.white}>
            FAIR · {shortHash(draw.seedHash)}
          </Txt>
        </Tap>
      </View>

      {draw.status === 'closing' || showReel ? null : (
        <View style={[s.rail, { bottom: bottomInset + 352 }]}>
          <Tap
            accessibilityLabel="Send a heart"
            onPress={sendHeart}
            style={s.railBtn}
            haptic="none"
            testID="send-heart"
          >
            <Heart size={26} color={fixed.pink} fill={fixed.pink} />
            <Txt variant="label" color={fixed.white} style={s.railLabel}>
              Love
            </Txt>
          </Tap>
          <Tap
            accessibilityLabel="Items in this show"
            onPress={() => setItems(true)}
            style={s.railBtn}
            haptic="tap"
            testID="show-items"
          >
            <View>
              <Layers size={24} color={fixed.white} />
              <View style={s.badge}>
                <Txt variant="label" color={fixed.black} style={{ fontSize: 10 }}>
                  {show.drawIds.length}
                </Txt>
              </View>
            </View>
            <Txt variant="label" color={fixed.white} style={s.railLabel}>
              Items
            </Txt>
          </Tap>
          <Tap accessibilityLabel="Share show" onPress={share} style={s.railBtn} haptic="tap">
            <Share2 size={22} color={fixed.white} />
            <Txt variant="label" color={fixed.white} style={s.railLabel}>
              Share
            </Txt>
          </Tap>
          <Tap
            accessibilityLabel="Verify draw"
            onPress={() => router.push(`/verify/${draw.id}`)}
            style={s.railBtn}
            haptic="tap"
          >
            <ShieldCheck size={22} color={fixed.white} />
            <Txt variant="label" color={fixed.white} style={s.railLabel}>
              Verify
            </Txt>
          </Tap>
        </View>
      )}

      {draw.status === 'closing' && active ? (
        <Animated.View
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(150)}
          style={[s.overlay, { top: topInset + 110 }]}
        >
          <Txt variant="label" color={fixed.pink}>
            SALES CLOSED
          </Txt>
          <Txt variant="title" color={fixed.white} align="center">
            The draw starts in
          </Txt>
          <Animated.View key={closingSecs} entering={ZoomIn.springify().damping(10)}>
            <Txt style={s.bigCount} color={fixed.pink}>
              {closingSecs}
            </Txt>
          </Animated.View>
        </Animated.View>
      ) : null}

      {showReel && draw.winningTicket ? (
        <Animated.View entering={FadeIn.duration(220)} style={[s.overlay, { top: topInset + 110 }]}>
          <DrawReel
            total={draw.ticketsSold}
            winner={draw.winningTicket}
            durationMs={reelMs}
            seed={draw.id}
            onLanded={onLanded}
          />
        </Animated.View>
      ) : null}

      <View style={[s.bottom, { paddingBottom: bottomInset + space(1) }]}>
        {!revealed ? (
          <>
            <ScrollView
              ref={chatRef}
              style={s.chat}
              contentContainerStyle={{ gap: space(0.75), paddingTop: space(2) }}
              onContentSizeChange={() => chatRef.current?.scrollToEnd({ animated: true })}
              showsVerticalScrollIndicator={false}
            >
              {messages.map((m) => (
                <ChatLine key={m.id} m={m} />
              ))}
            </ScrollView>
            <PurchasePop drawIds={show.drawIds} />
          </>
        ) : (
          <Animated.View
            entering={ZoomIn.springify().damping(14)}
            style={[s.winner, iWon && s.winnerMine]}
          >
            <Txt variant="label" color={iWon ? fixed.black : 'rgba(255,255,255,0.7)'}>
              {iWon ? 'YOU WON' : draw.status === 'refunded' ? 'REFUNDED' : 'WINNING TICKET'}
            </Txt>
            <Txt style={s.winnerNum} color={iWon ? fixed.black : fixed.white}>
              #{draw.winningTicket}
            </Txt>
            <View style={s.row6}>
              <Avatar name={draw.winner === ME ? 'You' : (draw.winner ?? '?')} size={24} />
              <Txt variant="subheading" color={iWon ? fixed.black : fixed.white} numberOfLines={1}>
                {iWon ? 'That’s you!' : draw.winner}
              </Txt>
            </View>
            {nextItem ? (
              <Txt
                variant="caption"
                color={iWon ? fixed.black : 'rgba(255,255,255,0.7)'}
                numberOfLines={1}
              >
                Up next: {nextItem.item.title}
              </Txt>
            ) : null}
          </Animated.View>
        )}

        <View style={s.panel}>
          <View style={s.itemHead}>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <View style={s.sellingRow}>
                <View
                  style={[
                    s.sellingDot,
                    draw.status !== 'live' && { backgroundColor: 'rgba(255,255,255,0.5)' },
                  ]}
                />
                <Txt
                  variant="label"
                  color={draw.status === 'live' ? fixed.pink : 'rgba(255,255,255,0.7)'}
                >
                  {draw.status === 'live'
                    ? 'SELLING NOW'
                    : draw.status === 'closing'
                      ? 'SALES CLOSED'
                      : draw.status === 'drawing'
                        ? 'DRAWING'
                        : 'JUST DRAWN'}
                </Txt>
              </View>
              <Txt variant="subheading" color={fixed.white} numberOfLines={1}>
                {draw.item.title}
              </Txt>
              <Txt variant="caption" color="rgba(255,255,255,0.65)" numberOfLines={1}>
                Item {position} of {show.drawIds.length} · worth {formatMoney(draw.item.value)}
              </Txt>
            </View>
            <SaleTimer draw={draw} onMedia />
          </View>
          <View style={s.counterRow}>
            <Counter draw={draw} />
            <Txt variant="caption" color={myTickets ? fixed.white : 'rgba(255,255,255,0.65)'}>
              {myTickets ? `You have ${myTickets}` : `Max ${capFor(draw)} each`}
            </Txt>
          </View>
          <ProgressBar value={draw.ticketsSold / draw.totalTickets} height={10} />
          <UpNext show={show} draws={draws} speed={speed} onPress={() => setItems(true)} />
        </View>

        {isHost ? (
          <View style={s.hostRow}>
            <Txt variant="caption" color="rgba(255,255,255,0.75)">
              Raised so far
            </Txt>
            <Money
              cents={draw.ticketsSold * draw.ticketPrice}
              variant="subheading"
              color={fixed.white}
            />
          </View>
        ) : iWon ? (
          <Tap
            accessibilityLabel="Track your prize"
            onPress={() => router.push(`/win/${draw.id}`)}
            style={s.trackBtn}
            testID="track-prize"
          >
            <Trophy size={20} color={fixed.black} />
            <Txt variant="subheading" color={fixed.black} style={{ fontFamily: fonts.bold }}>
              Track your prize
            </Txt>
          </Tap>
        ) : (
          <BuyButton draw={draw} />
        )}

        <View style={s.chatInputRow}>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Say something…"
            placeholderTextColor="rgba(255,255,255,0.55)"
            style={s.chatInput}
            onSubmitEditing={send}
            returnKeyType="send"
            accessibilityLabel="Chat message"
            maxLength={120}
          />
          <Tap accessibilityLabel="Send message" onPress={send} style={s.send}>
            <Send size={17} color={fixed.white} />
          </Tap>
        </View>
      </View>

      {active ? (
        <View pointerEvents="none" style={[s.heartsSlot, { bottom: bottomInset + 420 }]}>
          <FloatingHearts ref={hearts} />
        </View>
      ) : null}
      {celebrate > 0 && revealed && active ? (
        <Confetti burstKey={`${draw.id}-${celebrate}`} count={iWon ? 110 : 60} />
      ) : null}
      <ItemsSheet show={show} draws={draws} visible={items} onClose={() => setItems(false)} />
    </View>
  );
}

export function LiveRoom(props: Props) {
  return (
    <ThemeScope scheme="dark">
      <Room {...props} />
    </ThemeScope>
  );
}

const useStyles = makeStyles(() => ({
  room: { width: '100%', backgroundColor: fixed.black, overflow: 'hidden' },
  stream: { position: 'absolute', top: 0, left: 0, right: 0, height: '62%' },
  gradTop: { position: 'absolute', top: 0, left: 0, right: 0 },
  gradBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '70%' },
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
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(11,11,11,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subTop: {
    position: 'absolute',
    left: space(2),
    right: space(2),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space(1),
  },
  fairChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(11,11,11,0.6)',
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    height: 28,
  },
  rail: { position: 'absolute', right: space(1), gap: space(1.25), alignItems: 'center' },
  railBtn: { alignItems: 'center', gap: 2, width: 52, paddingVertical: 2 },
  railLabel: { fontSize: 10, letterSpacing: 0.2 },
  badge: {
    position: 'absolute',
    top: -6,
    right: -10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: fixed.lime,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  overlay: {
    position: 'absolute',
    left: space(2),
    right: space(2),
    alignItems: 'center',
    gap: space(1.5),
    backgroundColor: 'rgba(11,11,11,0.86)',
    borderRadius: radius.lg,
    padding: space(3),
  },
  bigCount: {
    fontFamily: fonts.bold,
    fontSize: 110,
    lineHeight: 118,
    fontVariant: ['tabular-nums'],
  },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space(2),
    gap: space(1),
  },
  chat: { maxHeight: 132, flexGrow: 0, marginRight: space(7) },
  chatLine: { flexDirection: 'row', alignItems: 'flex-start', gap: space(1) },
  chatTextRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  shadow: {
    textShadowColor: 'rgba(0,0,0,0.9)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 1 },
  },
  systemDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: fixed.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popSlot: { height: 32, justifyContent: 'center' },
  pop: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: fixed.lime,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    height: 30,
    maxWidth: '90%',
  },
  panel: {
    backgroundColor: 'rgba(22,22,22,0.9)',
    borderRadius: radius.lg,
    padding: space(1.5),
    gap: space(1),
    borderWidth: 1,
    borderColor: '#232323',
  },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: space(1) },
  counterRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(22,22,22,0.9)',
    borderRadius: radius.md,
    padding: space(1.5),
  },
  trackBtn: {
    height: 58,
    borderRadius: radius.md,
    backgroundColor: fixed.lime,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(1),
  },
  chatInputRow: { flexDirection: 'row', alignItems: 'center', gap: space(1) },
  chatInput: {
    flex: 1,
    minWidth: 0,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: space(2),
    color: fixed.white,
    fontFamily: fonts.medium,
    fontSize: 14,
    backgroundColor: 'rgba(11,11,11,0.5)',
  },
  send: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  winner: {
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(22,22,22,0.92)',
    borderRadius: radius.lg,
    padding: space(2),
    borderWidth: 1,
    borderColor: '#232323',
  },
  winnerMine: { backgroundColor: fixed.lime, borderColor: fixed.lime },
  winnerNum: {
    fontFamily: fonts.bold,
    fontSize: 52,
    lineHeight: 58,
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: space(1.5) },
  qualityChip: {
    height: 28,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(11,11,11,0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  follow: {
    height: 28,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: fixed.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  following: {
    backgroundColor: 'rgba(11,11,11,0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  heartsSlot: { position: 'absolute', right: 0, width: 80, height: 240 },
  sellingRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sellingDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: fixed.pink },
  upNext: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1),
    borderTopWidth: 1,
    borderTopColor: '#2A2A2A',
    paddingTop: space(1),
    marginTop: 2,
  },
  upNextThumb: { width: 28, height: 28, borderRadius: 8 },
  moveCol: { gap: 4 },
  moveBtn: {
    width: 36,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333333',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    paddingTop: space(1),
    borderTopWidth: 1,
    borderTopColor: '#232323',
  },
  toggle: { width: 48, height: 28, borderRadius: 14, backgroundColor: '#333333', padding: 3 },
  toggleOn: { backgroundColor: fixed.white },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#8A8A8A' },
  knobOn: { backgroundColor: fixed.black, transform: [{ translateX: 20 }] },
  itemThumb: { width: 52, height: 52, borderRadius: radius.sm },
}));
