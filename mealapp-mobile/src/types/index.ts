export interface Category {
  idCategory: string;
  strCategory: string;
  strCategoryThumb: string;
  strCategoryDescription?: string;
}

export interface MealSummary {
  idMeal: string;
  strMeal: string;
  strMealThumb: string;
}

export interface Meal extends MealSummary {
  strArea?: string;
  strCategory?: string;
  strInstructions?: string;
  strYoutube?: string;
  [key: string]: string | undefined;
  time?: number;
  servings?: number;
  calories?: number;
  level?: string;
}
