import { BellRing, Coffee, Gauge, LifeBuoy, PauseCircle } from 'lucide-react-native';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { DemoBadge } from '@/components/DemoBadge';
import { Screen, TopBar } from '@/components/Screen';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { formatCoins } from '@/lib/money';
import { formatClock } from '@/lib/time';
import { services, useDraws, useUser, useWallet } from '@/services';
import type { SaferPlay } from '@/store/user';
import { colors, radius, space } from '@/theme';

const webThumb = { activeThumbColor: colors.black } as object;

const LIMITS: (number | null)[] = [null, 2_000, 5_000, 10_000, 25_000];
const BREAKS = [
  { label: '24 hours', ms: 24 * 3_600_000 },
  { label: '7 days', ms: 7 * 24 * 3_600_000 },
  { label: '30 days', ms: 30 * 24 * 3_600_000 },
];

function Card({
  icon: Icon,
  title,
  body,
  children,
}: {
  icon: typeof Gauge;
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <View style={styles.icon}>
          <Icon size={20} color={colors.text} strokeWidth={1.9} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="subheading">{title}</Txt>
          <Txt variant="caption" color={colors.muted}>
            {body}
          </Txt>
        </View>
      </View>
      {children}
    </View>
  );
}

export default function SaferPlayScreen() {
  const insets = useSafeAreaInsets();
  const user = useUser();
  const { spentToday } = useWallet();
  const { now } = useDraws();
  const sp = user.saferPlay;
  const set = (patch: Partial<SaferPlay>) =>
    services.user.update({ saferPlay: { ...sp, ...patch } });
  const onBreak = sp.coolOffUntil != null && sp.coolOffUntil > now;

  return (
    <Screen>
      <TopBar title="Safer play" right={<DemoBadge />} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space(4) }]}
      >
        <Txt color={colors.muted}>Stay in control. Changes apply straight away.</Txt>

        <Card
          icon={Gauge}
          title="Daily spending limit"
          body={
            sp.dailyLimit
              ? `${formatCoins(Math.max(0, sp.dailyLimit - spentToday))} of ${formatCoins(sp.dailyLimit)} left today`
              : 'No limit set'
          }
        >
          <View style={styles.wrap}>
            {LIMITS.map((l) => (
              <Chip
                key={String(l)}
                label={l == null ? 'No limit' : formatCoins(l)}
                selected={sp.dailyLimit === l}
                onPress={() => {
                  set({ dailyLimit: l });
                  toast(l == null ? 'Limit removed' : `Daily limit set to ${formatCoins(l)}`);
                }}
              />
            ))}
          </View>
        </Card>

        <Card
          icon={Coffee}
          title="Take a break"
          body={
            onBreak
              ? `On a break until ${formatClock(sp.coolOffUntil!)}. Ticket buying is paused.`
              : 'Pause ticket buying for a while. You can still watch.'
          }
        >
          <View style={styles.wrap}>
            {BREAKS.map((b) => (
              <Chip
                key={b.label}
                label={b.label}
                selected={false}
                onPress={() => {
                  set({ coolOffUntil: Date.now() + b.ms });
                  toast(`Break started for ${b.label}`, { body: 'Ticket buying is paused.' });
                }}
              />
            ))}
            {onBreak ? (
              <Chip label="End break" selected onPress={() => set({ coolOffUntil: null })} />
            ) : null}
          </View>
        </Card>

        <Card
          icon={PauseCircle}
          title="Pause my account"
          body="Stops all ticket buying until you turn it off. The real app adds a minimum 6-month lock."
        >
          <View style={styles.switchRow}>
            <Txt variant="bodyStrong">{sp.selfExcluded ? 'Paused' : 'Off'}</Txt>
            <Switch
              value={sp.selfExcluded}
              onValueChange={(v) => set({ selfExcluded: v })}
              trackColor={{ false: colors.surfaceHigh, true: colors.white }}
              thumbColor={sp.selfExcluded ? colors.black : colors.muted}
              {...webThumb}
              accessibilityLabel="Pause my account"
            />
          </View>
        </Card>

        <Card
          icon={BellRing}
          title="Time reminders"
          body="A gentle nudge after 30 minutes in live draws."
        >
          <View style={styles.switchRow}>
            <Txt variant="bodyStrong">{sp.reminders ? 'On' : 'Off'}</Txt>
            <Switch
              value={sp.reminders}
              onValueChange={(v) => set({ reminders: v })}
              trackColor={{ false: colors.surfaceHigh, true: colors.white }}
              thumbColor={sp.reminders ? colors.black : colors.muted}
              {...webThumb}
              accessibilityLabel="Time reminders"
            />
          </View>
        </Card>

        <View style={styles.help}>
          <LifeBuoy size={18} color={colors.text} />
          <Txt variant="caption" style={{ flex: 1 }}>
            Need to talk to someone? The real app links to free, confidential support in your
            country.
          </Txt>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space(2), gap: space(1.5) },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space(2),
    gap: space(1.5),
  },
  cardHead: { flexDirection: 'row', gap: space(1.5), alignItems: 'flex-start' },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space(1) },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  help: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.lg,
    padding: space(2),
    marginTop: space(1),
  },
});
