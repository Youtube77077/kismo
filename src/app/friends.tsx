import { router } from 'expo-router';
import { MessageCircle, Users } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Screen, TopBar } from '@/components/Screen';
import { EmptyState } from '@/components/StateViews';
import { Tap } from '@/components/Tap';
import { Txt } from '@/components/Txt';
import { services, useUser } from '@/services';
import { makeStyles, radius, space, useTheme } from '@/theme';

export default function Friends() {
  const insets = useSafeAreaInsets();
  const s = useStyles();
  const { c } = useTheme();
  const user = useUser();
  const friends = user.friends.filter((f) => f.status === 'friends');
  const pending = user.friends.filter((f) => f.status === 'pending');

  const message = (id: string, name: string) => {
    const threadId = services.user.openThread(id, name);
    router.push(`/messages/${threadId}`);
  };

  return (
    <Screen>
      <TopBar title="Friends" fallback="/profile" />
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space(4) }]}>
        {friends.length + pending.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No friends yet"
            body="Open someone’s profile and tap Add friend. Friends can message you straight away."
            action="Find people live"
            onAction={() => router.navigate('/lives')}
          />
        ) : null}
        {friends.length ? (
          <Txt variant="label" tone="muted">
            FRIENDS · {friends.length}
          </Txt>
        ) : null}
        {friends.map((f) => (
          <View key={f.id} style={s.row}>
            <Tap
              accessibilityLabel={`Open ${f.name} profile`}
              onPress={() => router.push(`/creator/${f.id}`)}
              style={s.person}
            >
              <Avatar name={f.name} size={44} />
              <Txt variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
                {f.name}
              </Txt>
            </Tap>
            <Tap
              accessibilityLabel={`Message ${f.name}`}
              onPress={() => message(f.id, f.name)}
              style={s.msgBtn}
            >
              <MessageCircle size={20} color={c.text} />
            </Tap>
          </View>
        ))}
        {pending.length ? (
          <Txt variant="label" tone="muted" style={{ marginTop: space(2) }}>
            REQUEST SENT
          </Txt>
        ) : null}
        {pending.map((f) => (
          <View key={f.id} style={s.row}>
            <View style={s.person}>
              <Avatar name={f.name} size={44} />
              <View style={{ flex: 1 }}>
                <Txt variant="bodyStrong" numberOfLines={1}>
                  {f.name}
                </Txt>
                <Txt variant="caption" tone="muted">
                  Waiting for them to accept
                </Txt>
              </View>
            </View>
            <Tap
              accessibilityLabel={`Cancel request to ${f.name}`}
              onPress={() => services.user.removeFriend(f.id)}
              style={s.cancel}
            >
              <Txt variant="caption">Cancel</Txt>
            </Tap>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  content: { paddingHorizontal: space(2), gap: space(1) },
  row: { flexDirection: 'row', alignItems: 'center', gap: space(1) },
  person: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    paddingVertical: 6,
  },
  msgBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancel: {
    height: 36,
    paddingHorizontal: space(1.5),
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
