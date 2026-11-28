import { Check } from 'lucide-react-native';
import { View } from 'react-native';

import { formatClock } from '@/lib/time';
import type { DeliveryStage, Draw } from '@/sim/types';
import { radius, space, makeStyles, useTheme } from '@/theme';

import { Txt } from './Txt';

export const stageLabel: Record<DeliveryStage, string> = {
  shipping: 'Seller shipping',
  delivered: 'Delivered',
  paid: 'Seller paid',
};

const order: DeliveryStage[] = ['shipping', 'delivered', 'paid'];

export function StagePill({ stage }: { stage: DeliveryStage }) {
  const { c } = useTheme();
  const styles = useStyles();
  const done = stage === 'paid';
  return (
    <View style={[styles.pill, done && styles.pillDone]}>
      {done ? <Check size={12} color={c.inverse} strokeWidth={3} /> : <View style={styles.pulse} />}
      <Txt variant="label" color={done ? c.inverse : c.text}>
        {stageLabel[stage].toUpperCase()}
      </Txt>
    </View>
  );
}

export function StageBar({ stage }: { stage: DeliveryStage }) {
  const { c } = useTheme();
  const styles = useStyles();
  const idx = order.indexOf(stage);
  return (
    <View style={styles.bar} accessible accessibilityLabel={`Status: ${stageLabel[stage]}`}>
      {order.map((s, i) => (
        <View key={s} style={{ flex: 1, gap: 6 }}>
          <View style={[styles.seg, i <= idx && styles.segOn]} />
          <Txt variant="caption" color={i <= idx ? c.text : c.muted} numberOfLines={1}>
            {stageLabel[s]}
          </Txt>
        </View>
      ))}
    </View>
  );
}

const descriptions: Record<DeliveryStage | 'won', string> = {
  won: 'Drawn live and checked with the published fingerprint.',
  shipping: 'The seller is packing it. Tracked and insured.',
  delivered: 'The parcel arrived. Confirm it’s all good.',
  paid: 'You confirmed it. The seller got their coins.',
};

export function DeliveryTimeline({ draw }: { draw: Draw }) {
  const { c } = useTheme();
  const styles = useStyles();
  const history = draw.delivery?.history ?? [];
  const reached = new Map(history.map((h) => [h.stage, h.at]));
  const steps: { key: DeliveryStage | 'won'; title: string; at?: number }[] = [
    { key: 'won', title: `You won with ticket #${draw.winningTicket}`, at: draw.completedAt },
    ...order.map((s) => ({ key: s, title: stageLabel[s], at: reached.get(s) })),
  ];
  const current = draw.delivery?.stage ?? 'shipping';
  return (
    <View style={styles.timeline}>
      {steps.map((step, i) => {
        const done = step.at != null && !(step.key === current && current !== 'paid');
        const active = step.key === current && current !== 'paid';
        const last = i === steps.length - 1;
        return (
          <View key={step.key} style={styles.step}>
            <View style={styles.rail}>
              <View style={[styles.dot, done && styles.dotDone, active && styles.dotActive]}>
                {done ? <Check size={14} color={c.inverse} strokeWidth={3} /> : null}
              </View>
              {!last ? <View style={[styles.line, done && styles.lineDone]} /> : null}
            </View>
            <View style={styles.stepBody}>
              <View style={styles.stepHead}>
                <Txt
                  variant="subheading"
                  color={step.at != null ? c.text : c.muted}
                  style={{ flexShrink: 1 }}
                >
                  {step.title}
                </Txt>
                {step.at != null ? (
                  <Txt variant="caption" color={c.muted}>
                    {formatClock(step.at)}
                  </Txt>
                ) : null}
              </View>
              {step.at != null || active ? (
                <Txt variant="caption" color={c.muted}>
                  {descriptions[step.key]}
                </Txt>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.borderStrong,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillDone: { backgroundColor: c.text, borderColor: c.text },
  pulse: { width: 6, height: 6, borderRadius: 3, backgroundColor: c.text },
  bar: { flexDirection: 'row', gap: 6 },
  seg: { height: 6, borderRadius: 3, backgroundColor: c.surfaceHigh },
  segOn: { backgroundColor: c.text },
  timeline: { gap: 0 },
  step: { flexDirection: 'row', gap: space(1.5) },
  rail: { alignItems: 'center', width: 28 },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: c.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.bg,
  },
  dotDone: { backgroundColor: c.text, borderColor: c.text },
  dotActive: { borderColor: c.text, borderWidth: 3 },
  line: {
    flex: 1,
    width: 2,
    backgroundColor: c.borderStrong,
    marginVertical: 2,
    minHeight: 24,
  },
  lineDone: { backgroundColor: c.text },
  stepBody: { flex: 1, minWidth: 0, paddingBottom: space(2.5), gap: 2 },
  stepHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space(1),
    minHeight: 28,
  },
}));
