import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/src/context/AuthContext';
import { Button } from '@/src/components/Button';
import { colors, spacing, typography, radii } from '@/src/theme/tokens';

const SignInScreen = () => {
  const router = useRouter();
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      if (mode === 'signup') {
        if (!displayName.trim()) {
          Alert.alert('Display name required');
          return;
        }
        await signUp(email.trim(), password, displayName.trim());
      } else {
        await signIn(email.trim(), password);
      }
      router.replace('/home');
    } catch (err: any) {
      Alert.alert(
        mode === 'signin' ? 'Sign in failed' : 'Sign up failed',
        err?.message ?? 'Please try again',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Text style={styles.title}>
        {mode === 'signin' ? 'Welcome back' : 'Create account'}
      </Text>
      <Text style={styles.subtitle}>
        {mode === 'signin' ? 'Sign in to share recipes' : 'Join the cooking community'}
      </Text>

      {mode === 'signup' && (
        <TextInput
          style={styles.input}
          placeholder="Display name"
          value={displayName}
          onChangeText={setDisplayName}
          autoCapitalize="words"
        />
      )}

      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
      />

      <Button
        label={mode === 'signin' ? 'Sign in' : 'Sign up'}
        onPress={submit}
        loading={busy}
        fullWidth
        size="lg"
        style={{ marginTop: spacing.sm, marginBottom: spacing.lg }}
      />

      <TouchableOpacity onPress={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>
        <Text style={styles.toggleText}>
          {mode === 'signin'
            ? "Don't have an account? Sign up"
            : 'Already have an account? Sign in'}
        </Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
};

export default SignInScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: spacing.xl,
    justifyContent: 'center',
  },
  title: { ...typography.title, marginBottom: spacing.xs + 2 },
  subtitle: {
    ...typography.body,
    color: colors.textSubtle,
    marginBottom: spacing.xxl,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: 14,
    fontSize: 16,
    marginBottom: spacing.md,
  },
  toggleText: {
    color: colors.primary,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '500',
  },
});
