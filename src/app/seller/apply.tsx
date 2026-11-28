import { router } from 'expo-router';
import { BadgeCheck, Check, Clock, Store } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Confetti } from '@/components/Confetti';
import { Screen, TopBar } from '@/components/Screen';
import { Tap } from '@/components/Tap';
import { TextField } from '@/components/TextField';
import { Txt } from '@/components/Txt';
import { categories, type CategoryId } from '@/data/categories';
import { haptics } from '@/lib/haptics';
import { checkFullName, checkTiktok } from '@/lib/validate';
import { services, useDraws, useUser } from '@/services';
import { ME } from '@/sim/types';
import { makeStyles, radius, space, useTheme } from '@/theme';

const nameError = (v: string) =>
  checkFullName(v) ? null : 'Invalid. Add your first and last name.';
const tiktokError = (v: string) =>
  checkTiktok(v) ? null : 'Invalid. Use your TikTok handle, like @yourname.';

export default function BecomeSeller() {
  const insets = useSafeAreaInsets();
  const s = useStyles();
  const { c } = useTheme();
  const user = useUser();
  const { creators } = useDraws();
  const status = creators[ME]?.status;
  const [fullName, setFullName] = useState(user.name);
  const [tiktok, setTiktok] = useState('');
  const [cats, setCats] = useState<CategoryId[]>(user.interests.slice(0, 2));
  const [about, setAbout] = useState('');
  const [agree, setAgree] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setShowErrors(true);
    if (nameError(fullName) || tiktokError(tiktok)) return haptics.error();
    if (cats.length === 0) return setHint('Pick at least one thing you’ll sell.');
    if (!agree) return setHint('Please tick the box to agree to the seller rules.');
    setHint(null);
    setBusy(true);
    await services.user.applyAsSeller({ fullName, tiktok, categories: cats, about });
    setBusy(false);
    haptics.success();
  };

  if (user.seller && status) {
    const approved = status === 'approved';
    return (
      <Screen>
        <TopBar title="Become a seller" fallback="/profile" />
        <View style={[s.done, { paddingBottom: insets.bottom + space(3) }]}>
          <Animated.View
            entering={ZoomIn.springify().damping(12)}
            style={[s.doneIcon, approved && { backgroundColor: c.text }]}
          >
            {approved ? (
              <BadgeCheck size={40} color={c.inverse} />
            ) : (
              <Clock size={36} color={c.text} />
            )}
          </Animated.View>
          <Txt variant="title" align="center">
            {approved ? 'You’re a seller now!' : 'Thanks! We’re taking a look'}
          </Txt>
          <Txt tone="muted" align="center">
            {approved
              ? 'Go live with a few items, or list one. We can’t wait to see what you sell.'
              : `We’re checking @${user.seller.tiktok.replace(/^@/, '')}. It usually takes a moment in the demo.`}
          </Txt>
          {approved ? (
            <Button
              label="Start selling"
              icon={Store}
              onPress={() => router.replace('/create')}
              style={{ alignSelf: 'stretch' }}
            />
          ) : null}
        </View>
        {approved ? <Confetti burstKey="seller-approved" count={60} /> : null}
      </Screen>
    );
  }

  return (
    <Screen>
      <TopBar title="Become a seller" fallback="/profile" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          <Animated.View entering={FadeInDown.duration(260)} style={{ gap: 6 }}>
            <Txt variant="title">Sell on Kismo</Txt>
            <Txt tone="muted">
              A quick form and you’re on your way. We use your TikTok to check you’re a real
              creator.
            </Txt>
          </Animated.View>
          <TextField
            label="Full name"
            value={fullName}
            onChangeText={setFullName}
            validate={nameError}
            showErrors={showErrors}
            autoComplete="name"
            placeholder="Alex Morgan"
            testID="seller-name"
          />
          <TextField
            label="TikTok account"
            value={tiktok}
            onChangeText={setTiktok}
            validate={tiktokError}
            showErrors={showErrors}
            placeholder="@yourname"
            testID="seller-tiktok"
          />
          <View style={{ gap: 6 }}>
            <Txt variant="label" tone="muted">
              WHAT WILL YOU SELL?
            </Txt>
            <View style={s.wrap}>
              {categories.map((x) => (
                <Chip
                  key={x.id}
                  small
                  label={x.label}
                  selected={cats.includes(x.id)}
                  onPress={() =>
                    setCats((p) => (p.includes(x.id) ? p.filter((y) => y !== x.id) : [...p, x.id]))
                  }
                />
              ))}
            </View>
          </View>
          <TextField
            label="A line about you (optional)"
            value={about}
            onChangeText={setAbout}
            placeholder="Vintage sneakers, always boxed."
            multiline
            maxLength={140}
          />
          <Tap
            accessibilityRole="checkbox"
            accessibilityState={{ checked: agree }}
            accessibilityLabel="I agree to the seller rules"
            onPress={() => setAgree((v) => !v)}
            style={s.agree}
            haptic="tap"
          >
            <View style={[s.box, agree && s.boxOn]}>
              {agree ? <Check size={14} color={c.inverse} strokeWidth={3} /> : null}
            </View>
            <Txt style={{ flex: 1 }}>
              I own what I sell, ship within 3 days and won’t buy tickets in my own draws.
            </Txt>
          </Tap>
          {hint ? (
            <Txt variant="caption" tone="pink" accessibilityRole="alert">
              {hint}
            </Txt>
          ) : null}
        </ScrollView>
        <View style={[s.footer, { paddingBottom: insets.bottom + space(1.5) }]}>
          <Button
            label="Send application"
            onPress={submit}
            loading={busy}
            loadingLabel="Sending…"
            testID="seller-submit"
          />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  content: {
    paddingHorizontal: space(2),
    gap: space(2.25),
    paddingBottom: space(4),
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space(1) },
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
  footer: {
    paddingHorizontal: space(2),
    paddingTop: space(1.5),
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  done: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(2),
    padding: space(3),
  },
  doneIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
