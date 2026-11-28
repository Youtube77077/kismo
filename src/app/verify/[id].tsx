import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Copy, Hourglass, ShieldCheck, X } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Screen, TopBar } from '@/components/Screen';
import { ErrorState } from '@/components/StateViews';
import { Tap } from '@/components/Tap';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { verifyDraw, type Verification } from '@/lib/fair';
import { haptics } from '@/lib/haptics';
import { formatClock } from '@/lib/time';
import { useDraws } from '@/services';
import { fixed, fonts, makeStyles, radius, space, useTheme } from '@/theme';

function Mono({
  label,
  value,
  copyable = true,
}: {
  label: string;
  value: string;
  copyable?: boolean;
}) {
  const styles = useStyles();
  const { c } = useTheme();
  return (
    <View style={styles.mono}>
      <View style={styles.monoHead}>
        <Txt variant="label" color={c.muted}>
          {label.toUpperCase()}
        </Txt>
        {copyable ? (
          <Tap
            accessibilityLabel={`Copy ${label}`}
            onPress={async () => {
              await Clipboard.setStringAsync(value);
              haptics.tap();
              toast('Copied', { body: label });
            }}
            style={styles.copy}
          >
            <Copy size={14} color={c.muted} />
          </Tap>
        ) : null}
      </View>
      <Txt variant="mono" selectable>
        {value}
      </Txt>
    </View>
  );
}

function Step({
  n,
  title,
  body,
  children,
  done,
}: {
  n: number;
  title: string;
  body: string;
  children?: React.ReactNode;
  done: boolean;
}) {
  const styles = useStyles();
  const { c } = useTheme();
  return (
    <Animated.View entering={FadeInDown.delay(n * 60).duration(260)} style={styles.step}>
      <View style={styles.stepHead}>
        <View style={[styles.num, done && styles.numDone]}>
          <Txt variant="label" color={done ? c.inverse : c.text}>
            {n}
          </Txt>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="subheading">{title}</Txt>
          <Txt variant="caption" color={c.muted}>
            {body}
          </Txt>
        </View>
      </View>
      {children}
    </Animated.View>
  );
}

function ResultRow({ ok, label, detail }: { ok: boolean; label: string; detail: string }) {
  const styles = useStyles();
  const { c } = useTheme();
  return (
    <View style={styles.result}>
      <View style={[styles.resultIcon, { backgroundColor: ok ? fixed.lime : fixed.pink }]}>
        {ok ? (
          <Check size={16} color={c.inverse} strokeWidth={3} />
        ) : (
          <X size={16} color={c.inverse} strokeWidth={3} />
        )}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="bodyStrong">{label}</Txt>
        <Txt variant="caption" color={c.muted} numberOfLines={1}>
          {detail}
        </Txt>
      </View>
    </View>
  );
}

export default function VerifyScreen() {
  const styles = useStyles();
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { draws } = useDraws();
  const draw = id ? draws[id] : undefined;
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<Verification | null>(null);

  if (!draw) {
    return (
      <Screen>
        <TopBar title="Verify this draw" />
        <View style={{ padding: space(2) }}>
          <ErrorState
            title="This draw isn’t here anymore"
            fix="Open a recent draw from Home or My tickets to check it."
            onRetry={() => router.replace('/home')}
          />
        </View>
      </Screen>
    );
  }

  const revealed =
    draw.status === 'complete' && draw.publicInput != null && draw.winningTicket != null;

  const check = () => {
    if (!revealed) return;
    setChecking(true);
    setResult(null);
    setTimeout(() => {
      const r = verifyDraw({
        serverSeed: draw.serverSeed,
        seedHash: draw.seedHash,
        publicInput: draw.publicInput!,
        ticketCount: draw.ticketsSold,
        winningTicket: draw.winningTicket!,
      });
      setResult(r);
      setChecking(false);
      if (r.valid) haptics.success();
      else haptics.error();
    }, 700);
  };

  return (
    <Screen>
      <TopBar title="Verify this draw" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space(4) }]}
      >
        <View style={styles.intro}>
          <ShieldCheck size={28} color={c.text} />
          <Txt variant="heading" numberOfLines={2}>
            {draw.item.title}
          </Txt>
          <Txt color={c.muted}>
            Nobody, not even Kismo, can change the winner once tickets go on sale. Here’s the proof.
          </Txt>
        </View>

        <Step
          n={1}
          done
          title="Locked before the sale"
          body="We created a secret and published only its fingerprint (SHA-256) when the draw opened."
        >
          <Mono label="Fingerprint" value={draw.seedHash} />
        </Step>

        <Step
          n={2}
          done={revealed}
          title="Secret revealed after the draw"
          body={
            revealed
              ? 'Anyone can hash this secret and compare it with the fingerprint.'
              : 'The secret stays hidden until the winner is drawn.'
          }
        >
          {revealed ? (
            <Mono label="Secret" value={draw.serverSeed} />
          ) : (
            <View style={styles.pending}>
              <Hourglass size={16} color={c.muted} />
              <Txt variant="caption" color={c.muted}>
                Revealed when the draw ends
              </Txt>
            </View>
          )}
        </Step>

        <Step
          n={3}
          done={revealed}
          title="Public input"
          body="Draw ID, tickets sold and the exact closing time. Fixed when sales stop, so nobody can pick it."
        >
          {revealed ? (
            <>
              <Mono label="Input" value={draw.publicInput!} />
              <Txt variant="caption" color={c.muted}>
                Closed at {formatClock(draw.closedAt ?? 0)} with {draw.ticketsSold} tickets sold
              </Txt>
            </>
          ) : null}
        </Step>

        <Step
          n={4}
          done={revealed}
          title="Winning ticket"
          body="HMAC-SHA256(secret, input) → first 4 bytes → number between 1 and tickets sold."
        >
          {revealed ? (
            <View style={styles.winner}>
              <Txt variant="caption" color={c.muted}>
                Announced
              </Txt>
              <Txt style={styles.winnerNum}>#{draw.winningTicket}</Txt>
            </View>
          ) : null}
        </Step>

        {result ? (
          <Animated.View
            entering={ZoomIn.springify().damping(14)}
            style={[styles.verdict, result.valid ? styles.verdictOk : styles.verdictBad]}
            accessibilityRole="alert"
          >
            <View
              style={[styles.bigCheck, { backgroundColor: result.valid ? fixed.lime : fixed.pink }]}
            >
              {result.valid ? (
                <Check size={36} color={c.inverse} strokeWidth={3} />
              ) : (
                <X size={36} color={c.inverse} strokeWidth={3} />
              )}
            </View>
            <Txt variant="title" align="center">
              {result.valid ? 'This draw is fair' : 'Something doesn’t match'}
            </Txt>
            <ResultRow
              ok={result.hashMatches}
              label="Fingerprint matches the secret"
              detail={result.recomputedHash}
            />
            <ResultRow
              ok={result.ticketMatches}
              label={`Winning ticket is #${result.recomputedTicket}`}
              detail="Recomputed on this phone"
            />
          </Animated.View>
        ) : null}

        {revealed ? (
          <Button
            label={result ? 'Check again' : 'Check it on this phone'}
            icon={ShieldCheck}
            onPress={check}
            loading={checking}
            loadingLabel="Checking…"
            variant={result ? 'secondary' : 'primary'}
            testID="run-verify"
          />
        ) : (
          <Txt variant="caption" color={c.muted} align="center">
            Come back after the draw to check the winner.
          </Txt>
        )}
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  content: { paddingHorizontal: space(2), gap: space(1.5) },
  intro: { gap: space(1), marginBottom: space(1) },
  step: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(2),
    gap: space(1.5),
  },
  stepHead: { flexDirection: 'row', gap: space(1.5), alignItems: 'flex-start' },
  num: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: c.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numDone: { backgroundColor: c.text, borderColor: c.text },
  mono: { backgroundColor: c.bg, borderRadius: radius.sm, padding: space(1.5), gap: 6 },
  monoHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  copy: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: -8,
    marginRight: -8,
  },
  pending: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1),
    backgroundColor: c.bg,
    borderRadius: radius.sm,
    padding: space(1.5),
  },
  winner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: c.bg,
    borderRadius: radius.sm,
    padding: space(1.5),
  },
  winnerNum: {
    fontFamily: fonts.bold,
    fontSize: 32,
    lineHeight: 36,
    color: c.text,
    fontVariant: ['tabular-nums'],
  },
  verdict: {
    borderRadius: radius.lg,
    padding: space(2.5),
    gap: space(1.5),
    alignItems: 'stretch',
    borderWidth: 2,
  },
  verdictOk: { backgroundColor: c.surface, borderColor: fixed.lime },
  verdictBad: { backgroundColor: c.surface, borderColor: fixed.pink },
  bigCheck: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  result: { flexDirection: 'row', alignItems: 'center', gap: space(1.5) },
  resultIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
