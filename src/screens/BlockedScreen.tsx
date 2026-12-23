import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LicenseCheckResult } from '../services/licenseService';
import { colors, radius, spacing } from '../theme/theme';
import { AppIcon } from '../components/AppIcon';

interface BlockedScreenProps {
  mode: 'offline' | 'license';
  license?: LicenseCheckResult | null;
  checking: boolean;
  onRetry: () => void;
  onSignOut?: () => void;
}

export default function BlockedScreen({
  mode,
  license,
  checking,
  onRetry,
  onSignOut,
}: BlockedScreenProps) {
  const isOffline = mode === 'offline';

  const title = isOffline
    ? 'No Internet Connection'
    : license?.status === 'expired'
      ? 'License Expired'
      : license?.status === 'inactive'
        ? 'License Deactivated'
        : license?.status === 'not_started'
          ? 'License Not Active Yet'
          : 'License Required';

  const message = isOffline
    ? 'An active internet connection is required to use Smart Parking. Please turn on Wi-Fi or Mobile Data and try again.'
    : license?.message ||
      'Your app license is invalid or expired. Please contact the administrator to renew your license.';

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.card}>
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: isOffline
                ? colors.warningLight
                : colors.dangerLight,
            },
          ]}
        >
          <AppIcon
            name={isOffline ? 'alert-circle' : 'shield'}
            size={36}
            color={isOffline ? colors.warning : colors.danger}
          />
        </View>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>

        {!isOffline && license?.start_date && license?.end_date && (
          <View style={styles.metaBox}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>License Period</Text>
              <Text style={styles.metaValue}>
                {license.start_date} to {license.end_date}
              </Text>
            </View>
            {license.server_date && (
              <View style={[styles.metaRow, styles.metaRowBorder]}>
                <Text style={styles.metaLabel}>Server Date</Text>
                <Text style={styles.metaValue}>{license.server_date}</Text>
              </View>
            )}
            {license.license_key && (
              <View style={[styles.metaRow, styles.metaRowBorder]}>
                <Text style={styles.metaLabel}>License Key</Text>
                <Text style={[styles.metaValue, styles.mono]}>
                  {license.license_key}
                </Text>
              </View>
            )}
          </View>
        )}

        <TouchableOpacity
          style={[styles.primaryBtn, checking && styles.disabledBtn]}
          onPress={onRetry}
          disabled={checking}
        >
          {checking ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <View style={styles.btnRow}>
              <AppIcon name="refresh" size={18} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>
                {isOffline ? 'Retry Connection' : 'Recheck License'}
              </Text>
            </View>
          )}
        </TouchableOpacity>

        {!isOffline && onSignOut && (
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={onSignOut}
            disabled={checking}
          >
            <AppIcon name="logout" size={16} color={colors.danger} />
            <Text style={styles.secondaryBtnText}>Sign Out</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: spacing.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  message: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: spacing.xl,
  },
  metaBox: {
    width: '100%',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xl,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    gap: spacing.sm,
  },
  metaRowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  metaLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  mono: {
    fontFamily: 'monospace',
    fontSize: 12,
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  disabledBtn: {
    opacity: 0.7,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: spacing.lg,
  },
  secondaryBtnText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '700',
  },
});
