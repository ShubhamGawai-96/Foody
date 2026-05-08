import React from 'react';
import { View, StyleSheet } from 'react-native';
import { heightPercentageToDP as hp } from 'react-native-responsive-screen';
import { Skeleton } from './Skeleton';
import { spacing } from '../../theme/tokens';

export const HomeSkeleton: React.FC = () => (
  <View style={styles.container}>
    <View style={styles.row}>
      <Skeleton width={hp(5.5)} height={hp(5.5)} radius={hp(3)} />
      <Skeleton width={hp(4)} height={hp(4)} radius={hp(2)} />
    </View>
    <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
      <Skeleton width="40%" height={16} />
      <Skeleton width="65%" height={28} />
      <Skeleton width="50%" height={28} />
    </View>
    <Skeleton height={48} radius={100} style={{ marginTop: spacing.xl }} />
    <View style={[styles.row, { marginTop: spacing.lg }]}>
      {[0, 1, 2, 3, 4].map(i => (
        <Skeleton key={i} width={hp(7)} height={hp(7)} radius={hp(3.5)} />
      ))}
    </View>
    <View style={styles.cardsRow}>
      <View style={styles.cardCol}>
        <Skeleton height={hp(35)} radius={20} />
        <Skeleton width="80%" height={14} style={{ marginTop: spacing.sm }} />
      </View>
      <View style={styles.cardCol}>
        <Skeleton height={hp(25)} radius={20} />
        <Skeleton width="70%" height={14} style={{ marginTop: spacing.sm }} />
        <Skeleton height={hp(35)} radius={20} style={{ marginTop: spacing.lg }} />
        <Skeleton width="80%" height={14} style={{ marginTop: spacing.sm }} />
      </View>
    </View>
  </View>
);

export const RecipeDetailsSkeleton: React.FC = () => (
  <View style={{ flex: 1 }}>
    <Skeleton height={hp(50)} radius={40} />
    <View style={{ padding: spacing.lg }}>
      <Skeleton width="70%" height={28} style={{ marginTop: spacing.lg }} />
      <Skeleton width="40%" height={16} style={{ marginTop: spacing.sm }} />
      <Skeleton width="30%" height={20} style={{ marginTop: spacing.xl }} />
      {[0, 1, 2, 3].map(i => (
        <View
          key={i}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginTop: spacing.md,
            gap: spacing.sm,
          }}
        >
          <Skeleton width={8} height={8} radius={4} />
          <Skeleton width="60%" height={14} />
        </View>
      ))}
    </View>
  </View>
);

export const FeedSkeleton: React.FC = () => (
  <View style={{ padding: spacing.md }}>
    {[0, 1, 2].map(i => (
      <View key={i} style={styles.feedCard}>
        <Skeleton height={hp(28)} radius={0} />
        <View style={{ padding: spacing.md, gap: spacing.sm }}>
          <View style={[styles.row, { marginTop: 0 }]}>
            <Skeleton width={28} height={28} radius={14} />
            <Skeleton width={120} height={14} />
          </View>
          <Skeleton width="80%" height={20} style={{ marginTop: spacing.sm }} />
          <Skeleton width="60%" height={14} />
        </View>
      </View>
    ))}
  </View>
);

export const ProfileSkeleton: React.FC = () => (
  <View style={{ padding: spacing.xl, alignItems: 'center' }}>
    <Skeleton width={96} height={96} radius={48} />
    <Skeleton width={140} height={22} style={{ marginTop: spacing.md }} />
    <Skeleton width={200} height={14} style={{ marginTop: spacing.sm }} />
    <View style={[styles.row, { marginTop: spacing.lg, gap: 32 }]}>
      <Skeleton width={50} height={36} />
      <Skeleton width={50} height={36} />
      <Skeleton width={50} height={36} />
    </View>
    <Skeleton width="100%" height={44} radius={22} style={{ marginTop: spacing.xl }} />
  </View>
);

const styles = StyleSheet.create({
  container: { padding: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  cardsRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl },
  cardCol: { flex: 1, gap: 0 },
  feedCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
});
