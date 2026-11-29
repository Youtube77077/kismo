import { router } from 'expo-router';
import { MessageCircle, UserPlus } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Screen, TopBar } from '@/components/Screen';
import { EmptyState } from '@/components/StateViews';
import { Tap } from '@/components/Tap';
import { Txt } from '@/components/Txt';
import { requestCount } from '@/lib/social';
import { formatAgo } from '@/lib/time';
import { useUser } from '@/services';
import { fonts, makeStyles, radius, space, useTheme } from '@/theme';

type Tab = 'chats' | 'requests';

export default function Messages() {
  const insets = useSafeAreaInsets();
  const s = useStyles();
  const { c } = useTheme();
  const user = useUser();
  const [tab, setTab] = useState<Tab>('chats');
  const [openedAt] = useState(() => Date.now());
  const requests = requestCount(user.threads);
  const list = user.threads
    .filter((t) => (tab === 'requests' ? t.status === 'request-in' : t.status !== 'request-in'))
    .filter((t) => tab === 'requests' || t.messages.length > 0)
    .sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <Screen>
      <TopBar
        title="Messages"
        fallback="/home"
        right={
          <Tap
            accessibilityLabel="Friends"
            onPress={() => router.push('/friends')}
            style={s.iconBtn}
            testID="open-friends"
          >
            <UserPlus size={22} color={c.text} />
          </Tap>
        }
      />
      <View style={s.segment} accessibilityRole="tablist">
        {(['chats', 'requests'] as const).map((id) => {
          const on = tab === id;
          return (
            <Tap
              key={id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={id === 'chats' ? 'Chats' : `Requests, ${requests}`}
              onPress={() => setTab(id)}
              style={[s.segBtn, on && s.segOn]}
              testID={`messages-${id}`}
            >
              <Txt
                variant="caption"
                color={on ? c.inverse : c.text}
                style={{ fontFamily: fonts.bold }}
              >
                {id === 'chats' ? 'Chats' : `Requests${requests ? ` · ${requests}` : ''}`}
              </Txt>
            </Tap>
          );
        })}
      </View>
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space(4) }]}>
        {list.length === 0 ? (
          <EmptyState
            icon={MessageCircle}
            title={tab === 'chats' ? 'No messages yet' : 'No requests'}
            body={
              tab === 'chats'
                ? 'Open a seller’s profile and tap Message to start a chat.'
                : 'When someone new messages you, it shows up here first.'
            }
          />
        ) : (
          list.map((t) => {
            const last = t.messages[t.messages.length - 1];
            return (
              <Tap
                key={t.id}
                accessibilityLabel={`Chat with ${t.name}${t.unread ? `, ${t.unread} new` : ''}`}
                onPress={() => router.push(`/messages/${t.id}`)}
                style={s.row}
                scaleTo={0.98}
                testID="thread-row"
              >
                <Avatar name={t.name} size={48} />
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Txt variant="bodyStrong" numberOfLines={1}>
                    {t.name}
                  </Txt>
                  <Txt
                    variant="caption"
                    tone={t.unread ? 'text' : 'muted'}
                    numberOfLines={1}
                    style={t.unread ? { fontFamily: fonts.bold } : undefined}
                  >
                    {t.status === 'request-out'
                      ? 'Request sent · waiting for them to accept'
                      : last
                        ? `${last.from === 'me' ? 'You: ' : ''}${last.text}`
                        : ''}
                  </Txt>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <Txt variant="caption" tone="muted">
                    {formatAgo(Math.max(0, openedAt - t.updatedAt))}
                  </Txt>
                  {t.unread ? <View style={s.dot} /> : null}
                </View>
              </Tap>
            );
          })
        )}
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  segment: {
    flexDirection: 'row',
    marginHorizontal: space(2),
    backgroundColor: c.surface,
    borderRadius: radius.pill,
    padding: 4,
    marginBottom: space(1),
  },
  segBtn: {
    flex: 1,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segOn: { backgroundColor: c.text },
  content: { paddingHorizontal: space(2), gap: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    paddingVertical: space(1.25),
  },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.pink },
}));
