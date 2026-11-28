import { router } from 'expo-router';
import {
  BarChart3,
  ChevronRight,
  HeartHandshake,
  Info,
  Radio,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Coins } from '@/components/Coins';
import { DemoBadge } from '@/components/DemoBadge';
import { Logo } from '@/components/Logo';
import { Tap } from '@/components/Tap';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { categoryLabel } from '@/data/categories';
import { services, useUser, useWallet } from '@/services';
import { colors, radius, space } from '@/theme';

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
  return (
    <Tap
      accessibilityLabel={title}
      accessibilityHint={hint}
      onPress={onPress}
      style={styles.row}
      scaleTo={0.98}
      testID={testID}
    >
      <View style={styles.rowIcon}>
        <Icon size={20} color={colors.text} strokeWidth={1.9} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="bodyStrong">{title}</Txt>
        {hint ? (
          <Txt variant="caption" color={colors.muted} numberOfLines={1}>
            {hint}
          </Txt>
        ) : null}
      </View>
      <ChevronRight size={18} color={colors.muted} />
    </Tap>
  );
}

export default function More() {
  const insets = useSafeAreaInsets();
  const user = useUser();
  const { balance } = useWallet();
  const name = user.name.trim() || 'You';

  const redo = () => {
    services.user.update({ onboarded: false });
    router.replace('/onboarding');
  };

  const reset = () => {
    const run = () => {
      services.user.resetDemo();
      router.replace('/onboarding');
    };
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.('Reset the demo? This clears your answers, tickets and coins.'))
        run();
      return;
    }
    Alert.alert('Reset the demo?', 'This clears your answers, tickets and coins.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: run },
    ]);
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Txt variant="title">More</Txt>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Tap
          accessibilityLabel="Open your profile"
          onPress={() => router.push('/creator/me')}
          style={styles.profile}
          scaleTo={0.98}
        >
          <Avatar name={name} size={56} ring />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt variant="heading" numberOfLines={1}>
              {name}
            </Txt>
            <Txt variant="caption" color={colors.muted} numberOfLines={1}>
              {user.interests.length
                ? user.interests.map(categoryLabel).join(' · ')
                : 'No interests picked'}
            </Txt>
          </View>
          <Coins cents={balance} variant="bodyStrong" decimals={balance % 100 !== 0} />
        </Tap>

        <Txt variant="label" color={colors.muted} style={styles.group}>
          YOUR KISMO
        </Txt>
        <Row
          icon={UserRound}
          title="Your profile"
          hint="Your draws and ratings"
          onPress={() => router.push('/creator/me')}
        />
        <Row
          icon={Radio}
          title="Start a draw"
          hint="Go live and sell tickets"
          onPress={() => router.push('/create')}
        />
        <Row
          icon={Sparkles}
          title="Personalise again"
          hint="Redo your interests and goals"
          onPress={redo}
        />

        <Txt variant="label" color={colors.muted} style={styles.group}>
          SAFETY AND TRUST
        </Txt>
        <Row
          icon={HeartHandshake}
          title="Safer play"
          hint="Limits, breaks and pausing"
          onPress={() => router.push('/safer-play')}
          testID="more-safer-play"
        />
        <Row
          icon={ShieldCheck}
          title="How fair draws work"
          hint="Check any winner yourself"
          onPress={() =>
            toast('Open any draw and tap Verify', {
              body: 'You’ll see the fingerprint, the secret and the winning ticket.',
              tone: 'info',
            })
          }
        />

        <Txt variant="label" color={colors.muted} style={styles.group}>
          DEMO
        </Txt>
        <Row
          icon={BarChart3}
          title="Admin panel"
          hint="Approvals, revenue and simulator speed"
          onPress={() => router.push('/admin')}
          testID="more-admin"
        />
        <Row
          icon={Info}
          title="About this demo"
          hint="Play coins and simulated people only"
          onPress={() =>
            toast('This is a demo', {
              body: 'No real money, payments or ID checks. Everyone else here is simulated.',
              tone: 'info',
            })
          }
        />

        <View style={styles.footer}>
          <Logo version="wordmark-white" height={20} />
          <DemoBadge label="PROTOTYPE" />
        </View>
        <Tap accessibilityLabel="Reset the demo" onPress={reset} style={styles.reset}>
          <RotateCcw size={14} color={colors.muted} />
          <Txt variant="caption" color={colors.muted}>
            Reset demo
          </Txt>
        </Tap>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: space(2), height: 56, justifyContent: 'center' },
  content: { paddingHorizontal: space(2), paddingBottom: space(6), gap: space(1) },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space(2),
  },
  group: { marginTop: space(2), marginBottom: space(0.5) },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: space(1.5),
    minHeight: 64,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(1),
    marginTop: space(4),
  },
  reset: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
  },
});
