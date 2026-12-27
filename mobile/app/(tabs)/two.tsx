import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMobileAuth } from '@/hooks/useAuth';
import { sendMobileEmailVerification } from '@/services/authService';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, profile, loading, signOut } = useMobileAuth();
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);

  if (loading) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Loading profile...</Text>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.center}>
        <View style={styles.card}>
          <Text style={styles.title}>You are not signed in</Text>
          <Text style={styles.muted}>
            Sign in or create a customer account to manage your orders, addresses, and service requests.
          </Text>
          <Pressable style={styles.primaryBtn} onPress={() => router.push('/auth')}>
            <Text style={styles.primaryText}>Go to Sign In</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <View style={styles.avatarRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(profile.displayName || profile.email || 'U')[0].toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{profile.displayName}</Text>
            <Text style={styles.muted}>{profile.email}</Text>
            {profile.phone ? <Text style={styles.muted}>{profile.phone}</Text> : null}
          </View>
        </View>

        <View style={styles.row}>
          <Text style={styles.rowLabel}>Account Role</Text>
          <Text style={styles.badge}>{profile.role.toUpperCase()}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.rowLabel}>Dealer Status</Text>
          <Text style={styles.badge}>
            {(profile.dealerDetails?.approvalStatus ?? 'none').toUpperCase()}
          </Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.rowLabel}>Email Status</Text>
          <Text style={styles.badge}>
            {user?.emailVerified ? 'VERIFIED' : 'UNVERIFIED'}
          </Text>
        </View>

        {user && !user.emailVerified && (
          <Pressable
            style={styles.primaryBtn}
            onPress={() => {
              void sendMobileEmailVerification()
                .then(() => setVerifyMsg('Verification email sent! Check your inbox.'))
                .catch((err) =>
                  setVerifyMsg(err instanceof Error ? err.message : 'Failed to send verification.')
                );
            }}
          >
            <Text style={styles.primaryText}>Verify Email Address</Text>
          </Pressable>
        )}

        {verifyMsg ? <Text style={styles.muted}>{verifyMsg}</Text> : null}

        <Pressable style={styles.primaryBtn} onPress={() => router.push('/orders')}>
          <Text style={styles.primaryText}>My Orders & Tracking</Text>
        </Pressable>

        <Pressable style={styles.primaryBtn} onPress={() => router.push('/dealer')}>
          <Text style={styles.primaryText}>Dealer Wholesale Portal</Text>
        </Pressable>

        <Pressable style={styles.primaryBtn} onPress={() => router.push('/addresses')}>
          <Text style={styles.primaryText}>Saved Addresses (Map)</Text>
        </Pressable>

        <Pressable style={styles.primaryBtn} onPress={() => router.push('/services')}>
          <Text style={styles.primaryText}>Service Bookings</Text>
        </Pressable>

        <Pressable style={styles.primaryBtn} onPress={() => router.push('/notifications')}>
          <Text style={styles.primaryText}>Notifications</Text>
        </Pressable>

        <Pressable style={styles.signOutBtn} onPress={() => void signOut()}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f1f5f9', padding: 16 },
  center: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    padding: 16,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 8,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#ffffff', fontSize: 20, fontWeight: '700' },
  title: { fontSize: 20, fontWeight: '700', color: '#0f172a' },
  muted: { fontSize: 14, color: '#475569', lineHeight: 20 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    marginTop: 6,
  },
  rowLabel: { fontSize: 14, color: '#334155', fontWeight: '600' },
  badge: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0284c7',
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  primaryBtn: {
    marginTop: 12,
    backgroundColor: '#0284c7',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  signOutBtn: {
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#ef4444',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  signOutText: { color: '#ef4444', fontWeight: '700', fontSize: 15 },
});
