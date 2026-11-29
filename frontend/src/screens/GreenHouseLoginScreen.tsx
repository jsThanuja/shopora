import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AuthField } from '../components/AuthField';
import { GreenHouseBrand } from '../components/ShoporaBrand';
import { colors } from '../theme/colors';
import { apiRequest } from '../services/api';

export type AuthUser = { id: string; fullName: string; email: string; phone: string };

type Props = {
  onRegister: () => void;
  onVerifyEmail: (email: string) => void;
  onAuthenticated: (token: string, user: AuthUser) => void;
};

export function GreenHouseLoginScreen({ onRegister, onVerifyEmail, onAuthenticated }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({});
  const [loading, setLoading] = useState(false);
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);

  async function handleLogin() {
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Enter your password.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const response = await apiRequest<{ token: string; user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      onAuthenticated(response.token, response.user);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to login.';
      setNeedsEmailVerification(message === 'Please verify your email before logging in.');
      setErrors({ general: message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.page}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <GreenHouseBrand />
            <View style={styles.hero}><Text style={styles.leaf}>🌱</Text></View>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>Discover plants and grow a greener space</Text>

            {errors.general ? <View style={styles.generalError}><Text style={styles.generalText}>{errors.general}</Text></View> : null}
            {needsEmailVerification ? (
              <Pressable onPress={() => onVerifyEmail(email.trim())} style={styles.verifyLink}>
                <Text style={styles.action}>Verify your email</Text>
              </Pressable>
            ) : null}
            <AuthField label="Email address" value={email} onChangeText={(value) => { setEmail(value); setNeedsEmailVerification(false); setErrors((e) => ({ ...e, email: undefined, general: undefined })); }} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} error={errors.email} />
            <AuthField label="Password" value={password} onChangeText={(value) => { setPassword(value); setNeedsEmailVerification(false); setErrors((e) => ({ ...e, password: undefined, general: undefined })); }} placeholder="Enter your password" autoCapitalize="none" isPassword error={errors.password} />

            <Pressable accessibilityRole="button" onPress={handleLogin} disabled={loading} style={({ pressed }) => [styles.button, (pressed || loading) && styles.pressed]}>
              <Text style={styles.buttonText}>{loading ? 'Signing in...' : 'Sign in'}</Text>
            </Pressable>

            <View style={styles.switchRow}><Text style={styles.prompt}>New to Green House?</Text><Pressable onPress={onRegister}><Text style={styles.action}>Create account</Text></Pressable></View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F4F7F2' },
  scroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 440, backgroundColor: '#FFFFFF', borderRadius: 28, padding: 24, borderWidth: 1, borderColor: '#E4EADF' },
  hero: { height: 96, alignItems: 'center', justifyContent: 'center', marginTop: 20, borderRadius: 20, backgroundColor: '#EEF7E9' },
  leaf: { fontSize: 48 }, title: { textAlign: 'center', color: colors.text, fontSize: 28, fontWeight: '800', marginTop: 22 },
  subtitle: { textAlign: 'center', color: colors.textMuted, fontSize: 15, marginTop: 8, marginBottom: 24 },
  generalError: { backgroundColor: '#FFF0F0', borderRadius: 12, padding: 12, marginBottom: 14 },
  generalText: { color: colors.error, textAlign: 'center', fontSize: 13 },
  verifyLink: { alignItems: 'center', marginBottom: 14 },
  button: { minHeight: 56, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  pressed: { opacity: 0.82 }, buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 22 }, prompt: { color: colors.textMuted, marginRight: 6 }, action: { color: colors.primary, fontWeight: '800' },
});
