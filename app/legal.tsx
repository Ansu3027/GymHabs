import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  FileText,
  HeartPulse,
  Mail,
  Scale,
  ShieldCheck,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  LEGAL_CONTACT_EMAIL,
  LEGAL_DOCUMENTS,
  type LegalTabId,
} from '@/constants/Legal';
import { Palette } from '@/constants/Theme';
import { useAppTheme } from '@/providers/ThemeProvider';

const TABS: { id: LegalTabId; label: string }[] = [
  { id: 'privacy', label: 'Privacidad' },
  { id: 'terms', label: 'Términos' },
  { id: 'health', label: 'Salud' },
  { id: 'licenses', label: 'Licencias' },
];

function isLegalTabId(val: unknown): val is LegalTabId {
  return val === 'privacy' || val === 'terms' || val === 'health' || val === 'licenses';
}

export default function LegalScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { theme, accent } = useAppTheme();

  const [activeTab, setActiveTab] = useState<LegalTabId>(() =>
    isLegalTabId(params.tab) ? params.tab : 'privacy'
  );

  useEffect(() => {
    if (isLegalTabId(params.tab)) {
      setActiveTab(params.tab);
    }
  }, [params.tab]);

  const doc = LEGAL_DOCUMENTS[activeTab];

  const renderTabIcon = (id: LegalTabId, color: string) => {
    switch (id) {
      case 'privacy':
        return <ShieldCheck size={14} color={color} />;
      case 'terms':
        return <FileText size={14} color={color} />;
      case 'health':
        return <HeartPulse size={14} color={color} />;
      case 'licenses':
        return <Scale size={14} color={color} />;
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { borderBottomColor: theme.cardBorder }]}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={[styles.backBtn, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <ArrowLeft size={18} color={theme.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            Legal y Privacidad
          </Text>
          <Text style={[styles.headerSub, { color: theme.textMuted }]}>
            Actualizado: {doc.lastUpdated}
          </Text>
        </View>
      </View>

      <View style={[styles.tabsWrap, { borderBottomColor: theme.cardBorder }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}>
          {TABS.map((t) => {
            const active = activeTab === t.id;
            const fg = active ? '#FFFFFF' : theme.textMuted;
            return (
              <Pressable
                key={t.id}
                onPress={() => setActiveTab(t.id)}
                style={[
                  styles.tabChip,
                  {
                    backgroundColor: active ? accent : theme.card,
                    borderColor: active ? accent : theme.cardBorder,
                  },
                ]}>
                {renderTabIcon(t.id, fg)}
                <Text style={[styles.tabChipText, { color: fg }]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View
          style={[
            styles.heroCard,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}>
          <Text style={[styles.docTitle, { color: theme.text }]}>{doc.title}</Text>
          <Text style={[styles.docSubtitle, { color: theme.textMuted }]}>
            {doc.subtitle}
          </Text>
        </View>

        {doc.sections.map((sec) => (
          <View
            key={sec.heading}
            style={[
              styles.sectionCard,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}>
            <Text style={[styles.sectionHeading, { color: theme.text }]}>
              {sec.heading}
            </Text>
            <Text style={[styles.sectionBody, { color: theme.textMuted }]}>
              {sec.body}
            </Text>
          </View>
        ))}

        <Pressable
          onPress={() => Linking.openURL(`mailto:${LEGAL_CONTACT_EMAIL}?subject=GymHabs%20Legal%20%2F%20Privacidad`)}
          style={[
            styles.contactCard,
            { backgroundColor: Palette.habit + '15', borderColor: Palette.habit + '45' },
          ]}>
          <Mail size={18} color={Palette.habit} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.contactTitle, { color: theme.text }]}>
              Contacto de Privacidad y Soporte Legal
            </Text>
            <Text style={[styles.contactEmail, { color: Palette.habit }]}>
              {LEGAL_CONTACT_EMAIL}
            </Text>
          </View>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  headerSub: { fontSize: 12, marginTop: 2 },
  tabsWrap: { borderBottomWidth: 1 },
  tabsRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  tabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  tabChipText: { fontSize: 13, fontWeight: '700' },
  content: { padding: 16, gap: 12, paddingBottom: 36 },
  heroCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 6,
  },
  docTitle: { fontSize: 20, fontWeight: '800' },
  docSubtitle: { fontSize: 13, lineHeight: 19 },
  sectionCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 15,
    gap: 6,
  },
  sectionHeading: { fontSize: 15, fontWeight: '800' },
  sectionBody: { fontSize: 13, lineHeight: 20 },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 16,
    padding: 15,
    marginTop: 4,
  },
  contactTitle: { fontSize: 14, fontWeight: '700' },
  contactEmail: { fontSize: 13, fontWeight: '700', marginTop: 2 },
});

