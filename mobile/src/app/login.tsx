import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isDemo } from '@/api/config';
import { useAuth } from '@/auth/AuthContext';
import { Button } from '@/components/Button';
import { radius, space, touchTarget } from '@/theme';
import { makeStyles } from '@/ThemeProvider';

export default function LoginScreen() {
  const styles = useStyles();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signIn(email.trim(), password);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not sign in.');
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title} accessibilityRole="header">
            Machine Health Monitor
          </Text>
          <Text style={styles.intro}>Sign in to see your machines.</Text>
          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              accessibilityLabel="Email"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              keyboardType="email-address"
              onChangeText={setEmail}
              style={styles.input}
              value={email}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              accessibilityLabel="Password"
              autoCapitalize="none"
              autoComplete="current-password"
              onChangeText={setPassword}
              onSubmitEditing={submit}
              secureTextEntry
              style={styles.input}
              value={password}
            />
          </View>
          {error && (
            <Text accessibilityLiveRegion="polite" role="alert" style={styles.error}>
              {error}
            </Text>
          )}
          <Button label="Sign in" onPress={submit} busy={busy} />
          {isDemo && (
            <Text style={styles.demo}>
              Demo with simulated machines. Sign in as operator@example.com or manager@example.com
              with the password demo1234. Changes are lost when you reload the page.
            </Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: space.lg,
    gap: space.md,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  title: { fontSize: 28, fontWeight: '700', color: colors.ink },
  intro: { fontSize: 16, color: colors.muted, marginBottom: space.sm },
  field: { gap: space.xs },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink },
  input: {
    minHeight: touchTarget,
    borderWidth: 1,
    borderColor: colors.muted,
    borderRadius: radius,
    paddingHorizontal: space.md,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  demo: { fontSize: 14, lineHeight: 20, color: colors.muted },
  error: { color: colors.danger, fontSize: 15 },
}));
