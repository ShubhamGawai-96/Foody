import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/src/context/AuthContext';
import {
  getUserProfile,
  getUserRecipes,
  followUser,
  unfollowUser,
} from '@/src/api/api';
import { Button } from '@/src/components/Button';
import { EmptyState } from '@/src/components/EmptyState';
import { ProfileSkeleton } from '@/src/components/skeletons';
import { colors, spacing, typography, radii } from '@/src/theme/tokens';

interface Profile {
  user: {
    firebase_uid: string;
    display_name: string;
    bio: string | null;
    avatar_url: string | null;
  };
  stats: {
    follower_count: number;
    following_count: number;
    recipe_count: number;
  };
  viewer: {
    is_following: boolean;
  };
}

const friendly = (err: any): string => {
  const msg = err?.response?.data?.error ?? err?.message ?? '';
  if (msg.includes('Network')) return "Couldn't connect. Check your internet.";
  if (msg.includes('timeout')) return 'The server took too long. Try again.';
  return 'Something went wrong. Please try again.';
};

const ProfileScreen = () => {
  const params = useLocalSearchParams<{ uid: string }>();
  const router = useRouter();
  const { user: authUser, getIdToken } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [recipes, setRecipes] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const isOwnProfile = authUser?.uid === params.uid;

  const load = useCallback(async () => {
    const token = await getIdToken();
    const [p, r] = await Promise.all([
      getUserProfile(params.uid, token),
      getUserRecipes(params.uid, token),
    ]);
    setProfile(p);
    setRecipes(r);
  }, [params.uid, getIdToken]);

  useEffect(() => {
    setLoading(true);
    load()
      .catch(err => Alert.alert('Could not load profile', friendly(err)))
      .finally(() => setLoading(false));
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  };

  const toggleFollow = async () => {
    if (!profile) return;
    const token = await getIdToken();
    if (!token) return router.push('/signin');
    setBusy(true);
    try {
      if (profile.viewer.is_following) {
        await unfollowUser(params.uid, token);
      } else {
        await followUser(params.uid, token);
      }
      await load();
    } catch (err) {
      Alert.alert('Action failed', friendly(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <ProfileSkeleton />;
  if (!profile) return null;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Image
          source={{
            uri:
              profile.user.avatar_url ??
              'https://upload.wikimedia.org/wikipedia/commons/9/99/Sample_User_Icon.png',
          }}
          style={styles.avatar}
        />
        <Text style={styles.name}>{profile.user.display_name}</Text>
        {profile.user.bio ? <Text style={styles.bio}>{profile.user.bio}</Text> : null}

        <View style={styles.statsRow}>
          <Stat label="Recipes" value={profile.stats.recipe_count} />
          <Stat label="Followers" value={profile.stats.follower_count} />
          <Stat label="Following" value={profile.stats.following_count} />
        </View>

        {!isOwnProfile && (
          <Button
            label={profile.viewer.is_following ? 'Following' : 'Follow'}
            variant={profile.viewer.is_following ? 'secondary' : 'primary'}
            loading={busy}
            onPress={toggleFollow}
            fullWidth
            style={{ marginTop: spacing.lg }}
          />
        )}
        {isOwnProfile && (
          <Button
            label="+ New recipe"
            onPress={() => router.push('/createRecipe')}
            fullWidth
            style={{ marginTop: spacing.lg }}
          />
        )}
      </View>

      <Text style={styles.sectionTitle}>Recipes</Text>

      {recipes.length === 0 ? (
        <EmptyState
          icon="📖"
          title={isOwnProfile ? 'No recipes yet' : 'Nothing here yet'}
          subtitle={
            isOwnProfile
              ? 'Share your first recipe — it takes about 2 minutes.'
              : `${profile.user.display_name} hasn't posted any recipes yet.`
          }
          ctaLabel={isOwnProfile ? 'Create recipe' : undefined}
          onCtaPress={isOwnProfile ? () => router.push('/createRecipe') : undefined}
        />
      ) : (
        recipes.map(r => (
          <TouchableOpacity
            key={r.id}
            style={styles.recipeRow}
            onPress={() => router.push({ pathname: '/userRecipe', params: { id: r.id } })}
          >
            {r.cover_image_url ? (
              <Image source={{ uri: r.cover_image_url }} style={styles.recipeThumb} />
            ) : (
              <View style={[styles.recipeThumb, { backgroundColor: colors.surfaceMuted }]} />
            )}
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <Text style={styles.recipeTitle}>{r.title}</Text>
            </View>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
};

const Stat: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <View style={styles.stat}>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

export default ProfileScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  header: {
    padding: spacing.xl,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  avatar: { width: 96, height: 96, borderRadius: 48, marginBottom: spacing.md },
  name: { ...typography.title },
  bio: {
    ...typography.body,
    color: colors.textSubtle,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  statsRow: { flexDirection: 'row', marginTop: spacing.lg, gap: spacing.xl },
  stat: { alignItems: 'center' },
  statValue: { ...typography.heading },
  statLabel: { ...typography.caption },
  sectionTitle: { ...typography.heading, margin: spacing.lg },
  recipeRow: {
    flexDirection: 'row',
    padding: spacing.md,
    marginHorizontal: spacing.md,
    alignItems: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    marginBottom: spacing.sm,
  },
  recipeThumb: { width: 64, height: 64, borderRadius: radii.sm },
  recipeTitle: { ...typography.bodyStrong },
});
