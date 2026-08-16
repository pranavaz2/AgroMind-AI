/**
 * ForgotPasswordScreen
 * ─────────────────────
 * Three-step password reset flow:
 *   Step 1 — Enter email → POST /auth/forgot-password → OTP sent (logged to console in dev)
 *   Step 2 — Enter 6-digit OTP → POST /auth/verify-reset-otp
 *   Step 3 — Enter + confirm new password → POST /auth/reset-password
 */

import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput as RNTextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, Snackbar, TextInput } from 'react-native-paper';
import ScreenContainer from '../../components/ScreenContainer';
import { theme } from '../../constants/theme';
import apiClient from '../../services/apiClient';

const STEPS = ['Email', 'OTP', 'New Password'];

export default function ForgotPasswordScreen({ navigation }) {
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [snackbar, setSnackbar] = useState({ visible: false, message: '', error: false });
  const otpRefs = useRef([]);

  function showError(msg) {
    setSnackbar({ visible: true, message: msg, error: true });
  }
  function showSuccess(msg) {
    setSnackbar({ visible: true, message: msg, error: false });
  }

  // ── Step 1: Send OTP ─────────────────────────────────────────────────
  async function handleSendOtp() {
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email.trim())) {
      return showError('Please enter a valid email address.');
    }
    setIsSubmitting(true);
    try {
      await apiClient.post('/auth/forgot-password', { email: email.trim() });
      showSuccess('Reset code sent! Check your email or the server console.');
      setStep(1);
    } catch (err) {
      showError(err.message || 'Failed to send reset code. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  // ── Step 2: Verify OTP ───────────────────────────────────────────────
  async function handleVerifyOtp() {
    const otpStr = otp.join('');
    if (otpStr.length < 6) return showError('Please enter all 6 digits of the code.');
    setIsSubmitting(true);
    try {
      await apiClient.post('/auth/verify-reset-otp', { email: email.trim(), otp: otpStr });
      setStep(2);
    } catch (err) {
      showError(err.message || 'Invalid or expired code.');
    } finally {
      setIsSubmitting(false);
    }
  }

  // ── Step 3: Reset Password ────────────────────────────────────────────
  async function handleResetPassword() {
    if (newPassword.length < 6) return showError('Password must be at least 6 characters.');
    if (newPassword !== confirmPassword) return showError('Passwords do not match.');
    setIsSubmitting(true);
    try {
      await apiClient.post('/auth/reset-password', {
        email: email.trim(),
        otp: otp.join(''),
        newPassword,
      });
      showSuccess('Password reset! You can now log in.');
      setTimeout(() => navigation.goBack(), 1500);
    } catch (err) {
      showError(err.message || 'Failed to reset password.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleOtpChange(value, index) {
    const next = [...otp];
    next[index] = value.replace(/[^0-9]/g, '').slice(-1);
    setOtp(next);
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpKeyPress(e, index) {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  return (
    <ScreenContainer padded={false}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

          {/* Back button */}
          <TouchableOpacity onPress={() => step > 0 ? setStep(step - 1) : navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={22} color={theme.colors.text} />
          </TouchableOpacity>

          {/* Logo */}
          <View style={styles.logoRow}>
            <View style={styles.logoMark}>
              <LinearGradient colors={[theme.colors.primaryDark, theme.colors.primarySoft]} style={StyleSheet.absoluteFill} />
              <Ionicons name="lock-open-outline" size={22} color={theme.colors.primary} />
            </View>
          </View>

          {/* Step indicator */}
          <View style={styles.stepRow}>
            {STEPS.map((label, i) => (
              <View key={label} style={styles.stepItem}>
                <View style={[styles.stepDot, i <= step && styles.stepDotActive, i < step && styles.stepDotDone]}>
                  {i < step
                    ? <Ionicons name="checkmark" size={12} color="#fff" />
                    : <Text style={[styles.stepNum, i === step && styles.stepNumActive]}>{i + 1}</Text>
                  }
                </View>
                <Text style={[styles.stepLabel, i === step && styles.stepLabelActive]}>{label}</Text>
              </View>
            ))}
          </View>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>
              {step === 0 ? 'Forgot\nPassword?' : step === 1 ? 'Enter\nReset Code' : 'Set New\nPassword'}
            </Text>
            <Text style={styles.subtitle}>
              {step === 0
                ? 'Enter your registered email and we\'ll send you a 6-digit reset code.'
                : step === 1
                  ? `We sent a code to ${email}. Enter it below.`
                  : 'Choose a strong new password for your account.'}
            </Text>
          </View>

          {/* ── Step 0: Email ─────────────────────── */}
          {step === 0 && (
            <View style={styles.card}>
              <TextInput
                mode="outlined"
                label="Registered email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                left={<TextInput.Icon icon="email-outline" />}
                style={styles.input}
                outlineStyle={styles.inputOutline}
                disabled={isSubmitting}
              />
              <TouchableOpacity onPress={handleSendOtp} disabled={isSubmitting} style={styles.primaryBtnOuter} activeOpacity={0.85}>
                <LinearGradient colors={[theme.colors.primary, theme.colors.primaryDark]} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>{isSubmitting ? 'Sending...' : 'Send Reset Code'}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}

          {/* ── Step 1: OTP ──────────────────────── */}
          {step === 1 && (
            <View style={styles.card}>
              <View style={styles.otpRow}>
                {otp.map((digit, i) => (
                  <RNTextInput
                    key={i}
                    ref={(r) => (otpRefs.current[i] = r)}
                    style={[styles.otpBox, digit && styles.otpBoxFilled]}
                    value={digit}
                    onChangeText={(v) => handleOtpChange(v, i)}
                    onKeyPress={(e) => handleOtpKeyPress(e, i)}
                    keyboardType="number-pad"
                    maxLength={1}
                    selectTextOnFocus
                  />
                ))}
              </View>
              <Button mode="text" textColor={theme.colors.primary} onPress={handleSendOtp} compact style={{ marginBottom: 12 }}>
                Resend code
              </Button>
              <TouchableOpacity onPress={handleVerifyOtp} disabled={isSubmitting} style={styles.primaryBtnOuter} activeOpacity={0.85}>
                <LinearGradient colors={[theme.colors.primary, theme.colors.primaryDark]} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>{isSubmitting ? 'Verifying...' : 'Verify Code'}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}

          {/* ── Step 2: New Password ─────────────── */}
          {step === 2 && (
            <View style={styles.card}>
              <TextInput
                mode="outlined"
                label="New password"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={!isPasswordVisible}
                left={<TextInput.Icon icon="lock-outline" />}
                right={
                  <TextInput.Icon
                    icon={isPasswordVisible ? 'eye-off-outline' : 'eye-outline'}
                    onPress={() => setIsPasswordVisible((v) => !v)}
                  />
                }
                style={styles.input}
                outlineStyle={styles.inputOutline}
                disabled={isSubmitting}
              />
              <TextInput
                mode="outlined"
                label="Confirm new password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!isPasswordVisible}
                left={<TextInput.Icon icon="lock-check-outline" />}
                style={[styles.input, { marginTop: 12 }]}
                outlineStyle={styles.inputOutline}
                disabled={isSubmitting}
              />
              <TouchableOpacity onPress={handleResetPassword} disabled={isSubmitting} style={styles.primaryBtnOuter} activeOpacity={0.85}>
                <LinearGradient colors={[theme.colors.primary, theme.colors.primaryDark]} style={styles.primaryBtn}>
                  <Ionicons name="checkmark-circle-outline" size={18} color={theme.colors.background} style={{ marginRight: 8 }} />
                  <Text style={styles.primaryBtnText}>{isSubmitting ? 'Resetting...' : 'Reset Password'}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>

      <Snackbar
        visible={snackbar.visible}
        onDismiss={() => setSnackbar((s) => ({ ...s, visible: false }))}
        duration={4000}
        style={{ backgroundColor: snackbar.error ? theme.colors.danger : theme.colors.success }}
      >
        {snackbar.message}
      </Snackbar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, padding: theme.spacing.lg, paddingBottom: 40 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: theme.colors.glass, borderWidth: 1, borderColor: theme.colors.border, marginBottom: theme.spacing.lg },
  logoRow: { marginBottom: theme.spacing.lg },
  logoMark: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: theme.colors.primaryDark },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: theme.spacing.xl },
  stepItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepDot: { width: 24, height: 24, borderRadius: 12, backgroundColor: theme.colors.glass, borderWidth: 1, borderColor: theme.colors.border, alignItems: 'center', justifyContent: 'center' },
  stepDotActive: { backgroundColor: theme.colors.primaryDark, borderColor: theme.colors.primary },
  stepDotDone: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  stepNum: { fontSize: 11, fontWeight: '700', color: theme.colors.textMuted },
  stepNumActive: { color: theme.colors.primary },
  stepLabel: { fontSize: 11, color: theme.colors.textMuted },
  stepLabelActive: { color: theme.colors.text, fontWeight: '600' },
  header: { marginBottom: theme.spacing.xl },
  title: { color: theme.colors.text, fontSize: theme.typography.size.display, fontWeight: theme.typography.weight.black, lineHeight: theme.typography.lineHeight.display, letterSpacing: theme.typography.letterSpacing.tight },
  subtitle: { marginTop: theme.spacing.sm, color: theme.colors.textMuted, fontSize: theme.typography.size.base, lineHeight: theme.typography.lineHeight.base },
  card: { backgroundColor: theme.colors.glass, borderRadius: theme.radius.xl, borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.lg },
  input: { backgroundColor: theme.colors.surface },
  inputOutline: { borderRadius: theme.radius.md },
  primaryBtnOuter: { marginTop: theme.spacing.md, borderRadius: theme.radius.md, overflow: 'hidden' },
  primaryBtn: { height: theme.layout.buttonHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm },
  primaryBtnText: { color: theme.colors.background, fontSize: theme.typography.size.base, fontWeight: theme.typography.weight.heavy, letterSpacing: theme.typography.letterSpacing.wide },
  otpRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 8 },
  otpBox: { flex: 1, height: 52, backgroundColor: theme.colors.surface, borderRadius: 10, borderWidth: 1, borderColor: theme.colors.border, textAlign: 'center', fontSize: 22, fontWeight: '700', color: theme.colors.text },
  otpBoxFilled: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primaryDark + '20' },
});
