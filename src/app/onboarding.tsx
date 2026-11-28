import { router } from 'expo-router';
import {
  Check,
  ChevronLeft,
  Gift,
  ShieldCheck,
  Sparkles,
  Store,
  Trophy,
  type LucideIcon,
} from 'lucide-react-native';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type ScrollViewInstance,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, {
  FadeIn,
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
import { CoinGlyph } from '@/components/Coins';
import { Confetti } from '@/components/Confetti';
import { ItemArt } from '@/components/ItemArt';
import { Logo } from '@/components/Logo';
import { ProgressBar } from '@/components/ProgressBar';
import { Tap } from '@/components/Tap';
import { Txt } from '@/components/Txt';
import { categories } from '@/data/categories';
import { haptics } from '@/lib/haptics';
import { services } from '@/services';
import type { ArtKey, Category } from '@/sim/types';
import type { Goal } from '@/store/user';
import { colors, fonts, radius, space } from '@/theme';

const slides = [
  {
    title: 'Go live. Sell tickets. One winner.',
    art: ['watch-chrono', 'sneaker-high', 'slab'] as ArtKey[],
  },
  { title: 'Every draw is provably fair.' },
  { title: 'Start with 1,000 free demo coins.' },
];

type Step = 'intro' | 'age' | 'interests' | 'goal' | 'name' | 'done';
const questionSteps: Step[] = ['age', 'interests', 'goal', 'name'];

function Intro({ onDone }: { onDone: () => void }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(0);
  const ref = useRef<ScrollViewInstance>(null);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const p = Math.round(e.nativeEvent.contentOffset.x / width);
    if (p !== page) setPage(p);
  };
  const next = () => {
    if (page >= slides.length - 1) onDone();
    else ref.current?.scrollTo({ x: (page + 1) * width, animated: true });
  };
  return (
    <View
      style={[
        styles.flex,
        { paddingTop: insets.top + space(2), paddingBottom: insets.bottom + space(2) },
      ]}
    >
      <View style={styles.introTop}>
        <Logo version="mark-white" height={40} />
        <Tap accessibilityLabel="Skip intro" onPress={onDone} style={styles.skip}>
          <Txt variant="bodyStrong" color={colors.muted}>
            Skip
          </Txt>
        </Tap>
      </View>
      <ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={styles.flex}
      >
        {slides.map((s, i) => (
          <View key={s.title} style={[styles.slide, { width }]}>
            <View style={styles.visual}>
              {i === 0 ? <SlideOne /> : i === 1 ? <SlideTwo /> : <SlideThree />}
            </View>
            <Txt variant="display" style={styles.slideTitle}>
              {s.title}
            </Txt>
          </View>
        ))}
      </ScrollView>
      <View style={styles.introBottom}>
        <View style={styles.dots} accessibilityLabel={`Slide ${page + 1} of ${slides.length}`}>
          {slides.map((s, i) => (
            <View key={s.title} style={[styles.dot, i === page && styles.dotActive]} />
          ))}
        </View>
        <Button
          label={page === slides.length - 1 ? 'Get started' : 'Next'}
          onPress={next}
          testID="onboarding-next"
        />
      </View>
    </View>
  );
}

function SlideOne() {
  const arts: ArtKey[] = ['sneaker-high', 'watch-chrono', 'slab'];
  return (
    <View style={styles.collage}>
      {arts.map((a, i) => (
        <Animated.View
          key={a}
          entering={FadeInDown.delay(120 + i * 90).duration(360)}
          style={[
            styles.tile,
            {
              transform: [{ rotate: `${(i - 1) * 8}deg` }, { translateY: i === 1 ? -18 : 6 }],
              zIndex: i === 1 ? 2 : 1,
            },
          ]}
        >
          <ItemArt art={a} />
        </Animated.View>
      ))}
      <View style={styles.ticketStub}>
        <Txt variant="label" color={colors.onLime}>
          142 / 200 SOLD
        </Txt>
      </View>
    </View>
  );
}

function SlideTwo() {
  return (
    <View style={styles.proofCard}>
      <View style={styles.proofIcon}>
        <ShieldCheck color={colors.black} size={34} strokeWidth={2.2} />
      </View>
      <Txt variant="label" color={colors.muted}>
        LOCKED BEFORE THE DRAW
      </Txt>
      <Txt variant="mono" color={colors.text} numberOfLines={2}>
        9f2c…e81a 4b07 d3c5 77aa 1e90
      </Txt>
      <View style={styles.proofRow}>
        <Check size={16} color={colors.lime} strokeWidth={3} />
        <Txt variant="caption">Anyone can check the winner</Txt>
      </View>
    </View>
  );
}

function SlideThree() {
  return (
    <View style={styles.coinWrap}>
      <CoinGlyph size={96} />
      <Txt variant="display" style={{ fontSize: 56, lineHeight: 60, marginTop: space(2) }}>
        1,000
      </Txt>
      <Txt variant="caption" color={colors.muted}>
        Demo coins. No real money.
      </Txt>
    </View>
  );
}

function OptionCard({
  icon: Icon,
  title,
  hint,
  selected,
  onPress,
  multi,
  index,
}: {
  icon: LucideIcon;
  title: string;
  hint: string;
  selected: boolean;
  onPress: () => void;
  multi?: boolean;
  index: number;
}) {
  return (
    <Animated.View entering={FadeInDown.delay(index * 35).duration(240)}>
      <Tap
        accessibilityLabel={`${title}. ${hint}`}
        accessibilityRole={multi ? 'checkbox' : 'radio'}
        accessibilityState={{ checked: selected }}
        onPress={onPress}
        haptic="tap"
        scaleTo={0.98}
        style={[styles.option, selected && styles.optionSelected]}
      >
        <View style={[styles.optionIcon, selected && { backgroundColor: colors.black }]}>
          <Icon size={22} color={colors.text} strokeWidth={2} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="subheading" color={selected ? colors.black : colors.text}>
            {title}
          </Txt>
          <Txt variant="caption" color={selected ? '#333333' : colors.muted} numberOfLines={2}>
            {hint}
          </Txt>
        </View>
        <View style={[styles.check, selected && styles.checkOn, !multi && { borderRadius: 12 }]}>
          {selected ? <Check size={14} color={colors.white} strokeWidth={3} /> : null}
        </View>
      </Tap>
    </Animated.View>
  );
}

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('intro');
  const [age, setAge] = useState(false);
  const [under, setUnder] = useState(false);
  const [interests, setInterests] = useState<Category[]>([]);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [name, setName] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  const qIndex = questionSteps.indexOf(step);
  const progress = step === 'done' ? 1 : (qIndex + 1) / (questionSteps.length + 1);

  const nudge = (message: string) => {
    setHint(message);
    haptics.warning();
    shake.set(
      withSequence(
        withTiming(-8, { duration: 50 }),
        withTiming(8, { duration: 50 }),
        withTiming(-5, { duration: 50 }),
        withTiming(0, { duration: 50 }),
      ),
    );
  };

  const go = (s: Step) => {
    setHint(null);
    setStep(s);
  };

  const next = () => {
    if (step === 'age') {
      if (!age) return nudge('Tick the box to continue.');
      go('interests');
    } else if (step === 'interests') {
      if (interests.length === 0) return nudge('Pick at least one.');
      go('goal');
    } else if (step === 'goal') {
      if (!goal) return nudge('Pick one to continue.');
      go('name');
    } else if (step === 'name') {
      haptics.success();
      go('done');
    } else if (step === 'done') {
      services.user.update({
        onboarded: true,
        ageConfirmed: true,
        interests,
        goal: goal ?? 'win',
        name: name.trim(),
      });
      router.replace('/home');
    }
  };

  const back = () => {
    const i = questionSteps.indexOf(step);
    if (i <= 0) go('intro');
    else go(questionSteps[i - 1]!);
  };

  if (step === 'intro') {
    return (
      <View style={styles.screen}>
        <Intro onDone={() => go('age')} />
      </View>
    );
  }

  if (under) {
    return (
      <View style={[styles.screen, styles.center, { padding: space(3) }]}>
        <Txt variant="title" align="center">
          Kismo is for adults only
        </Txt>
        <Txt color={colors.muted} align="center" style={{ marginTop: space(1) }}>
          Come back when you’re 18. We’ll be here.
        </Txt>
        <Button
          label="Go back"
          variant="secondary"
          onPress={() => setUnder(false)}
          style={{ marginTop: space(3), alignSelf: 'stretch' }}
        />
      </View>
    );
  }

  const cta =
    step === 'done'
      ? 'Start exploring'
      : step === 'name'
        ? name.trim()
          ? 'Continue'
          : 'Skip for now'
        : 'Continue';
  const leftLabel = step === 'name' ? 'Last one!' : step === 'goal' ? '2 more questions' : null;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.topRow, { paddingTop: insets.top + space(1) }]}>
        {step !== 'done' ? (
          <Tap accessibilityLabel="Back" onPress={back} style={styles.backBtn} haptic="tap">
            <ChevronLeft color={colors.muted} size={26} />
          </Tap>
        ) : (
          <View style={styles.backBtn} />
        )}
        <ProgressBar
          value={progress}
          height={12}
          style={{ flex: 1 }}
          accessibilityLabel="Setup progress"
        />
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Animated.View
          key={step}
          entering={FadeInRight.duration(240)}
          exiting={FadeOutLeft.duration(160)}
          style={{ gap: space(2) }}
        >
          {leftLabel ? (
            <Txt variant="label" color={colors.muted}>
              {leftLabel.toUpperCase()}
            </Txt>
          ) : null}

          {step === 'age' && (
            <>
              <Txt variant="title">First, a quick check.</Txt>
              <Animated.View style={shakeStyle}>
                <OptionCard
                  index={0}
                  icon={ShieldCheck}
                  title="I confirm I’m 18 or older"
                  hint="Kismo is for adults only."
                  selected={age}
                  onPress={() => setAge((v) => !v)}
                  multi
                />
              </Animated.View>
              <Txt variant="caption" color={colors.muted}>
                Demo only. The real app will check your ID before your first ticket.
              </Txt>
            </>
          )}

          {step === 'interests' && (
            <>
              <Txt variant="title">What are you into?</Txt>
              <Txt color={colors.muted}>Pick all that fit.</Txt>
              <Animated.View style={[{ gap: space(1.25) }, shakeStyle]}>
                {categories.map((c, i) => (
                  <OptionCard
                    key={c.id}
                    index={i}
                    icon={c.icon}
                    title={c.label}
                    hint={c.hint}
                    multi
                    selected={interests.includes(c.id)}
                    onPress={() =>
                      setInterests((prev) =>
                        prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id],
                      )
                    }
                  />
                ))}
              </Animated.View>
            </>
          )}

          {step === 'goal' && (
            <>
              <Txt variant="title">Which will you do most?</Txt>
              <Animated.View style={[{ gap: space(1.25) }, shakeStyle]}>
                <OptionCard
                  index={0}
                  icon={Trophy}
                  title="Win things"
                  hint="Grab tickets in live draws"
                  selected={goal === 'win'}
                  onPress={() => setGoal('win')}
                />
                <OptionCard
                  index={1}
                  icon={Store}
                  title="Sell my stuff"
                  hint="Go live and sell tickets for an item"
                  selected={goal === 'sell'}
                  onPress={() => setGoal('sell')}
                />
                <OptionCard
                  index={2}
                  icon={Sparkles}
                  title="A bit of both"
                  hint="Win some, sell some"
                  selected={goal === 'both'}
                  onPress={() => setGoal('both')}
                />
              </Animated.View>
            </>
          )}

          {step === 'name' && (
            <>
              <Txt variant="title">What should we call you?</Txt>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Your first name"
                placeholderTextColor={colors.muted}
                style={styles.input}
                autoFocus
                maxLength={24}
                returnKeyType="done"
                onSubmitEditing={next}
                accessibilityLabel="Your first name"
                autoComplete="given-name"
              />
              <Txt variant="caption" color={colors.muted}>
                Shown in live chat when you grab tickets.
              </Txt>
            </>
          )}

          {step === 'done' && (
            <Animated.View entering={FadeIn.duration(300)} style={styles.done}>
              <View style={styles.doneIcon}>
                <Gift size={40} color={colors.black} strokeWidth={2} />
              </View>
              <Txt variant="display" align="center">
                You’re all set{name.trim() ? `, ${name.trim()}` : ''}.
              </Txt>
              <Txt color={colors.muted} align="center">
                1,000 demo coins are in your wallet.
              </Txt>
            </Animated.View>
          )}
        </Animated.View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + space(2) }]}>
        {hint ? (
          <Txt
            variant="caption"
            align="center"
            accessibilityRole="alert"
            style={{ marginBottom: space(1) }}
          >
            {hint}
          </Txt>
        ) : null}
        <Button label={cta} onPress={next} testID="onboarding-continue" />
        {step === 'age' ? (
          <Tap
            accessibilityLabel="I’m under 18"
            onPress={() => setUnder(true)}
            style={styles.under}
          >
            <Txt variant="caption" color={colors.muted}>
              I’m under 18
            </Txt>
          </Tap>
        ) : null}
      </View>
      {step === 'done' ? <Confetti burstKey="onboarding" count={50} /> : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  introTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space(3),
  },
  skip: { height: 44, justifyContent: 'center', paddingHorizontal: space(1) },
  slide: { paddingHorizontal: space(3), justifyContent: 'center', gap: space(4) },
  visual: { height: 280, alignItems: 'center', justifyContent: 'center' },
  slideTitle: { maxWidth: 360 },
  introBottom: { paddingHorizontal: space(3), gap: space(2.5) },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.borderStrong },
  dotActive: { width: 24, backgroundColor: colors.text },
  collage: {
    width: 320,
    height: 240,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tile: {
    width: 140,
    height: 180,
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginHorizontal: -16,
    borderWidth: 2,
    borderColor: colors.bg,
  },
  ticketStub: {
    position: 'absolute',
    bottom: 0,
    backgroundColor: colors.lime,
    borderRadius: radius.pill,
    paddingHorizontal: space(2),
    paddingVertical: space(1),
    zIndex: 3,
  },
  proofCard: {
    width: 300,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space(3),
    gap: space(1.5),
    borderWidth: 1,
    borderColor: colors.border,
  },
  proofIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space(1),
  },
  proofRow: { flexDirection: 'row', alignItems: 'center', gap: space(1), marginTop: space(1) },
  coinWrap: { alignItems: 'center' },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1),
    paddingHorizontal: space(1),
  },
  backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: space(3), paddingTop: space(3), paddingBottom: space(4) },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    padding: space(2),
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    minHeight: 72,
  },
  optionSelected: { backgroundColor: colors.white, borderColor: colors.white },
  optionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.black, borderColor: colors.black },
  input: {
    height: 60,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: space(2),
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 20,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  done: { alignItems: 'center', gap: space(2), paddingTop: space(6) },
  doneIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: { paddingHorizontal: space(3), paddingTop: space(1) },
  under: { height: 44, alignItems: 'center', justifyContent: 'center', marginTop: space(0.5) },
});
