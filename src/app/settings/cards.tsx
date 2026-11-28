import { CreditCard, Plus, Star, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Screen, TopBar } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { EmptyState } from '@/components/StateViews';
import { Tap } from '@/components/Tap';
import { TextField } from '@/components/TextField';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { haptics } from '@/lib/haptics';
import { cardBrand, checkExpiry, formatCardInput, formatExpiryInput, luhn } from '@/lib/validate';
import { services, useUser } from '@/services';
import type { SavedCard } from '@/store/user';
import { makeStyles, radius, space, useTheme } from '@/theme';

const nameError = (v: string) =>
  v.trim().length >= 2 ? null : 'Invalid. Add the name on the card.';
const numberError = (v: string) => (luhn(v) ? null : 'Invalid card number.');
const expiryError = (v: string) =>
  checkExpiry(v) ? null : 'Invalid. Use MM/YY and a date in the future.';
const cvcError = (v: string) =>
  /^\d{3,4}$/.test(v) ? null : 'Invalid. 3 or 4 digits on the back.';

export default function CardsScreen() {
  const insets = useSafeAreaInsets();
  const s = useStyles();
  const { c } = useTheme();
  const user = useUser();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setShowErrors(true);
    if (nameError(name) || numberError(number) || expiryError(expiry) || cvcError(cvc)) {
      haptics.error();
      return;
    }
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    const exp = checkExpiry(expiry)!;
    const card: SavedCard = {
      id: `card-${Date.now().toString(36)}`,
      brand: cardBrand(number),
      last4: number.replace(/\D/g, '').slice(-4),
      expMonth: exp.month,
      expYear: exp.year,
      name: name.trim(),
    };
    await services.user.update({
      cards: [...user.cards, card],
      defaultCardId: user.defaultCardId ?? card.id,
    });
    setBusy(false);
    setAdding(false);
    setName('');
    setNumber('');
    setExpiry('');
    setCvc('');
    setShowErrors(false);
    haptics.success();
    toast('Card added', { body: `${card.brand} ending ${card.last4} is ready to use.` });
  };

  const remove = (card: SavedCard) => {
    const cards = user.cards.filter((x) => x.id !== card.id);
    services.user.update({
      cards,
      defaultCardId: user.defaultCardId === card.id ? (cards[0]?.id ?? null) : user.defaultCardId,
    });
    toast('Card removed', { body: `${card.brand} ending ${card.last4}`, tone: 'info' });
  };

  return (
    <Screen>
      <TopBar title="Payment methods" fallback="/profile" />
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space(4) }]}>
        {user.cards.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="No cards yet"
            body="Add a card to top up your balance in a tap."
          />
        ) : (
          user.cards.map((card) => {
            const isDefault = user.defaultCardId === card.id;
            return (
              <Animated.View
                key={card.id}
                layout={LinearTransition.duration(200)}
                entering={FadeInDown.duration(220)}
                exiting={FadeOut.duration(150)}
                style={s.card}
              >
                <View style={s.cardIcon}>
                  <CreditCard size={20} color={c.text} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt variant="bodyStrong">
                    {card.brand} •••• {card.last4}
                  </Txt>
                  <Txt variant="caption" tone="muted">
                    {card.name} · expires {String(card.expMonth).padStart(2, '0')}/
                    {String(card.expYear).slice(-2)}
                    {isDefault ? ' · default' : ''}
                  </Txt>
                </View>
                {!isDefault ? (
                  <Tap
                    accessibilityLabel={`Make ${card.brand} ${card.last4} default`}
                    onPress={() => services.user.update({ defaultCardId: card.id })}
                    style={s.iconBtn}
                    haptic="tap"
                  >
                    <Star size={18} color={c.muted} />
                  </Tap>
                ) : null}
                <Tap
                  accessibilityLabel={`Remove ${card.brand} ${card.last4}`}
                  onPress={() => remove(card)}
                  style={s.iconBtn}
                  haptic="tap"
                >
                  <Trash2 size={18} color={c.muted} />
                </Tap>
              </Animated.View>
            );
          })
        )}
        <Button
          label="Add a card"
          icon={Plus}
          variant={user.cards.length ? 'secondary' : 'primary'}
          onPress={() => setAdding(true)}
          testID="add-card"
        />
        <Txt variant="caption" tone="muted" align="center">
          Demo only. Card numbers are checked but never stored, only the last 4 digits.
        </Txt>
      </ScrollView>

      <Sheet visible={adding} onClose={() => setAdding(false)} label="Add a card">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ gap: space(1.75) }}
        >
          <Txt variant="heading">Add a card</Txt>
          <TextField
            label="Name on card"
            value={name}
            onChangeText={setName}
            validate={nameError}
            showErrors={showErrors}
            autoComplete="cc-name"
            placeholder="Alex Morgan"
          />
          <TextField
            label="Card number"
            value={number}
            onChangeText={(v) => setNumber(formatCardInput(v))}
            validate={numberError}
            showErrors={showErrors}
            keyboardType="number-pad"
            autoComplete="cc-number"
            placeholder="1234 5678 9012 3456"
            maxLength={23}
            testID="card-number"
          />
          <View style={{ flexDirection: 'row', gap: space(1.5) }}>
            <View style={{ flex: 1 }}>
              <TextField
                label="Expiry"
                value={expiry}
                onChangeText={(v) => setExpiry(formatExpiryInput(v))}
                validate={expiryError}
                showErrors={showErrors}
                keyboardType="number-pad"
                autoComplete="cc-exp"
                placeholder="MM/YY"
                maxLength={5}
              />
            </View>
            <View style={{ flex: 1 }}>
              <TextField
                label="CVC"
                value={cvc}
                onChangeText={(v) => setCvc(v.replace(/\D/g, '').slice(0, 4))}
                validate={cvcError}
                showErrors={showErrors}
                keyboardType="number-pad"
                autoComplete="cc-csc"
                placeholder="123"
                secureTextEntry
              />
            </View>
          </View>
          <Button
            label="Save card"
            onPress={save}
            loading={busy}
            loadingLabel="Checking card…"
            testID="save-card"
          />
        </KeyboardAvoidingView>
      </Sheet>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  content: {
    paddingHorizontal: space(2),
    gap: space(1.25),
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(1.5),
  },
  cardIcon: {
    width: 44,
    height: 32,
    borderRadius: 6,
    backgroundColor: c.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
}));
