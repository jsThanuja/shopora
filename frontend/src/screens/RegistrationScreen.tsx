import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AuthField } from '../components/AuthField';
import { ShoporaBrand } from '../components/ShoporaBrand';
import { colors } from '../theme/colors';

type RegistrationScreenProps = {
  onBackToLogin: () => void;
};

type RegistrationErrors = Partial<Record<'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword', string>>;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^[+]?[(]?[0-9]{1,4}[)]?[\s./0-9-]{6,}$/;

export function RegistrationScreen({ onBackToLogin }: RegistrationScreenProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<RegistrationErrors>({});

  function clearError(field: keyof RegistrationErrors) {
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
  }

  function validate() {
    const nextErrors: RegistrationErrors = {};

    if (!fullName.trim()) nextErrors.fullName = 'Enter your full name.';
    else if (fullName.trim().length < 2) nextErrors.fullName = 'Name must be at least 2 characters.';

    if (!email.trim()) nextErrors.email = 'Enter your email address.';
    else if (!emailPattern.test(email.trim())) nextErrors.email = 'Enter a valid email address.';

    if (!phone.trim()) nextErrors.phone = 'Enter your phone number.';
    else if (!phonePattern.test(phone.trim())) nextErrors.phone = 'Enter a valid phone number.';

    if (!password) nextErrors.password = 'Create a password.';
    else if (password.length < 8) nextErrors.password = 'Password must be at least 8 characters.';

    if (!confirmPassword) nextErrors.confirmPassword = 'Confirm your password.';
    else if (password !== confirmPassword) nextErrors.confirmPassword = 'Passwords do not match.';

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleCreateAccount() {
    if (validate()) {
      // Registration submission is intentionally not connected in this frontend-only step.
    }
  }

  return (
    <View style={styles.page}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <ShoporaBrand />

            <View style={styles.headingBlock}>
              <Text style={styles.title}>Create account</Text>
              <Text style={styles.subtitle}>Join Shopora and start discovering</Text>
            </View>

            <View style={styles.form}>
              <AuthField
                label="Full name"
                value={fullName}
                onChangeText={(value) => { setFullName(value); clearError('fullName'); }}
                placeholder="Your full name"
                autoCapitalize="words"
                textContentType="name"
                error={errors.fullName}
              />
              <AuthField
                label="Email address"
                value={email}
                onChangeText={(value) => { setEmail(value); clearError('email'); }}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="emailAddress"
                error={errors.email}
              />
              <AuthField
                label="Phone number"
                value={phone}
                onChangeText={(value) => { setPhone(value); clearError('phone'); }}
                placeholder="+1 555 123 4567"
                keyboardType="phone-pad"
                textContentType="telephoneNumber"
                error={errors.phone}
              />
              <AuthField
                label="Password"
                value={password}
                onChangeText={(value) => { setPassword(value); clearError('password'); }}
                placeholder="At least 8 characters"
                autoCapitalize="none"
                textContentType="newPassword"
                isPassword
                error={errors.password}
              />
              <AuthField
                label="Confirm password"
                value={confirmPassword}
                onChangeText={(value) => { setConfirmPassword(value); clearError('confirmPassword'); }}
                placeholder="Re-enter your password"
                autoCapitalize="none"
                textContentType="newPassword"
                isPassword
                error={errors.confirmPassword}
              />

              <Pressable
                accessibilityRole="button"
                onPress={handleCreateAccount}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
              >
                <Text style={styles.primaryButtonText}>Create account</Text>
              </Pressable>

              <View style={styles.switchRow}>
                <Text style={styles.switchPrompt}>Already have an account?</Text>
                <Pressable accessibilityRole="button" onPress={onBackToLogin}>
                  <Text style={styles.switchAction}>Login</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#FBFAFE' },
  keyboardView: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 36,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 32,
    borderWidth: 1,
    borderColor: '#F0EDF6',
    shadowColor: '#352B50',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.08,
    shadowRadius: 28,
    elevation: 6,
  },
  headingBlock: { alignItems: 'center', marginTop: 28, marginBottom: 24 },
  title: { color: colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: colors.textMuted, fontSize: 15, marginTop: 8 },
  form: { width: '100%' },
  primaryButton: {
    minHeight: 56,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  pressed: { backgroundColor: colors.primaryDark, transform: [{ scale: 0.995 }] },
  primaryButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 20 },
  switchPrompt: { color: colors.textMuted, fontSize: 14, marginRight: 6 },
  switchAction: { color: colors.primary, fontSize: 14, fontWeight: '800' },
});
