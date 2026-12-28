import { Download, RefreshCw, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { applyOtaUpdateNow, checkAndFetchOtaUpdate, getAppUpdateInfo } from '@/lib/appUpdates';
import { useAppTheme } from '@/providers/ThemeProvider';

export function UpdateBanner() {
  const { accent } = useAppTheme();
  const [ready, setReady] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    const info = getAppUpdateInfo();
    if (!info.isEnabled) return;

    let active = true;
    const runCheck = async () => {
      const res = await checkAndFetchOtaUpdate();
      if (active && res.status === 'downloaded') {
        setReady(true);
      }
    };

    runCheck();

    const sub =
      Platform.OS !== 'web'
        ? AppState.addEventListener('change', (state) => {
            if (state === 'active') {
              runCheck();
            }
          })
        : null;

    return () => {
      active = false;
      sub?.remove();
    };
  }, []);

  if (!ready || dismissed) return null;

  const handleApply = async () => {
    setReloading(true);
    try {
      await applyOtaUpdateNow();
    } finally {
      setReloading(false);
    }
  };

  return (
    <View style={[styles.banner, { backgroundColor: accent }]}>
      <View style={styles.left}>
        <Download size={15} color="#FFFFFF" />
        <Text style={styles.text} numberOfLines={1}>
          Nueva actualización lista
        </Text>
      </View>
      <View style={styles.actions}>
        <Pressable
          onPress={handleApply}
          disabled={reloading}
          style={[styles.btn, { opacity: reloading ? 0.7 : 1 }]}>
          <RefreshCw size={12} color={accent} />
          <Text style={[styles.btnText, { color: accent }]}>
            {reloading ? 'Aplicando...' : 'Actualizar'}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setDismissed(true)}
          disabled={reloading}
          hitSlop={8}
          accessibilityLabel="Cerrar aviso de actualización"
          style={styles.dismissBtn}>
          <X size={15} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 10,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  dismissBtn: {
    padding: 4,
    opacity: 0.9,
  },
  btnText: {
    fontSize: 12,
    fontWeight: '800',
  },
});

