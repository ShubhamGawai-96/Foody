import {
  View,
  Text,
  ScrollView,
  Image,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import React, { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from 'react-native-responsive-screen';
import {
  ChevronLeftIcon,
  ClockIcon,
  FireIcon,
} from 'react-native-heroicons/outline';
import {
  HeartIcon,
  Square3Stack3DIcon,
  UsersIcon,
} from 'react-native-heroicons/solid';
import YoutubeIframe from 'react-native-youtube-iframe';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import localData from '@/assets/data/data.json';
import { fetchMealById } from '@/src/api/mealdb';
import {
  isFavourite as readFavourite,
  toggleFavourite,
} from '@/src/utils/favourites';
import { Meal } from '@/src/types';
import { OrderAndBuySection } from '@/src/components/OrderAndBuySection';
import { useInterstitialOnMount } from '@/src/hooks/useInterstitialOnMount';
import { RecipeDetailsSkeleton } from '@/src/components/skeletons';
import { colors, spacing, typography, radii } from '@/src/theme/tokens';

const MAX_INGREDIENTS = 20;

const RecipeDetails = () => {
  // Trigger every 3rd interstitial on this screen open
  useInterstitialOnMount('recipe_detail_open');

  const params = useLocalSearchParams<{
    idMeal: string;
    strMealThumb: string;
    strMeal: string;
  }>();
  const router = useRouter();
  const [meal, setMeal] = useState<Meal | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [favourite, setFavourite] = useState<boolean>(false);

  useEffect(() => {
    if (params.idMeal) {
      loadMeal(params.idMeal);
      readFavourite(params.idMeal).then(setFavourite);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.idMeal]);

  const loadMeal = async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const apiMeal = await fetchMealById(id);
      if (!apiMeal) {
        setError('Recipe not found.');
        return;
      }
      const localMeal =
        (localData as Array<Record<string, unknown>>).find(item => item.id === id) ?? {};
      setMeal({ ...apiMeal, ...localMeal } as Meal);
    } catch {
      setError("Couldn't load recipe.");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavourite = async () => {
    if (!params.idMeal) return;
    const next = await toggleFavourite(params.idMeal);
    setFavourite(next);
  };

  const ingredientsIndexes = (m: Meal | null): number[] => {
    if (!m) return [];
    const indexes: number[] = [];
    for (let i = 1; i <= MAX_INGREDIENTS; i++) {
      const value = m[`strIngredient${i}`];
      if (typeof value === 'string' && value.trim() !== '') {
        indexes.push(i);
      }
    }
    return indexes;
  };

  const getYoutubeVideoId = (url: string): string | null => {
    const regex = /[?&]v=([^&]+)/;
    const match = url.match(regex);
    return match && match[1] ? match[1] : null;
  };

  if (loading) return <RecipeDetailsSkeleton />;

  return (
    <ScrollView
      style={styles.recipeDetailsContainer}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 30 }}
    >
      <StatusBar barStyle="light-content" />

      <View style={styles.recipeContainer}>
        <Image
          style={styles.imageContainer}
          source={{ uri: params.strMealThumb }}
        />
      </View>

      <Animated.View
        entering={FadeIn.delay(200).duration(1000)}
        style={styles.backButtonContainer}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButtonBackground}
        >
          <ChevronLeftIcon size={hp(4.5)} strokeWidth={3.5} color={colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleToggleFavourite}
          style={styles.heartButtonBackground}
        >
          <HeartIcon
            size={hp(4.5)}
            strokeWidth={3.5}
            color={favourite ? colors.danger : '#9ca3af'}
          />
        </TouchableOpacity>
      </Animated.View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : meal ? (
        <View style={styles.nameAndAreaData}>
          <Animated.View
            entering={FadeInDown.duration(700).springify().damping(12)}
            style={styles.mealTitle}
          >
            <Text style={styles.mealTitleText}>{meal.strMeal}</Text>
            <Text style={styles.mealTitleSubText}>{meal.strArea}</Text>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(100).duration(700).springify().damping(12)}
            style={styles.miscContainer}
          >
            <View style={styles.miscSecondContainer}>
              <View style={styles.miscLastContainer}>
                <ClockIcon size={hp(4)} strokeWidth={2.5} color={colors.textMuted} />
              </View>
              <View style={styles.timeTextContainer}>
                <Text style={styles.timeTextNumber}>{meal.time ?? 35}</Text>
                <Text style={styles.timeTextletter}>mins</Text>
              </View>
            </View>

            <View style={styles.miscSecondContainer}>
              <View style={styles.miscLastContainer}>
                <UsersIcon size={hp(4)} strokeWidth={2.5} color={colors.textMuted} />
              </View>
              <View style={styles.timeTextContainer}>
                <Text style={styles.timeTextNumber}>{meal.servings ?? 3}</Text>
                <Text style={styles.timeTextletter}>Servings</Text>
              </View>
            </View>

            <View style={styles.miscSecondContainer}>
              <View style={styles.miscLastContainer}>
                <FireIcon size={hp(4)} strokeWidth={2.5} color={colors.textMuted} />
              </View>
              <View style={styles.timeTextContainer}>
                <Text style={styles.timeTextNumber}>{meal.calories ?? 200}</Text>
                <Text style={styles.timeTextletter}>cal</Text>
              </View>
            </View>

            <View style={styles.miscSecondContainer}>
              <View style={styles.miscLastContainer}>
                <Square3Stack3DIcon
                  size={hp(4)}
                  strokeWidth={2.5}
                  color={colors.textMuted}
                />
              </View>
              <View style={styles.timeTextContainer}>
                <Text style={styles.timeTextNumber} />
                <Text style={styles.timeTextletter}>{meal.level ?? 'Easy'}</Text>
              </View>
            </View>
          </Animated.View>

          {/* Order/buy collapsed action cards */}
          <OrderAndBuySection
            recipeName={meal.strMeal}
            ingredients={ingredientsIndexes(meal).map(
              i => meal[`strIngredient${i}`] as string,
            )}
          />

          <Animated.View
            entering={FadeInDown.delay(200).duration(700).springify().damping(12)}
            style={styles.mainIngredientContainer}
          >
            <Text style={styles.IngredientMainText}>Ingredients</Text>
            <View>
              {ingredientsIndexes(meal).map(i => (
                <View key={i} style={styles.indexesMainContainer}>
                  <View style={styles.indexesContainer} />
                  <View style={styles.ingredientPoints}>
                    <Text style={styles.ingredientPointsOne}>
                      {meal[`strMeasure${i}`]}
                    </Text>
                    <Text style={styles.ingredientPointsTwo}>
                      {meal[`strIngredient${i}`]}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(300).duration(700).springify().damping(12)}
            style={styles.mainIngredientContainer}
          >
            <Text style={styles.IngredientMainText}>Instructions</Text>
            <Text style={styles.instructionsPara}>{meal.strInstructions}</Text>
          </Animated.View>

          {meal.strYoutube ? (
            <Animated.View
              entering={FadeInDown.delay(400).duration(700).springify().damping(12)}
            >
              <Text style={styles.IngredientMainText}>Recipe Video</Text>
              <View>
                <YoutubeIframe
                  videoId={getYoutubeVideoId(meal.strYoutube) ?? ''}
                  height={hp(30)}
                />
              </View>
            </Animated.View>
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
};

export default RecipeDetails;

const styles = StyleSheet.create({
  recipeDetailsContainer: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  recipeContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  imageContainer: {
    width: wp(98),
    height: hp(50),
    borderRadius: 53,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    marginTop: 4,
  },
  backButtonContainer: {
    width: '100%',
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 56,
  },
  backButtonBackground: {
    padding: 4,
    borderRadius: 999,
    marginLeft: 15,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartButtonBackground: {
    padding: 4,
    borderRadius: 999,
    marginRight: 15,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameAndAreaData: {
    paddingHorizontal: spacing.lg,
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: spacing.xxl,
    marginBottom: spacing.lg,
  },
  mealTitle: { marginBottom: spacing.sm },
  mealTitleText: {
    fontSize: hp(3),
    fontWeight: 'bold',
    flex: 1,
    color: colors.textMuted,
  },
  mealTitleSubText: {
    fontSize: hp(2),
    fontWeight: '600',
    flex: 1,
    color: colors.textSubtle,
  },
  miscContainer: { flexDirection: 'row', justifyContent: 'space-around' },
  miscSecondContainer: {
    borderRadius: 9999,
    backgroundColor: '#fcd34d',
    padding: 8,
  },
  miscLastContainer: {
    height: hp(6.5),
    width: hp(6.5),
    borderRadius: 9999,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeTextContainer: {
    alignItems: 'center',
    paddingVertical: 8,
    marginBottom: 4,
  },
  timeTextNumber: {
    fontSize: hp(2),
    fontWeight: 'bold',
    color: colors.textMuted,
  },
  timeTextletter: {
    fontSize: hp(1.3),
    fontWeight: 'bold',
    color: colors.textMuted,
  },
  mainIngredientContainer: { marginBottom: spacing.lg },
  IngredientMainText: {
    marginTop: spacing.md,
    marginBottom: spacing.md,
    fontSize: hp(2.5),
    fontWeight: 'bold',
    color: colors.textMuted,
  },
  indexesMainContainer: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  indexesContainer: {
    height: hp(1.5),
    width: hp(1.5),
    backgroundColor: '#fcd34d',
    borderRadius: 9999,
  },
  ingredientPoints: { flexDirection: 'row', gap: spacing.xs },
  ingredientPointsOne: {
    fontWeight: '900',
    color: colors.textMuted,
    fontSize: hp(1.7),
  },
  ingredientPointsTwo: {
    fontWeight: '500',
    color: colors.textMuted,
    fontSize: hp(1.7),
  },
  instructionsPara: { fontSize: hp(1.6), color: colors.textMuted },
  errorBox: {
    margin: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.md,
  },
  errorText: { color: colors.danger, ...typography.caption },
});
