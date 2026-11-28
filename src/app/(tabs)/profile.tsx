import { router } from 'expo-router';
import {
  BadgeCheck,
  BarChart3,
  Flame,
  CreditCard,
  Globe,
  ChevronRight,
  HeartHandshake,
  Info,
  Moon,
  Pencil,
  Radio,
  ReceiptText,
  RotateCcw,
  Smartphone,
  Sparkles,
  Store,
  Sun,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Platform, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { DemoBadge } from '@/components/DemoBadge';
import { Logo } from '@/components/Logo';
import { Money } from '@/components/Money';
import { Sheet } from '@/components/Sheet';
import { Tap } from '@/components/Tap';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { categoryLabel } from '@/data/categories';
import { haptics } from '@/lib/haptics';
import { badgesFor } from '@/lib/badges';
import { formatMoney } from '@/lib/money';
import { services, useDraws, useUser, useWallet } from '@/services';
import type { Appearance } from '@/theme/provider';
import { fonts, makeStyles, radius, space, useTheme } from '@/theme';

const TOPUPS = [2_000, 5_000, 10_000];

function Row({
  icon: Icon,
  title,
  hint,
  onPress,
  testID,
}: {
  icon: LucideIcon;
  title: string;
  hint?: string;
  onPress: () => void;
  testID?: string;
}) {
  const s = useStyles();
  const { c } = useTheme();
  return (
    <Tap
      accessibilityLabel={title}
      accessibilityHint={hint}
      onPress={onPress}
      style={s.row}
      scaleTo={0.98}
      testID={testID}
    >
      <View style={s.rowIcon}>
        <Icon size={20} color={c.text} strokeWidth={1.9} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="bodyStrong">{title}</Txt>
        {hint ? (
          <Txt variant="caption" tone="muted" numberOfLines={1}>
            {hint}
          </Txt>
        ) : null}
      </View>
      <ChevronRight size={18} color={c.muted} />
    </Tap>
  );
}

const appearanceOptions: { id: Appearance; label: string; icon: LucideIcon }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Smartphone },
];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const s = useStyles();
  const { c } = useTheme();
  const user = useUser();
  const { balance } = useWallet();
  const { creators } = useDraws();
  const sellerStatus = creators.me?.status;
  const { draws } = useDraws();
  const wins = Object.values(draws).filter((d) => d.winner === 'me').length;
  const badges = badgesFor(user, wins, sellerStatus === 'approved');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [sheet, setSheet] = useState(false);
  const [amount, setAmount] = useState(TOPUPS[1]!);
  const [busy, setBusy] = useState(false);
  const display = user.name.trim() || 'Add your name';

  const save = () => {
    services.user.update({ name: name.trim() });
    setEditing(false);
    haptics.success();
  };

  const add = async () => {
    setBusy(true);
    await services.wallet.addFunds(amount);
    setBusy(false);
    setSheet(false);
    haptics.success();
    toast(`${formatMoney(amount)} added`, {
      body: `New balance: ${formatMoney(services.wallet.getSnapshot().balance, { forceDecimals: true })}`,
    });
  };

  const reset = () => {
    const run = () => {
      services.user.resetDemo();
      router.replace('/onboarding');
    };
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.('Reset the demo? This clears your answers, tickets and balance.'))
        run();
      return;
    }
    Alert.alert('Reset the demo?', 'This clears your answers, tickets and balance.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: run },
    ]);
  };

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Txt variant="title">Profile</Txt>
        <DemoBadge />
      </View>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <View style={s.profile}>
          <Avatar name={user.name.trim() || 'You'} size={60} ring />
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
            {editing ? (
              <TextInput
                value={name}
                onChangeText={setName}
                autoFocus
                placeholder="Your first name"
                placeholderTextColor={c.muted}
                style={s.nameInput}
                onSubmitEditing={save}
                onBlur={save}
                maxLength={24}
                accessibilityLabel="Your name"
                returnKeyType="done"
              />
            ) : (
              <Tap
                accessibilityLabel="Edit your name"
                onPress={() => setEditing(true)}
                style={s.nameRow}
              >
                <Txt
                  variant="heading"
                  numberOfLines={1}
                  tone={user.name.trim() ? 'text' : 'muted'}
                  style={{ flexShrink: 1 }}
                >
                  {display}
                </Txt>
                <Pencil size={14} color={c.muted} />
              </Tap>
            )}
            <Txt variant="caption" tone="muted" numberOfLines={1}>
              {user.interests.length
                ? user.interests.map(categoryLabel).join(' · ')
                : 'No interests picked'}
            </Txt>
          </View>
        </View>

        <View style={s.balanceCard}>
          <Txt variant="label" tone="muted">
            BALANCE
          </Txt>
          <Money cents={balance} variant="display" />
          <Txt variant="caption" tone="muted">
            Demo balance. No real payments are made.
          </Txt>
          <View style={{ flexDirection: 'row', gap: space(1), marginTop: space(1) }}>
            <Button
              label="Add funds"
              onPress={() => setSheet(true)}
              testID="add-funds"
              style={{ flex: 1 }}
            />
            <Button
              label="Cash out"
              variant="secondary"
              onPress={() => router.push('/cashout')}
              testID="cash-out"
              style={{ flex: 0.8 }}
            />
          </View>
        </View>

        <View style={s.badgeHead}>
          <Txt variant="label" tone="muted">
            YOUR BADGES · {badges.filter((b) => b.earned).length}/{badges.length}
          </Txt>
          {user.streak.days > 0 ? (
            <View style={s.streakPill}>
              <Flame size={14} color={c.pinkText} fill={c.pinkText} />
              <Txt variant="caption" style={{ fontFamily: fonts.semibold }}>
                {user.streak.days}-day streak
              </Txt>
            </View>
          ) : null}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: space(1), paddingHorizontal: space(2) }}
          style={{ marginHorizontal: -space(2) }}
        >
          {badges.map((b) => (
            <View
              key={b.id}
              style={[s.badge, !b.earned && { opacity: 0.55 }]}
              accessible
              accessibilityLabel={`${b.title}. ${b.earned ? 'Earned' : b.hint}`}
            >
              <View style={[s.badgeIcon, b.earned && { backgroundColor: c.text }]}>
                <b.icon size={20} color={b.earned ? c.inverse : c.muted} />
              </View>
              <Txt variant="caption" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>
                {b.title}
              </Txt>
              {b.earned ? (
                <Txt variant="label" tone="muted">
                  EARNED
                </Txt>
              ) : (
                <View style={s.badgeBar}>
                  <View style={[s.badgeFill, { width: `${Math.round(b.progress * 100)}%` }]} />
                </View>
              )}
            </View>
          ))}
        </ScrollView>

        <Txt variant="label" tone="muted" style={s.group}>
          APPEARANCE
        </Txt>
        <View style={s.segment} accessibilityRole="radiogroup" accessibilityLabel="Appearance">
          {appearanceOptions.map((o) => {
            const on = user.appearance === o.id;
            const Icon = o.icon;
            return (
              <Tap
                key={o.id}
                accessibilityRole="radio"
                accessibilityLabel={o.label}
                accessibilityState={{ checked: on }}
                onPress={() => services.user.update({ appearance: o.id })}
                haptic="tap"
                style={[s.segBtn, on && s.segOn]}
                testID={`appearance-${o.id}`}
              >
                <Icon size={16} color={on ? c.inverse : c.text} />
                <Txt
                  variant="caption"
                  color={on ? c.inverse : c.text}
                  style={{ fontFamily: fonts.semibold }}
                >
                  {o.label}
                </Txt>
              </Tap>
            );
          })}
        </View>

        <Txt variant="label" tone="muted" style={s.group}>
          SELLING
        </Txt>
        {sellerStatus === 'approved' ? (
          <Row
            icon={Radio}
            title="Start selling"
            hint="Go live with several items, or list one"
            onPress={() => router.push('/create')}
            testID="profile-sell"
          />
        ) : (
          <Row
            icon={BadgeCheck}
            title={sellerStatus === 'pending' ? 'Seller application sent' : 'Become a seller'}
            hint={
              sellerStatus === 'pending'
                ? 'We’re taking a look, hang tight'
                : 'Sell your stuff live. Takes a minute.'
            }
            onPress={() => router.push('/seller/apply')}
            testID="profile-become-seller"
          />
        )}
        <Row
          icon={Store}
          title="Your shop"
          hint="Your shows, listings and ratings"
          onPress={() => router.push('/creator/me')}
        />

        <Txt variant="label" tone="muted" style={s.group}>
          ACCOUNT
        </Txt>
        <Row
          icon={CreditCard}
          title="Payment methods"
          hint={
            user.cards.length
              ? `${user.cards.length} card${user.cards.length > 1 ? 's' : ''} saved`
              : 'Add a card'
          }
          onPress={() => router.push('/settings/cards')}
          testID="profile-cards"
        />
        <Row
          icon={Globe}
          title="Currency & country"
          hint={`Prices in ${user.currency}`}
          onPress={() => router.push('/settings/currency')}
          testID="profile-currency"
        />
        <Row
          icon={ReceiptText}
          title="Payments"
          hint="Tickets, refunds and payouts"
          onPress={() => router.navigate({ pathname: '/activity', params: { tab: 'payments' } })}
        />
        <Row
          icon={HeartHandshake}
          title="Advanced settings"
          hint="Spending and screen time limits, breaks"
          onPress={() => router.push('/safer-play')}
          testID="profile-safer-play"
        />
        <Row
          icon={Sparkles}
          title="Personalise again"
          hint="Redo your interests"
          onPress={() => {
            services.user.update({ onboarded: false });
            router.replace('/onboarding');
          }}
        />

        <Txt variant="label" tone="muted" style={s.group}>
          DEMO
        </Txt>
        <Row
          icon={BarChart3}
          title="Admin panel"
          hint="Approvals, revenue and simulator speed"
          onPress={() => router.push('/admin')}
          testID="profile-admin"
        />
        <Row
          icon={Info}
          title="About this demo"
          hint="Simulated people, no real payments"
          onPress={() =>
            toast('This is a demo', {
              body: 'Prices are shown in euros, but no real payments or ID checks happen. Everyone else here is simulated.',
              tone: 'info',
            })
          }
        />

        <View style={s.footer}>
          <Logo version="wordmark" height={18} />
        </View>
        <Tap accessibilityLabel="Reset the demo" onPress={reset} style={s.reset}>
          <RotateCcw size={14} color={c.muted} />
          <Txt variant="caption" tone="muted">
            Reset demo
          </Txt>
        </Tap>
      </ScrollView>

      <Sheet visible={sheet} onClose={() => setSheet(false)} label="Add funds">
        <View style={{ gap: space(2) }}>
          <Txt variant="heading">Add funds</Txt>
          <View style={{ flexDirection: 'row', gap: space(1) }}>
            {TOPUPS.map((a) => (
              <Tap
                key={a}
                accessibilityLabel={formatMoney(a)}
                accessibilityState={{ selected: amount === a }}
                onPress={() => setAmount(a)}
                haptic="tap"
                style={[s.amount, amount === a && s.amountOn]}
              >
                <Txt variant="heading" color={amount === a ? c.inverse : c.text}>
                  {formatMoney(a)}
                </Txt>
              </Tap>
            ))}
          </View>
          <Txt variant="caption" tone="muted">
            Demo only, no card is charged. In the real app this opens a normal card checkout.
          </Txt>
          <Button
            label={`Add ${formatMoney(amount)}`}
            onPress={add}
            loading={busy}
            loadingLabel="Adding…"
            testID="confirm-add-funds"
          />
        </View>
      </Sheet>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1),
    paddingHorizontal: space(2),
    height: 52,
  },
  content: {
    paddingHorizontal: space(2),
    paddingBottom: space(6),
    gap: space(1),
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    paddingVertical: space(1),
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    minHeight: 30,
  },
  nameInput: {
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: c.surface,
    paddingHorizontal: space(1.5),
    color: c.text,
    fontFamily: fonts.semibold,
    fontSize: 18,
  },
  balanceCard: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(2.5),
    gap: 4,
    marginTop: space(1),
  },
  badgeHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space(2),
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: c.surface,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    height: 28,
  },
  badge: {
    width: 104,
    backgroundColor: c.surface,
    borderRadius: radius.md,
    padding: space(1.25),
    gap: 6,
    alignItems: 'flex-start',
  },
  badgeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: c.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeBar: {
    height: 4,
    borderRadius: 2,
    backgroundColor: c.surfaceHigh,
    alignSelf: 'stretch',
    overflow: 'hidden',
  },
  badgeFill: { height: 4, backgroundColor: c.text },
  group: { marginTop: space(2), marginBottom: space(0.5) },
  segment: {
    flexDirection: 'row',
    backgroundColor: c.surface,
    borderRadius: radius.pill,
    padding: 4,
  },
  segBtn: {
    flex: 1,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  segOn: { backgroundColor: c.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    paddingHorizontal: space(1.5),
    minHeight: 64,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: c.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: { alignItems: 'center', marginTop: space(4) },
  reset: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
  },
  amount: {
    flex: 1,
    height: 64,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: c.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountOn: { backgroundColor: c.text, borderColor: c.text },
}));
