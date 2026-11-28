import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  CircleHelp,
  MonitorPlay,
  MoreHorizontal,
  Send,
  Share2,
  ShieldCheck,
  Star,
  Store,
  Ticket,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react-native';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
  type ViewInstance,
} from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { haptics } from '@/lib/haptics';
import { useAppActive } from '@/lib/useAppActive';
import { formatMoney } from '@/lib/money';
import { services, useDraws, useUser } from '@/services';
import { currentDrawOf, holderOf, ticketRanges, ticketsOf } from '@/sim/engine';
import { ME, type ChatMessage, type Draw, type Show } from '@/sim/types';
import { useApp } from '@/store';
import { fixed, fonts, makeStyles, radius, space, ThemeScope, useTheme } from '@/theme';
import { economics } from '@config/economics';

import { Avatar } from './Avatar';
import { BuyButton } from './BuyButton';
import { ItemImage } from './ItemImage';
import { LiveBadge } from './LiveBadge';
import { Money } from './Money';
import { PickTicker } from './PickTicker';
import { ProgressBar } from './ProgressBar';
import { SaleTimer } from './SaleTimer';
import { Sheet } from './Sheet';
import { Tap } from './Tap';
import { toast } from './Toast';
import { Txt } from './Txt';

const ChatLine = memo(function ChatLine({ m }: { m: ChatMessage }) {
  const s = useStyles();
  const system = m.kind === 'system';
  const host = m.kind === 'host';
  return (
    <Animated.View entering={FadeIn.duration(180)} style={s.chatLine}>
      {system ? (
        <View style={s.systemDot}>
          <Trophy size={14} color={fixed.black} strokeWidth={2.6} />
        </View>
      ) : (
        <Avatar name={m.user} size={32} />
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="bodyStrong" color={fixed.white} numberOfLines={1} style={s.shadow}>
          {m.user}
          {host ? ' · host' : ''}
        </Txt>
        <Txt color={fixed.white} numberOfLines={2} style={s.shadow}>
          {m.text}
        </Txt>
      </View>
    </Animated.View>
  );
});

function Guide({ price, onClose }: { price: string; onClose: () => void }) {
  const s = useStyles();
  const steps = [
    `Tap the price to buy 1 ticket for ${price}. Hold it, or tap +, to buy more.`,
    'When every ticket is sold, or the timer runs out, one ticket is picked at random.',
    'If it’s your ticket, you win the item and the seller ships it to you.',
  ];
  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(150)}
      style={s.guideWrap}
    >
      <View style={s.guide} accessibilityViewIsModal>
        <Txt variant="heading" color={fixed.white}>
          How it works
        </Txt>
        {steps.map((text, i) => (
          <View key={text} style={s.guideStep}>
            <View style={s.guideNum}>
              <Txt variant="bodyStrong" color={fixed.black}>
                {i + 1}
              </Txt>
            </View>
            <Txt color={fixed.white} style={{ flex: 1 }}>
              {text}
            </Txt>
          </View>
        ))}
        <Txt variant="caption" color="rgba(255,255,255,0.65)">
          Every ticket has a number. You’ll always see yours under the item.
        </Txt>
        <Tap
          accessibilityLabel="Got it"
          onPress={onClose}
          style={s.guideBtn}
          testID="guide-close"
          haptic="tap"
        >
          <Txt variant="subheading" color={fixed.black}>
            Got it
          </Txt>
        </Tap>
      </View>
    </Animated.View>
  );
}

function ItemsSheet({
  show,
  draws,
  visible,
  onClose,
  onHelp,
}: {
  show: Show;
  draws: Record<string, Draw>;
  visible: boolean;
  onClose: () => void;
  onHelp: () => void;
}) {
  const s = useStyles();
  const { c } = useTheme();
  const isHost = show.creatorId === ME;
  const firstQueued = show.drawIds.findIndex((id) => draws[id]?.status === 'queued');
  const queuedOrder = show.drawIds.filter((id) => draws[id]?.status === 'queued');
  return (
    <Sheet visible={visible} onClose={onClose} label="Items in this show">
      <View style={{ gap: space(1.25) }}>
        <View style={s.sheetHead}>
          <Txt variant="heading">In this show</Txt>
          {!isHost ? (
            <Tap
              accessibilityLabel="How it works"
              onPress={onHelp}
              style={s.helpLink}
              testID="how-it-works"
            >
              <CircleHelp size={16} color={c.text} />
              <Txt variant="caption">How it works</Txt>
            </Tap>
          ) : null}
        </View>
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
                  {formatMoney(d.ticketPrice)} ·{' '}
                  {d.openEnded ? 'no ticket limit' : `${d.totalTickets} tickets`} · worth{' '}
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

type Props = {
  show: Show;
  active: boolean;
  height: number;
  bottomInset: number;
  topInset: number;
  onClose?: () => void;
};

function useKeyboardOverlap(active: boolean, ref: React.RefObject<ViewInstance | null>) {
  const [overlap, setOverlap] = useState(0);
  useEffect(() => {
    if (!active) return;
    const ios = Platform.OS === 'ios';
    const animate = (duration?: number) => {
      if (!ios) return;
      LayoutAnimation.configureNext(
        LayoutAnimation.create(duration || 250, LayoutAnimation.Types.keyboard, 'opacity'),
      );
    };
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) => {
      ref.current?.measureInWindow((_x, y, _w, h) => {
        animate(e.duration);
        setOverlap(Math.max(0, y + h - e.endCoordinates.screenY));
      });
    });
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', (e) => {
      animate(e.duration);
      setOverlap(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, [active, ref]);
  return active ? overlap : 0;
}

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
  const [help, setHelp] = useState(false);
  const chatRef = useRef<ScrollViewInstance>(null);
  const roomRef = useRef<ViewInstance>(null);
  const { c } = useTheme();
  const [muted, setMuted] = useState(false);
  const [more, setMore] = useState(false);
  const [numbers, setNumbers] = useState(false);
  const user = useUser();
  const following = user.follows.includes(`creator:${show.creatorId}`);
  const keyboard = useKeyboardOverlap(visible, roomRef);
  const typing = keyboard > 0;
  const showGuide = visible && !isHost && (help || !user.seenLiveGuide);

  useEffect(() => {
    if (!active) return;
    const watchTimer = setTimeout(() => services.user.markWatched(show.id), 8000);
    return () => clearTimeout(watchTimer);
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

  const closeGuide = () => {
    setHelp(false);
    if (!user.seenLiveGuide) services.user.update({ seenLiveGuide: true });
  };

  const status = draw?.status;
  useEffect(() => {
    if (active && status === 'closing') haptics.warning();
  }, [status, active]);

  const messages = useMemo(
    () => (chat[show.id] ?? []).filter((m) => m.kind !== 'purchase').slice(-3),
    [chat, show.id],
  );

  if (!draw) {
    return (
      <View style={[s.room, { height, alignItems: 'center', justifyContent: 'center' }]}>
        <Txt color={fixed.white}>This show has ended.</Txt>
      </View>
    );
  }

  const revealed =
    (draw.status === 'complete' && !!draw.winningTicket) || draw.status === 'refunded';
  const iWon = revealed && draw.winner === ME;
  const myTickets = ticketsOf(draw, ME);
  const myNumbers = ticketRanges(draw, ME);
  const myList = draw.holders
    .filter((h) => h.buyer === ME)
    .flatMap((h) => Array.from({ length: h.count }, (_, i) => h.first + i));
  const odds =
    myTickets && draw.ticketsSold ? Math.max(1, Math.round(draw.ticketsSold / myTickets)) : 0;
  const crossCurrency = (creator?.currency ?? 'EUR') !== user.currency;
  const price = formatMoney(services.wallet.quote(draw.ticketPrice, 1, { crossCurrency }).total);
  const left = draw.totalTickets - draw.ticketsSold;
  const pickMs =
    draw.status === 'drawing'
      ? Math.max(1500, ((draw.phaseEndsAt ?? now) - now) / Math.max(1, speed))
      : 0;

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
    <View ref={roomRef} style={[s.room, { height }]}>
      <ItemImage
        image={draw.item.images[0]}
        style={StyleSheet.absoluteFill}
        animated={active && !muted}
        label={draw.item.title}
      />
      <LinearGradient
        colors={['rgba(0,0,0,0.55)', 'rgba(0,0,0,0)']}
        style={[s.gradTop, { height: topInset + 120 }]}
        pointerEvents="none"
      />
      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.55)', 'rgba(0,0,0,0.85)']}
        locations={[0, 0.45, 1]}
        style={s.gradBottom}
        pointerEvents="none"
      />
      {typing ? (
        <Pressable
          accessibilityLabel="Close keyboard"
          onPress={Keyboard.dismiss}
          style={StyleSheet.absoluteFill}
        />
      ) : null}

      <View style={[s.top, { paddingTop: topInset + space(1) }]}>
        <Tap
          accessibilityLabel={`Open ${creator?.name ?? 'host'} profile`}
          onPress={() => router.push(`/creator/${show.creatorId}`)}
          style={s.host}
        >
          <Avatar name={creator?.name ?? 'Host'} size={40} />
          <View style={{ minWidth: 0, flexShrink: 1 }}>
            <View style={s.row4}>
              <Txt
                variant="subheading"
                color={fixed.white}
                numberOfLines={1}
                style={[{ flexShrink: 1 }, s.shadow]}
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
                <Txt variant="caption" color={fixed.white} style={s.shadow}>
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
            <Txt variant="caption" color={following ? fixed.white : fixed.black}>
              {following ? 'Following' : 'Follow'}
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

      {!typing && (draw.status === 'closing' || draw.status === 'drawing') && active ? (
        <Animated.View
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(150)}
          style={[s.overlay, { top: topInset + 140 }]}
        >
          <Txt variant="label" color="rgba(255,255,255,0.75)">
            {draw.status === 'closing' ? 'SALES CLOSED' : 'PICKING A WINNER'}
          </Txt>
          {draw.status === 'drawing' && draw.winningTicket ? (
            <PickTicker
              total={draw.ticketsSold}
              winner={draw.winningTicket}
              durationMs={pickMs}
              seed={draw.id}
              holderOf={(t) => holderOf(draw, t)}
            />
          ) : (
            <Txt variant="heading" color={fixed.white} align="center">
              {draw.ticketsSold} tickets in the draw
            </Txt>
          )}
          <Txt variant="caption" color="rgba(255,255,255,0.7)" align="center">
            {myTickets
              ? `You have ${myTickets} ${myTickets === 1 ? 'ticket' : 'tickets'} in this draw`
              : 'One ticket is picked at random'}
          </Txt>
        </Animated.View>
      ) : null}

      <View
        style={[s.bottom, { paddingBottom: typing ? keyboard + space(1) : bottomInset + space(1) }]}
      >
        <View style={s.middle}>
          {revealed && !typing ? (
            <Animated.View entering={FadeIn.duration(250)} style={[s.winner, iWon && s.winnerMine]}>
              <Txt variant="label" color={iWon ? fixed.black : 'rgba(255,255,255,0.75)'}>
                {iWon ? 'YOU WON' : draw.status === 'refunded' ? 'REFUNDED' : 'WINNING TICKET'}
              </Txt>
              {draw.status === 'refunded' ? (
                <Txt color={fixed.white}>
                  Not enough tickets were sold, so everyone got their money back.
                </Txt>
              ) : (
                <>
                  <Txt style={s.winnerNum} color={iWon ? fixed.black : fixed.white}>
                    #{draw.winningTicket}
                  </Txt>
                  <Txt
                    variant="bodyStrong"
                    color={iWon ? fixed.black : fixed.white}
                    numberOfLines={1}
                  >
                    {iWon ? 'That’s your ticket!' : `${draw.winner} won`}
                  </Txt>
                  {!iWon && myTickets ? (
                    <Txt variant="caption" color="rgba(255,255,255,0.75)" numberOfLines={1}>
                      Not this time. Yours: {myNumbers.join(', ')}
                    </Txt>
                  ) : null}
                  <Tap
                    accessibilityLabel="See how the winner was picked"
                    onPress={() => router.push(`/verify/${draw.id}`)}
                    style={s.verifyLink}
                  >
                    <ShieldCheck size={13} color={iWon ? fixed.black : fixed.white} />
                    <Txt variant="caption" color={iWon ? fixed.black : fixed.white}>
                      How it was picked
                    </Txt>
                  </Tap>
                </>
              )}
            </Animated.View>
          ) : (
            <View style={s.chatWrap}>
              <ScrollView
                ref={chatRef}
                style={s.chat}
                contentContainerStyle={{ gap: space(1.25), paddingTop: space(2) }}
                onContentSizeChange={() => chatRef.current?.scrollToEnd({ animated: true })}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {messages.map((m) => (
                  <ChatLine key={m.id} m={m} />
                ))}
              </ScrollView>
            </View>
          )}
          {typing ? null : (
            <View style={s.rail}>
              <Tap accessibilityLabel="Share show" onPress={share} style={s.railBtn} haptic="tap">
                <Share2 size={24} color={fixed.white} />
                <Txt variant="caption" color={fixed.white} style={s.railLabel}>
                  Share
                </Txt>
              </Tap>
              <Tap
                accessibilityLabel="Items in this show"
                onPress={() => setItems(true)}
                style={s.railBtn}
                haptic="tap"
                testID="show-items"
              >
                <View style={s.shopIcon}>
                  <Store size={26} color={fixed.white} />
                  <View style={s.badge}>
                    <Txt variant="label" color={fixed.black} style={{ fontSize: 10 }}>
                      {show.drawIds.length}
                    </Txt>
                  </View>
                </View>
                <Txt variant="caption" color={fixed.white} style={s.railLabel}>
                  Items
                </Txt>
              </Tap>
              <Tap
                accessibilityLabel="More options"
                onPress={() => setMore(true)}
                style={s.railBtn}
                haptic="tap"
                testID="more"
              >
                <MoreHorizontal size={26} color={fixed.white} />
                <Txt variant="caption" color={fixed.white} style={s.railLabel}>
                  More
                </Txt>
              </Tap>
            </View>
          )}
        </View>

        {typing ? null : (
          <View style={s.item}>
            <View style={s.itemTop}>
              <Txt
                variant="subheading"
                color={fixed.white}
                numberOfLines={1}
                style={[{ flex: 1, minWidth: 0 }, s.shadow]}
              >
                {draw.item.title}
              </Txt>
              <Txt variant="caption" color="rgba(255,255,255,0.8)" style={s.shadow}>
                Worth {formatMoney(draw.item.value)}
              </Txt>
            </View>
            {draw.openEnded ? null : (
              <ProgressBar value={draw.ticketsSold / draw.totalTickets} height={4} />
            )}
            {myTickets ? (
              <Tap
                accessibilityLabel={`You have ${myTickets} tickets. See your ticket numbers`}
                onPress={() => setNumbers(true)}
                style={s.mine}
                testID="my-tickets"
              >
                <Ticket size={15} color={fixed.lime} strokeWidth={2.4} />
                <Txt
                  variant="caption"
                  color={fixed.white}
                  style={{ flexShrink: 1 }}
                  numberOfLines={1}
                >
                  You have{' '}
                  <Txt variant="caption" color={fixed.white} style={{ fontFamily: fonts.bold }}>
                    {myTickets} {myTickets === 1 ? 'ticket' : 'tickets'}
                  </Txt>{' '}
                  · 1 in {odds} chance right now
                </Txt>
                <ChevronRight size={16} color="rgba(255,255,255,0.7)" />
              </Tap>
            ) : null}
          </View>
        )}

        <View style={s.inputRow}>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Say something…"
            placeholderTextColor="rgba(255,255,255,0.7)"
            style={s.chatInput}
            onSubmitEditing={send}
            returnKeyType="send"
            accessibilityLabel="Chat message"
            maxLength={120}
            testID="chat-input"
          />
          {typing ? (
            <Tap accessibilityLabel="Send message" onPress={send} style={s.send}>
              <Send size={18} color={fixed.black} />
            </Tap>
          ) : (
            <View
              style={s.stats}
              accessibilityLabel={
                draw.openEnded
                  ? `${draw.ticketsSold} tickets sold`
                  : `${left} of ${draw.totalTickets} tickets left`
              }
            >
              <Txt
                variant="heading"
                color={fixed.white}
                style={[{ fontVariant: ['tabular-nums'] }, s.shadow]}
              >
                {draw.openEnded ? draw.ticketsSold : `${draw.ticketsSold}/${draw.totalTickets}`}
              </Txt>
              {draw.timer && draw.status === 'live' ? (
                <SaleTimer draw={draw} onMedia />
              ) : (
                <Txt variant="caption" color="rgba(255,255,255,0.8)" style={s.shadow}>
                  {draw.status !== 'live' ? 'sold' : draw.openEnded ? 'sold' : `${left} left`}
                </Txt>
              )}
            </View>
          )}
        </View>

        {typing ? null : isHost ? (
          <View style={s.hostRow}>
            <Txt variant="caption" color="rgba(255,255,255,0.8)">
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
            <Txt variant="subheading" color={fixed.black}>
              Track your prize
            </Txt>
          </Tap>
        ) : (
          <BuyButton draw={draw} />
        )}
      </View>

      {showGuide ? <Guide price={price} onClose={closeGuide} /> : null}
      <Sheet visible={numbers} onClose={() => setNumbers(false)} label="Your ticket numbers">
        <View style={{ gap: space(1.5) }}>
          <Txt variant="heading">Your tickets</Txt>
          <Txt variant="caption" tone="muted">
            {myTickets} {myTickets === 1 ? 'ticket' : 'tickets'} of {draw.ticketsSold} sold so far ·
            1 in {odds} chance right now
          </Txt>
          <ScrollView style={{ maxHeight: 320 }} contentContainerStyle={s.numberGrid}>
            {myList.map((n) => (
              <View key={n} style={s.numberChip}>
                <Txt variant="bodyStrong">#{n}</Txt>
              </View>
            ))}
          </ScrollView>
        </View>
      </Sheet>
      <Sheet visible={more} onClose={() => setMore(false)} label="More options">
        <View style={{ gap: space(1) }}>
          <Tap
            accessibilityLabel={muted ? 'Turn sound on' : 'Mute sound'}
            onPress={() => setMuted((v) => !v)}
            style={s.moreRow}
            testID="mute"
          >
            {muted ? <VolumeX size={22} color={c.text} /> : <Volume2 size={22} color={c.text} />}
            <Txt variant="bodyStrong" style={{ flex: 1 }}>
              Sound
            </Txt>
            <Txt tone="muted">{muted ? 'Off' : 'On'}</Txt>
          </Tap>
          <Tap
            accessibilityLabel={
              hd ? 'Video in HD. Switch to data saver' : 'Video in 480p. Switch to HD'
            }
            onPress={() => setHd((v) => !v)}
            style={s.moreRow}
            testID="video-quality"
          >
            <MonitorPlay size={22} color={c.text} />
            <Txt variant="bodyStrong" style={{ flex: 1 }}>
              Video quality
            </Txt>
            <Txt tone="muted">{hd ? 'HD' : '480p (saves data)'}</Txt>
          </Tap>
          {!isHost ? (
            <Tap
              accessibilityLabel="How it works"
              onPress={() => {
                setMore(false);
                setHelp(true);
              }}
              style={s.moreRow}
              testID="how-it-works"
            >
              <CircleHelp size={22} color={c.text} />
              <Txt variant="bodyStrong" style={{ flex: 1 }}>
                How it works
              </Txt>
            </Tap>
          ) : null}
        </View>
      </Sheet>
      <ItemsSheet
        show={show}
        draws={draws}
        visible={items}
        onClose={() => setItems(false)}
        onHelp={() => {
          setItems(false);
          setHelp(true);
        }}
      />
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

const useStyles = makeStyles((c) => ({
  room: { width: '100%', backgroundColor: fixed.black, overflow: 'hidden' },
  gradTop: { position: 'absolute', top: 0, left: 0, right: 0 },
  gradBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '62%' },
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
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  follow: {
    height: 30,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: fixed.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  following: {
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  overlay: {
    position: 'absolute',
    left: space(4),
    right: space(4),
    alignItems: 'center',
    gap: space(1),
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: radius.lg,
    padding: space(2.5),
  },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space(2),
    gap: space(1.25),
  },
  middle: { flexDirection: 'row', alignItems: 'flex-end', gap: space(1) },
  chatWrap: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 },
  chat: { maxHeight: 170 },
  chatLine: { flexDirection: 'row', alignItems: 'flex-start', gap: space(1) },
  chatTextRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  shadow: {
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 1 },
  },
  systemDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: fixed.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rail: { width: 60, gap: space(2), alignItems: 'center', paddingBottom: 2 },
  railBtn: { alignItems: 'center', gap: 4, width: 60 },
  railLabel: { fontSize: 12, lineHeight: 15 },
  qualityIcon: {
    width: 30,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: fixed.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shopIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: fixed.white,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -6,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: fixed.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  item: { gap: 6 },
  itemTop: { flexDirection: 'row', alignItems: 'center', gap: space(1) },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: space(1.5) },
  chatInput: {
    flex: 1,
    minWidth: 0,
    height: 48,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.6)',
    paddingHorizontal: space(2),
    color: fixed.white,
    fontFamily: fonts.regular,
    fontSize: 16,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  send: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: fixed.lime,
  },
  stats: { alignItems: 'center', minWidth: 64 },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: radius.md,
    padding: space(1.5),
  },
  trackBtn: {
    height: 58,
    borderRadius: radius.pill,
    backgroundColor: fixed.lime,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(1),
  },
  winner: {
    flex: 1,
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: radius.lg,
    padding: space(2),
  },
  winnerMine: { backgroundColor: fixed.lime },
  winnerNum: {
    fontFamily: fonts.bold,
    fontSize: 40,
    lineHeight: 48,
    fontVariant: ['tabular-nums'],
  },
  mine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: radius.pill,
    paddingHorizontal: space(1.25),
    height: 32,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  numberGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space(1), paddingBottom: space(2) },
  numberChip: {
    minWidth: 64,
    height: 40,
    borderRadius: radius.md,
    paddingHorizontal: space(1),
    backgroundColor: c.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    height: 56,
    paddingHorizontal: space(1.5),
    borderRadius: radius.md,
    backgroundColor: c.surface,
  },
  verifyLink: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  helpLink: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: space(1.5) },
  itemThumb: { width: 52, height: 52, borderRadius: radius.sm },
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
  guideWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: space(2.5),
  },
  guide: {
    backgroundColor: '#161616',
    borderRadius: radius.lg,
    padding: space(2.5),
    gap: space(1.75),
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  guideStep: { flexDirection: 'row', gap: space(1.5), alignItems: 'flex-start' },
  guideNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: fixed.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideBtn: {
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: fixed.lime,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space(0.5),
  },
}));
