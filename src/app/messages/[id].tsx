import { router, useLocalSearchParams } from 'expo-router';
import { Send } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Screen, TopBar } from '@/components/Screen';
import { ErrorState } from '@/components/StateViews';
import { Tap } from '@/components/Tap';
import { Txt } from '@/components/Txt';
import { haptics } from '@/lib/haptics';
import { services, useDraws, useUser } from '@/services';
import { fixed, fonts, makeStyles, radius, space, useTheme } from '@/theme';

export default function Conversation() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const s = useStyles();
  const { c } = useTheme();
  const user = useUser();
  const { creators } = useDraws();
  const thread = user.threads.find((t) => t.id === id);
  const [text, setText] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);

  const unread = thread?.unread ?? 0;
  const status = thread?.status;
  useEffect(() => {
    if (id && unread > 0 && status !== 'request-in') services.user.markRead(id);
  }, [id, unread, status]);

  if (!thread) {
    return (
      <Screen>
        <TopBar title="Messages" fallback="/messages" />
        <View style={{ padding: space(2) }}>
          <ErrorState
            title="This chat isn’t here anymore"
            fix="It may have been deleted. Go back to your messages."
            onRetry={() => router.replace('/messages')}
          />
        </View>
      </Screen>
    );
  }

  const creator = creators[thread.personId];
  const send = () => {
    if (!text.trim()) return;
    services.user.sendMessage(thread.id, text);
    setText('');
    haptics.tap();
  };

  return (
    <Screen>
      <TopBar
        title={thread.name}
        fallback="/messages"
        right={
          creator ? (
            <Tap
              accessibilityLabel={`Open ${thread.name} profile`}
              onPress={() => router.push(`/creator/${thread.personId}`)}
              style={{ padding: 6 }}
            >
              <Avatar name={creator.name} size={32} />
            </Tap>
          ) : undefined
        }
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={insets.top + 52}
      >
        <ScrollView
          ref={scroll}
          contentContainerStyle={s.list}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
        >
          {thread.messages.length === 0 ? (
            <View style={s.intro}>
              <Avatar name={creator?.name ?? thread.name} size={64} />
              <Txt variant="heading">{thread.name}</Txt>
              <Txt tone="muted" align="center">
                Say hi. If you’re not friends yet, your first message is sent as a request.
              </Txt>
            </View>
          ) : null}
          {thread.messages.map((m) => (
            <View key={m.id} style={[s.bubble, m.from === 'me' ? s.mine : s.theirs]}>
              <Txt color={m.from === 'me' ? fixed.black : c.text}>{m.text}</Txt>
            </View>
          ))}
          {thread.status === 'request-out' ? (
            <Txt variant="caption" tone="muted" align="center" style={{ marginTop: space(1) }}>
              Message request sent. They’ll see it once they accept.
            </Txt>
          ) : null}
        </ScrollView>

        {thread.status === 'request-in' ? (
          <View style={[s.request, { paddingBottom: insets.bottom + space(1.5) }]}>
            <Txt variant="bodyStrong">{thread.name} wants to message you</Txt>
            <Txt variant="caption" tone="muted">
              They won’t know you’ve seen this until you accept.
            </Txt>
            <View style={{ flexDirection: 'row', gap: space(1) }}>
              <Button
                label="Delete"
                variant="secondary"
                onPress={() => {
                  services.user.deleteThread(thread.id);
                  router.back();
                }}
                style={{ flex: 1 }}
              />
              <Button
                label="Accept"
                onPress={() => {
                  services.user.acceptRequest(thread.id);
                  services.user.markRead(thread.id);
                  haptics.success();
                }}
                style={{ flex: 1 }}
                testID="accept-request"
              />
            </View>
          </View>
        ) : (
          <View style={[s.inputRow, { paddingBottom: insets.bottom + space(1) }]}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Message…"
              placeholderTextColor={c.muted}
              style={s.input}
              onSubmitEditing={send}
              returnKeyType="send"
              accessibilityLabel="Message"
              maxLength={500}
              testID="message-input"
            />
            <Tap accessibilityLabel="Send" onPress={send} style={s.send} testID="message-send">
              <Send size={18} color={fixed.black} />
            </Tap>
          </View>
        )}
      </KeyboardAvoidingView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  list: { padding: space(2), gap: space(1), flexGrow: 1, justifyContent: 'flex-end' },
  intro: { alignItems: 'center', gap: space(1), paddingVertical: space(4) },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: space(1.75),
    paddingVertical: space(1.25),
    borderRadius: 20,
  },
  mine: { alignSelf: 'flex-end', backgroundColor: c.lime, borderBottomRightRadius: 6 },
  theirs: { alignSelf: 'flex-start', backgroundColor: c.surface, borderBottomLeftRadius: 6 },
  request: {
    padding: space(2),
    gap: space(1),
    borderTopWidth: 1,
    borderTopColor: c.border,
    backgroundColor: c.bg,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1),
    paddingHorizontal: space(2),
    paddingTop: space(1),
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  input: {
    flex: 1,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: c.surface,
    paddingHorizontal: space(2),
    color: c.text,
    fontFamily: fonts.regular,
    fontSize: 16,
  },
  send: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: c.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
