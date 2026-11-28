import * as Sharing from 'expo-sharing';
import { Share2, X } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Modal, Platform, Share, StyleSheet, View, type ViewInstance } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { captureRef } from 'react-native-view-shot';

import { haptics } from '@/lib/haptics';
import { formatMoney } from '@/lib/money';
import { services, useDraws, useUser } from '@/services';
import { ME, type Draw } from '@/sim/types';
import { fixed, fonts, radius, space } from '@/theme';

import { Confetti } from './Confetti';
import { ItemImage } from './ItemImage';
import { Logo } from './Logo';
import { Tap } from './Tap';
import { toast } from './Toast';
import { Txt } from './Txt';

function spentOn(draw: Draw, crossCurrency: boolean): number {
  return draw.holders
    .filter((h) => h.buyer === ME)
    .reduce(
      (sum, h) => sum + services.wallet.quote(draw.ticketPrice, h.count, { crossCurrency }).total,
      0,
    );
}

export function WinCelebrationHost() {
  const { draws, creators, now } = useDraws();
  const user = useUser();
  const [since] = useState(now);
  const win = Object.values(draws).find(
    (d) =>
      d.winner === ME &&
      d.status === 'complete' &&
      (d.completedAt ?? 0) >= since &&
      !user.celebrated.includes(d.id),
  );
  if (!win) return null;
  const crossCurrency = (creators[win.creatorId]?.currency ?? 'EUR') !== user.currency;
  return (
    <WinCard
      key={win.id}
      draw={win}
      spent={spentOn(win, crossCurrency)}
      onClose={() => services.user.update({ celebrated: [...user.celebrated, win.id] })}
    />
  );
}

function WinCard({ draw, spent, onClose }: { draw: Draw; spent: number; onClose: () => void }) {
  const card = useRef<ViewInstance>(null);
  const [busy, setBusy] = useState(false);
  const price = formatMoney(spent, { forceDecimals: spent % 100 !== 0 });
  const line = `I won ${draw.item.title} for only ${price}!`;

  const share = async () => {
    if (busy) return;
    setBusy(true);
    haptics.tap();
    try {
      if (Platform.OS !== 'web' && (await Sharing.isAvailableAsync())) {
        const uri = await captureRef(card as never, {
          format: 'png',
          quality: 1,
          result: 'tmpfile',
        });
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          UTI: 'public.png',
          dialogTitle: 'Share your win',
        });
      } else {
        await Share.share({ message: `${line} On Kismo.` });
      }
    } catch {
      toast('Couldn’t open sharing', { body: 'Try again in a moment.', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Animated.View entering={ZoomIn.springify().damping(16).stiffness(180)} style={styles.wrap}>
          <View ref={card} collapsable={false} style={styles.card}>
            <ItemImage image={draw.item.images[0]} style={styles.photo} label={draw.item.title} />
            <View style={styles.body}>
              <Txt variant="label" color={fixed.black}>
                YOU WON
              </Txt>
              <Txt style={styles.headline} color={fixed.black}>
                I won {draw.item.title}
              </Txt>
              <Txt variant="subheading" color={fixed.black}>
                for only {price}!
              </Txt>
              <View style={styles.brand}>
                <Logo version="wordmark-black" height={16} />
                <Txt variant="caption" color="rgba(0,0,0,0.6)">
                  Ticket #{draw.winningTicket}
                </Txt>
              </View>
            </View>
          </View>
        </Animated.View>
        <Animated.View entering={FadeIn.delay(250)} style={styles.actions}>
          <Tap
            accessibilityLabel="Share your win"
            onPress={share}
            style={styles.share}
            testID="share-win"
          >
            <Share2 size={20} color={fixed.black} />
            <Txt variant="subheading" color={fixed.black}>
              {busy ? 'Opening…' : 'Share to your story'}
            </Txt>
          </Tap>
          <Tap accessibilityLabel="Close" onPress={onClose} style={styles.close} testID="win-close">
            <X size={22} color={fixed.white} />
          </Tap>
        </Animated.View>
        <Confetti burstKey={`win-${draw.id}`} count={60} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space(3),
    gap: space(2.5),
  },
  wrap: { width: '100%', maxWidth: 360 },
  card: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: fixed.lime },
  photo: { width: '100%', aspectRatio: 1 },
  body: { padding: space(2.5), gap: 4 },
  headline: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 31 },
  brand: {
    marginTop: space(1.5),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actions: {
    width: '100%',
    maxWidth: 360,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
  },
  share: {
    flex: 1,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: fixed.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(1),
  },
  close: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
