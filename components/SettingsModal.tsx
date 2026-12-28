import { useRouter } from 'expo-router';
import {
  BellRing,
  Check,
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  ExternalLink,
  FileText,
  HardDriveDownload,
  HardDriveUpload,
  HeartPulse,
  Moon,
  Palette as PaletteIcon,
  RefreshCw,
  Scale,
  Share2,
  ShieldCheck,
  Smartphone,
  Sun,
  Volume2,
  X,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  applyOtaUpdateNow,
  checkAndFetchOtaUpdate,
  getAppUpdateInfo,
} from '@/lib/appUpdates';
import {
  backupToGoogleDrive,
  ENABLE_GOOGLE_FEATURES,
  exportBackupJsonString,
  getLastDriveBackupDate,
  getLocalBackupInfo,
  type LocalBackupInfo,
  restoreFromGoogleDrive,
  restoreFromJsonString,
  restoreLocalBackup,
  saveLocalBackup,
} from '@/lib/googleDriveBackup';
import {
  getNotificationSoundPreference,
  getScheduledReminderCount,
  NOTIFICATION_SOUND_OPTIONS,
  type NotificationSoundId,
  resyncAllUserReminders,
  sendTestReminderNotification,
  setNotificationSoundPreference,
} from '@/lib/notifications';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { ACCENT_PRESETS, type ThemeMode, useAppTheme } from '@/providers/ThemeProvider';
import type { UserGender, WeightUnit } from '@/types/database';

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

export function SettingsModal({ visible, onClose }: SettingsModalProps) {
  const router = useRouter();
  const { theme, themeMode, accent, setThemeMode, setAccentColor } = useAppTheme();
  const { user, profile, googleToken, signInWithGoogle, refreshProfile } = useAuth();

  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [gender, setGender] = useState<UserGender>('male');
  const [defaultRest, setDefaultRest] = useState('90');
  const [notifSound, setNotifSound] = useState<NotificationSoundId>('default');
  const [scheduledCount, setScheduledCount] = useState<number>(0);
  const [resyncingNotifs, setResyncingNotifs] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  const [driveBusy, setDriveBusy] = useState<'connect' | 'backup' | 'restore' | null>(null);
  const [localBackupInfo, setLocalBackupInfo] = useState<LocalBackupInfo | null>(null);
  const [localBusy, setLocalBusy] = useState<'save' | 'restore' | 'share' | 'import' | null>(null);
  const [showImportBox, setShowImportBox] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const updateInfo = getAppUpdateInfo();

  useEffect(() => {
    if (!visible) return;
    setWeightUnit(profile?.weight_unit ?? 'kg');
    setGender(profile?.gender ?? 'male');
    setDefaultRest(String(profile?.default_rest_sec ?? 90));
    getNotificationSoundPreference().then(setNotifSound);
    getScheduledReminderCount().then(setScheduledCount);
    getLastDriveBackupDate().then(setLastBackup);
    getLocalBackupInfo().then(setLocalBackupInfo);
    setShowImportBox(false);
    setImportJsonText('');
  }, [visible, profile]);

  const handleSaveLocalBackup = async () => {
    if (!user) return;
    setLocalBusy('save');
    try {
      const info = await saveLocalBackup(user.id);
      setLocalBackupInfo(info);
      Alert.alert(
        'Copia guardada',
        `Se respaldaron ${info.habits} hábitos, ${info.routines} rutinas, ${info.activities} tareas y ${info.sessions} entrenamientos en tu dispositivo.`
      );
    } catch (err) {
      Alert.alert(
        'Error al respaldar',
        err instanceof Error ? err.message : 'No se pudo guardar la copia de seguridad.'
      );
    } finally {
      setLocalBusy(null);
    }
  };

  const handleRestoreLocalBackup = () => {
    if (!user) return;
    Alert.alert(
      'Restaurar copia local',
      'Se restaurarán tus hábitos, rutinas, tareas y entrenamientos desde la última copia guardada en este dispositivo. ¿Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Restaurar',
          onPress: async () => {
            setLocalBusy('restore');
            try {
              const { restoredCounts } = await restoreLocalBackup(user.id);
              await refreshProfile();
              Alert.alert(
                'Restauración completada',
                `Se restauraron ${restoredCounts.habits} hábitos, ${restoredCounts.routines} rutinas y ${restoredCounts.activities} tareas.`
              );
            } catch (err) {
              Alert.alert(
                'Error al restaurar',
                err instanceof Error ? err.message : 'No se pudo restaurar la copia.'
              );
            } finally {
              setLocalBusy(null);
            }
          },
        },
      ]
    );
  };

  const handleShareBackup = async () => {
    if (!user) return;
    setLocalBusy('share');
    try {
      const jsonStr = await exportBackupJsonString(user.id);
      const info = await getLocalBackupInfo();
      if (info) setLocalBackupInfo(info);
      await Share.share({
        title: 'gymhabs-backup.json',
        message: jsonStr,
      });
    } catch (err) {
      Alert.alert(
        'Error al exportar',
        err instanceof Error ? err.message : 'No se pudo compartir la copia.'
      );
    } finally {
      setLocalBusy(null);
    }
  };

  const handleImportJson = async () => {
    if (!user || !importJsonText.trim()) {
      Alert.alert('Importar', 'Pega primero el texto JSON de tu respaldo.');
      return;
    }
    setLocalBusy('import');
    try {
      const { restoredCounts } = await restoreFromJsonString(user.id, importJsonText);
      await refreshProfile();
      setImportJsonText('');
      setShowImportBox(false);
      Alert.alert(
        'Respaldo importado',
        `Se restauraron ${restoredCounts.habits} hábitos, ${restoredCounts.routines} rutinas y ${restoredCounts.activities} tareas.`
      );
    } catch (err) {
      Alert.alert(
        'Error al importar',
        err instanceof Error ? err.message : 'No se pudo importar el respaldo.'
      );
    } finally {
      setLocalBusy(null);
    }
  };

  const formatBackupDate = (iso: string | null) => {
    if (!iso) return 'Sin copias registradas aún';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Copia reciente';
    return d.toLocaleString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const handleConnectGoogle = async () => {
    setDriveBusy('connect');
    try {
      const { error } = await signInWithGoogle();
      if (error) {
        Alert.alert('Google Drive', error);
      } else {
        Alert.alert('Conectado', 'Tu cuenta de Google Drive ya está lista para copias de seguridad.');
      }
    } finally {
      setDriveBusy(null);
    }
  };

  const handleDriveBackup = async () => {
    if (!user || !googleToken) return;
    setDriveBusy('backup');
    try {
      const res = await backupToGoogleDrive(user.id, googleToken);
      setLastBackup(res.exportedAt);
      Alert.alert(
        'Copia completada',
        'Tus hábitos, tareas, rutinas y registros se guardaron en gymhabs-backup.json dentro de tu Google Drive.'
      );
    } catch (err) {
      Alert.alert(
        'Error al respaldar',
        err instanceof Error ? err.message : 'No se pudo subir la copia a Google Drive.'
      );
    } finally {
      setDriveBusy(null);
    }
  };

  const handleDriveRestore = () => {
    if (!user || !googleToken) return;
    Alert.alert(
      'Restaurar desde Google Drive',
      'Se importarán tus hábitos, tareas, rutinas y entrenamientos desde gymhabs-backup.json. ¿Deseas continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Restaurar',
          onPress: async () => {
            setDriveBusy('restore');
            try {
              const { restoredCounts } = await restoreFromGoogleDrive(user.id, googleToken);
              await refreshProfile();
              Alert.alert(
                'Restauración completada',
                `Se restauraron ${restoredCounts.habits} hábitos, ${restoredCounts.routines} rutinas y ${restoredCounts.activities} tareas.`
              );
            } catch (err) {
              Alert.alert(
                'Error al restaurar',
                err instanceof Error
                  ? err.message
                  : 'No se pudo restaurar la copia desde Google Drive.'
              );
            } finally {
              setDriveBusy(null);
            }
          },
        },
      ]
    );
  };

  const handleSelectSound = async (id: NotificationSoundId) => {
    setNotifSound(id);
    await setNotificationSoundPreference(id);
    if (user) {
      resyncAllUserReminders(user.id)
        .then((res) => setScheduledCount(res.scheduled))
        .catch(() => {});
    }
  };

  const handleResyncReminders = async () => {
    if (!user) return;
    setResyncingNotifs(true);
    try {
      const res = await resyncAllUserReminders(user.id);
      setScheduledCount(res.scheduled);
      if (!res.granted) {
        Alert.alert(
          'Permiso requerido',
          'Activa las notificaciones y "Alarmas y recordatorios" para GymHabs en los ajustes de tu teléfono.'
        );
      } else {
        Alert.alert(
          'Recordatorios actualizados',
          `Se reprogramaron ${res.scheduled} avisos exactos en este dispositivo.`
        );
      }
    } finally {
      setResyncingNotifs(false);
    }
  };

  const handleTestSound = async () => {
    const res = await sendTestReminderNotification();
    if (res.ok) {
      Alert.alert(
        'Prueba enviada',
        'El aviso sonará en 3 segundos con tu configuración actual.'
      );
    } else {
      Alert.alert('Aviso', res.error || 'No se pudo programar la prueba.');
    }
  };

  const handleOpenSystemSoundSettings = () => {
    if (Platform.OS === 'web') return;
    Linking.openSettings().catch(() => {});
  };

  const handleCheckOtaUpdate = async () => {
    setCheckingUpdate(true);
    try {
      const res = await checkAndFetchOtaUpdate();
      if (res.status === 'downloaded') {
        Alert.alert(
          'Actualización lista',
          'Se descargó una nueva versión de GymHabs. ¿Quieres reiniciar la app ahora para aplicarla?',
          [
            { text: 'Más tarde', style: 'cancel' },
            {
              text: 'Actualizar ahora',
              onPress: () => {
                applyOtaUpdateNow().catch(() => {});
              },
            },
          ]
        );
      } else {
        Alert.alert(
          res.status === 'up-to-date' ? 'App al día' : 'Actualizaciones',
          res.message
        );
      }
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleSavePrefs = async () => {
    await setNotificationSoundPreference(notifSound);
    if (!user) {
      onClose();
      return;
    }
    const parsedRest = Math.min(600, Math.max(10, parseInt(defaultRest || '90', 10) || 90));
    setSaving(true);
    try {
      await supabase
        .from('profiles')
        .update({
          weight_unit: weightUnit,
          gender,
          default_rest_sec: parsedRest,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);
      await refreshProfile();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const modes: { id: ThemeMode; label: string; icon: React.ReactNode }[] = [
    {
      id: 'dark',
      label: 'Oscuro',
      icon: <Moon size={16} color={themeMode === 'dark' ? '#FFFFFF' : theme.textMuted} />,
    },
    {
      id: 'light',
      label: 'Claro',
      icon: <Sun size={16} color={themeMode === 'light' ? '#FFFFFF' : theme.textMuted} />,
    },
    {
      id: 'system',
      label: 'Sistema',
      icon: (
        <Smartphone size={16} color={themeMode === 'system' ? '#FFFFFF' : theme.textMuted} />
      ),
    },
  ];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <View style={[styles.header, { borderBottomColor: theme.cardBorder }]}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            Apariencia y Configuración
          </Text>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <X size={22} color={theme.textMuted} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.section}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Tema de la app</Text>
            <View style={styles.row}>
              {modes.map((m) => {
                const active = themeMode === m.id;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => setThemeMode(m.id)}
                    style={[
                      styles.modeBtn,
                      {
                        backgroundColor: active ? accent : theme.card,
                        borderColor: active ? accent : theme.cardBorder,
                      },
                    ]}>
                    {m.icon}
                    <Text
                      style={[
                        styles.modeText,
                        { color: active ? '#FFFFFF' : theme.text },
                      ]}>
                      {m.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.labelRow}>
              <PaletteIcon size={15} color={accent} />
              <Text style={[styles.label, { color: theme.textMuted }]}>
                Color de acento personalizado
              </Text>
            </View>
            <View style={styles.colorGrid}>
              {ACCENT_PRESETS.map((preset) => {
                const active = accent.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <Pressable
                    key={preset.id}
                    onPress={() => setAccentColor(preset.hex)}
                    style={[
                      styles.colorCard,
                      {
                        backgroundColor: theme.card,
                        borderColor: active ? preset.hex : theme.cardBorder,
                      },
                    ]}>
                    <View style={[styles.swatch, { backgroundColor: preset.hex }]}>
                      {active && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
                    </View>
                    <Text style={[styles.colorName, { color: theme.text }]}>
                      {preset.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.labelRow}>
              <Volume2 size={15} color={accent} />
              <Text style={[styles.label, { color: theme.textMuted }]}>
                Sonido de notificaciones
              </Text>
            </View>
            <View style={styles.soundList}>
              {NOTIFICATION_SOUND_OPTIONS.map((opt) => {
                const active = notifSound === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => handleSelectSound(opt.id)}
                    style={[
                      styles.soundCard,
                      {
                        backgroundColor: theme.card,
                        borderColor: active ? accent : theme.cardBorder,
                      },
                    ]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.soundTitle, { color: theme.text }]}>
                        {opt.label}
                      </Text>
                      <Text style={[styles.soundSub, { color: theme.textMuted }]}>
                        {opt.subtitle}
                      </Text>
                    </View>
                    {active && (
                      <View style={[styles.checkDot, { backgroundColor: accent }]}>
                        <Check size={13} color="#FFFFFF" strokeWidth={3} />
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.row}>
              <Pressable
                onPress={handleTestSound}
                style={[
                  styles.helperBtn,
                  { backgroundColor: accent + '1A', borderColor: accent + '55' },
                ]}>
                <BellRing size={14} color={accent} />
                <Text style={[styles.helperBtnText, { color: accent }]}>
                  Probar sonido (3s)
                </Text>
              </Pressable>
              {Platform.OS !== 'web' && (
                <Pressable
                  onPress={handleResyncReminders}
                  disabled={resyncingNotifs}
                  style={[
                    styles.helperBtn,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.cardBorder,
                      opacity: resyncingNotifs ? 0.6 : 1,
                    },
                  ]}>
                  {resyncingNotifs ? (
                    <ActivityIndicator size="small" color={accent} />
                  ) : (
                    <>
                      <RefreshCw size={14} color={accent} />
                      <Text style={[styles.helperBtnText, { color: theme.text }]}>
                        Reprogramar ({scheduledCount})
                      </Text>
                    </>
                  )}
                </Pressable>
              )}
            </View>
            {Platform.OS !== 'web' && (
              <Pressable
                onPress={handleOpenSystemSoundSettings}
                style={styles.reconnectBtn}>
                <ExternalLink size={12} color={theme.textMuted} />
                <Text style={[styles.reconnectText, { color: theme.textMuted }]}>
                  Abrir ajustes de notificaciones y alarmas del móvil
                </Text>
              </Pressable>
            )}
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              Unidad de peso en el gym
            </Text>
            <View style={styles.row}>
              {(['kg', 'lb'] as const).map((u) => {
                const active = weightUnit === u;
                return (
                  <Pressable
                    key={u}
                    onPress={() => setWeightUnit(u)}
                    style={[
                      styles.modeBtn,
                      {
                        backgroundColor: active ? accent : theme.card,
                        borderColor: active ? accent : theme.cardBorder,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.modeText,
                        { color: active ? '#FFFFFF' : theme.text },
                      ]}>
                      {u === 'kg' ? 'Kilogramos (kg)' : 'Libras (lb)'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              Perfil anatómico (mapa muscular)
            </Text>
            <View style={styles.row}>
              {(
                [
                  { id: 'male', label: 'Hombre' },
                  { id: 'female', label: 'Mujer' },
                ] as { id: UserGender; label: string }[]
              ).map((opt) => {
                const active = gender === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => setGender(opt.id)}
                    style={[
                      styles.modeBtn,
                      {
                        backgroundColor: active ? accent : theme.card,
                        borderColor: active ? accent : theme.cardBorder,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.modeText,
                        { color: active ? '#FFFFFF' : theme.text },
                      ]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              Descanso por defecto entre series (segundos)
            </Text>
            <TextInput
              value={defaultRest}
              onChangeText={setDefaultRest}
              keyboardType="number-pad"
              style={[
                styles.input,
                {
                  backgroundColor: theme.card,
                  color: theme.text,
                  borderColor: theme.cardBorder,
                },
              ]}
            />
          </View>

          <View style={styles.section}>
            <View style={styles.labelRow}>
              <Cloud size={15} color={accent} />
              <Text style={[styles.label, { color: theme.textMuted }]}>
                Copia de seguridad y respaldo
              </Text>
            </View>
            <View
              style={[
                styles.driveCard,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}>
              <View style={styles.driveStatusRow}>
                <View style={[styles.statusDot, { backgroundColor: '#22C55E' }]} />
                <Text style={[styles.driveStatusText, { color: theme.text }]}>
                  Sincronizado en tu cuenta + respaldo local
                </Text>
              </View>
              <Text style={[styles.driveMeta, { color: theme.textMuted }]}>
                Última copia local: {formatBackupDate(localBackupInfo?.exportedAt ?? null)}
                {localBackupInfo
                  ? ` · ${localBackupInfo.habits} hábitos, ${localBackupInfo.routines} rutinas, ${localBackupInfo.activities} tareas`
                  : ''}
              </Text>

              <View style={styles.row}>
                <Pressable
                  onPress={handleSaveLocalBackup}
                  disabled={localBusy !== null}
                  style={[
                    styles.helperBtn,
                    {
                      backgroundColor: accent,
                      borderColor: accent,
                      opacity: localBusy ? 0.7 : 1,
                    },
                  ]}>
                  {localBusy === 'save' ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <>
                      <HardDriveUpload size={14} color="#FFFFFF" />
                      <Text style={[styles.helperBtnText, { color: '#FFFFFF' }]}>
                        Guardar copia
                      </Text>
                    </>
                  )}
                </Pressable>
                <Pressable
                  onPress={handleRestoreLocalBackup}
                  disabled={localBusy !== null || !localBackupInfo}
                  style={[
                    styles.helperBtn,
                    {
                      backgroundColor: theme.bg,
                      borderColor: theme.cardBorder,
                      opacity: localBusy || !localBackupInfo ? 0.5 : 1,
                    },
                  ]}>
                  {localBusy === 'restore' ? (
                    <ActivityIndicator color={theme.text} size="small" />
                  ) : (
                    <>
                      <HardDriveDownload size={14} color={accent} />
                      <Text style={[styles.helperBtnText, { color: theme.text }]}>
                        Restaurar
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>

              <View style={styles.row}>
                <Pressable
                  onPress={handleShareBackup}
                  disabled={localBusy !== null}
                  style={[
                    styles.helperBtn,
                    {
                      backgroundColor: accent + '1A',
                      borderColor: accent + '55',
                      opacity: localBusy ? 0.7 : 1,
                    },
                  ]}>
                  {localBusy === 'share' ? (
                    <ActivityIndicator color={accent} size="small" />
                  ) : (
                    <>
                      <Share2 size={14} color={accent} />
                      <Text style={[styles.helperBtnText, { color: accent }]}>
                        Exportar / Compartir
                      </Text>
                    </>
                  )}
                </Pressable>
                <Pressable
                  onPress={() => setShowImportBox((prev) => !prev)}
                  disabled={localBusy !== null}
                  style={[
                    styles.helperBtn,
                    {
                      backgroundColor: theme.bg,
                      borderColor: theme.cardBorder,
                    },
                  ]}>
                  <Text style={[styles.helperBtnText, { color: theme.text }]}>
                    {showImportBox ? 'Cerrar importar' : 'Importar JSON'}
                  </Text>
                </Pressable>
              </View>

              {showImportBox && (
                <View style={{ gap: 8 }}>
                  <TextInput
                    value={importJsonText}
                    onChangeText={setImportJsonText}
                    multiline
                    numberOfLines={4}
                    placeholder="Pega aquí el texto JSON exportado de GymHabs..."
                    placeholderTextColor={theme.textMuted}
                    style={[
                      styles.importInput,
                      {
                        backgroundColor: theme.bg,
                        color: theme.text,
                        borderColor: theme.cardBorder,
                      },
                    ]}
                  />
                  <Pressable
                    onPress={handleImportJson}
                    disabled={localBusy !== null}
                    style={[
                      styles.drivePrimaryBtn,
                      { backgroundColor: accent, opacity: localBusy ? 0.7 : 1 },
                    ]}>
                    {localBusy === 'import' ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <Text style={styles.drivePrimaryBtnText}>Restaurar desde JSON</Text>
                    )}
                  </Pressable>
                </View>
              )}
            </View>
          </View>

          {ENABLE_GOOGLE_FEATURES && (
          <View style={styles.section}>
            <View style={styles.labelRow}>
              <Cloud size={15} color={accent} />
              <Text style={[styles.label, { color: theme.textMuted }]}>
                Copia de seguridad en Google Drive
              </Text>
            </View>
            <View
              style={[
                styles.driveCard,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}>
              <View style={styles.driveStatusRow}>
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: googleToken ? '#22C55E' : '#94A3B8' },
                  ]}
                />
                <Text style={[styles.driveStatusText, { color: theme.text }]}>
                  {googleToken ? 'Google Drive conectado' : 'Google Drive sin conectar'}
                </Text>
              </View>
              <Text style={[styles.driveMeta, { color: theme.textMuted }]}>
                Última copia: {formatBackupDate(lastBackup)}
              </Text>

              {!googleToken ? (
                <Pressable
                  onPress={handleConnectGoogle}
                  disabled={driveBusy !== null}
                  style={[
                    styles.drivePrimaryBtn,
                    { backgroundColor: accent, opacity: driveBusy ? 0.7 : 1 },
                  ]}>
                  {driveBusy === 'connect' ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <>
                      <Cloud size={15} color="#FFFFFF" />
                      <Text style={styles.drivePrimaryBtnText}>Conectar cuenta de Google</Text>
                    </>
                  )}
                </Pressable>
              ) : (
                <View style={{ gap: 8 }}>
                  <View style={styles.row}>
                    <Pressable
                      onPress={handleDriveBackup}
                      disabled={driveBusy !== null}
                      style={[
                        styles.helperBtn,
                        {
                          backgroundColor: accent,
                          borderColor: accent,
                          opacity: driveBusy ? 0.7 : 1,
                        },
                      ]}>
                      {driveBusy === 'backup' ? (
                        <ActivityIndicator color="#FFFFFF" size="small" />
                      ) : (
                        <>
                          <CloudUpload size={14} color="#FFFFFF" />
                          <Text style={[styles.helperBtnText, { color: '#FFFFFF' }]}>
                            Hacer copia
                          </Text>
                        </>
                      )}
                    </Pressable>
                    <Pressable
                      onPress={handleDriveRestore}
                      disabled={driveBusy !== null}
                      style={[
                        styles.helperBtn,
                        {
                          backgroundColor: theme.bg,
                          borderColor: theme.cardBorder,
                          opacity: driveBusy ? 0.7 : 1,
                        },
                      ]}>
                      {driveBusy === 'restore' ? (
                        <ActivityIndicator color={theme.text} size="small" />
                      ) : (
                        <>
                          <CloudDownload size={14} color={accent} />
                          <Text style={[styles.helperBtnText, { color: theme.text }]}>
                            Restaurar
                          </Text>
                        </>
                      )}
                    </Pressable>
                  </View>
                  <Pressable
                    onPress={handleConnectGoogle}
                    disabled={driveBusy !== null}
                    style={styles.reconnectBtn}>
                    <RefreshCw size={12} color={theme.textMuted} />
                    <Text style={[styles.reconnectText, { color: theme.textMuted }]}>
                      Reconectar o cambiar cuenta de Google
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          </View>
          )}

          {/* 7. Legal y Privacidad */}
          <View style={styles.section}>
            <View style={styles.labelRow}>
              <ShieldCheck size={15} color={accent} />
              <Text style={[styles.label, { color: theme.textMuted }]}>
                Legal y Privacidad
              </Text>
            </View>
            <View
              style={[
                styles.driveCard,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}>
              <Text style={[styles.driveMeta, { color: theme.textMuted }]}>
                Consulta cómo protegemos tus datos, los términos de uso, el aviso de salud y las licencias.
              </Text>
              <View style={styles.row}>
                <Pressable
                  onPress={() => {
                    onClose();
                    router.push('/legal?tab=privacy' as never);
                  }}
                  style={[
                    styles.helperBtn,
                    { backgroundColor: theme.bg, borderColor: theme.cardBorder },
                  ]}>
                  <ShieldCheck size={14} color={accent} />
                  <Text style={[styles.helperBtnText, { color: theme.text }]}>
                    Privacidad
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    onClose();
                    router.push('/legal?tab=terms' as never);
                  }}
                  style={[
                    styles.helperBtn,
                    { backgroundColor: theme.bg, borderColor: theme.cardBorder },
                  ]}>
                  <FileText size={14} color={accent} />
                  <Text style={[styles.helperBtnText, { color: theme.text }]}>
                    Términos
                  </Text>
                </Pressable>
              </View>
              <View style={styles.row}>
                <Pressable
                  onPress={() => {
                    onClose();
                    router.push('/legal?tab=health' as never);
                  }}
                  style={[
                    styles.helperBtn,
                    { backgroundColor: theme.bg, borderColor: theme.cardBorder },
                  ]}>
                  <HeartPulse size={14} color={accent} />
                  <Text style={[styles.helperBtnText, { color: theme.text }]}>
                    Aviso de Salud
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    onClose();
                    router.push('/legal?tab=licenses' as never);
                  }}
                  style={[
                    styles.helperBtn,
                    { backgroundColor: theme.bg, borderColor: theme.cardBorder },
                  ]}>
                  <Scale size={14} color={accent} />
                  <Text style={[styles.helperBtnText, { color: theme.text }]}>
                    Licencias
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>

          {/* 8. Actualizaciones de la app (OTA) */}
          <View style={styles.section}>
            <View style={styles.labelRow}>
              <Download size={15} color={accent} />
              <Text style={[styles.label, { color: theme.textMuted }]}>
                Actualizaciones de la app
              </Text>
            </View>
            <View
              style={[
                styles.driveCard,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}>
              <Text style={[styles.driveMeta, { color: theme.textMuted }]}>
                Versión {updateInfo.appVersion} · Canal {updateInfo.channel}
                {updateInfo.updateId ? ` · Parche ${updateInfo.updateId}` : ''}
              </Text>
              <Pressable
                onPress={handleCheckOtaUpdate}
                disabled={checkingUpdate}
                style={[
                  styles.helperBtn,
                  {
                    backgroundColor: theme.bg,
                    borderColor: theme.cardBorder,
                    opacity: checkingUpdate ? 0.7 : 1,
                  },
                ]}>
                {checkingUpdate ? (
                  <ActivityIndicator size="small" color={accent} />
                ) : (
                  <>
                    <RefreshCw size={14} color={accent} />
                    <Text style={[styles.helperBtnText, { color: theme.text }]}>
                      Buscar actualizaciones
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>

          <Pressable
            onPress={handleSavePrefs}
            disabled={saving}
            style={[styles.saveBtn, { backgroundColor: accent, opacity: saving ? 0.7 : 1 }]}>
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveBtnText}>Guardar configuración</Text>
            )}
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  closeBtn: { padding: 4 },
  body: { padding: 20, gap: 20, paddingBottom: 44 },
  section: { gap: 10 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontSize: 13, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 8 },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
  },
  modeText: { fontSize: 13, fontWeight: '700' },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  colorCard: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 10,
  },
  swatch: {
    width: 26,
    height: 26,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorName: { fontSize: 12, fontWeight: '700', flex: 1 },
  soundList: { gap: 8 },
  soundCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  soundTitle: { fontSize: 14, fontWeight: '700' },
  soundSub: { fontSize: 11, marginTop: 2 },
  checkDot: {
    width: 22,
    height: 22,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helperBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
  },
  helperBtnText: { fontSize: 12, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  saveBtn: {
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 6,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  driveCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  driveStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusDot: { width: 9, height: 9, borderRadius: 99 },
  driveStatusText: { fontSize: 14, fontWeight: '700' },
  driveMeta: { fontSize: 12 },
  drivePrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 10,
    paddingVertical: 11,
  },
  drivePrimaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  reconnectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  reconnectText: { fontSize: 11, fontWeight: '600' },
  importInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    minHeight: 84,
    textAlignVertical: 'top',
    fontSize: 12,
  },
});
