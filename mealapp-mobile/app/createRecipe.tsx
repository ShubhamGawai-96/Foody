import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/src/context/AuthContext';
import { createRecipe } from '@/src/api/api';
import { Button } from '@/src/components/Button';
import { colors, spacing, typography, radii } from '@/src/theme/tokens';

const friendly = (err: any) => {
  const msg = err?.response?.data?.error ?? err?.message ?? '';
  if (msg.includes('Network')) return "Couldn't connect. Check your internet.";
  return msg || 'Something went wrong. Please try again.';
};

const CreateRecipeScreen = () => {
  const router = useRouter();
  const { getIdToken } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [ingredients, setIngredients] = useState<string[]>(['']);
  const [steps, setSteps] = useState<string[]>(['']);
  const [busy, setBusy] = useState(false);

  const updateAt = (arr: string[], setter: (s: string[]) => void) =>
    (i: number, v: string) => {
      const next = [...arr];
      next[i] = v;
      setter(next);
    };

  const addLine = (arr: string[], setter: (s: string[]) => void) =>
    () => setter([...arr, '']);

  const submit = async () => {
    const token = await getIdToken();
    if (!token) return router.replace('/signin');

    const cleanIngredients = ingredients
      .map(s => s.trim())
      .filter(Boolean)
      .map(name => ({ name }));
    const cleanSteps = steps.map(s => s.trim()).filter(Boolean);

    if (title.trim().length < 3) return Alert.alert('Title must be at least 3 characters');
    if (cleanIngredients.length === 0) return Alert.alert('Add at least one ingredient');
    if (cleanSteps.length === 0) return Alert.alert('Add at least one step');

    setBusy(true);
    try {
      const recipe = await createRecipe(token, {
        title: title.trim(),
        description: description.trim() || undefined,
        ingredients: cleanIngredients,
        steps: cleanSteps,
        youtube_url: youtubeUrl.trim() || undefined,
        cuisine: cuisine.trim() || undefined,
      });
      router.replace({ pathname: '/userRecipe', params: { id: recipe.id } });
    } catch (err) {
      Alert.alert('Failed to create recipe', friendly(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 80 }}>
      <Text style={styles.heading}>Share a recipe</Text>

      <Text style={styles.label}>Title</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Paneer Butter Masala"
        value={title}
        onChangeText={setTitle}
      />

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, { height: 80 }]}
        placeholder="A short summary"
        value={description}
        onChangeText={setDescription}
        multiline
      />

      <Text style={styles.label}>YouTube link (optional)</Text>
      <TextInput
        style={styles.input}
        placeholder="https://youtube.com/watch?v=..."
        value={youtubeUrl}
        onChangeText={setYoutubeUrl}
        autoCapitalize="none"
        autoCorrect={false}
      />

      <Text style={styles.label}>Cuisine</Text>
      <TextInput
        style={styles.input}
        placeholder="Indian, Italian, Mexican..."
        value={cuisine}
        onChangeText={setCuisine}
      />

      <Text style={styles.label}>Ingredients</Text>
      {ingredients.map((ing, i) => (
        <TextInput
          key={i}
          style={styles.input}
          placeholder={`Ingredient ${i + 1}`}
          value={ing}
          onChangeText={v => updateAt(ingredients, setIngredients)(i, v)}
        />
      ))}
      <TouchableOpacity onPress={addLine(ingredients, setIngredients)}>
        <Text style={styles.addMore}>+ Add ingredient</Text>
      </TouchableOpacity>

      <Text style={styles.label}>Steps</Text>
      {steps.map((step, i) => (
        <TextInput
          key={i}
          style={[styles.input, { height: 70 }]}
          placeholder={`Step ${i + 1}`}
          value={step}
          onChangeText={v => updateAt(steps, setSteps)(i, v)}
          multiline
        />
      ))}
      <TouchableOpacity onPress={addLine(steps, setSteps)}>
        <Text style={styles.addMore}>+ Add step</Text>
      </TouchableOpacity>

      <Button
        label="Publish recipe"
        onPress={submit}
        loading={busy}
        fullWidth
        size="lg"
        style={{ marginTop: spacing.xl }}
      />
    </ScrollView>
  );
};

export default CreateRecipeScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface, padding: spacing.lg },
  heading: { ...typography.title, marginBottom: spacing.lg, marginTop: spacing.md },
  label: {
    ...typography.bodyStrong,
    color: colors.textMuted,
    marginTop: spacing.md,
    marginBottom: spacing.xs + 2,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  addMore: {
    color: colors.primary,
    fontWeight: '600',
    marginTop: spacing.xs,
    fontSize: 14,
  },
});
