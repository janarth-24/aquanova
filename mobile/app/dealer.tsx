import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useMobileAuth } from '@/hooks/useAuth';
import { applyForDealerCallable } from '@/services/dealerService';

export default function DealerPortalScreen() {
  const router = useRouter();
  const { user, profile, isApprovedDealer, refreshProfile } = useMobileAuth();

  const [businessName, setBusinessName] = useState(
    profile?.dealerDetails?.businessName ?? ''
  );
  const [gstNumber, setGstNumber] = useState(profile?.dealerDetails?.gstNumber ?? '');
  const [licenseNumber, setLicenseNumber] = useState(
    profile?.dealerDetails?.licenseNumber ?? ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!user || !profile) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Sign in to register as a wholesale dealer.</Text>
        <Pressable style={styles.primaryBtn} onPress={() => router.push('/auth')}>
          <Text style={styles.primaryText}>Sign In</Text>
        </Pressable>
      </View>
    );
  }

  const status = profile.dealerDetails?.approvalStatus ?? 'none';

  const handleApply = async () => {
    setError(null);
    if (!businessName.trim()) {
      setError('Business name is required.');
      return;
    }

    setSubmitting(true);
    setSuccessMsg(null);
    try {
      await applyForDealerCallable({
        userId: user.uid,
        businessName: businessName.trim(),
        gstNumber: gstNumber.trim(),
        licenseNumber: licenseNumber.trim(),
      });
      await refreshProfile();
      setSuccessMsg('Application submitted! Pending admin approval.');
      Alert.alert(
        'Application Submitted',
        'Your dealer registration is pending admin approval.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to submit application.';
      setError(
        msg.includes('internal') || msg.includes('not-found') || msg.includes('CORS')
          ? 'Cloud Function "applyForDealer" is not deployed yet. Deploy backend/functions (Firebase Blaze plan).'
          : msg
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (isApprovedDealer) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
        <View style={styles.heroCard}>
          <Text style={styles.heroBadge}>APPROVED DEALER</Text>
          <Text style={styles.heroTitle}>{profile.dealerDetails?.businessName}</Text>
          <Text style={styles.heroSub}>
            Wholesale pricing is unlocked in the Catalog and Cart whenever you meet each purifier&apos;s minimum bulk quantity.
          </Text>
          <Pressable
            style={styles.heroBtn}
            onPress={() => router.push('/(tabs)/catalog')}
          >
            <Text style={styles.primaryText}>Start Bulk Ordering</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Dealer Registration</Text>
        <Text style={styles.muted}>
          Current Approval Status: <Text style={styles.bold}>{status.toUpperCase()}</Text>
        </Text>

        {status === 'pending' && (
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              Your application is under review by an administrator.
            </Text>
            <Pressable style={styles.secondaryBtn} onPress={() => void refreshProfile()}>
              <Text style={styles.secondaryText}>Refresh Approval Status</Text>
            </Pressable>
          </View>
        )}

        {status === 'rejected' && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              Previous application was rejected:{' '}
              {profile.dealerDetails?.rejectionReason || 'Please update details and re-apply.'}
            </Text>
          </View>
        )}

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {successMsg && (
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>{successMsg}</Text>
          </View>
        )}

        {status !== 'pending' && (
          <>
            <Text style={styles.label}>Business / Shop Name</Text>
            <TextInput
              style={styles.input}
              value={businessName}
              onChangeText={setBusinessName}
              placeholder="e.g., AquaTech Distributors"
            />

            <Text style={styles.label}>GST Number (Optional)</Text>
            <TextInput
              style={styles.input}
              value={gstNumber}
              onChangeText={setGstNumber}
              placeholder="22AAAAA0000A1Z5"
              autoCapitalize="characters"
            />

            <Text style={styles.label}>Trade License Number (Optional)</Text>
            <TextInput
              style={styles.input}
              value={licenseNumber}
              onChangeText={setLicenseNumber}
              placeholder="TL-2026-001"
            />

            <Pressable
              style={[styles.primaryBtn, submitting && styles.disabledBtn]}
              onPress={() => void handleApply()}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.primaryText}>Submit Dealer Application</Text>
              )}
            </Pressable>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f1f5f9' },
  container: { padding: 16, gap: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, gap: 12 },
  heroCard: { backgroundColor: '#0f172a', borderRadius: 16, padding: 20, gap: 8 },
  heroBadge: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontWeight: '700',
    color: '#34d399',
    backgroundColor: 'rgba(52, 211, 153, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroTitle: { fontSize: 20, fontWeight: '700', color: '#ffffff' },
  heroSub: { fontSize: 14, color: '#cbd5e1', lineHeight: 20 },
  heroBtn: {
    marginTop: 8,
    backgroundColor: '#0284c7',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 8,
  },
  title: { fontSize: 20, fontWeight: '700', color: '#0f172a' },
  muted: { fontSize: 14, color: '#475569' },
  bold: { fontWeight: '700', color: '#0284c7' },
  infoBox: {
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    gap: 10,
    marginTop: 6,
  },
  infoText: { fontSize: 13, color: '#1e40af' },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  errorText: { fontSize: 13, color: '#b91c1c' },
  label: { fontSize: 13, fontWeight: '600', color: '#334155', marginTop: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 15,
    backgroundColor: '#ffffff',
    color: '#0f172a',
  },
  primaryBtn: {
    marginTop: 10,
    backgroundColor: '#0284c7',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  disabledBtn: { opacity: 0.65 },
  primaryText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  secondaryBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#93c5fd',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  secondaryText: { color: '#1d4ed8', fontWeight: '600', fontSize: 13 },
});
