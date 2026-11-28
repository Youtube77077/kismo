import { router } from 'expo-router';
import { Check, ChevronLeft, LocateFixed, MapPin } from 'lucide-react-native';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeInRight,
  FadeOutLeft,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { CountryPicker } from '@/components/CountryPicker';
import { ItemArt } from '@/components/ItemArt';
import { Logo } from '@/components/Logo';
import { ProgressBar } from '@/components/ProgressBar';
import { BirthdayPicker } from '@/components/BirthdayPicker';
import { Tap } from '@/components/Tap';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { categories, type CategoryId } from '@/data/categories';
import { haptics } from '@/lib/haptics';
import { deviceCountry, locateCountry } from '@/lib/location';
import { checkBirthdate } from '@/lib/validate';
import { services } from '@/services';
import { fonts, makeStyles, radius, space, useTheme } from '@/theme';
import { currencyNames, type Country } from '@config/currencies';

type Step = 'welcome' | 'age' | 'place' | 'interests';
const order: Step[] = ['welcome', 'age', 'place', 'interests'];

function toDdMmYyyy(d: Date) {
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function birthError(v: string): string | null {
  if (!v) return 'Pick your birthday first.';
  const r = checkBirthdate(v);
  if (r.ok) return null;
  return r.reason === 'under18'
    ? 'Sorry, you need to be 18 or older to join.'
    : 'That date doesn’t look right.';
}

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const s = useStyles();
  const { c } = useTheme();
  const [step, setStep] = useState<Step>('welcome');
  const [agree, setAgree] = useState(false);
  const [birth, setBirth] = useState('');
  const [birthDate, setBirthDate] = useState<Date | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [country, setCountry] = useState<Country>(() => deviceCountry());
  const [located, setLocated] = useState<'idle' | 'busy' | 'gps' | 'failed'>('idle');
  const [picker, setPicker] = useState(false);
  const [interests, setInterests] = useState<CategoryId[]>([]);
  const [hint, setHint] = useState<string | null>(null);
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const tileW = (Math.min(width, 560) - space(6) - space(1.25)) / 2;

  const nudge = (msg: string) => {
    setHint(msg);
    haptics.warning();
    shake.set(
      withSequence(
        withTiming(-8, { duration: 50 }),
        withTiming(8, { duration: 50 }),
        withTiming(0, { duration: 50 }),
      ),
    );
  };

  const go = (next: Step) => {
    setHint(null);
    setStep(next);
  };

  const continueAge = () => {
    setShowErrors(true);
    const b = checkBirthdate(birth);
    if (!agree) return nudge('Please tick the box to confirm you’re 18 or older.');
    if (!b.ok) return nudge(birthError(birth) ?? 'Check your birthdate.');
    haptics.light();
    go('place');
  };

  const useLocation = async () => {
    setLocated('busy');
    const r = await locateCountry();
    if (r.ok) {
      setCountry(r.country);
      setLocated('gps');
      haptics.success();
    } else {
      setLocated('failed');
    }
  };

  const finish = () => {
    if (interests.length === 0)
      return nudge('Pick at least one so we can show you the good stuff.');
    const b = checkBirthdate(birth);
    haptics.success();
    services.user.update({
      onboarded: true,
      ageConfirmed: true,
      birthdate: b.ok ? b.iso : null,
      country: country.code,
      currency: country.currency,
      interests,
    });
    router.replace('/home');
    setTimeout(
      () => toast('Welcome to Kismo!', { body: 'Your feed is ready. Have fun out there.' }),
      500,
    );
  };

  if (step === 'welcome') {
    return (
      <View
        style={[
          s.screen,
          { paddingTop: insets.top + space(3), paddingBottom: insets.bottom + space(2) },
        ]}
      >
        <View style={s.welcomeTop}>
          <Logo version="mark" height={44} />
        </View>
        <View style={s.collage} accessibilityElementsHidden>
          {(['sneaker-high', 'watch-chrono', 'vinyl'] as const).map((a, i) => (
            <Animated.View
              key={a}
              entering={FadeInDown.delay(100 + i * 90).duration(320)}
              style={[
                s.tile,
                {
                  transform: [{ rotate: `${(i - 1) * 7}deg` }, { translateY: i === 1 ? -14 : 6 }],
                  zIndex: i === 1 ? 2 : 1,
                },
              ]}
            >
              <ItemArt art={a} />
            </Animated.View>
          ))}
        </View>
        <Animated.View entering={FadeInDown.delay(300).duration(400)} style={s.welcomeBody}>
          <Txt variant="display">Hey there 👋</Txt>
          <Txt variant="title" style={{ marginTop: -space(0.5) }}>
            Win things you love, live.
          </Txt>
          <Txt tone="muted">Let’s get you set up. It takes about 20 seconds.</Txt>
        </Animated.View>
        <View style={s.footer}>
          <Button label="Let’s go" onPress={() => go('age')} testID="onboarding-start" />
        </View>
      </View>
    );
  }

  const idx = order.indexOf(step);
  const progress = [0.25, 0.45, 0.68, 0.88][idx] ?? 0.9;

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[s.topRow, { paddingTop: insets.top + space(1) }]}>
        <Tap
          accessibilityLabel="Back"
          onPress={() => go(order[Math.max(0, idx - 1)]!)}
          style={s.back}
          haptic="tap"
        >
          <ChevronLeft color={c.muted} size={26} />
        </Tap>
        <ProgressBar
          value={progress}
          height={10}
          style={{ flex: 1 }}
          accessibilityLabel="Setup progress"
        />
        <View style={s.back} />
      </View>

      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
        <Animated.View
          key={step}
          entering={FadeInRight.duration(260)}
          exiting={FadeOutLeft.duration(160)}
          style={{ gap: space(2.5) }}
        >
          {step === 'age' ? (
            <>
              <View style={{ gap: 6 }}>
                <Txt variant="title">Nice to meet you!</Txt>
                <Txt tone="muted">Kismo is for grown-ups, so we just need to check one thing.</Txt>
              </View>
              <View style={{ gap: 8 }}>
                <Txt variant="label" tone="muted">
                  YOUR BIRTHDAY
                </Txt>
                <BirthdayPicker
                  value={birthDate}
                  onChange={(d) => {
                    setBirthDate(d);
                    setBirth(toDdMmYyyy(d));
                    setHint(null);
                  }}
                  testID="birthdate"
                />
                {birth && birthError(birth) ? (
                  <Txt variant="caption" tone="pink" accessibilityRole="alert">
                    {birthError(birth)}
                  </Txt>
                ) : showErrors && !birth ? (
                  <Txt variant="caption" tone="pink" accessibilityRole="alert">
                    Pick your birthday first.
                  </Txt>
                ) : null}
              </View>
              <Animated.View style={shakeStyle}>
                <Tap
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: agree }}
                  accessibilityLabel="I confirm I am 18 years or older"
                  onPress={() => {
                    setAgree((v) => !v);
                    setHint(null);
                  }}
                  style={s.agree}
                  haptic="tap"
                  testID="age-agree"
                >
                  <View style={[s.box, agree && s.boxOn]}>
                    {agree ? <Check size={14} color={c.inverse} strokeWidth={3} /> : null}
                  </View>
                  <Txt variant="body" style={{ flex: 1 }}>
                    I confirm I am 18 years or older and agree to the{' '}
                    <Txt variant="bodyStrong" style={{ textDecorationLine: 'underline' }}>
                      terms
                    </Txt>
                    .
                  </Txt>
                </Tap>
              </Animated.View>
              <Txt variant="caption" tone="muted">
                We may ask for ID before you buy or cash out.
              </Txt>
            </>
          ) : step === 'place' ? (
            <>
              <View style={{ gap: 6 }}>
                <Txt variant="title">Where are you shopping from?</Txt>
                <Txt tone="muted">We’ll show every price in your own currency.</Txt>
              </View>
              <View style={s.placeCard}>
                <View style={s.placeIcon}>
                  <MapPin size={22} color={c.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt variant="heading">{country.name}</Txt>
                  <Txt variant="caption" tone="muted">
                    Prices in {currencyNames[country.currency]} ·{' '}
                    {located === 'gps' ? 'from your location' : 'from your phone settings'}
                  </Txt>
                </View>
                {located === 'gps' ? <Check size={20} color={c.text} /> : null}
              </View>
              <Button
                label={located === 'gps' ? 'Location found' : 'Use my location'}
                icon={LocateFixed}
                variant="secondary"
                loading={located === 'busy'}
                loadingLabel="Finding you…"
                onPress={useLocation}
                testID="use-location"
              />
              {located === 'failed' ? (
                <Txt variant="caption" tone="muted">
                  We couldn’t get your location. No worries, pick your country below.
                </Txt>
              ) : (
                <Txt variant="caption" tone="muted">
                  We only use it once to pick your country. Nothing else.
                </Txt>
              )}
              <Tap
                accessibilityLabel="Pick your country"
                onPress={() => setPicker(true)}
                style={s.textLink}
              >
                <Txt variant="bodyStrong" style={{ textDecorationLine: 'underline' }}>
                  Not right? Pick your country
                </Txt>
              </Tap>
            </>
          ) : (
            <>
              <View style={{ gap: 6 }}>
                <Txt variant="label" tone="muted">
                  LAST ONE!
                </Txt>
                <Txt variant="title">What are you into?</Txt>
                <Txt tone="muted">Pick a few and we’ll fill your feed with them.</Txt>
              </View>
              <Animated.View style={[s.grid, shakeStyle]}>
                {categories.map((cat, i) => {
                  const on = interests.includes(cat.id);
                  const Icon = cat.icon;
                  return (
                    <Animated.View key={cat.id} entering={FadeInDown.delay(i * 25).duration(220)}>
                      <Tap
                        accessibilityLabel={cat.label}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: on }}
                        onPress={() => {
                          setHint(null);
                          setInterests((prev) =>
                            prev.includes(cat.id)
                              ? prev.filter((x) => x !== cat.id)
                              : [...prev, cat.id],
                          );
                        }}
                        haptic="tap"
                        scaleTo={0.95}
                        style={[s.interest, { width: tileW }, on && s.interestOn]}
                        testID={`interest-${cat.id}`}
                      >
                        <Icon size={22} color={on ? c.inverse : c.text} strokeWidth={2} />
                        <Txt variant="bodyStrong" color={on ? c.inverse : c.text} numberOfLines={1}>
                          {cat.label}
                        </Txt>
                        {on ? (
                          <View style={s.tick}>
                            <Check size={12} color={c.text} strokeWidth={3} />
                          </View>
                        ) : null}
                      </Tap>
                    </Animated.View>
                  );
                })}
              </Animated.View>
            </>
          )}
        </Animated.View>
      </ScrollView>

      <View style={[s.footer, { paddingBottom: insets.bottom + space(2) }]}>
        {hint ? (
          <Txt
            variant="caption"
            align="center"
            accessibilityRole="alert"
            style={{ fontFamily: fonts.semibold }}
          >
            {hint}
          </Txt>
        ) : null}
        {step === 'age' ? (
          <Button label="Continue" onPress={continueAge} testID="onboarding-continue" />
        ) : null}
        {step === 'place' ? (
          <Button
            label={`Continue with ${country.currency}`}
            onPress={() => go('interests')}
            testID="onboarding-continue"
          />
        ) : null}
        {step === 'interests' ? (
          <Button
            label={interests.length ? `Show me my feed (${interests.length})` : 'Show me my feed'}
            onPress={finish}
            testID="onboarding-continue"
          />
        ) : null}
      </View>
      <CountryPicker
        visible={picker}
        onClose={() => setPicker(false)}
        selected={country.code}
        onPick={(x) => setCountry(x)}
      />
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.bg },
  welcomeTop: { paddingHorizontal: space(3) },
  collage: {
    height: 240,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: space(2),
  },
  tile: {
    width: 128,
    height: 168,
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginHorizontal: -14,
    borderWidth: 3,
    borderColor: c.bg,
  },
  welcomeBody: {
    flex: 1,
    paddingHorizontal: space(3),
    gap: space(1.5),
    justifyContent: 'flex-end',
    paddingBottom: space(3),
  },
  footer: { paddingHorizontal: space(3), gap: space(1.25), paddingTop: space(1) },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1),
    paddingHorizontal: space(1),
  },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  body: {
    paddingHorizontal: space(3),
    paddingTop: space(3),
    paddingBottom: space(4),
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  agree: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space(1.5),
    padding: space(2),
    borderRadius: radius.lg,
    backgroundColor: c.surface,
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: c.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  boxOn: { backgroundColor: c.text, borderColor: c.text },
  placeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    padding: space(2),
    borderRadius: radius.lg,
    backgroundColor: c.surface,
  },
  placeIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textLink: { alignSelf: 'center', height: 44, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space(1.25) },
  interest: {
    height: 92,
    borderRadius: radius.lg,
    padding: space(1.5),
    justifyContent: 'space-between',
    backgroundColor: c.surface,
    borderWidth: 1.5,
    borderColor: c.border,
  },
  interestOn: { backgroundColor: c.text, borderColor: c.text },
  tick: {
    position: 'absolute',
    top: space(1),
    right: space(1),
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: c.inverse,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
