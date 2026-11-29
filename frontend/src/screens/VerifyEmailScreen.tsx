import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GreenHouseBrand } from '../components/ShoporaBrand';
import { apiRequest } from '../services/api';
import { colors } from '../theme/colors';

type Props = { email: string; onLogin: () => void };

export function VerifyEmailScreen({ email, onLogin }: Props) {
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyAction, setBusyAction] = useState<'verify' | 'resend' | null>(null);
  const [verified, setVerified] = useState(false);
  const inputRefs = useRef<({ focus: () => void } | null)[]>([]);
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (redirectTimer.current) clearTimeout(redirectTimer.current);
  }, []);

  function handleOtpChange(index: number, value: string) {
    const digits = value.replace(/\D/g, '');
    const next = Array.from({ length: 6 }, (_, position) => otp[position] ?? '');

    if (digits.length > 1) {
      const pastedDigits = digits.slice(0, 6 - index);
      pastedDigits.split('').forEach((digit, offset) => {
        next[index + offset] = digit;
      });
      setOtp(next.join(''));
      inputRefs.current[Math.min(index + pastedDigits.length, 5)]?.focus();
      setError('');
      return;
    }

    next[index] = digits;
    setOtp(next.join(''));
    setError('');
    if (digits && index < 5) inputRefs.current[index + 1]?.focus();
  }

  async function handleVerifyEmail() {
    setError('');
    setNotice('');
    setBusyAction('verify');
    try {
      const response = await apiRequest<{ success: true; message: string }>('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ email, otp }),
      });
      setVerified(true);
      setNotice(response.message);
      redirectTimer.current = setTimeout(onLogin, 1600);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to verify your email.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleResendOtp() {
    setError('');
    setNotice('');
    setBusyAction('resend');
    try {
      const response = await apiRequest<{ success: true; message: string }>('/auth/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setOtp('');
      setNotice(response.message);
      inputRefs.current[0]?.focus();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to resend the verification code.');
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <View style={styles.page}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <GreenHouseBrand />
            <Text style={styles.title}>Verify Your Email</Text>
            <Text style={styles.subtitle}>Enter the 6-digit code sent to</Text>
            <Text style={styles.email}>{email}</Text>

            {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
            {notice ? <View style={verified ? styles.successBox : styles.noticeBox}><Text style={verified ? styles.successText : styles.noticeText}>{notice}</Text></View> : null}

            {!verified ? (
              <>
                <View style={styles.otpRow}>
                  {Array.from({ length: 6 }, (_, index) => (
                    <TextInput
                      key={index}
                      ref={(element) => { inputRefs.current[index] = element; }}
                      accessibilityLabel={`Verification code digit ${index + 1}`}
                      style={styles.otpInput}
                      value={otp[index] ?? ''}
                      onChangeText={(value) => handleOtpChange(index, value)}
                      onKeyPress={({ nativeEvent }) => {
                        if (nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
                          inputRefs.current[index - 1]?.focus();
                        }
                      }}
                      keyboardType="number-pad"
                      textContentType="oneTimeCode"
                      maxLength={6}
                      selectTextOnFocus
                      editable={busyAction === null}
                    />
                  ))}
                </View>

                <Pressable
                  accessibilityRole="button"
                  onPress={handleVerifyEmail}
                  disabled={busyAction !== null || otp.length !== 6}
                  style={({ pressed }) => [styles.button, (pressed || busyAction !== null || otp.length !== 6) && styles.buttonDisabled]}
                >
                  {busyAction === 'verify' ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Verify Email</Text>}
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  onPress={handleResendOtp}
                  disabled={busyAction !== null}
                  style={({ pressed }) => [styles.resendButton, (pressed || busyAction !== null) && styles.pressed]}
                >
                  {busyAction === 'resend' ? <ActivityIndicator color={colors.primary} /> : <Text style={styles.resendText}>Resend OTP</Text>}
                </Pressable>
              </>
            ) : null}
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
  title: { textAlign: 'center', color: colors.text, fontSize: 27, fontWeight: '800', marginTop: 24 },
  subtitle: { textAlign: 'center', color: colors.textMuted, fontSize: 15, marginTop: 10 },
  email: { textAlign: 'center', color: colors.text, fontSize: 15, fontWeight: '700', marginTop: 4, marginBottom: 24 },
  otpRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
  otpInput: { width: '14%', maxWidth: 46, height: 56, borderWidth: 1, borderColor: colors.border, borderRadius: 12, textAlign: 'center', color: colors.text, fontSize: 22, fontWeight: '700', backgroundColor: colors.background },
  button: { minHeight: 56, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  buttonDisabled: { opacity: 0.55 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  resendButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  resendText: { color: colors.primary, fontSize: 15, fontWeight: '800' },
  pressed: { opacity: 0.75 },
  errorBox: { backgroundColor: '#FFF0F0', borderRadius: 12, padding: 12, marginBottom: 14 },
  errorText: { color: colors.error, textAlign: 'center', fontSize: 13 },
  noticeBox: { backgroundColor: colors.primarySoft, borderRadius: 12, padding: 12, marginBottom: 14 },
  noticeText: { color: colors.primaryDark, textAlign: 'center', fontSize: 13 },
  successBox: { backgroundColor: colors.primarySoft, borderRadius: 12, padding: 12, marginBottom: 14 },
  successText: { color: colors.success, textAlign: 'center', fontSize: 14, fontWeight: '700' },
});
