import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { Camera, Check, ChevronDown, ChevronUp, Radio, X } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Coins } from '@/components/Coins';
import { DemoBadge } from '@/components/DemoBadge';
import { ItemImage } from '@/components/ItemImage';
import { ProgressBar } from '@/components/ProgressBar';
import { goBack } from '@/components/Screen';
import { Tap } from '@/components/Tap';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { categories } from '@/data/categories';
import { haptics } from '@/lib/haptics';
import { projectDraw } from '@/lib/fees';
import { formatCoins, toCents } from '@/lib/money';
import { services } from '@/services';
import { validateDraw, type CreateDrawInput } from '@/sim/engine';
import type { ArtKey, Category, ImageRef } from '@/sim/types';
import { colors, fonts, radius, space } from '@/theme';
import { economics } from '@config/economics';

const demoArt: ArtKey[] = [
  'watch-diver',
  'sneaker-low',
  'slab',
  'bag',
  'headphones',
  'camera',
  'jacket',
  'console',
  'watch-chrono',
  'booster',
];

const TICKET_PRESETS = [100, 200, 500];
const DURATIONS = [15, 30, 60];

function parseAmount(text: string): number {
  const n = Number(text.replace(',', '.').replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function Field({
  label,
  children,
  error,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  error?: string | null;
  hint?: string;
}) {
  return (
    <View style={{ gap: space(1) }}>
      <Txt variant="label" color={colors.muted}>
        {label.toUpperCase()}
      </Txt>
      {children}
      {error ? (
        <Animated.View entering={FadeIn.duration(150)}>
          <Txt variant="caption" color={colors.pink} accessibilityRole="alert">
            {error}
          </Txt>
        </Animated.View>
      ) : hint ? (
        <Txt variant="caption" color={colors.muted}>
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

export default function CreateDraw() {
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const [images, setImages] = useState<ImageRef[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category | null>(null);
  const [value, setValue] = useState('');
  const [price, setPrice] = useState('10');
  const [tickets, setTickets] = useState('200');
  const [more, setMore] = useState(false);
  const [useMinimum, setUseMinimum] = useState(false);
  const [minimum, setMinimum] = useState('');
  const [ifNotSoldOut, setIfNotSoldOut] = useState<'refund' | 'run'>('refund');
  const [duration, setDuration] = useState(30);
  const [errors, setErrors] = useState<Partial<Record<keyof CreateDrawInput, string>>>({});
  const [busy, setBusy] = useState(false);

  const priceCents = toCents(parseAmount(price));
  const ticketCount = Math.floor(parseAmount(tickets));
  const valueCents = toCents(parseAmount(value));
  const projection = useMemo(() => projectDraw(priceCents, ticketCount), [priceCents, ticketCount]);
  const coverage = valueCents > 0 ? projection.raised / valueCents : 0;

  const input: CreateDrawInput = {
    title: title.trim(),
    detail: '',
    category: category ?? 'tech',
    value: valueCents,
    images,
    ticketPrice: priceCents,
    totalTickets: ticketCount,
    minTickets: useMinimum ? Math.floor(parseAmount(minimum)) || null : null,
    ifNotSoldOut,
    durationMinutes: duration,
  };

  const pickPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
        allowsEditing: true,
        aspect: [4, 3],
      });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        if (asset.fileSize && asset.fileSize > 15_000_000) {
          toast('That photo is too big', { body: 'Pick one under 15 MB.', tone: 'error' });
          return;
        }
        setImages((prev) => [{ kind: 'uri' as const, uri: asset.uri }, ...prev].slice(0, 5));
        setErrors((e) => ({ ...e, images: undefined }));
      }
    } catch {
      toast('Couldn’t open your photos', {
        body: 'Allow photo access in Settings, or pick a demo image below.',
        tone: 'error',
      });
    }
  };

  const toggleArt = (art: ArtKey) => {
    haptics.tap();
    setErrors((e) => ({ ...e, images: undefined }));
    setImages((prev) => {
      const has = prev.some((i) => i.kind === 'art' && i.art === art);
      return has
        ? prev.filter((i) => !(i.kind === 'art' && i.art === art))
        : [...prev, { kind: 'art' as const, art }].slice(0, 5);
    });
  };

  const goLive = async () => {
    const problem = validateDraw({ ...input, category: category ?? undefined });
    if (problem) {
      haptics.error();
      setErrors({ [problem.field]: problem.message });
      if (['title', 'images', 'category'].includes(problem.field))
        scroll.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const id = await services.draws.createDraw(input);
      haptics.success();
      toast('You’re live!', { body: 'Viewers are joining your draw.' });
      router.replace(`/draw/${id}`);
    } catch {
      haptics.error();
      toast('Couldn’t go live', { body: 'Check the form and try again.', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.header, { paddingTop: insets.top + space(1) }]}>
        <Tap
          accessibilityLabel="Close"
          onPress={() => goBack('/home')}
          style={styles.iconBtn}
          haptic="tap"
        >
          <X color={colors.text} size={24} />
        </Tap>
        <View style={styles.headerTitle}>
          <Txt variant="subheading">Start a draw</Txt>
          <DemoBadge />
        </View>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View
          entering={FadeInDown.duration(260)}
          style={styles.preview}
          accessibilityLabel="Preview of your draw"
        >
          <ItemImage image={images[0]} style={styles.previewImage} />
          {images.length === 0 ? (
            <View style={styles.previewEmpty} pointerEvents="none">
              <Camera size={22} color={colors.muted} />
              <Txt variant="caption" color={colors.muted}>
                Your photo shows here
              </Txt>
            </View>
          ) : null}
          <View style={styles.previewBody}>
            <Txt variant="heading" numberOfLines={1} color={title ? colors.text : colors.muted}>
              {title || 'Item name'}
            </Txt>
            <View style={styles.line}>
              <View style={styles.row6}>
                <Coins cents={priceCents} variant="bodyStrong" />
                <Txt variant="caption" color={colors.muted}>
                  per ticket
                </Txt>
              </View>
              <Txt variant="number">
                0
                <Txt variant="number" color={colors.muted}>
                  /{ticketCount || 0}
                </Txt>
              </Txt>
            </View>
            <ProgressBar value={0.04} height={10} />
          </View>
        </Animated.View>

        <Field label="Photos" error={errors.images} hint="Up to 5. The first one is the cover.">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.photos}
            style={styles.photoScroll}
          >
            <Tap
              accessibilityLabel="Add a photo from your device"
              onPress={pickPhoto}
              style={styles.addPhoto}
              haptic="tap"
            >
              <Camera size={22} color={colors.text} />
              <Txt variant="caption">Add photo</Txt>
            </Tap>
            {images
              .filter((i) => i.kind === 'uri')
              .map((img, i) => (
                <Tap
                  key={`u-${i}`}
                  accessibilityLabel="Remove photo"
                  onPress={() => setImages((prev) => prev.filter((p) => p !== img))}
                  style={[styles.photo, styles.photoOn]}
                >
                  <ItemImage image={img} style={StyleSheet.absoluteFill} />
                  <View style={styles.photoCheck}>
                    <Check size={12} color={colors.black} strokeWidth={3} />
                  </View>
                </Tap>
              ))}
            {demoArt.map((art) => {
              const on = images.some((i) => i.kind === 'art' && i.art === art);
              return (
                <Tap
                  key={art}
                  accessibilityLabel={`Demo image ${art.replace('-', ' ')}`}
                  accessibilityState={{ selected: on }}
                  onPress={() => toggleArt(art)}
                  style={[styles.photo, on && styles.photoOn]}
                >
                  <ItemImage image={{ kind: 'art', art }} style={StyleSheet.absoluteFill} />
                  {on ? (
                    <View style={styles.photoCheck}>
                      <Check size={12} color={colors.black} strokeWidth={3} />
                    </View>
                  ) : null}
                </Tap>
              );
            })}
          </ScrollView>
        </Field>

        <Field label="Item name" error={errors.title}>
          <TextInput
            value={title}
            onChangeText={(t) => {
              setTitle(t);
              if (errors.title) setErrors((e) => ({ ...e, title: undefined }));
            }}
            placeholder="e.g. Green-dial diver, 40mm"
            placeholderTextColor={colors.muted}
            style={[styles.input, errors.title && styles.inputError]}
            maxLength={60}
            accessibilityLabel="Item name"
          />
        </Field>

        <Field label="Category" error={errors.category}>
          <View style={styles.wrapRow}>
            {categories.map((c) => (
              <Chip
                key={c.id}
                label={c.label}
                icon={c.icon}
                selected={category === c.id}
                onPress={() => {
                  setCategory(c.id);
                  setErrors((e) => ({ ...e, category: undefined }));
                }}
              />
            ))}
          </View>
        </Field>

        <Field label="What it’s worth" error={errors.value} hint="Helps people see the deal.">
          <View style={[styles.inputRow, errors.value && styles.inputError]}>
            <TextInput
              value={value}
              onChangeText={setValue}
              placeholder="780"
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              style={styles.inputFlex}
              accessibilityLabel="Item value in coins"
            />
            <Txt color={colors.muted}>coins</Txt>
          </View>
        </Field>

        <View style={styles.twoCol}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Field label="Ticket price" error={errors.ticketPrice}>
              <View style={[styles.inputRow, errors.ticketPrice && styles.inputError]}>
                <TextInput
                  value={price}
                  onChangeText={setPrice}
                  keyboardType="decimal-pad"
                  style={styles.inputFlex}
                  accessibilityLabel="Ticket price in coins"
                />
                <Txt color={colors.muted}>coins</Txt>
              </View>
            </Field>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Field label="Tickets" error={errors.totalTickets}>
              <View style={[styles.inputRow, errors.totalTickets && styles.inputError]}>
                <TextInput
                  value={tickets}
                  onChangeText={setTickets}
                  keyboardType="number-pad"
                  style={styles.inputFlex}
                  accessibilityLabel="Number of tickets"
                />
              </View>
            </Field>
          </View>
        </View>
        <View style={styles.wrapRow}>
          {TICKET_PRESETS.map((n) => (
            <Chip
              key={n}
              label={`${n} tickets`}
              selected={ticketCount === n}
              onPress={() => setTickets(String(n))}
            />
          ))}
        </View>

        <View style={styles.earnings} accessibilityLabel="Earnings preview">
          <Txt variant="label" color={colors.muted}>
            IF IT SELLS OUT
          </Txt>
          <View style={styles.line}>
            <Txt color={colors.muted}>Total raised</Txt>
            <Coins cents={projection.raised} variant="bodyStrong" />
          </View>
          <View style={styles.line}>
            <Txt color={colors.muted}>
              Seller fee ({Math.round(economics.sellerRate * 1000) / 10}%)
            </Txt>
            <Coins
              cents={-projection.sellerFee}
              variant="bodyStrong"
              decimals={projection.sellerFee % 100 !== 0}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.line}>
            <Txt variant="subheading">You receive</Txt>
            <Coins
              cents={projection.sellerReceives}
              variant="title"
              decimals={projection.sellerReceives % 100 !== 0}
            />
          </View>
          {valueCents > 0 && projection.raised > 0 ? (
            <Txt variant="caption" color={coverage >= 1 ? colors.text : colors.muted}>
              {coverage >= 1
                ? `That’s ${Math.round(coverage * 100)}% of what it’s worth.`
                : `That’s ${Math.round(coverage * 100)}% of what it’s worth. Raise the price or tickets to cover it.`}
            </Txt>
          ) : null}
          <Txt variant="caption" color={colors.muted}>
            Paid out once the winner confirms delivery.
          </Txt>
        </View>

        <Tap
          accessibilityLabel={more ? 'Hide more options' : 'Show more options'}
          onPress={() => setMore((m) => !m)}
          style={styles.moreBtn}
        >
          <Txt variant="bodyStrong">More options</Txt>
          {more ? (
            <ChevronUp size={18} color={colors.text} />
          ) : (
            <ChevronDown size={18} color={colors.text} />
          )}
        </Tap>
        {more ? (
          <Animated.View
            entering={FadeInDown.duration(220)}
            exiting={FadeOut.duration(120)}
            style={{ gap: space(2.5) }}
          >
            <Field
              label="Minimum to run"
              error={errors.minTickets}
              hint={useMinimum ? undefined : 'Off: the draw runs with whatever sold.'}
            >
              <View style={styles.wrapRow}>
                <Chip
                  label="No minimum"
                  selected={!useMinimum}
                  onPress={() => setUseMinimum(false)}
                />
                <Chip
                  label="Set a minimum"
                  selected={useMinimum}
                  onPress={() => setUseMinimum(true)}
                />
              </View>
              {useMinimum ? (
                <View style={styles.inputRow}>
                  <TextInput
                    value={minimum}
                    onChangeText={setMinimum}
                    keyboardType="number-pad"
                    placeholder={String(Math.round(ticketCount * 0.6) || 100)}
                    placeholderTextColor={colors.muted}
                    style={styles.inputFlex}
                    accessibilityLabel="Minimum tickets"
                  />
                  <Txt color={colors.muted}>tickets</Txt>
                </View>
              ) : null}
            </Field>
            <Field label="If it doesn’t sell out in time">
              <View style={styles.wrapRow}>
                <Chip
                  label="Refund everyone"
                  selected={ifNotSoldOut === 'refund'}
                  onPress={() => setIfNotSoldOut('refund')}
                />
                <Chip
                  label="Run it anyway"
                  selected={ifNotSoldOut === 'run'}
                  onPress={() => setIfNotSoldOut('run')}
                />
              </View>
            </Field>
            <Field label="Time to sell">
              <View style={styles.wrapRow}>
                {DURATIONS.map((d) => (
                  <Chip
                    key={d}
                    label={`${d} min`}
                    selected={duration === d}
                    onPress={() => setDuration(d)}
                  />
                ))}
              </View>
            </Field>
          </Animated.View>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + space(1.5) }]}>
        <Button
          label="Go live"
          icon={Radio}
          onPress={goLive}
          loading={busy}
          loadingLabel="Going live…"
          testID="go-live"
        />
        <Txt variant="caption" color={colors.muted} align="center">
          You’ll receive {formatCoins(projection.sellerReceives)} if all {ticketCount || 0} tickets
          sell.
        </Txt>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space(1),
    paddingBottom: space(1),
  },
  headerTitle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(1),
  },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  content: { padding: space(2), gap: space(2.5), paddingBottom: space(4) },
  preview: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' },
  previewImage: { height: 150 },
  previewEmpty: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  previewBody: { padding: space(2), gap: space(1) },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space(1),
  },
  row6: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  photoScroll: { marginHorizontal: -space(2) },
  photos: { gap: space(1), paddingHorizontal: space(2) },
  addPhoto: {
    width: 84,
    height: 84,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  photo: {
    width: 84,
    height: 84,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  photoOn: { borderColor: colors.white },
  photoCheck: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: space(2),
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: space(2),
    borderWidth: 1.5,
    borderColor: colors.border,
    gap: space(1),
  },
  inputFlex: {
    flex: 1,
    minWidth: 0,
    height: 50,
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 17,
  },
  inputError: { borderColor: colors.pink },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space(1) },
  twoCol: { flexDirection: 'row', gap: space(1.5) },
  earnings: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space(2),
    gap: space(1.25),
    borderWidth: 1,
    borderColor: colors.border,
  },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.borderStrong },
  moreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 48,
  },
  footer: {
    paddingHorizontal: space(2),
    paddingTop: space(1.5),
    gap: space(1),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderStrong,
    backgroundColor: colors.bg,
  },
});
