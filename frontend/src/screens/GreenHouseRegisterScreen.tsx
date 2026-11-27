import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AuthField } from '../components/AuthField';
import { GreenHouseBrand } from '../components/ShoporaBrand';
import { colors } from '../theme/colors';
import { apiRequest } from '../services/api';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const phonePattern = /^\+?[0-9\s().-]{7,20}$/;

export function GreenHouseRegisterScreen({ onLogin }: { onLogin: () => void }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  function validatePassword(value: string) {
    if (value.length < 8) return 'Password must be at least 8 characters.';
    if (!/[A-Z]/.test(value)) return 'Password must include at least one uppercase letter.';
    if (!/[a-z]/.test(value)) return 'Password must include at least one lowercase letter.';
    if (!/[0-9]/.test(value)) return 'Password must include at least one number.';
    return '';
  }

  function validateRegistration() {
    const next: Record<string, string> = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const phoneDigits = trimmedPhone.replace(/\D/g, '');

    if (trimmedName.length < 2) next.fullName = 'Enter your full name.';
    if (!trimmedEmail) next.email = 'Enter your email address.';
    else if (!emailPattern.test(trimmedEmail)) next.email = 'Enter a valid email address.';
    if (!trimmedPhone) next.phone = 'Enter your phone number.';
    else if (!phonePattern.test(trimmedPhone) || phoneDigits.length < 7 || phoneDigits.length > 15) {
      next.phone = 'Enter a valid phone number (7–15 digits).';
    }

    const passwordError = validatePassword(password);
    if (passwordError) next.password = passwordError;
    if (!confirmPassword) next.confirmPassword = 'Confirm your password.';
    else if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSendOtp() {
    if (!validateRegistration()) return;

    setLoading(true);
    try {
      await apiRequest<{ success: true; message: string }>('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ fullName: fullName.trim(), email: email.trim(), phone: phone.trim(), password, confirmPassword }),
      });
      setOtpSent(true);
      setOtp('');
      Alert.alert('Verification code sent', 'Enter the 6-digit code sent to your email.');
    } catch (error) {
      setErrors({ general: error instanceof Error ? error.message : 'Unable to send verification code.' });
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp() {
    if (!/^\d{6}$/.test(otp)) {
      setErrors({ otp: 'Enter the 6-digit verification code.' });
      return;
    }

    setLoading(true);
    try {
      const response = await apiRequest<{ success: true; message: string }>('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), otp }),
      });
      Alert.alert('Account created successfully', response.message, [{ text: 'Continue to login', onPress: onLogin }]);
    } catch (error) {
      setErrors({ general: error instanceof Error ? error.message : 'Unable to verify code.' });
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
            <Text style={styles.title}>{otpSent ? 'Verify your email' : 'Create account'}</Text>
            <Text style={styles.subtitle}>{otpSent ? `Enter the 6-digit code sent to ${email.trim()}` : 'Start building your own green space'}</Text>
            {errors.general ? <View style={styles.generalError}><Text style={styles.generalText}>{errors.general}</Text></View> : null}

            {!otpSent ? (
              <>
                <AuthField label="Full name" value={fullName} onChangeText={(v) => { setFullName(v); clear('fullName'); }} placeholder="Your full name" autoCapitalize="words" textContentType="name" error={errors.fullName} />
                <AuthField label="Email address" value={email} onChangeText={(v) => { setEmail(v); clear('email'); }} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} textContentType="emailAddress" error={errors.email} />
                <AuthField label="Phone number" value={phone} onChangeText={(v) => { setPhone(v); clear('phone'); }} placeholder="+1 555 123 4567" keyboardType="phone-pad" textContentType="telephoneNumber" error={errors.phone} />
                <AuthField label="Password" value={password} onChangeText={(v) => { setPassword(v); clear('password'); if (confirmPassword) clear('confirmPassword'); }} placeholder="8+ characters with upper, lower and number" autoCapitalize="none" textContentType="newPassword" isPassword error={errors.password} />
                <AuthField label="Confirm password" value={confirmPassword} onChangeText={(v) => { setConfirmPassword(v); clear('confirmPassword'); }} placeholder="Re-enter your password" autoCapitalize="none" textContentType="newPassword" isPassword error={errors.confirmPassword} />
                <Pressable accessibilityRole="button" onPress={handleSendOtp} disabled={loading} style={({ pressed }) => [styles.button, (pressed || loading) && styles.pressed]}>
                  {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Send verification code</Text>}
                </Pressable>
              </>
            ) : (
              <>
                <AuthField label="6-digit verification code" value={otp} onChangeText={(v) => { setOtp(v.replace(/[^0-9]/g, '').slice(0, 6)); clear('otp'); }} placeholder="123456" keyboardType="number-pad" textContentType="oneTimeCode" error={errors.otp} />
                <Pressable accessibilityRole="button" onPress={handleVerifyOtp} disabled={loading} style={({ pressed }) => [styles.button, (pressed || loading) && styles.pressed]}>
                  {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Verify and create account</Text>}
                </Pressable>
                <Pressable accessibilityRole="button" onPress={handleSendOtp} disabled={loading} style={styles.resendButton}>
                  <Text style={styles.resendText}>Resend code</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => { setOtpSent(false); setOtp(''); }} style={styles.resendButton}>
                  <Text style={styles.resendText}>Change email details</Text>
                </Pressable>
              </>
            )}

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
  resendButton: { alignItems: 'center', paddingVertical: 14 }, resendText: { color: colors.primary, fontSize: 14, fontWeight: '800' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 12 }, prompt: { color: colors.textMuted, marginRight: 6 }, action: { color: colors.primary, fontWeight: '800' },
});
