import { Stack } from 'expo-router';
import { AuthProvider } from '@/src/context/AuthContext';
import { AdProvider } from '@/src/context/AdContext';

export default function Layout() {
  return (
    <AuthProvider>
      <AdProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" options={{ title: 'Welcome' }} />
          <Stack.Screen name="home" options={{ title: 'Home' }} />
          <Stack.Screen name="recipeDetails" options={{ title: 'Recipe' }} />
          <Stack.Screen
            name="signin"
            options={{ title: 'Sign in', presentation: 'modal' }}
          />
          <Stack.Screen
            name="createRecipe"
            options={{ title: 'New recipe', headerShown: true, presentation: 'modal' }}
          />
          <Stack.Screen name="profile" options={{ title: 'Profile', headerShown: true }} />
          <Stack.Screen name="feed" options={{ title: 'Feed', headerShown: true }} />
          <Stack.Screen name="userRecipe" options={{ title: 'Recipe', headerShown: true }} />
        </Stack>
      </AdProvider>
    </AuthProvider>
  );
}
