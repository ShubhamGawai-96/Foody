import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/src/context/AuthContext';
import { getFeed } from '@/src/api/api';
import { EmptyState } from '@/src/components/EmptyState';
import { FeedSkeleton } from '@/src/components/skeletons';
import { AdaptiveBanner } from '@/src/components/AdaptiveBanner';
import { colors, spacing, typography, radii } from '@/src/theme/tokens';

const FeedScreen = () => {
  const router = useRouter();
  const { getIdToken, user } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    const token = await getIdToken();
    if (!token) return router.replace('/signin');
    const data = await getFeed(token, 'following');
    setItems(data.recipes);
  };

  useEffect(() => {
    if (!user) {
      router.replace('/signin');
      return;
    }
    setLoading(true);
    load()
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [user]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) return <FeedSkeleton />;

  if (items.length === 0) {
    return (
      <EmptyState
        icon="🍳"
        title="Your feed is hungry"
        subtitle="Follow some chefs and their latest recipes will show up here."
        ctaLabel="Browse popular recipes"
        onCtaPress={() => router.push('/home')}
      />
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={r => r.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => <RecipeCard recipe={item} router={router} />}
        contentContainerStyle={{ padding: spacing.md }}
        ListFooterComponent={<AdaptiveBanner placement="feed_bottom" />}
      />
    </View>
  );
};

const RecipeCard: React.FC<{ recipe: any; router: any }> = ({ recipe, router }) => (
  <TouchableOpacity
    onPress={() => router.push({ pathname: '/userRecipe', params: { id: recipe.id } })}
    style={styles.card}
    activeOpacity={0.85}
  >
    {recipe.cover_image_url ? (
      <Image source={{ uri: recipe.cover_image_url }} style={styles.cardImage} />
    ) : (
      <View style={[styles.cardImage, { backgroundColor: colors.surfaceMuted }]} />
    )}
    <View style={styles.cardBody}>
      <View style={styles.cardOwner}>
        <Image
          source={{
            uri:
              recipe.owner_avatar ??
              'https://upload.wikimedia.org/wikipedia/commons/9/99/Sample_User_Icon.png',
          }}
          style={styles.cardOwnerAvatar}
        />
        <Text style={styles.cardOwnerName}>{recipe.owner_display_name}</Text>
      </View>
      <Text style={styles.cardTitle}>{recipe.title}</Text>
      {recipe.description ? (
        <Text style={styles.cardDescription} numberOfLines={2}>
          {recipe.description}
        </Text>
      ) : null}
    </View>
  </TouchableOpacity>
);

export default FeedScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    marginBottom: spacing.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.divider,
  },
  cardImage: { width: '100%', height: 220, backgroundColor: colors.surfaceMuted },
  cardBody: { padding: spacing.md },
  cardOwner: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  cardOwnerAvatar: { width: 24, height: 24, borderRadius: 12, marginRight: spacing.sm },
  cardOwnerName: { ...typography.caption, color: colors.textMuted, fontWeight: '600' },
  cardTitle: { ...typography.heading },
  cardDescription: { ...typography.body, color: colors.textSubtle, marginTop: spacing.xs },
});
