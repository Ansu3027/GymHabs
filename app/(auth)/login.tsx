import { useRouter } from 'expo-router';
import { ArrowLeft, Check, Eye, EyeOff, MailCheck } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Palette } from '@/constants/Theme';
import { ENABLE_GOOGLE_FEATURES } from '@/lib/googleDriveBackup';
import { checkLeakedPassword } from '@/lib/passwordSecurity';
import { useAuth } from '@/providers/AuthProvider';
import { useAppTheme } from '@/providers/ThemeProvider';

export default function LoginScreen() {
  const router = useRouter();
  const { theme, accent } = useAppTheme();
  const { signIn, signUp, verifySignUpOtp, resendSignUpOtp, signInWithGoogle } =
    useAuth();

  const [mode, setMode] = useState<'login' | 'signup' | 'verify'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const formatAuthError = (rawMessage: string): string => {
    const lower = rawMessage.toLowerCase();
    if (lower.includes('invalid login credentials')) {
      return 'Correo o contraseña incorrectos.';
    }
    if (lower.includes('email not confirmed')) {
      return 'Tu correo aún no está confirmado. Ingresa el código de verificación que enviamos a tu correo.';
    }
    if (lower.includes('user already registered')) {
      return 'Ya existe una cuenta registrada con este correo.';
    }
    if (lower.includes('token has expired') || lower.includes('invalid') || lower.includes('otp')) {
      return 'El código es incorrecto o ya expiró. Revisa tu correo o solicita uno nuevo.';
    }
    if (lower.includes('rate limit') || lower.includes('too many requests') || lower.includes('security purposes')) {
      return 'Demasiados intentos. Espera 60 segundos e inténtalo de nuevo.';
    }
    return 'No se pudo completar la autenticación. Verifica tus datos e intenta de nuevo.';
  };

  const handleVerifyOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const cleaned = otpCode.replace(/\D/g, '');
    if (cleaned.length < 6 || cleaned.length > 8) {
      setErrorMsg('Ingresa el código de verificación enviado a tu correo (6 a 8 dígitos).');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await verifySignUpOtp(email.trim(), cleaned);
      if (error) {
        setErrorMsg(formatAuthError(error));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setResending(true);
    try {
      const { error } = await resendSignUpOtp(email.trim());
      if (error) {
        setErrorMsg(formatAuthError(error));
      } else {
        setInfoMsg('Enviamos un nuevo código de verificación a tu correo.');
        setResendCooldown(60);
      }
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg('Ingresa tu correo y contraseña.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Ingresa un correo electrónico válido.');
      return;
    }
    const minLen = mode === 'signup' ? 8 : 6;
    if (password.length < minLen) {
      setErrorMsg(`La contraseña debe tener al menos ${minLen} caracteres.`);
      return;
    }
    if (mode === 'signup' && !acceptedLegal) {
      setErrorMsg(
        'Debes aceptar la Política de Privacidad, los Términos de Uso y el Aviso de Salud para crear tu cuenta.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const { error } = await signIn(trimmedEmail, password);
        if (error) {
          setErrorMsg(formatAuthError(error));
          if (error.toLowerCase().includes('email not confirmed')) {
            setOtpCode('');
            setMode('verify');
          }
        }
      } else {
        const leakCheck = await checkLeakedPassword(password);
        if (leakCheck.leaked) {
          setErrorMsg(
            `Esta contraseña apareció en ${leakCheck.count.toLocaleString('es-ES')} filtraciones de datos conocidas. Por tu seguridad, elige otra contraseña.`
          );
          return;
        }
        const { error, needsConfirmation } = await signUp(
          trimmedEmail,
          password,
          displayName
        );
        if (error) {
          setErrorMsg(formatAuthError(error));
        } else if (needsConfirmation) {
          setOtpCode('');
          setResendCooldown(60);
          setInfoMsg(
            'Te enviamos un código de verificación a tu correo. Ingrésalo aquí para activar tu cuenta.'
          );
          setMode('verify');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setGoogleLoading(true);
    try {
      const { error } = await signInWithGoogle();
      if (error) setErrorMsg(error);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <Image
          source={require('@/assets/images/icon.png')}
          style={styles.logoImage}
          resizeMode="cover"
        />
        <Text style={[styles.title, { color: theme.text }]}>GymHabs</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          Tus hábitos diarios y rutinas de gimnasio en un solo lugar
        </Text>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}>
        {mode === 'verify' ? (
          <>
            <View style={styles.verifyHeader}>
              <View style={[styles.verifyIconWrap, { backgroundColor: Palette.habit + '20' }]}>
                <MailCheck size={28} color={Palette.habit} />
              </View>
              <Text style={[styles.verifyTitle, { color: theme.text }]}>
                Verifica tu correo
              </Text>
              <Text style={[styles.verifySubtitle, { color: theme.textMuted }]}>
                Ingresa el código de verificación que enviamos a{' '}
                <Text style={{ color: theme.text, fontWeight: '700' }}>
                  {email.trim()}
                </Text>
              </Text>
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.textMuted }]}>
                Código de verificación
              </Text>
              <TextInput
                value={otpCode}
                onChangeText={(txt) => setOtpCode(txt.replace(/\D/g, '').slice(0, 8))}
                keyboardType="number-pad"
                maxLength={8}
                placeholder="00000000"
                placeholderTextColor={theme.textMuted}
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                style={[
                  styles.otpInput,
                  {
                    backgroundColor: theme.inputBg,
                    color: theme.text,
                    borderColor: theme.cardBorder,
                  },
                ]}
              />
            </View>

            {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}
            {infoMsg && <Text style={styles.infoText}>{infoMsg}</Text>}

            <Pressable
              onPress={handleVerifyOtp}
              disabled={submitting}
              style={({ pressed }) => [
                styles.submitBtn,
                {
                  backgroundColor: Palette.habit,
                  opacity: submitting || pressed ? 0.8 : 1,
                },
              ]}>
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>Confirmar y entrar</Text>
              )}
            </Pressable>

            <View style={styles.verifyActions}>
              <Pressable
                onPress={handleResendOtp}
                disabled={resendCooldown > 0 || resending}
                style={({ pressed }) => ({
                  opacity: resendCooldown > 0 || resending || pressed ? 0.55 : 1,
                })}>
                <Text style={[styles.resendText, { color: accent }]}>
                  {resending
                    ? 'Enviando...'
                    : resendCooldown > 0
                      ? `Reenviar código en ${resendCooldown}s`
                      : 'Reenviar código'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setMode('login');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                style={styles.backLink}>
                <ArrowLeft size={14} color={theme.textMuted} />
                <Text style={[styles.backLinkText, { color: theme.textMuted }]}>
                  Volver al inicio de sesión
                </Text>
              </Pressable>
            </View>
          </>
        ) : (
          <>
        <View style={styles.switchRow}>
          <Pressable
            onPress={() => {
              setMode('login');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            style={[
              styles.switchBtn,
              mode === 'login' && { backgroundColor: accent },
            ]}>
            <Text
              style={[
                styles.switchText,
                { color: mode === 'login' ? '#FFFFFF' : theme.textMuted },
              ]}>
              Iniciar sesión
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setMode('signup');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            style={[
              styles.switchBtn,
              mode === 'signup' && { backgroundColor: Palette.habit },
            ]}>
            <Text
              style={[
                styles.switchText,
                { color: mode === 'signup' ? '#FFFFFF' : theme.textMuted },
              ]}>
              Crear cuenta
            </Text>
          </Pressable>
        </View>

        {mode === 'signup' && (
          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Nombre</Text>
            <TextInput
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Ej. Angelo"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.inputBg,
                  color: theme.text,
                  borderColor: theme.cardBorder,
                },
              ]}
            />
          </View>
        )}

        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.textMuted }]}>Correo electrónico</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="tu@correo.com"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: theme.inputBg,
                color: theme.text,
                borderColor: theme.cardBorder,
              },
            ]}
          />
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.textMuted }]}>Contraseña</Text>
          <View
            style={[
              styles.passwordWrap,
              {
                backgroundColor: theme.inputBg,
                borderColor: theme.cardBorder,
              },
            ]}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              placeholder={mode === 'signup' ? 'Mínimo 8 caracteres' : 'Tu contraseña'}
              placeholderTextColor={theme.textMuted}
              style={[styles.passwordInput, { color: theme.text }]}
            />
            <Pressable
              onPress={() => setShowPassword((prev) => !prev)}
              hitSlop={10}
              style={styles.eyeBtn}>
              {showPassword ? (
                <EyeOff size={20} color={theme.textMuted} />
              ) : (
                <Eye size={20} color={theme.textMuted} />
              )}
            </Pressable>
          </View>
          {mode === 'signup' && (
            <Text style={[styles.securityHint, { color: theme.textMuted }]}>
              Verificamos de forma privada que tu contraseña no haya sido filtrada.
            </Text>
          )}
        </View>

        {mode === 'signup' && (
          <View style={styles.legalConsentRow}>
            <Pressable
              onPress={() => setAcceptedLegal((prev) => !prev)}
              hitSlop={8}
              style={[
                styles.legalCheckbox,
                {
                  borderColor: acceptedLegal ? Palette.habit : theme.cardBorder,
                  backgroundColor: acceptedLegal ? Palette.habit : theme.inputBg,
                },
              ]}>
              {acceptedLegal && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
            </Pressable>
            <Text style={[styles.legalConsentText, { color: theme.textMuted }]}>
              Acepto la{' '}
              <Text
                onPress={() => router.push('/legal?tab=privacy' as never)}
                style={[styles.legalLink, { color: accent }]}>
                Política de Privacidad
              </Text>
              , los{' '}
              <Text
                onPress={() => router.push('/legal?tab=terms' as never)}
                style={[styles.legalLink, { color: accent }]}>
                Términos de Uso
              </Text>{' '}
              y el{' '}
              <Text
                onPress={() => router.push('/legal?tab=health' as never)}
                style={[styles.legalLink, { color: accent }]}>
                Aviso de Salud
              </Text>
              .
            </Text>
          </View>
        )}

        {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}
        {infoMsg && <Text style={styles.infoText}>{infoMsg}</Text>}

        <Pressable
          onPress={handleSubmit}
          disabled={submitting || googleLoading}
          style={({ pressed }) => [
            styles.submitBtn,
            {
              backgroundColor: mode === 'login' ? accent : Palette.habit,
              opacity: submitting || googleLoading || pressed ? 0.8 : 1,
            },
          ]}>
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitText}>
              {mode === 'login' ? 'Entrar a GymHabs' : 'Registrarme'}
            </Text>
          )}
        </Pressable>

        {ENABLE_GOOGLE_FEATURES && (
          <>
            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: theme.cardBorder }]} />
              <Text style={[styles.dividerText, { color: theme.textMuted }]}>o</Text>
              <View style={[styles.dividerLine, { backgroundColor: theme.cardBorder }]} />
            </View>

            <Pressable
              onPress={handleGoogleSignIn}
              disabled={submitting || googleLoading}
              style={({ pressed }) => [
                styles.googleBtn,
                {
                  backgroundColor: theme.inputBg,
                  borderColor: theme.cardBorder,
                  opacity: submitting || googleLoading || pressed ? 0.75 : 1,
                },
              ]}>
              {googleLoading ? (
                <ActivityIndicator color={theme.text} />
              ) : (
                <>
                  <View style={styles.googleBadge}>
                    <Text style={styles.googleBadgeText}>G</Text>
                  </View>
                  <Text style={[styles.googleBtnText, { color: theme.text }]}>
                    Continuar con Google
                  </Text>
                </>
              )}
            </Pressable>
          </>
        )}
          </>
        )}
      </View>

      <View style={styles.legalFooter}>
        <Pressable onPress={() => router.push('/legal?tab=privacy' as never)}>
          <Text style={[styles.legalFooterLink, { color: theme.textMuted }]}>
            Privacidad
          </Text>
        </Pressable>
        <Text style={[styles.legalFooterDot, { color: theme.textMuted }]}>·</Text>
        <Pressable onPress={() => router.push('/legal?tab=terms' as never)}>
          <Text style={[styles.legalFooterLink, { color: theme.textMuted }]}>
            Términos
          </Text>
        </Pressable>
        <Text style={[styles.legalFooterDot, { color: theme.textMuted }]}>·</Text>
        <Pressable onPress={() => router.push('/legal?tab=health' as never)}>
          <Text style={[styles.legalFooterLink, { color: theme.textMuted }]}>
            Aviso de Salud
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24 },
  header: { alignItems: 'center', marginBottom: 24 },
  logoImage: {
    width: 84,
    height: 84,
    borderRadius: 22,
    marginBottom: 12,
  },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { fontSize: 14, textAlign: 'center', marginTop: 6, maxWidth: 280 },
  card: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 14 },
  switchRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  switchBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  switchText: { fontSize: 14, fontWeight: '700' },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingLeft: 14,
    paddingRight: 10,
  },
  passwordInput: { flex: 1, paddingVertical: 12, fontSize: 15 },
  eyeBtn: { padding: 6 },
  securityHint: { fontSize: 11, marginTop: 2 },
  errorText: { color: Palette.danger, fontSize: 13, fontWeight: '600' },
  infoText: { color: Palette.habit, fontSize: 13, fontWeight: '600' },
  submitBtn: { marginTop: 6, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  submitText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 2,
  },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 12, fontWeight: '600' },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 13,
  },
  googleBadge: {
    width: 24,
    height: 24,
    borderRadius: 99,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  googleBadgeText: {
    color: '#4285F4',
    fontSize: 14,
    fontWeight: '900',
  },
  googleBtnText: { fontSize: 15, fontWeight: '700' },
  verifyHeader: { alignItems: 'center', gap: 8, marginBottom: 4 },
  verifyIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyTitle: { fontSize: 20, fontWeight: '800' },
  verifySubtitle: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  otpInput: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 6,
    textAlign: 'center',
  },
  verifyActions: { alignItems: 'center', gap: 12, marginTop: 4 },
  resendText: { fontSize: 14, fontWeight: '700' },
  backLink: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4 },
  backLinkText: { fontSize: 13, fontWeight: '600' },
  legalConsentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 2,
  },
  legalCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  legalConsentText: { flex: 1, fontSize: 12, lineHeight: 18 },
  legalLink: { fontWeight: '700', textDecorationLine: 'underline' },
  legalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 18,
  },
  legalFooterLink: { fontSize: 12, fontWeight: '600' },
  legalFooterDot: { fontSize: 12 },
});
