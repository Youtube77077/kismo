import { router, useLocalSearchParams } from 'expo-router';
import { PackageCheck, Share2, ShieldCheck, Star } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, Share, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Confetti } from '@/components/Confetti';
import { DeliveryTimeline, StagePill } from '@/components/DeliveryTimeline';
import { ItemImage } from '@/components/ItemImage';
import { Logo } from '@/components/Logo';
import { Screen, TopBar } from '@/components/Screen';
import { ErrorState } from '@/components/StateViews';
import { Tap } from '@/components/Tap';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { haptics } from '@/lib/haptics';
import { formatMoney } from '@/lib/money';
import { services, useDraws } from '@/services';
import { ME } from '@/sim/types';
import { fixed, makeStyles, radius, space, useTheme } from '@/theme';

export default function WinScreen() {
  const styles = useStyles();
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { draws, creators } = useDraws();
  const draw = id ? draws[id] : undefined;
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(0);
  const [party, setParty] = useState(0);

  if (!draw || draw.winner !== ME || !draw.delivery) {
    return (
      <Screen>
        <TopBar title="Your prize" />
        <View style={{ padding: space(2) }}>
          <ErrorState
            title="We can’t find this prize"
            fix="Open My tickets to see your wins."
            onRetry={() => router.replace('/activity')}
          />
        </View>
      </Screen>
    );
  }

  const creator = creators[draw.creatorId];
  const stage = draw.delivery.stage;

  const confirm = async () => {
    setBusy(true);
    await services.draws.confirmDelivery(draw.id);
    setBusy(false);
    haptics.success();
    setParty((p) => p + 1);
    toast('Thanks! The seller has been paid', {
      body: `${creator?.name ?? 'The seller'} got their coins.`,
    });
  };

  const share = async () => {
    try {
      await Share.share({
        message: `I just won a ${draw.item.title} on Kismo with ticket #${draw.winningTicket}.`,
      });
    } catch {
      toast('Couldn’t open sharing', { body: 'Try again in a moment.', tone: 'error' });
    }
  };

  return (
    <Screen>
      <TopBar title="Your prize" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space(4) }]}
      >
        <Animated.View
          entering={ZoomIn.springify().damping(16)}
          style={styles.shareCard}
          accessibilityLabel="Win card"
        >
          <ItemImage image={draw.item.images[0]} style={styles.shareImage} />
          <View style={styles.shareBody}>
            <Logo version="wordmark-black" height={22} />
            <Txt variant="title" color={c.inverse} numberOfLines={2}>
              {draw.item.title}
            </Txt>
            <Txt variant="bodyStrong" color={c.inverse}>
              Won with ticket #{draw.winningTicket} of {draw.ticketsSold}
            </Txt>
          </View>
        </Animated.View>
        <Tap
          accessibilityLabel="Share your win"
          onPress={share}
          style={styles.shareBtn}
          haptic="tap"
        >
          <Share2 size={18} color={c.text} />
          <Txt variant="bodyStrong">Share your win</Txt>
        </Tap>

        <View style={styles.panel}>
          <View style={styles.line}>
            <Txt variant="heading">Delivery</Txt>
            <StagePill stage={stage} />
          </View>
          <Txt variant="caption" color={c.muted}>
            Worth {formatMoney(draw.item.value)} · from {creator?.name ?? 'the seller'}. The
            seller’s coins are held safely until you confirm it arrived.
          </Txt>
          <DeliveryTimeline draw={draw} />
        </View>

        {stage === 'paid' ? (
          <Animated.View entering={FadeInDown.duration(240)} style={styles.panel}>
            <Txt variant="heading">How was it?</Txt>
            <View
              style={styles.stars}
              accessibilityRole="radiogroup"
              accessibilityLabel="Rate the seller"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <Tap
                  key={n}
                  accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}
                  accessibilityState={{ selected: rating >= n }}
                  onPress={() => {
                    setRating(n);
                    toast('Thanks for rating', {
                      body: 'It helps other people pick great sellers.',
                    });
                  }}
                  style={styles.star}
                  haptic="tap"
                >
                  <Star
                    size={32}
                    color={c.text}
                    fill={rating >= n ? c.text : 'transparent'}
                    strokeWidth={1.8}
                  />
                </Tap>
              ))}
            </View>
          </Animated.View>
        ) : null}

        {stage !== 'paid' ? (
          <Button
            label={stage === 'delivered' ? 'Confirm it arrived' : 'I’ve got it'}
            icon={PackageCheck}
            onPress={confirm}
            loading={busy}
            loadingLabel="Releasing payment…"
            testID="confirm-delivery"
          />
        ) : null}
        <Tap
          accessibilityLabel="Verify this draw"
          onPress={() => router.push(`/verify/${draw.id}`)}
          style={styles.verify}
        >
          <ShieldCheck size={16} color={c.muted} />
          <Txt variant="caption" color={c.muted}>
            Verify this draw
          </Txt>
        </Tap>
      </ScrollView>
      {party > 0 ? <Confetti burstKey={`paid-${party}`} count={60} /> : null}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  content: { paddingHorizontal: space(2), gap: space(2) },
  shareCard: { backgroundColor: fixed.lime, borderRadius: radius.lg, overflow: 'hidden' },
  shareImage: { height: 180 },
  shareBody: { padding: space(2.5), gap: space(1) },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(1),
    height: 44,
    marginTop: -space(1),
  },
  panel: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(2),
    gap: space(1.5),
  },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stars: { flexDirection: 'row', gap: space(1) },
  star: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  verify: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
  },
}));
