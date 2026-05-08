import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  Image,
  TextInput,
} from 'react-native';
import { heightPercentageToDP as hp } from 'react-native-responsive-screen';
import React, { useEffect, useRef, useState } from 'react';
import { BellIcon, MagnifyingGlassIcon } from 'react-native-heroicons/outline';
import Categories from '@/src/components/categories';
import Recipes from '@/src/components/recipes';
import { AdaptiveBanner } from '@/src/components/AdaptiveBanner';
import { HomeSkeleton } from '@/src/components/skeletons';
import { Button } from '@/src/components/Button';
import {
  fetchCategories,
  fetchRecipesByCategory,
  searchRecipesByName,
} from '@/src/api/mealdb';
import { Category, MealSummary } from '@/src/types';
import { useAuth } from '@/src/context/AuthContext';
import { colors, spacing, typography, radii } from '@/src/theme/tokens';

const Home = () => {
  const { user } = useAuth();
  const [activeCategory, setActiveCategory] = useState<string>('Beef');
  const [categories, setCategories] = useState<Category[]>([]);
  const [meals, setMeals] = useState<MealSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filteredMeals, setFilteredMeals] = useState<MealSummary[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const latestRequestId = useRef(0);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setFilteredMeals(meals);
      return;
    }
    const handle = setTimeout(() => runSearch(searchQuery.trim()), 400);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, meals]);

  const handleChangeCategory = (category: string) => {
    setActiveCategory(category);
    setSearchQuery('');
    setMeals([]);
    loadRecipes(category);
  };

  const loadCategories = async () => {
    setError(null);
    try {
      const cats = await fetchCategories();
      setCategories(cats);
      if (cats.length > 0) {
        const first = cats[0].strCategory;
        setActiveCategory(first);
        await loadRecipes(first);
      }
    } catch {
      setError("Couldn't load recipes. Check your internet.");
    } finally {
      setInitialLoading(false);
    }
  };

  const loadRecipes = async (category = 'Beef') => {
    const requestId = ++latestRequestId.current;
    setError(null);
    try {
      const data = await fetchRecipesByCategory(category);
      if (requestId !== latestRequestId.current) return;
      setMeals(data);
      setFilteredMeals(data);
    } catch {
      if (requestId !== latestRequestId.current) return;
      setError("Couldn't load recipes.");
    }
  };

  const runSearch = async (query: string) => {
    const requestId = ++latestRequestId.current;
    try {
      const data = await searchRecipesByName(query);
      if (requestId !== latestRequestId.current) return;
      setFilteredMeals(data);
    } catch {
      if (requestId !== latestRequestId.current) return;
    }
  };

  if (initialLoading) return <HomeSkeleton />;

  const greetingName = user?.displayName?.split(' ')[0] ?? 'there';

  const Header = (
    <View>
      <View style={styles.avatarContainer}>
        <Image
          style={styles.avatarIcon}
          source={{
            uri:
              user?.photoURL ??
              'https://upload.wikimedia.org/wikipedia/commons/9/99/Sample_User_Icon.png',
          }}
        />
        <BellIcon size={hp(4)} color={colors.textMuted} />
      </View>

      <View style={styles.greetingContainer}>
        <Text style={styles.greetingsText}>Hello, {greetingName}!</Text>
        <Text style={styles.greetingsTextPara}>Make your own food</Text>
        <Text style={styles.greetingsTextPara}>
          Stay at <Text style={styles.hometext}>home</Text>
        </Text>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          placeholder="Search any recipe"
          placeholderTextColor={colors.textSubtle}
          style={styles.inputContainer}
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
          autoCorrect={false}
        />
        <View style={styles.searchIcon}>
          <MagnifyingGlassIcon size={hp(2.5)} strokeWidth={4} color={colors.textMuted} />
        </View>
      </View>

      <View style={styles.categoriesContainer}>
        {categories.length > 0 && (
          <Categories
            categories={categories}
            activeCategory={activeCategory}
            handleChangeCategory={handleChangeCategory}
          />
        )}
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <Button
            label="Retry"
            variant="ghost"
            size="sm"
            onPress={() => loadRecipes(activeCategory)}
          />
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={styles.mainHomeContainer}>
      <StatusBar backgroundColor={colors.surface} barStyle="dark-content" />
      <Recipes
        meals={filteredMeals}
        categories={categories}
        ListHeaderComponent={Header}
        ListFooterComponent={<AdaptiveBanner placement="home_feed_bottom" />}
      />
    </View>
  );
};

export default Home;

const styles = StyleSheet.create({
  mainHomeContainer: { flex: 1, backgroundColor: colors.surface, paddingTop: spacing.xl },
  avatarContainer: {
    marginHorizontal: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  avatarIcon: { height: hp(5), width: hp(5.5), borderRadius: hp(3) },
  greetingContainer: {
    marginHorizontal: spacing.lg,
    gap: spacing.sm,
    marginBottom: spacing.sm,
    paddingTop: spacing.md,
  },
  greetingsText: { ...typography.caption, fontWeight: '600' },
  greetingsTextPara: { fontSize: hp(3.8), color: colors.textMuted, fontWeight: '600' },
  hometext: { color: colors.primary },
  searchContainer: {
    marginHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.xs + 2,
    marginTop: spacing.xl,
    marginBottom: spacing.xl,
  },
  inputContainer: {
    fontSize: hp(1.8),
    flex: 1,
    paddingLeft: spacing.md,
  },
  searchIcon: {
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    padding: spacing.md,
  },
  categoriesContainer: { marginBottom: spacing.md },
  errorBox: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.md,
    marginBottom: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  errorText: { color: colors.danger, ...typography.caption, flex: 1 },
});
