import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import React from 'react';
import { heightPercentageToDP as hp } from 'react-native-responsive-screen';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Category } from '../types';
import { colors } from '../theme/tokens';

interface CategoriesProps {
  categories: Category[];
  activeCategory: string;
  handleChangeCategory: (category: string) => void;
}

const Categories: React.FC<CategoriesProps> = ({
  categories,
  activeCategory,
  handleChangeCategory,
}) => {
  return (
    <Animated.View entering={FadeInDown.duration(500).springify()}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 15 }}
        style={styles.scrollViewMainContainer}
      >
        {categories.map(cat => {
          const isActive = cat.strCategory === activeCategory;
          const activeButtonClass = isActive
            ? styles.activeCategory
            : styles.inactiveCategory;
          return (
            <TouchableOpacity
              key={cat.idCategory ?? cat.strCategory}
              onPress={() => handleChangeCategory(cat.strCategory)}
              style={styles.categoryDataContainer}
            >
              <View style={[styles.categoryDataImageContainer, activeButtonClass]}>
                <Image
                  source={{ uri: cat.strCategoryThumb }}
                  style={styles.categoryImage}
                />
              </View>
              <Text style={styles.categoryDataTextContainer}>{cat.strCategory}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </Animated.View>
  );
};

export default Categories;

const styles = StyleSheet.create({
  scrollViewMainContainer: { marginRight: 16 },
  categoryDataContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    marginHorizontal: 10,
  },
  categoryDataImageContainer: {
    borderRadius: hp(5),
    padding: 6,
    columnGap: 5,
  },
  categoryImage: {
    height: hp(6),
    width: hp(6),
    borderRadius: hp(3),
  },
  categoryDataTextContainer: {
    fontSize: hp(1.6),
    color: colors.textMuted,
    fontWeight: '600',
  },
  activeCategory: {
    backgroundColor: colors.primary,
    borderRadius: hp(5),
    padding: 8,
  },
  inactiveCategory: {
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: hp(5),
    padding: 8,
  },
});
