import { Tabs, useFocusEffect, useRouter } from 'expo-router';
import {
  BarChart3,
  CalendarCheck2,
  Clock,
  Dumbbell,
  Flame,
  ListTodo,
  Play,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Palette } from '@/constants/Theme';
import {
  type ActiveWorkoutDraft,
  loadActiveWorkoutDraft,
} from '@/lib/activeWorkoutStorage';
import { useAuth } from '@/providers/AuthProvider';
import { useAppTheme } from '@/providers/ThemeProvider';

function formatElapsed(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function TabLayout() {
  const { theme, accent } = useAppTheme();
  const { user } = useAuth();
  const router = useRouter();

  const [activeDraft, setActiveDraft] = useState<ActiveWorkoutDraft | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);

  const checkActiveDraft = useCallback(() => {
    if (!user) {
      setActiveDraft(null);
      return;
    }
    loadActiveWorkoutDraft(user.id).then((draft) => {
      setActiveDraft(draft);
      if (draft) {
        setElapsedSec(
          Math.max(0, Math.floor((Date.now() - new Date(draft.startedAt).getTime()) / 1000))
        );
      }
    });
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      checkActiveDraft();
    }, [checkActiveDraft])
  );

  useEffect(() => {
    if (!activeDraft) return;
    const timer = setInterval(() => {
      setElapsedSec(
        Math.max(
          0,
          Math.floor((Date.now() - new Date(activeDraft.startedAt).getTime()) / 1000)
        )
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [activeDraft]);

  const completedSets = activeDraft
    ? activeDraft.blocks.reduce(
        (acc, b) => acc + b.sets.filter((s) => s.completed).length,
        0
      )
    : 0;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: accent,
          tabBarInactiveTintColor: theme.textMuted,
          tabBarStyle: {
            backgroundColor: theme.card,
            borderTopColor: theme.cardBorder,
          },
          headerStyle: {
            backgroundColor: theme.bg,
          },
          headerTintColor: theme.text,
          headerShadowVisible: false,
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: 'Hoy',
            tabBarIcon: ({ color, size }) => <CalendarCheck2 size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="habits"
          options={{
            title: 'Hábitos',
            tabBarActiveTintColor: Palette.habit,
            tabBarIcon: ({ color, size }) => <Flame size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="activities"
          options={{
            title: 'Tareas',
            tabBarActiveTintColor: accent,
            tabBarIcon: ({ color, size }) => <ListTodo size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="gym"
          options={{
            title: 'Gym',
            tabBarActiveTintColor: accent,
            tabBarIcon: ({ color, size }) => <Dumbbell size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="stats"
          options={{
            title: 'Progreso',
            tabBarActiveTintColor: Palette.streak,
            tabBarIcon: ({ color, size }) => <BarChart3 size={size} color={color} />,
          }}
        />
      </Tabs>

      {activeDraft && (
        <Pressable
          onPress={() =>
            router.push({
              pathname: '/workout',
              params: {
                resume: '1',
                ...(activeDraft.routineId ? { routineId: activeDraft.routineId } : {}),
              },
            })
          }
          style={[
            styles.resumeBar,
            {
              backgroundColor: theme.card,
              borderColor: accent,
            },
          ]}>
          <View style={[styles.resumeIcon, { backgroundColor: accent + '22' }]}>
            <Dumbbell size={16} color={accent} />
          </View>
          <View style={styles.resumeBody}>
            <Text style={[styles.resumeTitle, { color: theme.text }]} numberOfLines={1}>
              En curso: {activeDraft.title}
            </Text>
            <View style={styles.resumeSubRow}>
              <Clock size={11} color={accent} />
              <Text style={[styles.resumeTimer, { color: accent }]}>
                {formatElapsed(elapsedSec)}
              </Text>
              <Text style={[styles.resumeMeta, { color: theme.textMuted }]}>
                · {completedSets} series
              </Text>
            </View>
          </View>
          <View style={[styles.resumePill, { backgroundColor: accent }]}>
            <Play size={12} color="#FFFFFF" fill="#FFFFFF" />
            <Text style={styles.resumePillText}>Reanudar</Text>
          </View>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  resumeBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  resumeIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeBody: { flex: 1 },
  resumeTitle: { fontSize: 13, fontWeight: '800' },
  resumeSubRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  resumeTimer: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  resumeMeta: { fontSize: 11 },
  resumePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  resumePillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
});
