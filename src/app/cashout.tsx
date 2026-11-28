import { router } from 'expo-router';
import {
  BadgeCheck,
  Building2,
  Camera,
  Check,
  CreditCard,
  IdCard,
  ScanFace,
  ShieldCheck,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Confetti } from '@/components/Confetti';
import { Money } from '@/components/Money';
import { Screen, TopBar } from '@/components/Screen';
import { Tap } from '@/components/Tap';
import { TextField } from '@/components/TextField';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { haptics } from '@/lib/haptics';
import { convert, currencySymbol, formatMoney, fromCurrency } from '@/lib/money';
import { services, useUser, useWallet } from '@/services';
import { fixed, makeStyles, radius, space, useTheme } from '@/theme';

type IdStep = 'intro' | 'doc' | 'front' | 'selfie' | 'checking' | 'verified' | 'failed';
const docs = [
  { id: 'passport', label: 'Passport' },
  { id: 'id', label: 'ID card' },
  { id: 'licence', label: 'Driving licence' },
];

function Scanner({ round, label, onDone }: { round?: boolean; label: string; onDone: () => void }) {
  const s = useStyles();
  const y = useSharedValue(0);
  useEffect(() => {
    y.set(
      withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, true),
    );
    const t = setTimeout(onDone, 2600);
    return () => clearTimeout(t);
  }, [onDone, y]);
  const line = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value * (round ? 200 : 150) }],
  }));
  return (
    <View style={{ alignItems: 'center', gap: space(2) }}>
      <View style={[s.frame, round && s.frameRound]}>
        {round ? (
          <ScanFace size={64} color="rgba(255,255,255,0.35)" />
        ) : (
          <IdCard size={72} color="rgba(255,255,255,0.35)" />
        )}
        <Animated.View style={[s.scanLine, line]} />
      </View>
      <Txt variant="bodyStrong" align="center">
        {label}
      </Txt>
      <Txt variant="caption" tone="muted" align="center">
        Demo: no camera is used. In the real app this opens your camera.
      </Txt>
    </View>
  );
}

export default function CashOut() {
  const insets = useSafeAreaInsets();
  const s = useStyles();
  const { c } = useTheme();
  const user = useUser();
  const { balance } = useWallet();
  const verified = user.idVerifiedAt != null;
  const [idStep, setIdStep] = useState<IdStep>(verified ? 'verified' : 'intro');
  const [doc, setDoc] = useState('id');
  const [amount, setAmount] = useState(() => (Math.floor(convert(balance) * 100) / 100).toFixed(2));
  const [dest, setDest] = useState<string>(user.defaultCardId ?? 'bank');
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<number | null>(null);

  const amountError = (v: string) => {
    const n = Number(v.replace(',', '.'));
    if (!Number.isFinite(n) || n <= 0) return 'Invalid amount.';
    if (fromCurrency(n) > balance)
      return `Invalid. You have ${formatMoney(balance, { forceDecimals: true })} available.`;
    if (fromCurrency(n) < 500) return `Invalid. The minimum is ${formatMoney(500)}.`;
    return null;
  };

  const check = async () => {
    setIdStep('checking');
    const r = await services.user.verifyIdentity();
    if (r.adult) {
      haptics.success();
      setIdStep('verified');
      toast('You’re verified', { body: 'Thanks! You can cash out any time now.' });
    } else {
      haptics.error();
      setIdStep('failed');
    }
  };

  const cashOut = async () => {
    setShowErrors(true);
    if (amountError(amount)) return haptics.error();
    setBusy(true);
    const cents = fromCurrency(Number(amount.replace(',', '.')));
    await services.wallet.cashOut(cents);
    setBusy(false);
    setSent(cents);
    haptics.success();
  };

  if (sent != null) {
    return (
      <Screen>
        <TopBar title="Cash out" fallback="/profile" />
        <View style={s.center}>
          <Animated.View entering={ZoomIn.springify().damping(12)} style={s.bigIcon}>
            <Check size={44} color={fixed.black} strokeWidth={3} />
          </Animated.View>
          <Txt variant="title" align="center">
            {formatMoney(sent, { forceDecimals: true })} is on its way!
          </Txt>
          <Txt tone="muted" align="center">
            It usually arrives in 1–2 working days. We’ll let you know when it lands.
          </Txt>
          <Button label="Done" onPress={() => router.back()} style={{ alignSelf: 'stretch' }} />
        </View>
        <Confetti burstKey="cashout" count={50} />
      </Screen>
    );
  }

  return (
    <Screen>
      <TopBar title={idStep === 'verified' ? 'Cash out' : 'Quick ID check'} fallback="/profile" />
      <ScrollView
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space(4) }]}
        keyboardShouldPersistTaps="handled"
      >
        {idStep === 'intro' ? (
          <Animated.View entering={FadeInDown.duration(240)} style={{ gap: space(2) }}>
            <View style={s.introIcon}>
              <ShieldCheck size={34} color={c.text} />
            </View>
            <Txt variant="title">One quick check before your first cash out</Txt>
            <Txt tone="muted">
              We need to confirm it’s really you and that you’re 18 or older. It takes about a
              minute and you only do it once.
            </Txt>
            {[
              { icon: IdCard, text: 'A photo of your ID' },
              { icon: ScanFace, text: 'A quick selfie' },
              { icon: BadgeCheck, text: 'Done, you’re verified' },
            ].map((x) => (
              <View key={x.text} style={s.stepRow}>
                <x.icon size={20} color={c.text} />
                <Txt variant="bodyStrong">{x.text}</Txt>
              </View>
            ))}
            <Button label="Start" onPress={() => setIdStep('doc')} testID="id-start" />
          </Animated.View>
        ) : idStep === 'doc' ? (
          <Animated.View entering={FadeIn.duration(200)} style={{ gap: space(1.5) }}>
            <Txt variant="heading">Which ID will you use?</Txt>
            {docs.map((d) => (
              <Tap
                key={d.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: doc === d.id }}
                accessibilityLabel={d.label}
                onPress={() => setDoc(d.id)}
                style={[s.option, doc === d.id && s.optionOn]}
                haptic="tap"
              >
                <IdCard size={20} color={doc === d.id ? c.inverse : c.text} />
                <Txt variant="bodyStrong" color={doc === d.id ? c.inverse : c.text}>
                  {d.label}
                </Txt>
              </Tap>
            ))}
            <Button
              label="Scan my ID"
              icon={Camera}
              onPress={() => setIdStep('front')}
              testID="id-scan"
            />
          </Animated.View>
        ) : idStep === 'front' ? (
          <Scanner label="Hold your ID inside the frame" onDone={() => setIdStep('selfie')} />
        ) : idStep === 'selfie' ? (
          <Scanner round label="Now look at the camera and smile" onDone={check} />
        ) : idStep === 'checking' ? (
          <View style={s.center}>
            <Scanner round label="Checking your details…" onDone={() => {}} />
          </View>
        ) : idStep === 'failed' ? (
          <View style={{ gap: space(2) }}>
            <Txt variant="title">We couldn’t verify you</Txt>
            <Txt tone="muted">
              The birthdate on your profile says you’re under 18. Cash outs are for adults only. If
              that’s a mistake, contact support.
            </Txt>
            <Button label="Back to profile" variant="secondary" onPress={() => router.back()} />
          </View>
        ) : (
          <Animated.View entering={FadeIn.duration(200)} style={{ gap: space(2) }}>
            <View style={s.balanceCard}>
              <Txt variant="label" tone="muted">
                AVAILABLE
              </Txt>
              <Money cents={balance} variant="display" />
              <View style={s.verifiedRow}>
                <BadgeCheck size={14} color={c.text} />
                <Txt variant="caption">ID verified</Txt>
              </View>
            </View>
            <TextField
              label="Amount"
              value={amount}
              onChangeText={(v) => setAmount(v.replace(/[^0-9.,]/g, ''))}
              validate={amountError}
              showErrors={showErrors}
              keyboardType="decimal-pad"
              prefix={currencySymbol()}
              testID="cashout-amount"
            />
            <Txt variant="label" tone="muted">
              SEND TO
            </Txt>
            {[
              ...user.cards.map((card) => ({
                id: card.id,
                icon: CreditCard,
                label: `${card.brand} •••• ${card.last4}`,
                hint: 'Usually instant',
              })),
              {
                id: 'bank',
                icon: Building2,
                label: 'Bank account •••• 4821',
                hint: '1–2 working days',
              },
            ].map((o) => (
              <Tap
                key={o.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: dest === o.id }}
                accessibilityLabel={o.label}
                onPress={() => setDest(o.id)}
                style={[s.option, dest === o.id && s.optionOn]}
                haptic="tap"
              >
                <o.icon size={20} color={dest === o.id ? c.inverse : c.text} />
                <View style={{ flex: 1 }}>
                  <Txt variant="bodyStrong" color={dest === o.id ? c.inverse : c.text}>
                    {o.label}
                  </Txt>
                  <Txt variant="caption" color={dest === o.id ? c.inverse : c.muted}>
                    {o.hint}
                  </Txt>
                </View>
              </Tap>
            ))}
            <Button
              label={`Cash out ${currencySymbol()}${amount || '0'}`}
              onPress={cashOut}
              loading={busy}
              loadingLabel="Sending…"
              testID="cashout-confirm"
            />
            <Txt variant="caption" tone="muted" align="center">
              Demo only. No real money moves.
            </Txt>
          </Animated.View>
        )}
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  content: {
    paddingHorizontal: space(2),
    gap: space(2),
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
    paddingTop: space(1),
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(2),
    padding: space(3),
  },
  bigIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: fixed.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  introIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    backgroundColor: c.surface,
    borderRadius: radius.md,
    padding: space(1.75),
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    minHeight: 60,
    paddingHorizontal: space(2),
    borderRadius: radius.md,
    backgroundColor: c.surface,
    borderWidth: 1.5,
    borderColor: c.border,
  },
  optionOn: { backgroundColor: c.text, borderColor: c.text },
  frame: {
    width: 280,
    height: 180,
    borderRadius: radius.lg,
    backgroundColor: fixed.black,
    borderWidth: 3,
    borderColor: fixed.lime,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  frameRound: { width: 220, height: 220, borderRadius: 110 },
  scanLine: {
    position: 'absolute',
    top: 10,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: fixed.lime,
    opacity: 0.85,
  },
  balanceCard: { backgroundColor: c.surface, borderRadius: radius.lg, padding: space(2.5), gap: 4 },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
}));
