import { BellRing, Clock, Coffee, Gauge, LifeBuoy, PauseCircle } from 'lucide-react-native';
import { ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { DemoBadge } from '@/components/DemoBadge';
import { Screen, TopBar } from '@/components/Screen';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { formatMoney } from '@/lib/money';
import { formatClock } from '@/lib/time';
import { services, useDraws, useUser, useWallet } from '@/services';
import type { SaferPlay } from '@/store/user';
import { makeStyles, radius, space, useTheme } from '@/theme';

const LIMITS: (number | null)[] = [null, 2_000, 5_000, 10_000, 25_000];
const SCREEN: (number | null)[] = [null, 30, 60, 120, 180];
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
  const styles = useStyles();
  const { c } = useTheme();
  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <View style={styles.icon}>
          <Icon size={20} color={c.text} strokeWidth={1.9} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="subheading">{title}</Txt>
          <Txt variant="caption" color={c.muted}>
            {body}
          </Txt>
        </View>
      </View>
      {children}
    </View>
  );
}

export default function SaferPlayScreen() {
  const styles = useStyles();
  const { c } = useTheme();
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
      <TopBar title="Advanced settings" right={<DemoBadge />} fallback="/profile" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space(4) }]}
      >
        <Txt color={c.muted}>Set your own limits. They’re all off until you turn them on.</Txt>

        <Card
          icon={Gauge}
          title="Daily spending limit"
          body={
            sp.dailyLimit
              ? `${formatMoney(Math.max(0, sp.dailyLimit - spentToday))} of ${formatMoney(sp.dailyLimit)} left today`
              : 'Off'
          }
        >
          <View style={styles.wrap}>
            {LIMITS.map((l) => (
              <Chip
                key={String(l)}
                label={l == null ? 'Off' : formatMoney(l)}
                selected={sp.dailyLimit === l}
                onPress={() => {
                  set({ dailyLimit: l });
                  toast(l == null ? 'Limit removed' : `Daily limit set to ${formatMoney(l)}`);
                }}
              />
            ))}
          </View>
        </Card>

        <Card
          icon={Clock}
          title="Daily screen time"
          body={
            sp.screenMinutes
              ? `${Math.max(0, sp.screenMinutes - Math.floor((user.usage.seconds ?? 0) / 60))} of ${sp.screenMinutes} minutes left today`
              : 'Off'
          }
        >
          <View style={styles.wrap}>
            {SCREEN.map((m) => (
              <Chip
                key={String(m)}
                label={m == null ? 'Off' : m < 60 ? `${m} min` : `${m / 60} h`}
                selected={sp.screenMinutes === m}
                onPress={() => {
                  set({ screenMinutes: m });
                  toast(
                    m == null
                      ? 'Screen time limit off'
                      : `Daily limit set to ${m < 60 ? `${m} minutes` : `${m / 60} hours`}`,
                  );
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
              trackColor={{ false: c.surfaceHigh, true: c.text }}
              thumbColor={sp.selfExcluded ? c.inverse : c.muted}
              {...({ activeThumbColor: c.inverse } as object)}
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
              trackColor={{ false: c.surfaceHigh, true: c.text }}
              thumbColor={sp.reminders ? c.inverse : c.muted}
              {...({ activeThumbColor: c.inverse } as object)}
              accessibilityLabel="Time reminders"
            />
          </View>
        </Card>

        <View style={styles.help}>
          <LifeBuoy size={18} color={c.text} />
          <Txt variant="caption" style={{ flex: 1 }}>
            Need to talk to someone? The real app links to free, confidential support in your
            country.
          </Txt>
        </View>
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  content: { paddingHorizontal: space(2), gap: space(1.5) },
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(2),
    gap: space(1.5),
  },
  cardHead: { flexDirection: 'row', gap: space(1.5), alignItems: 'flex-start' },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: c.surfaceHigh,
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
    borderColor: c.borderStrong,
    borderRadius: radius.lg,
    padding: space(2),
    marginTop: space(1),
  },
}));
