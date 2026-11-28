import * as ImagePicker from 'expo-image-picker';
import { Redirect, router } from 'expo-router';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  ListPlus,
  Radio,
  Store,
  Timer,
  X,
} from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { ItemImage } from '@/components/ItemImage';
import { Money } from '@/components/Money';
import { goBack } from '@/components/Screen';
import { Tap } from '@/components/Tap';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { categories, categoryById, type CategoryId } from '@/data/categories';
import { haptics } from '@/lib/haptics';
import { allInPrice, maxTicketsPerPerson, projectDraw } from '@/lib/fees';
import { currencySymbol, formatMoney, fromCurrency } from '@/lib/money';
import { services, useDraws } from '@/services';
import { validateDraw, type CreateDrawInput } from '@/sim/engine';
import type { ArtKey, ImageRef, SaleTimer } from '@/sim/types';
import { fonts, makeStyles, radius, space, useTheme } from '@/theme';
import { economics } from '@config/economics';

const demoArt: ArtKey[] = [
  'watch-diver',
  'sneaker-low',
  'slab',
  'bag',
  'headphones',
  'vinyl',
  'perfume',
  'lamp',
  'jacket',
  'guitar',
  'figure',
  'jersey',
];
const TICKET_PRESETS = [100, 200, 500];
const TIMERS: { id: string; label: string; timer: SaleTimer | null }[] = [
  { id: 'none', label: 'No timer', timer: null },
  { id: 'q30', label: '30s quiet', timer: { kind: 'quiet', seconds: 30 } },
  { id: 'q60', label: '60s quiet', timer: { kind: 'quiet', seconds: 60 } },
  { id: 'q120', label: '2 min quiet', timer: { kind: 'quiet', seconds: 120 } },
  { id: 'f180', label: '3 min limit', timer: { kind: 'fixed', seconds: 180 } },
  { id: 'f300', label: '5 min limit', timer: { kind: 'fixed', seconds: 300 } },
  { id: 'f600', label: '10 min limit', timer: { kind: 'fixed', seconds: 600 } },
];
const LISTING_DURATIONS = [
  { label: '30 min', minutes: 30 },
  { label: '1 hour', minutes: 60 },
  { label: '3 hours', minutes: 180 },
];

function move<T>(list: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j]!, next[i]!];
  return next;
}

function parseAmount(text: string): number {
  const n = Number(text.replace(',', '.').replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function timerText(t: SaleTimer | null | undefined) {
  if (!t) return 'No timer';
  if (t.kind === 'quiet') return `Closes after ${t.seconds}s with no sales`;
  return `Closes after ${Math.round(t.seconds / 60)} min`;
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
      <Txt variant="label" tone="muted">
        {label.toUpperCase()}
      </Txt>
      {children}
      {error ? (
        <Animated.View entering={FadeIn.duration(150)}>
          <Txt variant="caption" tone="pink" accessibilityRole="alert">
            {error}
          </Txt>
        </Animated.View>
      ) : hint ? (
        <Txt variant="caption" tone="muted">
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

function CreateForm() {
  const insets = useSafeAreaInsets();
  const s = useStyles();
  const { c } = useTheme();
  const scroll = useRef<ScrollViewInstance>(null);
  const [mode, setMode] = useState<'show' | 'listing'>('show');
  const [showTitle, setShowTitle] = useState('');
  const [queue, setQueue] = useState<CreateDrawInput[]>([]);
  const [images, setImages] = useState<ImageRef[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [sub, setSub] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const [price, setPrice] = useState('10');
  const [tickets, setTickets] = useState('200');
  const [noLimit, setNoLimit] = useState(false);
  const [timerId, setTimerId] = useState('q60');
  const [listingMinutes, setListingMinutes] = useState(60);
  const [more, setMore] = useState(false);
  const [minimum, setMinimum] = useState('');
  const [ifNotSoldOut, setIfNotSoldOut] = useState<'refund' | 'run'>('run');
  const [nextCountdown, setNextCountdown] = useState(true);
  const [errors, setErrors] = useState<Partial<Record<keyof CreateDrawInput, string>>>({});
  const [busy, setBusy] = useState(false);

  const priceCents = fromCurrency(parseAmount(price));
  const ticketCount = Math.floor(parseAmount(tickets));
  const valueCents = fromCurrency(parseAmount(value));
  const exampleCount = noLimit ? 200 : ticketCount;
  const projection = useMemo(
    () => projectDraw(priceCents, exampleCount),
    [priceCents, exampleCount],
  );
  const timer = TIMERS.find((t) => t.id === timerId)?.timer ?? null;
  const timers = noLimit ? TIMERS.filter((t) => t.timer?.kind === 'fixed') : TIMERS;
  const formTouched = title.trim().length > 0 || images.length > 0;

  const input: CreateDrawInput = {
    title: title.trim(),
    detail: '',
    category: category ?? 'clothing',
    sub: sub ?? '',
    value: valueCents,
    images,
    ticketPrice: priceCents,
    totalTickets: noLimit ? 0 : ticketCount,
    openEnded: noLimit || undefined,
    minTickets: !noLimit && minimum ? Math.floor(parseAmount(minimum)) || null : null,
    ifNotSoldOut,
    durationMinutes: mode === 'show' ? 20 : listingMinutes,
    timer: mode === 'show' ? timer : null,
  };

  const check = (): boolean => {
    const problem = validateDraw({
      ...input,
      category: category ?? undefined,
      sub: sub ?? undefined,
    });
    if (problem) {
      haptics.error();
      setErrors({ [problem.field]: problem.message });
      if (['title', 'images', 'category'].includes(problem.field))
        scroll.current?.scrollTo({ y: 0, animated: true });
      return false;
    }
    setErrors({});
    return true;
  };

  const resetForm = () => {
    setImages([]);
    setTitle('');
    setValue('');
    setSub(null);
    setMinimum('');
  };

  const addToShow = () => {
    if (!check()) return;
    setQueue((q) => [...q, input]);
    haptics.success();
    toast(`Added to your show`, {
      body: `${queue.length + 1} item${queue.length ? 's' : ''} queued`,
    });
    resetForm();
    scroll.current?.scrollTo({ y: 0, animated: true });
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
        if (asset.fileSize && asset.fileSize > 15_000_000)
          return toast('That photo is too big', { body: 'Pick one under 15 MB.', tone: 'error' });
        setImages((prev) => [{ kind: 'uri' as const, uri: asset.uri }, ...prev].slice(0, 5));
        setErrors((e) => ({ ...e, images: undefined }));
      }
    } catch {
      toast('Couldn’t open your photos', {
        body: 'Allow photo access in Settings, or pick a sample image below.',
        tone: 'error',
      });
    }
  };

  const toggleArt = (art: ArtKey) => {
    haptics.tap();
    setErrors((e) => ({ ...e, images: undefined }));
    setImages((prev) =>
      prev.some((i) => i.kind === 'art' && i.art === art)
        ? prev.filter((i) => !(i.kind === 'art' && i.art === art))
        : [...prev, { kind: 'art' as const, art }].slice(0, 5),
    );
  };

  const submit = async () => {
    if (mode === 'listing') {
      if (!check()) return;
      setBusy(true);
      try {
        const id = await services.draws.createListing(input);
        haptics.success();
        toast('Your listing is up', { body: 'People can buy tickets right away.' });
        router.replace(`/draw/${id}`);
      } finally {
        setBusy(false);
      }
      return;
    }
    let items = queue;
    if (formTouched || queue.length === 0) {
      if (!check()) return;
      items = [...queue, input];
    }
    setBusy(true);
    try {
      const id = await services.draws.createShow(showTitle, items, { nextCountdown });
      haptics.success();
      toast('You’re live!', {
        body: `${items.length} item${items.length > 1 ? 's' : ''} in your show.`,
      });
      router.replace(`/live/${id}`);
    } finally {
      setBusy(false);
    }
  };

  const cat = category ? categoryById(category) : null;
  const totalItems = queue.length + (formTouched ? 1 : 0);

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[s.header, { paddingTop: insets.top + space(1) }]}>
        <Tap
          accessibilityLabel="Close"
          onPress={() => goBack('/home')}
          style={s.iconBtn}
          haptic="tap"
        >
          <X color={c.text} size={24} />
        </Tap>
        <View style={s.headerTitle}>
          <Txt variant="subheading">Start selling</Txt>
        </View>
        <View style={s.iconBtn} />
      </View>

      <ScrollView
        ref={scroll}
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.segment} accessibilityRole="tablist">
          {(
            [
              { id: 'show', label: 'Live show', icon: Radio },
              { id: 'listing', label: 'Listing', icon: Store },
            ] as const
          ).map((m) => {
            const on = mode === m.id;
            const Icon = m.icon;
            return (
              <Tap
                key={m.id}
                accessibilityRole="tab"
                accessibilityLabel={m.label}
                accessibilityState={{ selected: on }}
                onPress={() => setMode(m.id)}
                style={[s.segBtn, on && s.segOn]}
                haptic="tap"
                testID={`mode-${m.id}`}
              >
                <Icon size={16} color={on ? c.inverse : c.text} />
                <Txt
                  variant="caption"
                  color={on ? c.inverse : c.text}
                  style={{ fontFamily: fonts.semibold }}
                >
                  {m.label}
                </Txt>
              </Tap>
            );
          })}
        </View>
        <Txt variant="caption" tone="muted">
          {mode === 'show'
            ? 'Go live and sell several items one after another.'
            : 'List one item. It draws automatically when it sells out or time runs out.'}
        </Txt>

        {mode === 'show' ? (
          <>
            <Field label="Show title">
              <TextInput
                value={showTitle}
                onChangeText={setShowTitle}
                placeholder="e.g. Friday sneaker night"
                placeholderTextColor={c.muted}
                style={s.input}
                maxLength={40}
                accessibilityLabel="Show title"
              />
            </Field>
            {queue.length > 0 ? (
              <View style={{ gap: space(1) }}>
                <Txt variant="label" tone="muted">
                  IN YOUR SHOW · {queue.length}
                </Txt>
                {queue.map((q, i) => (
                  <Animated.View
                    key={`${q.title}-${i}`}
                    layout={LinearTransition.duration(200)}
                    entering={FadeInDown.duration(200)}
                    exiting={FadeOut.duration(150)}
                    style={s.queued}
                  >
                    <Txt variant="label" tone="muted">
                      {i + 1}
                    </Txt>
                    <ItemImage image={q.images[0]} style={s.queuedThumb} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Txt variant="bodyStrong" numberOfLines={1}>
                        {q.title}
                      </Txt>
                      <Txt variant="caption" tone="muted" numberOfLines={1}>
                        {formatMoney(q.ticketPrice)} × {q.openEnded ? 'no limit' : q.totalTickets} ·{' '}
                        {timerText(q.timer)}
                      </Txt>
                    </View>
                    <View style={s.moveCol}>
                      <Tap
                        accessibilityLabel={`Move ${q.title} earlier`}
                        disabled={i === 0}
                        onPress={() => setQueue((all) => move(all, i, -1))}
                        style={[s.moveBtn, i === 0 && { opacity: 0.3 }]}
                        haptic="tap"
                      >
                        <ChevronUp size={16} color={c.text} />
                      </Tap>
                      <Tap
                        accessibilityLabel={`Move ${q.title} later`}
                        disabled={i === queue.length - 1}
                        onPress={() => setQueue((all) => move(all, i, 1))}
                        style={[s.moveBtn, i === queue.length - 1 && { opacity: 0.3 }]}
                        haptic="tap"
                      >
                        <ChevronDown size={16} color={c.text} />
                      </Tap>
                    </View>
                    <Tap
                      accessibilityLabel={`Remove ${q.title}`}
                      onPress={() => setQueue((all) => all.filter((_, j) => j !== i))}
                      style={s.remove}
                    >
                      <X size={16} color={c.muted} />
                    </Tap>
                  </Animated.View>
                ))}
              </View>
            ) : null}
          </>
        ) : null}

        {mode === 'show' ? (
          <Field
            label="Up next countdown"
            hint={
              nextCountdown
                ? 'Viewers see when your next item starts, if the current item has a time limit.'
                : 'Viewers only see what’s up next, without a time.'
            }
          >
            <View style={s.wrap}>
              <Chip
                small
                label="Show when it starts"
                selected={nextCountdown}
                onPress={() => setNextCountdown(true)}
              />
              <Chip
                small
                label="Just show what’s next"
                selected={!nextCountdown}
                onPress={() => setNextCountdown(false)}
              />
            </View>
          </Field>
        ) : null}

        <View style={s.formCard}>
          <Txt variant="heading">
            {mode === 'show' ? (queue.length ? 'Add another item' : 'First item') : 'Your item'}
          </Txt>

          <Field label="Photos" error={errors.images} hint="Up to 5. The first one is the cover.">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.photos}
              style={s.photoScroll}
            >
              <Tap
                accessibilityLabel="Add a photo from your device"
                onPress={pickPhoto}
                style={s.addPhoto}
                haptic="tap"
              >
                <Camera size={22} color={c.text} />
                <Txt variant="caption">Add photo</Txt>
              </Tap>
              {images
                .filter((i) => i.kind === 'uri')
                .map((img, i) => (
                  <Tap
                    key={`u-${i}`}
                    accessibilityLabel="Remove photo"
                    onPress={() => setImages((prev) => prev.filter((p) => p !== img))}
                    style={[s.photo, s.photoOn]}
                  >
                    <ItemImage
                      image={img}
                      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
                    />
                  </Tap>
                ))}
              {demoArt.map((art) => {
                const on = images.some((i) => i.kind === 'art' && i.art === art);
                return (
                  <Tap
                    key={art}
                    accessibilityLabel={`Sample image ${art.replace('-', ' ')}`}
                    accessibilityState={{ selected: on }}
                    onPress={() => toggleArt(art)}
                    style={[s.photo, on && s.photoOn]}
                  >
                    <ItemImage
                      image={{ kind: 'art', art }}
                      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
                    />
                    {on ? (
                      <View style={s.photoCheck}>
                        <Check size={12} color={c.inverse} strokeWidth={3} />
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
              placeholderTextColor={c.muted}
              style={[s.input, errors.title && s.inputError]}
              maxLength={60}
              accessibilityLabel="Item name"
            />
          </Field>

          <Field label="Category" error={errors.category}>
            <View style={s.wrap}>
              {categories.map((x) => (
                <Chip
                  key={x.id}
                  small
                  label={x.label}
                  selected={category === x.id}
                  onPress={() => {
                    setCategory(x.id);
                    setSub(null);
                    setErrors((e) => ({ ...e, category: undefined }));
                  }}
                />
              ))}
            </View>
            {cat ? (
              <Animated.View
                entering={FadeInDown.duration(180)}
                style={[s.wrap, { marginTop: space(0.5) }]}
              >
                {cat.subs.map((x) => (
                  <Chip
                    key={x.id}
                    small
                    label={x.label}
                    selected={sub === x.id}
                    onPress={() => setSub(x.id)}
                  />
                ))}
              </Animated.View>
            ) : null}
          </Field>

          <Field label="What it’s worth" error={errors.value} hint="Helps people see the deal.">
            <View style={[s.inputRow, errors.value && s.inputError]}>
              <Txt tone="muted">{currencySymbol()}</Txt>
              <TextInput
                value={value}
                onChangeText={setValue}
                placeholder="780"
                placeholderTextColor={c.muted}
                keyboardType="decimal-pad"
                style={s.inputFlex}
                accessibilityLabel="Item value"
              />
            </View>
          </Field>

          <Field label="Ticket price" error={errors.ticketPrice}>
            <View style={[s.inputRow, errors.ticketPrice && s.inputError]}>
              <Txt tone="muted">{currencySymbol()}</Txt>
              <TextInput
                value={price}
                onChangeText={setPrice}
                keyboardType="decimal-pad"
                style={s.inputFlex}
                accessibilityLabel="Ticket price"
              />
            </View>
          </Field>

          <Field
            label="How many tickets"
            error={errors.totalTickets}
            hint={
              noLimit
                ? 'Sell as many as people buy. The winner is picked when time runs out.'
                : 'The winner is picked as soon as they’re all sold.'
            }
          >
            <View style={s.wrap}>
              <Chip
                small
                label="Set a number"
                selected={!noLimit}
                onPress={() => setNoLimit(false)}
                testID="limit-number"
              />
              <Chip
                small
                icon={Timer}
                label="No limit, time only"
                selected={noLimit}
                onPress={() => {
                  setNoLimit(true);
                  if (TIMERS.find((t) => t.id === timerId)?.timer?.kind !== 'fixed')
                    setTimerId('f300');
                }}
                testID="limit-none"
              />
            </View>
            {noLimit ? null : (
              <>
                <View style={[s.inputRow, errors.totalTickets && s.inputError]}>
                  <TextInput
                    value={tickets}
                    onChangeText={setTickets}
                    keyboardType="number-pad"
                    style={s.inputFlex}
                    accessibilityLabel="Number of tickets"
                  />
                  <Txt tone="muted">tickets</Txt>
                </View>
                <View style={s.wrap}>
                  {TICKET_PRESETS.map((n) => (
                    <Chip
                      key={n}
                      small
                      label={`${n}`}
                      selected={ticketCount === n}
                      onPress={() => setTickets(String(n))}
                    />
                  ))}
                </View>
              </>
            )}
          </Field>

          {mode === 'show' ? (
            <Field
              label="Sales timer"
              hint={
                timer?.kind === 'quiet'
                  ? 'Restarts every time someone buys. Viewers see it in the last 10 seconds.'
                  : timer
                    ? 'Viewers see a small countdown the whole time.'
                    : 'Sales stay open until it sells out.'
              }
            >
              <View style={s.wrap}>
                {timers.map((t) => (
                  <Chip
                    key={t.id}
                    small
                    icon={t.timer ? Timer : undefined}
                    label={t.label}
                    selected={timerId === t.id}
                    onPress={() => setTimerId(t.id)}
                  />
                ))}
              </View>
            </Field>
          ) : (
            <Field label="Time to sell">
              <View style={s.wrap}>
                {LISTING_DURATIONS.map((d) => (
                  <Chip
                    key={d.minutes}
                    small
                    label={d.label}
                    selected={listingMinutes === d.minutes}
                    onPress={() => setListingMinutes(d.minutes)}
                  />
                ))}
              </View>
            </Field>
          )}

          <View style={s.earnings} accessibilityLabel="Earnings preview">
            <Txt variant="label" tone="muted">
              {noLimit ? 'IF 200 TICKETS SELL' : 'IF IT SELLS OUT'}
            </Txt>
            <View style={s.line}>
              <Txt tone="muted">Total raised</Txt>
              <Money cents={projection.raised} variant="bodyStrong" />
            </View>
            <View style={s.line}>
              <Txt tone="muted">Seller fee ({Math.round(economics.sellerRate * 1000) / 10}%)</Txt>
              <Money cents={-projection.sellerFee} variant="bodyStrong" />
            </View>
            <View style={s.divider} />
            <View style={s.line}>
              <Txt variant="subheading">You receive</Txt>
              <Money cents={projection.sellerReceives} variant="title" />
            </View>
            <Txt variant="caption" tone="muted">
              Buyers pay {formatMoney(allInPrice(priceCents || 100), { forceDecimals: true })} per
              ticket incl. fees. Up to{' '}
              {maxTicketsPerPerson(priceCents || 100, noLimit ? 100_000 : ticketCount || 10)}{' '}
              tickets per person. Paid out once the winner confirms delivery.
            </Txt>
          </View>

          {noLimit ? null : (
            <Tap
              accessibilityLabel={more ? 'Hide more options' : 'Show more options'}
              onPress={() => setMore((m) => !m)}
              style={s.moreBtn}
            >
              <Txt variant="bodyStrong">More options</Txt>
              {more ? (
                <ChevronUp size={18} color={c.text} />
              ) : (
                <ChevronDown size={18} color={c.text} />
              )}
            </Tap>
          )}
          {more && !noLimit ? (
            <Animated.View entering={FadeInDown.duration(200)} style={{ gap: space(2) }}>
              <Field
                label="Minimum to run"
                error={errors.minTickets}
                hint="Leave empty to run with whatever sold."
              >
                <View style={s.inputRow}>
                  <TextInput
                    value={minimum}
                    onChangeText={setMinimum}
                    keyboardType="number-pad"
                    placeholder={String(Math.round((ticketCount || 100) * 0.6))}
                    placeholderTextColor={c.muted}
                    style={s.inputFlex}
                    accessibilityLabel="Minimum tickets"
                  />
                  <Txt tone="muted">tickets</Txt>
                </View>
              </Field>
              <Field label="If it doesn’t sell out">
                <View style={s.wrap}>
                  <Chip
                    small
                    label="Run it anyway"
                    selected={ifNotSoldOut === 'run'}
                    onPress={() => setIfNotSoldOut('run')}
                  />
                  <Chip
                    small
                    label="Refund everyone"
                    selected={ifNotSoldOut === 'refund'}
                    onPress={() => setIfNotSoldOut('refund')}
                  />
                </View>
              </Field>
            </Animated.View>
          ) : null}

          {mode === 'show' ? (
            <Button
              label="Add to show"
              icon={ListPlus}
              variant="secondary"
              onPress={addToShow}
              testID="add-to-show"
            />
          ) : null}
        </View>
      </ScrollView>

      <View style={[s.footer, { paddingBottom: insets.bottom + space(1.5) }]}>
        <Button
          label={
            mode === 'show'
              ? `Go live${totalItems > 1 ? ` with ${totalItems} items` : ''}`
              : 'List it'
          }
          icon={mode === 'show' ? Radio : Store}
          onPress={submit}
          loading={busy}
          loadingLabel={mode === 'show' ? 'Going live…' : 'Listing…'}
          testID="go-live"
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.bg },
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
  content: {
    padding: space(2),
    gap: space(2),
    paddingBottom: space(4),
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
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
  queued: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.25),
    backgroundColor: c.surface,
    borderRadius: radius.md,
    padding: space(1),
  },
  queuedThumb: { width: 44, height: 44, borderRadius: radius.sm },
  moveCol: { gap: 2 },
  moveBtn: {
    width: 32,
    height: 24,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: c.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  remove: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  formCard: {
    gap: space(2.5),
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.lg,
    padding: space(2),
  },
  photoScroll: { marginHorizontal: -space(2) },
  photos: { gap: space(1), paddingHorizontal: space(2) },
  addPhoto: {
    width: 80,
    height: 80,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: c.muted,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  photo: {
    width: 80,
    height: 80,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  photoOn: { borderColor: c.text },
  photoCheck: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: c.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    height: 50,
    borderRadius: radius.md,
    backgroundColor: c.surface,
    paddingHorizontal: space(2),
    color: c.text,
    fontFamily: fonts.medium,
    fontSize: 16,
    borderWidth: 1.5,
    borderColor: c.border,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    borderRadius: radius.md,
    backgroundColor: c.surface,
    paddingHorizontal: space(2),
    borderWidth: 1.5,
    borderColor: c.border,
    gap: space(1),
  },
  inputFlex: {
    flex: 1,
    minWidth: 0,
    height: 48,
    color: c.text,
    fontFamily: fonts.semibold,
    fontSize: 17,
  },
  inputError: { borderColor: c.pinkText },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space(1) },
  twoCol: { flexDirection: 'row', gap: space(1.5) },
  earnings: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(2),
    gap: space(1.25),
  },
  divider: { height: 1, backgroundColor: c.borderStrong },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space(1),
  },
  moreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
  },
  footer: {
    paddingHorizontal: space(2),
    paddingTop: space(1.5),
    borderTopWidth: 1,
    borderTopColor: c.border,
    backgroundColor: c.bg,
  },
}));

export default function CreateScreen() {
  const { creators } = useDraws();
  if (creators.me?.status !== 'approved') return <Redirect href="/seller/apply" />;
  return <CreateForm />;
}
