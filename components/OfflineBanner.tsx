import { CloudOff, RefreshCw } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  type OfflineStatus,
  subscribeOfflineStatus,
  syncPendingOperations,
} from '@/lib/offlineSync';
import { useAuth } from '@/providers/AuthProvider';

export function OfflineBanner() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [status, setStatus] = useState<OfflineStatus>({
    isOffline: false,
    pendingCount: 0,
    syncing: false,
  });

  useEffect(() => {
    return subscribeOfflineStatus(setStatus);
  }, []);

  if (!status.isOffline && status.pendingCount === 0 && !status.syncing) {
    return null;
  }

  const handleManualSync = () => {
    if (status.syncing) return;
    syncPendingOperations(user?.id).catch(() => {});
  };

  return (
    <View
      style={[
        styles.banner,
        {
          paddingTop: Math.max(8, insets.top + 4),
          backgroundColor: status.isOffline ? '#92400E' : '#1D4ED8',
        },
      ]}>
      <View style={styles.left}>
        <CloudOff size={15} color="#FFFFFF" />
        <Text style={styles.text} numberOfLines={1}>
          {status.syncing
            ? 'Sincronizando cambios pendientes...'
            : status.isOffline
              ? status.pendingCount > 0
                ? `Modo sin conexión · ${status.pendingCount} cambio(s) guardado(s)`
                : 'Modo sin conexión · usando datos guardados'
              : `${status.pendingCount} cambio(s) pendiente(s) por sincronizar`}
        </Text>
      </View>

      {status.pendingCount > 0 && (
        <Pressable
          onPress={handleManualSync}
          disabled={status.syncing}
          hitSlop={8}
          style={styles.syncBtn}>
          {status.syncing ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <RefreshCw size={12} color="#FFFFFF" />
              <Text style={styles.syncBtnText}>Sincronizar</Text>
            </>
          )}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 8,
    gap: 10,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  text: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  syncBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
});

