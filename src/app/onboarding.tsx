import { router } from 'expo-router';
import { Check, ChevronLeft } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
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
import { ItemArt } from '@/components/ItemArt';
import { Logo } from '@/components/Logo';
import { ProgressBar } from '@/components/ProgressBar';
import { Tap } from '@/components/Tap';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { categories, type CategoryId } from '@/data/categories';
import { haptics } from '@/lib/haptics';
import { services } from '@/services';
import { makeStyles, radius, space, useTheme } from '@/theme';

type Step = 'welcome' | 'age' | 'interests' | 'adult';

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const s = useStyles();
  const { c } = useTheme();
  const [step, setStep] = useState<Step>('welcome');
  const [interests, setInterests] = useState<CategoryId[]>([]);
  const [hint, setHint] = useState<string | null>(null);
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const tileW = (Math.min(width, 560) - space(6) - space(1.25)) / 2;

  const finish = () => {
    if (interests.length === 0) {
      setHint('Pick at least one so we can show you the right things.');
      haptics.warning();
      shake.set(
        withSequence(
          withTiming(-8, { duration: 50 }),
          withTiming(8, { duration: 50 }),
          withTiming(0, { duration: 50 }),
        ),
      );
      return;
    }
    haptics.success();
    services.user.update({ onboarded: true, ageConfirmed: true, interests });
    router.replace('/home');
    setTimeout(
      () => toast('You’re all set', { body: 'Change your interests any time in your profile.' }),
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
              entering={FadeInDown.delay(100 + i * 90).duration(360)}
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
        <View style={s.welcomeBody}>
          <Txt variant="display">Win things you love, live.</Txt>
          <Txt tone="muted">One ticket could be the one. Every draw is provably fair.</Txt>
        </View>
        <View style={s.footer}>
          <Button label="Get started" onPress={() => setStep('age')} testID="onboarding-start" />
          <Txt variant="caption" tone="muted" align="center">
            18+ only
          </Txt>
        </View>
      </View>
    );
  }

  if (step === 'adult') {
    return (
      <View style={[s.screen, { justifyContent: 'center', padding: space(3) }]}>
        <Txt variant="title" align="center">
          Kismo is for adults only
        </Txt>
        <Txt tone="muted" align="center" style={{ marginTop: space(1) }}>
          Come back when you’re 18. We’ll be here.
        </Txt>
        <Button
          label="Go back"
          variant="secondary"
          onPress={() => setStep('age')}
          style={{ marginTop: space(3) }}
        />
      </View>
    );
  }

  return (
    <View style={[s.screen, { paddingTop: insets.top + space(1) }]}>
      <View style={s.topRow}>
        <Tap
          accessibilityLabel="Back"
          onPress={() => setStep(step === 'interests' ? 'age' : 'welcome')}
          style={s.back}
          haptic="tap"
        >
          <ChevronLeft color={c.muted} size={26} />
        </Tap>
        <ProgressBar
          value={step === 'age' ? 0.45 : 0.8}
          height={10}
          style={{ flex: 1 }}
          accessibilityLabel="Setup progress"
        />
        <View style={s.back} />
      </View>

      <ScrollView contentContainerStyle={s.body}>
        <Animated.View
          key={step}
          entering={FadeInRight.duration(240)}
          exiting={FadeOutLeft.duration(160)}
          style={{ gap: space(2) }}
        >
          {step === 'age' ? (
            <>
              <Txt variant="title">Are you 18 or older?</Txt>
              <Tap
                accessibilityLabel="Yes, I’m 18 or older"
                onPress={() => setStep('interests')}
                haptic="light"
                style={s.option}
                testID="age-yes"
              >
                <Txt variant="subheading">Yes, I’m 18 or older</Txt>
                <Check size={20} color={c.text} />
              </Tap>
              <Tap
                accessibilityLabel="No"
                onPress={() => setStep('adult')}
                haptic="tap"
                style={s.option}
              >
                <Txt variant="subheading">No</Txt>
              </Tap>
              <Txt variant="caption" tone="muted">
                Demo only. The real app checks your ID before your first ticket.
              </Txt>
            </>
          ) : (
            <>
              <View style={{ gap: 4 }}>
                <Txt variant="label" tone="muted">
                  LAST ONE
                </Txt>
                <Txt variant="title">What are you into?</Txt>
                <Txt tone="muted">Pick a few.</Txt>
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
                        scaleTo={0.96}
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

      {step === 'interests' ? (
        <View style={[s.footer, { paddingBottom: insets.bottom + space(2) }]}>
          {hint ? (
            <Txt variant="caption" align="center" accessibilityRole="alert">
              {hint}
            </Txt>
          ) : null}
          <Button
            label={interests.length ? `Continue with ${interests.length}` : 'Continue'}
            onPress={finish}
            testID="onboarding-continue"
          />
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.bg },
  welcomeTop: { paddingHorizontal: space(3) },
  collage: {
    height: 250,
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
  footer: { paddingHorizontal: space(3), gap: space(1.25) },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1),
    paddingHorizontal: space(1),
  },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: space(3), paddingTop: space(3), paddingBottom: space(4) },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 64,
    paddingHorizontal: space(2),
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: c.borderStrong,
    backgroundColor: c.surface,
  },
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
