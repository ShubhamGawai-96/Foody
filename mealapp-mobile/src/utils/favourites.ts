// Favourites persistence using AsyncStorage.
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'favouriteMealIds';

export const getFavourites = async (): Promise<string[]> => {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const isFavourite = async (id: string): Promise<boolean> => {
  const list = await getFavourites();
  return list.includes(id);
};

export const toggleFavourite = async (id: string): Promise<boolean> => {
  const list = await getFavourites();
  const next = list.includes(id) ? list.filter(x => x !== id) : [...list, id];
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next.includes(id);
};
