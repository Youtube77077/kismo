import { router } from 'expo-router';
import {
  ArrowDownLeft,
  Plus,
  ReceiptText,
  Ticket,
  Trophy,
  Undo2,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Coins } from '@/components/Coins';
import { DemoBadge } from '@/components/DemoBadge';
import { Sheet } from '@/components/Sheet';
import { Skeleton } from '@/components/Skeleton';
import { EmptyState } from '@/components/StateViews';
import { Tap } from '@/components/Tap';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { haptics } from '@/lib/haptics';
import { formatCoins } from '@/lib/money';
import { formatAgo } from '@/lib/time';
import { services, useDraws, useWallet, type Transaction } from '@/services';
import { isSettled } from '@/sim/engine';
import { colors, radius, space } from '@/theme';

const TOPUPS = [10_000, 50_000, 100_000];

const kindMeta: Record<
  Transaction['kind'],
  { icon: LucideIcon; label: (t: Transaction) => string }
> = {
  tickets: {
    icon: Ticket,
    label: (t) => `${t.quantity ?? ''} ticket${t.quantity === 1 ? '' : 's'}`.trim(),
  },
  refund: { icon: Undo2, label: () => 'Refund' },
  topup: { icon: Plus, label: () => 'Added' },
  payout: { icon: ArrowDownLeft, label: () => 'Payout' },
  win: { icon: Trophy, label: () => 'You won' },
};

function Row({ t, now, index }: { t: Transaction; now: number; index: number }) {
  const meta = kindMeta[t.kind];
  const Icon = meta.icon;
  const content = (
    <>
      <View style={[styles.rowIcon, t.kind === 'win' && { backgroundColor: colors.white }]}>
        <Icon size={18} color={t.kind === 'win' ? colors.black : colors.text} strokeWidth={2} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="bodyStrong" numberOfLines={1}>
          {t.title}
        </Txt>
        <Txt variant="caption" color={colors.muted} numberOfLines={1}>
          {meta.label(t)}
          {t.fees > 0 ? ` · incl. ${formatCoins(t.fees, { forceDecimals: true })} fees` : ''} ·{' '}
          {formatAgo(now - t.ts)}
        </Txt>
      </View>
      {t.kind === 'win' ? (
        <Txt variant="caption" color={colors.text}>
          Prize
        </Txt>
      ) : (
        <Coins
          cents={t.amount}
          sign
          variant="bodyStrong"
          decimals={t.amount % 100 !== 0}
          color={t.amount > 0 ? colors.text : colors.muted}
        />
      )}
    </>
  );
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 30).duration(220)}>
      {t.drawId ? (
        <Tap
          accessibilityLabel={`${meta.label(t)} ${t.title}`}
          onPress={() => router.push(t.kind === 'win' ? `/win/${t.drawId}` : `/draw/${t.drawId}`)}
          style={styles.row}
          scaleTo={0.98}
        >
          {content}
        </Tap>
      ) : (
        <View style={styles.row}>{content}</View>
      )}
    </Animated.View>
  );
}

export default function WalletScreen() {
  const insets = useSafeAreaInsets();
  const { balance, transactions, spentToday } = useWallet();
  const { draws, now } = useDraws();
  const [sheet, setSheet] = useState(false);
  const [amount, setAmount] = useState(TOPUPS[1]!);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 400);
    return () => clearTimeout(t);
  }, []);

  const inPlay = useMemo(() => {
    let total = 0;
    for (const d of Object.values(draws)) {
      if (isSettled(d) || d.status === 'complete') continue;
      for (const h of d.holders) if (h.buyer === 'me') total += h.count * d.ticketPrice;
    }
    return total;
  }, [draws]);

  const add = async () => {
    setBusy(true);
    await services.wallet.addDemoCoins(amount);
    setBusy(false);
    setSheet(false);
    haptics.success();
    toast(`${formatCoins(amount)} demo coins added`, {
      body: `New balance: ${formatCoins(services.wallet.getSnapshot().balance, { forceDecimals: true })}`,
    });
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Txt variant="title">Wallet</Txt>
        <DemoBadge />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.balanceCard}>
          <Txt variant="label" color={colors.muted}>
            BALANCE
          </Txt>
          {loading ? (
            <Skeleton width={180} height={40} />
          ) : (
            <Coins cents={balance} variant="display" decimals={balance % 100 !== 0} />
          )}
          <Txt variant="caption" color={colors.muted}>
            Demo mode. No real money.
          </Txt>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Txt variant="caption" color={colors.muted}>
                Spent today
              </Txt>
              <Coins cents={spentToday} variant="bodyStrong" decimals={spentToday % 100 !== 0} />
            </View>
            <View style={styles.stat}>
              <Txt variant="caption" color={colors.muted}>
                In live draws
              </Txt>
              <Coins cents={inPlay} variant="bodyStrong" />
            </View>
          </View>
          <Button label="Add coins" icon={Plus} onPress={() => setSheet(true)} testID="add-coins" />
        </View>

        <Txt variant="heading" style={{ marginTop: space(1) }}>
          Activity
        </Txt>
        {loading ? (
          <View style={{ gap: space(1) }}>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} height={64} r={radius.lg} />
            ))}
          </View>
        ) : transactions.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="Nothing here yet"
            body="Tickets, wins and refunds show up here."
            action="Find a live draw"
            onAction={() => router.navigate('/home')}
          />
        ) : (
          <View style={{ gap: space(1) }}>
            {transactions.slice(0, 60).map((t, i) => (
              <Row key={t.id} t={t} now={now} index={i} />
            ))}
          </View>
        )}
      </ScrollView>

      <Sheet visible={sheet} onClose={() => setSheet(false)} label="Add demo coins">
        <View style={{ gap: space(2) }}>
          <Txt variant="heading">Add demo coins</Txt>
          <View style={styles.amounts}>
            {TOPUPS.map((a) => (
              <Tap
                key={a}
                accessibilityLabel={`${formatCoins(a)} coins`}
                accessibilityState={{ selected: amount === a }}
                onPress={() => setAmount(a)}
                haptic="tap"
                style={[styles.amount, amount === a && styles.amountOn]}
              >
                <Txt variant="heading" color={amount === a ? colors.black : colors.text}>
                  {formatCoins(a)}
                </Txt>
              </Tap>
            ))}
          </View>
          <Txt variant="caption" color={colors.muted}>
            Demo mode. No real money. In the real app this is a normal card checkout.
          </Txt>
          <Button
            label={`Add ${formatCoins(amount)} coins`}
            onPress={add}
            loading={busy}
            loadingLabel="Adding coins…"
            testID="confirm-add-coins"
          />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1),
    paddingHorizontal: space(2),
    height: 56,
  },
  content: { paddingHorizontal: space(2), paddingBottom: space(6), gap: space(1.5) },
  balanceCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space(2.5),
    gap: space(1),
    borderWidth: 1,
    borderColor: colors.border,
  },
  stats: { flexDirection: 'row', gap: space(1), marginVertical: space(1) },
  stat: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    padding: space(1.5),
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space(1.5),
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
  amounts: { flexDirection: 'row', gap: space(1) },
  amount: {
    flex: 1,
    height: 64,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountOn: { backgroundColor: colors.white, borderColor: colors.white },
});
