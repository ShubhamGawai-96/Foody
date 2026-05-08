import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Linking,
  TouchableOpacity,
  Image,
  Modal,
  Pressable,
} from 'react-native';
import { useRecipeLinks, ProviderLink } from '../api/useRecipeLinks';
import { colors, spacing, typography, radii } from '../theme/tokens';
import { Skeleton } from './skeletons/Skeleton';

interface Props {
  recipeName: string;
  ingredients: string[];
}

const open = (url: string) => Linking.openURL(url).catch(() => {});

export const OrderAndBuySection: React.FC<Props> = ({ recipeName, ingredients }) => {
  const { data, loading, error } = useRecipeLinks({ name: recipeName, ingredients });
  const [pickerFor, setPickerFor] = useState<'food' | 'grocery' | null>(null);

  if (loading) {
    return (
      <View style={{ marginTop: spacing.lg, gap: spacing.md }}>
        <Skeleton height={88} radius={radii.lg} />
        <Skeleton height={88} radius={radii.lg} />
      </View>
    );
  }
  if (error || !data || data.fallback) return null;

  const primaryFood = data.food_delivery[0];
  const otherFood = data.food_delivery.slice(1);
  const primaryGrocery = data.grocery[0];
  const otherGrocery = data.grocery.slice(1);

  return (
    <View style={styles.wrapper}>
      {primaryFood && (
        <ActionCard
          emoji="🍽️"
          title="Don't feel like cooking?"
          subtitle={`Order ${recipeName} now`}
          ctaLabel={`Order on ${primaryFood.display_name}`}
          onCtaPress={() => open(primaryFood.link)}
          moreCount={otherFood.length}
          onMorePress={otherFood.length > 0 ? () => setPickerFor('food') : undefined}
        />
      )}

      {primaryGrocery && (
        <ActionCard
          emoji="🛒"
          title="Cooking along?"
          subtitle="Get the ingredients delivered"
          ctaLabel={`Buy on ${primaryGrocery.display_name}`}
          onCtaPress={() => open(primaryGrocery.link)}
          moreCount={otherGrocery.length}
          onMorePress={otherGrocery.length > 0 ? () => setPickerFor('grocery') : undefined}
        />
      )}

      <ProviderPicker
        visible={pickerFor !== null}
        title={pickerFor === 'food' ? 'Order from' : 'Buy from'}
        providers={pickerFor === 'food' ? data.food_delivery : data.grocery}
        onPick={p => {
          setPickerFor(null);
          open(p.link);
        }}
        onClose={() => setPickerFor(null)}
      />
    </View>
  );
};

const ActionCard: React.FC<{
  emoji: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  onCtaPress: () => void;
  moreCount: number;
  onMorePress?: () => void;
}> = ({ emoji, title, subtitle, ctaLabel, onCtaPress, moreCount, onMorePress }) => (
  <View style={styles.card}>
    <Text style={styles.emoji}>{emoji}</Text>
    <View style={{ flex: 1 }}>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardSubtitle}>{subtitle}</Text>
      <View style={styles.actionRow}>
        <TouchableOpacity onPress={onCtaPress} style={styles.cta} activeOpacity={0.7}>
          <Text style={styles.ctaText}>{ctaLabel}</Text>
        </TouchableOpacity>
        {moreCount > 0 && onMorePress && (
          <TouchableOpacity onPress={onMorePress} style={styles.moreBtn}>
            <Text style={styles.moreText}>+{moreCount} more</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  </View>
);

const ProviderPicker: React.FC<{
  visible: boolean;
  title: string;
  providers: ProviderLink[];
  onPick: (p: ProviderLink) => void;
  onClose: () => void;
}> = ({ visible, title, providers, onPick, onClose }) => (
  <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
    <Pressable style={styles.modalBackdrop} onPress={onClose}>
      <Pressable style={styles.modalSheet} onPress={() => {}}>
        <View style={styles.modalGrabber} />
        <Text style={styles.modalTitle}>{title}</Text>
        {providers.map(p => (
          <TouchableOpacity
            key={p.provider}
            style={styles.providerRow}
            onPress={() => onPick(p)}
          >
            {p.logo_url ? (
              <Image source={{ uri: p.logo_url }} style={styles.providerLogo} />
            ) : (
              <View style={[styles.providerLogo, { backgroundColor: colors.surfaceMuted }]} />
            )}
            <Text style={styles.providerName}>{p.display_name}</Text>
            <Text style={styles.providerArrow}>›</Text>
          </TouchableOpacity>
        ))}
      </Pressable>
    </Pressable>
  </Modal>
);

const styles = StyleSheet.create({
  wrapper: { gap: spacing.md, marginTop: spacing.xl },
  card: {
    flexDirection: 'row',
    backgroundColor: colors.primarySoft,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  emoji: { fontSize: 32 },
  cardTitle: { ...typography.bodyStrong },
  cardSubtitle: { ...typography.caption, marginTop: 2 },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    flexWrap: 'wrap',
  },
  cta: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
  },
  ctaText: { color: 'white', fontWeight: '600', fontSize: 14 },
  moreBtn: { paddingHorizontal: spacing.sm, paddingVertical: spacing.sm },
  moreText: { color: colors.primaryDark, fontWeight: '600', fontSize: 14 },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  modalGrabber: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    ...typography.heading,
    marginBottom: spacing.md,
  },
  providerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    gap: spacing.md,
  },
  providerLogo: { width: 32, height: 32, borderRadius: radii.sm },
  providerName: { ...typography.bodyStrong, flex: 1 },
  providerArrow: { fontSize: 20, color: colors.textSubtle },
});
