import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

export type UpdateCheckResult =
  | { status: 'downloaded'; message: string }
  | { status: 'up-to-date'; message: string }
  | { status: 'unsupported'; message: string }
  | { status: 'error'; message: string };

export interface AppUpdateInfo {
  isEnabled: boolean;
  appVersion: string;
  channel: string;
  runtimeVersion: string;
  updateId: string | null;
}

export function getAppUpdateInfo(): AppUpdateInfo {
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const isEnabled = Platform.OS !== 'web' && !__DEV__ && Updates.isEnabled;

  return {
    isEnabled,
    appVersion,
    channel: Updates.channel || 'preview',
    runtimeVersion: Updates.runtimeVersion || appVersion,
    updateId: Updates.updateId ? Updates.updateId.slice(0, 8) : null,
  };
}

export async function checkAndFetchOtaUpdate(): Promise<UpdateCheckResult> {
  if (Platform.OS === 'web' || __DEV__ || !Updates.isEnabled) {
    return {
      status: 'unsupported',
      message:
        'Las actualizaciones OTA solo funcionan en la APK instalada (no en modo desarrollo ni web).',
    };
  }

  try {
    const check = await Updates.checkForUpdateAsync();
    if (!check.isAvailable) {
      return {
        status: 'up-to-date',
        message: 'Ya tienes la última versión de GymHabs instalada.',
      };
    }

    await Updates.fetchUpdateAsync();
    return {
      status: 'downloaded',
      message: 'Nueva actualización descargada y lista para aplicarse.',
    };
  } catch {
    return {
      status: 'error',
      message: 'No se pudo comprobar actualizaciones. Verifica tu conexión a internet.',
    };
  }
}

export async function applyOtaUpdateNow(): Promise<void> {
  if (Platform.OS === 'web' || __DEV__ || !Updates.isEnabled) return;
  await Updates.reloadAsync();
}

