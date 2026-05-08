import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import React from 'react';
import { heightPercentageToDP as hp } from 'react-native-responsive-screen';
import MasonryList from '@react-native-seoul/masonry-list';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Loading from './loading';
import { useRouter, Router } from 'expo-router';
import { Category, MealSummary } from '../types';
import { colors } from '../theme/tokens';

interface RecipesProps {
  categories: Category[];
  meals: MealSummary[];
  ListHeaderComponent?: React.ReactElement;
  ListFooterComponent?: React.ReactElement;
}

const Recipes: React.FC<RecipesProps> = ({
  categories,
  meals,
  ListHeaderComponent,
  ListFooterComponent,
}) => {
  const router = useRouter();

  if (categories.length === 0 || meals.length === 0) {
    return (
      <View style={styles.recipesMainContainer}>
        {ListHeaderComponent}
        <Text style={styles.recipesText}>Recipes</Text>
        <Loading size="large" style={styles.loadingContainer} />
      </View>
    );
  }

  return (
    <MasonryList
      data={meals}
      keyExtractor={(item: MealSummary) => item.idMeal}
      numColumns={2}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <View>
          {ListHeaderComponent}
          <View style={styles.recipesHeader}>
            <Text style={styles.recipesText}>Recipes</Text>
          </View>
        </View>
      }
      ListFooterComponent={ListFooterComponent}
      contentContainerStyle={styles.listContent}
      renderItem={({ item, i }: { item: MealSummary; i: number }) => (
        <RecipeCard item={item} index={i} router={router} />
      )}
      onEndReachedThreshold={0.1}
    />
  );
};

export default Recipes;

interface RecipeCardProps {
  item: MealSummary;
  index: number;
  router: Router;
}

const RecipeCard: React.FC<RecipeCardProps> = ({ item, index, router }) => {
  const isEven = index % 2 === 0;
  return (
    <Animated.View
      entering={FadeInDown.delay(index * 100).duration(600).springify().damping(12)}
    >
      <Pressable
        style={[
          styles.pressableContaier,
          { paddingLeft: isEven ? 0 : 8, paddingRight: isEven ? 8 : 0 },
        ]}
        onPress={() =>
          router.push({ pathname: '/recipeDetails', params: item as any })
        }
      >
        <Image
          source={{ uri: item.strMealThumb }}
          style={[
            styles.imageContainer,
            { height: index % 3 === 0 ? hp(25) : hp(35) },
          ]}
        />
        <Text style={styles.nameContaienr}>
          {item.strMeal.length > 20
            ? item.strMeal.slice(0, 20) + '...'
            : item.strMeal}
        </Text>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  recipesMainContainer: {
    marginHorizontal: 16,
    gap: 12,
  },
  recipesHeader: {
    marginHorizontal: 16,
    marginBottom: 12,
  },
  recipesText: {
    fontSize: hp(3),
    fontWeight: '600',
    color: colors.textMuted,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  pressableContaier: {
    flex: 1,
    justifyContent: 'center',
    marginBottom: 16,
    width: '100%',
  },
  imageContainer: {
    width: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 35,
  },
  nameContaienr: {
    fontSize: hp(1.5),
    fontWeight: '600',
    marginLeft: 8,
    color: colors.textMuted,
  },
  loadingContainer: {
    marginTop: 40,
  },
});
