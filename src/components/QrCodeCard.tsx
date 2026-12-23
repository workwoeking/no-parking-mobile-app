import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Vehicle } from '../types/vehicle';
import { colors, radius, spacing } from '../theme/theme';
import {
  downloadQrCode,
  printQrCode,
  shareQrCode,
} from '../utils/qrUtils';
import { AppIcon } from './AppIcon';
import { showAppDialog } from './AppDialog';

interface QrCodeCardProps {
  vehicle: Vehicle;
  onRegenerate?: () => Promise<void>;
}

export function QrCodeCard({ vehicle, onRegenerate }: QrCodeCardProps) {
  const qrRef = useRef<any>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const getQrBase64 = (): Promise<string> =>
    new Promise((resolve, reject) => {
      if (!qrRef.current || typeof qrRef.current.toDataURL !== 'function') {
        reject(new Error('QR code is not ready yet. Please try again.'));
        return;
      }
      qrRef.current.toDataURL((data: string) => {
        if (!data) {
          reject(new Error('Failed to export QR code image.'));
        } else {
          resolve(data);
        }
      });
    });

  const handleDownload = async () => {
    try {
      setBusyAction('download');
      const base64 = await getQrBase64();
      const savedPath = await downloadQrCode(base64, vehicle);
      showAppDialog({
        title: 'QR Code Downloaded',
        message: `Saved successfully to:\n${savedPath}`,
        variant: 'success',
        icon: 'download',
      });
    } catch (error) {
      showAppDialog({
        title: 'Download Failed',
        message:
          error instanceof Error ? error.message : 'Unable to save QR code.',
        variant: 'error',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handlePrint = async () => {
    try {
      setBusyAction('print');
      const base64 = await getQrBase64();
      await printQrCode(base64, vehicle);
    } catch (error) {
      showAppDialog({
        title: 'Print Failed',
        message:
          error instanceof Error ? error.message : 'Unable to print QR code.',
        variant: 'error',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleShare = async () => {
    try {
      setBusyAction('share');
      const base64 = await getQrBase64();
      await shareQrCode(base64, vehicle);
    } catch (error) {
      showAppDialog({
        title: 'Share Failed',
        message:
          error instanceof Error ? error.message : 'Unable to share QR code.',
        variant: 'error',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRegenerate = () => {
    if (!onRegenerate) {
      return;
    }
    showAppDialog({
      title: 'Regenerate QR Code?',
      message:
        'This will issue a brand-new unique QR Code ID for this vehicle. Any previously printed QR code will become invalid.',
      variant: 'warning',
      icon: 'refresh',
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Regenerate',
          style: 'destructive',
          onPress: async () => {
            try {
              setBusyAction('regenerate');
              await onRegenerate();
              showAppDialog({
                title: 'QR Regenerated',
                message: 'A new unique QR code has been assigned.',
                variant: 'success',
                icon: 'qr',
              });
            } catch (error) {
              showAppDialog({
                title: 'Regeneration Failed',
                message:
                  error instanceof Error
                    ? error.message
                    : 'Unable to regenerate QR code.',
                variant: 'error',
              });
            } finally {
              setBusyAction(null);
            }
          },
        },
      ],
    });
  };

  return (
    <View style={styles.card}>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>SMART PARKING QR PASS</Text>
      </View>

      <Text style={styles.plate}>{vehicle.vehicle_number}</Text>
      <Text style={styles.subtitle}>
        {vehicle.vehicle_brand} {vehicle.vehicle_model} • {vehicle.vehicle_type}
      </Text>

      <View style={styles.qrWrapper}>
        {/* QR Code encodes ONLY the unique vehicle QR ID — no personal info */}
        <QRCode
          value={vehicle.qr_code_id}
          size={210}
          color="#0F172A"
          backgroundColor="#FFFFFF"
          quietZone={12}
          getRef={c => {
            qrRef.current = c;
          }}
        />
      </View>

      <View style={styles.idPill}>
        <Text style={styles.idLabel}>QR ID:</Text>
        <Text style={styles.idValue} selectable>
          {vehicle.qr_code_id}
        </Text>
      </View>

      <Text style={styles.privacyNote}>
        Contains unique vehicle ID only — personal contact details are never embedded in the QR code.
      </Text>

      <View style={styles.actionGrid}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={handleDownload}
          disabled={busyAction !== null}
        >
          {busyAction === 'download' ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <AppIcon name="download" size={18} color={colors.primary} />
          )}
          <Text style={styles.actionText}>Download</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={handlePrint}
          disabled={busyAction !== null}
        >
          {busyAction === 'print' ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <AppIcon name="print" size={18} color={colors.primary} />
          )}
          <Text style={styles.actionText}>Print</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={handleShare}
          disabled={busyAction !== null}
        >
          {busyAction === 'share' ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <AppIcon name="share" size={18} color={colors.primary} />
          )}
          <Text style={styles.actionText}>Share</Text>
        </TouchableOpacity>
      </View>

      {onRegenerate && (
        <TouchableOpacity
          style={styles.regenerateBtn}
          onPress={handleRegenerate}
          disabled={busyAction !== null}
        >
          {busyAction === 'regenerate' ? (
            <ActivityIndicator size="small" color={colors.warning} />
          ) : (
            <AppIcon name="refresh" size={16} color={colors.warning} />
          )}
          <Text style={styles.regenerateText}>Regenerate QR Code</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  badge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: radius.full,
    marginBottom: spacing.md,
  },
  badgeText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  plate: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: 1.5,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: spacing.lg,
  },
  qrWrapper: {
    padding: spacing.md,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.lg,
  },
  idPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
    marginBottom: spacing.sm,
  },
  idLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  idValue: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: colors.text,
    fontWeight: '600',
  },
  privacyNote: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.lg,
    lineHeight: 17,
  },
  actionGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primarySoft,
    paddingVertical: 12,
    borderRadius: radius.md,
  },
  actionText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  regenerateBtn: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    width: '100%',
    paddingVertical: 11,
    borderRadius: radius.md,
    backgroundColor: colors.warningLight,
  },
  regenerateText: {
    color: colors.warning,
    fontSize: 13,
    fontWeight: '700',
  },
});
