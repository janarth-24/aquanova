import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { AppNotification } from '@shared/types';
import { useMobileAuth } from '@/hooks/useAuth';
import {
  markNotificationRead,
  subscribeMyNotifications,
} from '@/services/notificationService';

export default function NotificationsScreen() {
  const router = useRouter();
  const { user } = useMobileAuth();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const unsub = subscribeMyNotifications(
      user.uid,
      (list) => {
        setItems(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return unsub;
  }, [user]);

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Sign in to view your notifications.</Text>
        <Pressable style={styles.btn} onPress={() => router.push('/auth')}>
          <Text style={styles.btnText}>Sign In</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      {error && <Text style={styles.errorText}>{error}</Text>}
      {loading ? (
        <ActivityIndicator color="#0284c7" />
      ) : items.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.muted}>No notifications yet.</Text>
        </View>
      ) : (
        items.map((n) => (
          <Pressable
            key={n.id}
            style={[styles.card, !n.isRead && styles.unreadCard]}
            onPress={() => {
              if (!n.isRead) void markNotificationRead(n.id);
            }}
          >
            <View style={styles.rowBetween}>
              <Text style={styles.title}>{n.title}</Text>
              {!n.isRead && <Text style={styles.newBadge}>NEW</Text>}
            </View>
            <Text style={styles.body}>{n.body}</Text>
            <Text style={styles.date}>
              {n.type.toUpperCase()} · {new Date(n.createdAt).toLocaleString('en-IN')}
            </Text>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f1f5f9' },
  container: { padding: 16, gap: 10 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, gap: 12 },
  btn: { backgroundColor: '#0284c7', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
  btnText: { color: '#ffffff', fontWeight: '700' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 4,
  },
  unreadCard: { borderColor: '#38bdf8', backgroundColor: '#f0f9ff' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '700', color: '#0f172a', flex: 1 },
  newBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0284c7',
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  body: { fontSize: 13, color: '#334155', lineHeight: 19 },
  date: { fontSize: 11, color: '#64748b', marginTop: 2 },
  muted: { fontSize: 14, color: '#475569' },
  errorText: { fontSize: 13, color: '#b91c1c' },
});
