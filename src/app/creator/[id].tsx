import { router, useLocalSearchParams } from 'expo-router';
import {
  BadgeCheck,
  CalendarDays,
  Clock,
  MapPin,
  MessageCircle,
  Radio,
  Star,
  Trophy,
  UserCheck,
  UserPlus,
} from 'lucide-react-native';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { ListingRow } from '@/components/Cards';
import { ItemImage } from '@/components/ItemImage';
import { Screen, TopBar } from '@/components/Screen';
import { Tap } from '@/components/Tap';
import { EmptyState, ErrorState } from '@/components/StateViews';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { categoryLabel } from '@/data/categories';
import { itemTemplates } from '@/data/seed';
import { formatCount } from '@/lib/money';
import { createRng } from '@/lib/rng';
import { formatAgo } from '@/lib/time';
import { services, useDraws, useUser } from '@/services';
import { DAY, MINUTE } from '@/sim/engine';
import { ME } from '@/sim/types';
import { fixed, makeStyles, radius, space, useTheme } from '@/theme';

function Stat({ value, label }: { value: string; label: string }) {
  const styles = useStyles();
  const { c } = useTheme();
  return (
    <View style={styles.stat}>
      <Txt variant="heading">{value}</Txt>
      <Txt variant="caption" color={c.muted}>
        {label}
      </Txt>
    </View>
  );
}

export default function CreatorProfile() {
  const styles = useStyles();
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { creators, draws, shows, now } = useDraws();
  const user = useUser();
  const creator = id ? creators[id] : undefined;
  const isMe = id === ME;
  const following = !!id && user.follows.includes(`creator:${id}`);
  const friend = user.friends.find((f) => f.id === id);

  const liveShow = Object.values(shows).find((x) => x.creatorId === id && x.status === 'live');
  const nextShow = Object.values(shows)
    .filter((x) => x.creatorId === id && x.status === 'scheduled')
    .sort((a, b) => a.startsAt - b.startsAt)[0];
  const listings = useMemo(
    () =>
      Object.values(draws).filter((d) => d.creatorId === id && !d.showId && d.status === 'live'),
    [draws, id],
  );
  const { finished } = useMemo(() => {
    const mine = Object.values(draws).filter((d) => d.creatorId === id);
    return {
      finished: mine
        .filter((d) => d.status === 'complete' || d.status === 'refunded')
        .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)),
    };
  }, [draws, id]);

  const history = useMemo(() => {
    if (!id || isMe) return [];
    const rng = createRng(id.split('').reduce((h, c) => h * 31 + c.charCodeAt(0), 11) >>> 0);
    const own = itemTemplates.filter((t) => t.creatorId === id);
    return Array.from({ length: Math.min(6, own.length * 3) }, (_, i) => {
      const t = own[i % own.length]!;
      return {
        key: `${id}-${i}`,
        title: t.title,
        art: t.art,
        photo: t.photo,
        tickets: t.totalTickets,
        winner: rng.int(1, t.totalTickets),
        minutes: rng.int(18, 95),
        at: now - (i * 2 + rng.int(1, 3)) * DAY - rng.int(0, 600) * MINUTE,
      };
    });
  }, [id, isMe, now]);

  if (!creator && !isMe) {
    return (
      <Screen>
        <TopBar />
        <View style={{ padding: space(2) }}>
          <ErrorState
            title="We couldn’t find this creator"
            fix="They may have left Kismo. Go back and pick another draw."
            onRetry={() => router.replace('/home')}
          />
        </View>
      </Screen>
    );
  }

  const name = creator?.name ?? (user.name.trim() || 'You');
  const completed =
    (creator?.pastDraws ?? 0) + finished.filter((d) => d.status === 'complete').length;

  return (
    <Screen>
      <TopBar title={isMe ? 'Your profile' : creator?.handle} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space(4) }]}
      >
        <Animated.View entering={FadeInDown.duration(260)} style={styles.head}>
          {liveShow ? (
            <Tap
              accessibilityLabel={`${name} is live. Watch now`}
              onPress={() => router.push(`/live/${liveShow.id}`)}
              style={styles.liveTap}
              testID="creator-live"
            >
              <Avatar name={name} size={96} live photo={isMe ? user.photo : undefined} />
              <View style={styles.livePill}>
                <Txt variant="label" color={fixed.white}>
                  LIVE
                </Txt>
              </View>
            </Tap>
          ) : (
            <Avatar name={name} size={88} ring photo={isMe ? user.photo : undefined} />
          )}
          <View style={styles.nameRow}>
            <Txt variant="title" numberOfLines={1} style={{ flexShrink: 1 }}>
              {name}
            </Txt>
            {creator?.verified ? (
              <BadgeCheck
                size={22}
                color={c.text}
                strokeWidth={2.2}
                accessibilityLabel="Verified"
              />
            ) : null}
          </View>
          <View style={styles.metaRow}>
            {creator?.city ? (
              <View style={styles.meta}>
                <MapPin size={14} color={c.muted} />
                <Txt variant="caption" color={c.muted}>
                  {creator.city}
                </Txt>
              </View>
            ) : null}
            <View style={styles.meta}>
              <CalendarDays size={14} color={c.muted} />
              <Txt variant="caption" color={c.muted}>
                Joined {formatAgo(now - (creator?.joinedAt ?? now))}
              </Txt>
            </View>
          </View>
          <Txt align="center" color={c.text} style={styles.bio}>
            {creator?.bio ?? 'New on Kismo.'}
          </Txt>
          {creator?.categories?.length ? (
            <Txt variant="caption" color={c.muted}>
              {creator.categories.map(categoryLabel).join(' · ')}
            </Txt>
          ) : null}
        </Animated.View>

        <View style={styles.stats}>
          <Stat
            value={creator?.rating ? `${creator.rating.toFixed(1)}` : '–'}
            label={creator?.ratingCount ? `${creator.ratingCount} ratings` : 'No ratings yet'}
          />
          <View style={styles.statDivider} />
          <Stat value={formatCount(completed)} label="Completed" />
          <View style={styles.statDivider} />
          <Stat
            value={formatCount((creator?.followers ?? 0) + (following ? 1 : 0))}
            label="Followers"
          />
        </View>

        {isMe ? (
          <Button
            label={creator?.status === 'approved' ? 'Start selling' : 'Become a seller'}
            icon={Radio}
            onPress={() =>
              router.push(creator?.status === 'approved' ? '/create' : '/seller/apply')
            }
          />
        ) : (
          <View style={styles.actionsRow}>
            <Button
              label={following ? 'Following' : 'Follow'}
              variant={following ? 'secondary' : 'inverse'}
              onPress={() => {
                services.user.update({
                  follows: following
                    ? user.follows.filter((f) => f !== `creator:${id}`)
                    : [...user.follows, `creator:${id}`],
                });
                if (!following)
                  toast(`Following ${creator?.name.split(' ')[0]}`, {
                    body: 'You’ll see their shows first.',
                  });
              }}
              style={{ flex: 1 }}
            />
            <Button
              label="Message"
              variant="secondary"
              icon={MessageCircle}
              onPress={() => {
                if (!id || !creator) return;
                const threadId = services.user.openThread(id, creator.handle);
                router.push(`/messages/${threadId}`);
              }}
              style={{ flex: 1 }}
              testID="creator-message"
            />
            <Tap
              accessibilityLabel={
                friend?.status === 'friends'
                  ? 'Friends'
                  : friend
                    ? 'Friend request sent'
                    : 'Add friend'
              }
              onPress={() => {
                if (!id || !creator || friend) return;
                services.user.addFriend(id, creator.handle);
                toast('Friend request sent', {
                  body: `We’ll let you know when ${creator.name.split(' ')[0]} accepts.`,
                });
              }}
              style={[styles.friendBtn, friend?.status === 'friends' && styles.friendOn]}
              testID="creator-add-friend"
            >
              {friend?.status === 'friends' ? (
                <UserCheck size={20} color={c.inverse} />
              ) : friend ? (
                <Clock size={20} color={c.text} />
              ) : (
                <UserPlus size={20} color={c.text} />
              )}
            </Tap>
          </View>
        )}

        {liveShow ? (
          <Txt variant="caption" tone="muted" align="center">
            Live now. Tap the picture to watch.
          </Txt>
        ) : nextShow ? (
          <Txt variant="caption" tone="muted" align="center">
            {nextShow.startsAt - now < 60_000
              ? 'Going live in a moment'
              : `Going live in ${formatAgo(nextShow.startsAt - now).replace(' ago', '')}`}
          </Txt>
        ) : null}

        {listings.length > 0 ? (
          <View style={styles.section}>
            <Txt variant="heading">For sale now</Txt>
            {listings.map((d) => (
              <ListingRow key={d.id} draw={d} creator={creator} />
            ))}
          </View>
        ) : null}

        <View style={styles.section}>
          <Txt variant="heading">Past draws</Txt>
          {finished.length === 0 && history.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title={isMe ? 'Nothing sold yet' : 'Nothing here yet'}
              body={
                isMe
                  ? 'Your finished draws will show up here.'
                  : 'Their finished draws will show up here.'
              }
              action={isMe ? 'Start selling' : undefined}
              onAction={isMe ? () => router.push('/create') : undefined}
            />
          ) : null}
          {finished.map((d) => (
            <View key={d.id} style={styles.past}>
              <ItemImage image={d.item.images[0]} style={styles.pastThumb} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt variant="subheading" numberOfLines={1}>
                  {d.item.title}
                </Txt>
                <Txt variant="caption" color={c.muted}>
                  {d.status === 'refunded'
                    ? 'Refunded'
                    : `${d.ticketsSold} tickets · ticket #${d.winningTicket} won`}{' '}
                  · {formatAgo(now - (d.completedAt ?? now))}
                </Txt>
              </View>
            </View>
          ))}
          {history.map((h) => (
            <View key={h.key} style={styles.past}>
              <ItemImage
                image={h.photo ? { kind: 'photo', photo: h.photo } : { kind: 'art', art: h.art }}
                style={styles.pastThumb}
              />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt variant="subheading" numberOfLines={1}>
                  {h.title}
                </Txt>
                <Txt variant="caption" color={c.muted} numberOfLines={1}>
                  Sold out in {h.minutes} min · ticket #{h.winner} won · {formatAgo(now - h.at)}
                </Txt>
              </View>
              <Star size={14} color={c.text} fill={c.text} />
            </View>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  content: { paddingHorizontal: space(2), gap: space(2.5) },
  head: { alignItems: 'center', gap: space(1) },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: space(1),
    maxWidth: '100%',
  },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space(2) },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bio: { maxWidth: 340 },
  stats: {
    flexDirection: 'row',
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    paddingVertical: space(2),
  },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statDivider: { width: StyleSheet.hairlineWidth, backgroundColor: c.borderStrong },
  section: { gap: space(1.5) },
  past: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(1.25),
  },
  pastThumb: { width: 56, height: 56, borderRadius: radius.sm },
  liveTap: { alignItems: 'center', paddingTop: 8 },
  actionsRow: { flexDirection: 'row', gap: space(1), alignItems: 'center' },
  friendBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  friendOn: { backgroundColor: c.text },
  livePill: {
    marginTop: -12,
    backgroundColor: fixed.pink,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 2,
    borderColor: c.bg,
  },
}));
