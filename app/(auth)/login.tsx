import { Eye, EyeOff } from 'lucide-react-native';
import React, { useState } from 'react';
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
  const { theme, accent } = useAppTheme();
  const { signIn, signUp, signInWithGoogle } = useAuth();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const formatAuthError = (rawMessage: string): string => {
    const lower = rawMessage.toLowerCase();
    if (lower.includes('invalid login credentials')) {
      return 'Correo o contraseña incorrectos.';
    }
    if (lower.includes('email not confirmed')) {
      return 'Debes confirmar tu correo antes de iniciar sesión.';
    }
    if (lower.includes('user already registered')) {
      return 'Ya existe una cuenta registrada con este correo.';
    }
    if (lower.includes('rate limit') || lower.includes('too many requests')) {
      return 'Demasiados intentos. Espera un momento e inténtalo de nuevo.';
    }
    return 'No se pudo completar la autenticación. Verifica tus datos e intenta de nuevo.';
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

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const { error } = await signIn(trimmedEmail, password);
        if (error) setErrorMsg(formatAuthError(error));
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
          setInfoMsg(
            'Cuenta creada. Revisa tu correo para confirmar tu cuenta y luego inicia sesión.'
          );
          setMode('login');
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
});
