import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AuthField } from '../components/AuthField';
import { GreenHouseBrand } from '../components/ShoporaBrand';
import { colors } from '../theme/colors';
import { apiRequest } from '../services/api';

export function GreenHouseRegisterScreen({ onLogin }: { onLogin: () => void }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.fullName = 'Enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (!phone.trim()) next.phone = 'Enter your phone number.';
    if (password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      await apiRequest<{ success: true; message: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
          confirmPassword,
        }),
      });

      Alert.alert('Account created', 'Your Green House account was saved successfully.', [
        { text: 'Continue to login', onPress: onLogin },
      ]);
    } catch (error) {
      setErrors({ general: error instanceof Error ? error.message : 'Unable to create account.' });
    } finally {
      setLoading(false);
    }
  }

  const clear = (field: string) => setErrors((current) => ({ ...current, [field]: '', general: '' }));

  return (
    <View style={styles.page}><StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <GreenHouseBrand />
            <Text style={styles.title}>Create account</Text>
            <Text style={styles.subtitle}>Start building your own green space</Text>
            {errors.general ? <View style={styles.generalError}><Text style={styles.generalText}>{errors.general}</Text></View> : null}
            <AuthField label="Full name" value={fullName} onChangeText={(v) => { setFullName(v); clear('fullName'); }} placeholder="Your full name" autoCapitalize="words" error={errors.fullName} />
            <AuthField label="Email address" value={email} onChangeText={(v) => { setEmail(v); clear('email'); }} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" error={errors.email} />
            <AuthField label="Phone number" value={phone} onChangeText={(v) => { setPhone(v); clear('phone'); }} placeholder="+1 555 123 4567" keyboardType="phone-pad" error={errors.phone} />
            <AuthField label="Password" value={password} onChangeText={(v) => { setPassword(v); clear('password'); }} placeholder="At least 8 characters" autoCapitalize="none" isPassword error={errors.password} />
            <AuthField label="Confirm password" value={confirmPassword} onChangeText={(v) => { setConfirmPassword(v); clear('confirmPassword'); }} placeholder="Re-enter your password" autoCapitalize="none" isPassword error={errors.confirmPassword} />
            <Pressable accessibilityRole="button" onPress={handleRegister} disabled={loading} style={({ pressed }) => [styles.button, (pressed || loading) && styles.pressed]}>
              {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Create account</Text>}
            </Pressable>
            <View style={styles.switchRow}><Text style={styles.prompt}>Already have an account?</Text><Pressable onPress={onLogin}><Text style={styles.action}>Sign in</Text></Pressable></View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F4F7F2' }, scroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 440, backgroundColor: '#FFFFFF', borderRadius: 28, padding: 24, borderWidth: 1, borderColor: '#E4EADF' },
  title: { textAlign: 'center', color: colors.text, fontSize: 28, fontWeight: '800', marginTop: 24 }, subtitle: { textAlign: 'center', color: colors.textMuted, fontSize: 15, marginTop: 8, marginBottom: 22 },
  generalError: { backgroundColor: '#FFF0F0', borderRadius: 12, padding: 12, marginBottom: 14 }, generalText: { color: colors.error, textAlign: 'center', fontSize: 13 },
  button: { minHeight: 56, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 4 }, pressed: { opacity: 0.82 }, buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 }, prompt: { color: colors.textMuted, marginRight: 6 }, action: { color: colors.primary, fontWeight: '800' },
});
