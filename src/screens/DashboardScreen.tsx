import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { getDashboardStats } from '../services/vehicleService';
import { checkAppLicense, LicenseCheckResult } from '../services/licenseService';
import { DashboardStats } from '../types/vehicle';
import { colors, radius, spacing } from '../theme/theme';
import { AppIcon } from '../components/AppIcon';
import { showAppDialog } from '../components/AppDialog';
import { VehicleCard } from '../components/VehicleCard';
import { RootStackParamList } from '../navigation/types';

export default function DashboardScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user, signOut } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [licenseInfo, setLicenseInfo] = useState<LicenseCheckResult | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      const [data, lic] = await Promise.all([
        getDashboardStats(),
        checkAppLicense(),
      ]);
      setStats(data);
      setLicenseInfo(lic);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load dashboard data.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats]),
  );

  const handleSignOut = () => {
    showAppDialog({
      title: 'Sign Out',
      message: 'Are you sure you want to sign out of Smart Parking?',
      variant: 'warning',
      icon: 'logout',
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
            } catch (err) {
              showAppDialog({
                title: 'Sign Out Failed',
                message:
                  err instanceof Error ? err.message : 'Unable to sign out.',
                variant: 'error',
              });
            }
          },
        },
      ],
    });
  };

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Parking Staff';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadStats(true)}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.staffName}>{displayName}</Text>
          </View>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleSignOut}>
            <AppIcon name="logout" size={18} color={colors.danger} />
          </TouchableOpacity>
        </View>

        {licenseInfo?.valid && licenseInfo.start_date && licenseInfo.end_date && (
          <View style={styles.licensePill}>
            <AppIcon name="shield" size={15} color={colors.successDark} />
            <Text style={styles.licensePillText}>
              License Valid: {licenseInfo.start_date} to {licenseInfo.end_date}
            </Text>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.quickBtn, styles.quickBtnPrimary]}
            onPress={() => navigation.navigate('VehicleForm')}
          >
            <AppIcon name="plus" size={20} color="#FFFFFF" />
            <Text style={styles.quickBtnPrimaryText}>Register Vehicle</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.quickBtn, styles.quickBtnSecondary]}
            onPress={() =>
              navigation.navigate('MainTabs', { screen: 'Scanner' } as any)
            }
          >
            <AppIcon name="scan" size={20} color={colors.primary} />
            <Text style={styles.quickBtnSecondaryText}>Scan QR Code</Text>
          </TouchableOpacity>
        </View>

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={() => loadStats()}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {loading && !stats ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Loading parking metrics...</Text>
          </View>
        ) : (
          <>
            {/* Hero Metric Row */}
            <View style={styles.heroGrid}>
              <View style={[styles.heroCard, styles.heroPrimary]}>
                <View style={styles.heroTopRow}>
                  <Text style={styles.heroLabelLight}>Total Registered</Text>
                  <View style={styles.heroIconWrap}>
                    <AppIcon name="car" size={16} color="#FFFFFF" />
                  </View>
                </View>
                <Text style={styles.heroValueLight}>
                  {stats?.totalVehicles ?? 0}
                </Text>
                <Text style={styles.heroSubLight}>Active QR Vehicles</Text>
              </View>
              <View style={[styles.heroCard, styles.heroAccent]}>
                <View style={styles.heroTopRow}>
                  <Text style={styles.heroLabelLight}>QR Scans Today</Text>
                  <View style={styles.heroIconWrap}>
                    <AppIcon name="scan" size={16} color="#FFFFFF" />
                  </View>
                </View>
                <Text style={styles.heroValueLight}>
                  {stats?.qrScansToday ?? 0}
                </Text>
                <Text style={styles.heroSubLight}>Verified Lookups</Text>
              </View>
            </View>

            {/* Category Breakdown Grid */}
            <Text style={styles.sectionTitle}>Fleet Breakdown</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <View style={[styles.statIconBadge, { backgroundColor: colors.primarySoft }]}>
                  <AppIcon name="car" size={18} color={colors.primary} />
                </View>
                <Text style={styles.statValue}>{stats?.totalCars ?? 0}</Text>
                <Text style={styles.statLabel}>Total Cars</Text>
              </View>
              <View style={styles.statCard}>
                <View style={[styles.statIconBadge, { backgroundColor: '#CCFBF1' }]}>
                  <AppIcon name="bike" size={18} color="#0F766E" />
                </View>
                <Text style={styles.statValue}>
                  {stats?.totalTwoWheelers ?? 0}
                </Text>
                <Text style={styles.statLabel}>Two Wheelers</Text>
              </View>
              <View style={styles.statCard}>
                <View style={[styles.statIconBadge, { backgroundColor: colors.warningLight }]}>
                  <AppIcon name="three-wheeler" size={18} color={colors.warning} />
                </View>
                <Text style={styles.statValue}>
                  {stats?.totalThreeWheelers ?? 0}
                </Text>
                <Text style={styles.statLabel}>Three Wheelers</Text>
              </View>
              <View style={styles.statCard}>
                <View style={[styles.statIconBadge, { backgroundColor: '#E2E8F0' }]}>
                  <AppIcon name="truck" size={18} color="#334155" />
                </View>
                <Text style={styles.statValue}>
                  {stats?.totalOtherVehicles ?? 0}
                </Text>
                <Text style={styles.statLabel}>Other Vehicles</Text>
              </View>
            </View>

            {/* Recent Registered Vehicles */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Registered Vehicles</Text>
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('MainTabs', { screen: 'Vehicles' } as any)
                }
              >
                <Text style={styles.seeAllText}>View All</Text>
              </TouchableOpacity>
            </View>

            {stats && stats.recentVehicles.length > 0 ? (
              stats.recentVehicles.map(vehicle => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  onPress={() =>
                    navigation.navigate('VehicleDetails', {
                      vehicleId: vehicle.id,
                      initialVehicle: vehicle,
                    })
                  }
                  onPressQr={() =>
                    navigation.navigate('VehicleQr', { vehicle })
                  }
                />
              ))
            ) : (
              <View style={styles.emptyCard}>
                <AppIcon name="car" size={32} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>No Vehicles Registered Yet</Text>
                <Text style={styles.emptySub}>
                  Tap "Register Vehicle" above to add your first vehicle and generate its QR pass.
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 120,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  greeting: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  staffName: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  logoutBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  licensePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.successLight,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    marginBottom: spacing.md,
  },
  licensePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.successDark,
  },
  quickActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: radius.md,
  },
  quickBtnPrimary: {
    backgroundColor: colors.primary,
  },
  quickBtnSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  quickBtnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  quickBtnSecondaryText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.dangerLight,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    flex: 1,
    marginRight: spacing.sm,
  },
  retryText: {
    color: colors.danger,
    fontWeight: '800',
    fontSize: 13,
  },
  loadingBox: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: spacing.md,
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  heroGrid: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  heroCard: {
    flex: 1,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  heroPrimary: {
    backgroundColor: colors.primary,
  },
  heroAccent: {
    backgroundColor: '#0F766E',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  heroIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  heroLabelLight: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    fontWeight: '600',
  },
  heroValueLight: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
    marginVertical: 4,
  },
  heroSubLight: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 11,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.md,
  },
  seeAllText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  statCard: {
    width: '47.5%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
  },
  statLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    fontWeight: '600',
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.md,
  },
  emptySub: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
});
