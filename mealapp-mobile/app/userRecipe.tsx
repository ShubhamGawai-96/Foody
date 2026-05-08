import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FlagIcon } from 'react-native-heroicons/outline';
import YoutubeIframe from 'react-native-youtube-iframe';
import { useAuth } from '@/src/context/AuthContext';
import { getRecipe, reportRecipe } from '@/src/api/api';
import { RecipeDetailsSkeleton } from '@/src/components/skeletons';
import { OrderAndBuySection } from '@/src/components/OrderAndBuySection';
import { colors, spacing, typography, radii } from '@/src/theme/tokens';
import { heightPercentageToDP as hp } from 'react-native-responsive-screen';

const youtubeIdFromUrl = (url: string): string | null => {
  const m = url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/);
  return m ? m[1] : null;
};

const UserRecipeScreen = () => {
  const params = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { getIdToken, user } = useAuth();
  const [recipe, setRecipe] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const token = await getIdToken();
        const r = await getRecipe(params.id, token);
        setRecipe(r);
      } catch (err: any) {
        Alert.alert('Could not load recipe', err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [params.id]);

  const handleReport = async () => {
    if (!user) return router.push('/signin');
    Alert.alert('Report this recipe?', 'Why are you reporting this?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Spam', onPress: () => submitReport('spam') },
      { text: 'Inappropriate', onPress: () => submitReport('inappropriate') },
      { text: 'Copyright', onPress: () => submitReport('copyright') },
    ]);
  };

  const submitReport = async (reason: string) => {
    const token = await getIdToken();
    if (!token) return;
    try {
      await reportRecipe(params.id, token, reason);
      Alert.alert('Reported', 'Thanks for the feedback. Our team will review.');
    } catch (err: any) {
      Alert.alert('Could not report', err.message);
    }
  };

  if (loading) return <RecipeDetailsSkeleton />;
  if (!recipe) return null;

  const ytId = recipe.youtube_url ? youtubeIdFromUrl(recipe.youtube_url) : null;
  const ingredientsArr: string[] = Array.isArray(recipe.ingredients)
    ? recipe.ingredients.map((ing: any) => ing.name).filter(Boolean)
    : [];

  return (
    <ScrollView style={styles.container}>
      {recipe.cover_image_url ? (
        <Image source={{ uri: recipe.cover_image_url }} style={styles.cover} />
      ) : null}

      <View style={styles.body}>
        <TouchableOpacity
          onPress={() =>
            router.push({ pathname: '/profile', params: { uid: recipe.owner_uid } })
          }
          style={styles.ownerRow}
        >
          <Image
            source={{
              uri:
                recipe.owner_avatar ??
                'https://upload.wikimedia.org/wikipedia/commons/9/99/Sample_User_Icon.png',
            }}
            style={styles.ownerAvatar}
          />
          <Text style={styles.ownerName}>{recipe.owner_display_name}</Text>
        </TouchableOpacity>

        <Text style={styles.title}>{recipe.title}</Text>
        {recipe.cuisine ? <Text style={styles.cuisine}>{recipe.cuisine}</Text> : null}

        {recipe.description ? (
          <Text style={styles.description}>{recipe.description}</Text>
        ) : null}

        {/* Order/buy collapsed cards on user-uploaded recipes too */}
        <OrderAndBuySection
          recipeName={recipe.title}
          ingredients={ingredientsArr}
        />

        <Text style={styles.section}>Ingredients</Text>
        {Array.isArray(recipe.ingredients) &&
          recipe.ingredients.map((ing: any, i: number) => (
            <Text key={i} style={styles.ingredient}>
              • {ing.amount ? `${ing.amount} ${ing.unit ?? ''} ` : ''}
              {ing.name}
            </Text>
          ))}

        <Text style={styles.section}>Steps</Text>
        {Array.isArray(recipe.steps) &&
          recipe.steps.map((step: string, i: number) => (
            <View key={i} style={styles.stepRow}>
              <Text style={styles.stepNumber}>{i + 1}.</Text>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}

        {ytId ? (
          <View style={{ marginTop: spacing.lg }}>
            <Text style={styles.section}>Video</Text>
            <YoutubeIframe videoId={ytId} height={hp(28)} />
          </View>
        ) : null}

        <TouchableOpacity onPress={handleReport} style={styles.reportButton}>
          <FlagIcon size={16} color={colors.textSubtle} />
          <Text style={styles.reportText}>Report</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

export default UserRecipeScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  cover: { width: '100%', height: hp(35) },
  body: { padding: spacing.lg },
  ownerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  ownerAvatar: { width: 36, height: 36, borderRadius: 18, marginRight: spacing.sm },
  ownerName: { ...typography.bodyStrong, color: colors.textMuted },
  title: { ...typography.title, marginBottom: spacing.xs },
  cuisine: { ...typography.caption, marginBottom: spacing.md },
  description: {
    ...typography.body,
    color: colors.textMuted,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  section: {
    ...typography.heading,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  ingredient: {
    fontSize: 16,
    color: colors.text,
    marginBottom: spacing.xs + 2,
  },
  stepRow: { flexDirection: 'row', marginBottom: spacing.md },
  stepNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
    marginRight: spacing.sm,
  },
  stepText: { flex: 1, fontSize: 16, color: colors.text, lineHeight: 22 },
  reportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.xxl,
    alignSelf: 'flex-start',
  },
  reportText: { color: colors.textSubtle, fontSize: 13 },
});
