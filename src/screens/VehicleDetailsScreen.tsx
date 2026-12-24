import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  RouteProp,
  useFocusEffect,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { deleteVehicle, getVehicleById } from '../services/vehicleService';
import { Vehicle } from '../types/vehicle';
import { callPhoneNumber, openWhatsAppAlert } from '../utils/phoneUtils';
import { colors, radius, spacing } from '../theme/theme';
import { AppIcon } from '../components/AppIcon';
import { showAppDialog } from '../components/AppDialog';
import { RootStackParamList } from '../navigation/types';

type DetailsRouteProp = RouteProp<RootStackParamList, 'VehicleDetails'>;

export default function VehicleDetailsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<DetailsRouteProp>();
  const { vehicleId, initialVehicle, fromScan } = route.params;

  const [vehicle, setVehicle] = useState<Vehicle | null>(
    initialVehicle ?? null,
  );
  const [loading, setLoading] = useState(!initialVehicle);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadVehicle = useCallback(async () => {
    try {
      setError(null);
      const fresh = await getVehicleById(vehicleId);
      setVehicle(fresh);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load vehicle details.',
      );
    } finally {
      setLoading(false);
    }
  }, [vehicleId]);

  useFocusEffect(
    useCallback(() => {
      loadVehicle();
    }, [loadVehicle]),
  );

  const handleDelete = () => {
    if (!vehicle) {
      return;
    }
    showAppDialog({
      title: 'Delete Vehicle?',
      message: `Are you sure you want to permanently remove ${vehicle.vehicle_number}?`,
      variant: 'error',
      icon: 'trash',
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleting(true);
              await deleteVehicle(vehicle.id);
              showAppDialog({
                title: 'Vehicle Deleted',
                message: `${vehicle.vehicle_number} has been removed successfully.`,
                variant: 'success',
                buttons: [
                  {
                    text: 'Done',
                    onPress: () => navigation.goBack(),
                  },
                ],
              });
            } catch (err) {
              showAppDialog({
                title: 'Delete Failed',
                message:
                  err instanceof Error
                    ? err.message
                    : 'Could not delete vehicle.',
                variant: 'error',
              });
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    });
  };

  if (loading && !vehicle) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.centerText}>Fetching vehicle details...</Text>
      </View>
    );
  }

  if (error && !vehicle) {
    return (
      <View style={styles.centerBox}>
        <Text style={styles.errorTitle}>Unable to Load Vehicle</Text>
        <Text style={styles.centerText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={loadVehicle}>
          <Text style={styles.retryBtnText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!vehicle) {
    return null;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {fromScan && (
        <View style={styles.scanVerifiedBanner}>
          <AppIcon name="check" size={18} color={colors.successDark} />
          <Text style={styles.scanVerifiedText}>
            QR Code Verified — Registered Vehicle Found
          </Text>
        </View>
      )}

      {/* Plate Header Card */}
      <View style={styles.plateCard}>
        <View style={styles.plateBadge}>
          <Text style={styles.plateNumber}>{vehicle.vehicle_number}</Text>
        </View>
        <Text style={styles.vehicleHeadline}>
          {vehicle.vehicle_brand} {vehicle.vehicle_model}
        </Text>
        <View style={styles.tagRow}>
          <View style={styles.tag}>
            <Text style={styles.tagText}>{vehicle.vehicle_type}</Text>
          </View>
          <View style={styles.tag}>
            <Text style={styles.tagText}>{vehicle.vehicle_color}</Text>
          </View>
        </View>
      </View>

      {/* Current Owner Contact Card + Green Call Owner Button */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Current Owner Contact</Text>
        <View style={styles.contactInfo}>
          <View style={styles.avatar}>
            <AppIcon name="user" size={22} color={colors.primary} />
          </View>
          <View style={styles.contactTextWrap}>
            <Text style={styles.ownerName}>{vehicle.owner_name}</Text>
            <Text style={styles.ownerPhone}>{vehicle.mobile_number}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.callOwnerBtn}
          activeOpacity={0.85}
          onPress={() =>
            callPhoneNumber(vehicle.mobile_number, vehicle.owner_name)
          }
        >
          <AppIcon name="phone" size={20} color="#FFFFFF" />
          <Text style={styles.callOwnerBtnText}>Call Owner Directly</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.whatsappBtn}
          activeOpacity={0.85}
          onPress={() =>
            openWhatsAppAlert(
              vehicle.mobile_number,
              vehicle.owner_name,
              vehicle.vehicle_number,
            )
          }
        >
          <AppIcon name="share" size={18} color="#15803D" />
          <Text style={styles.whatsappBtnText}>Send WhatsApp Parking Alert</Text>
        </TouchableOpacity>
      </View>

      {/* Additional Owners Contact Details */}
      {vehicle.additional_owners.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Additional Owners ({vehicle.additional_owners.length})
          </Text>
          {vehicle.additional_owners.map((owner, idx) => (
            <View
              key={`${owner.name}-${owner.mobile_number}-${idx}`}
              style={[
                styles.additionalOwnerRow,
                idx > 0 && styles.additionalOwnerDivider,
              ]}
            >
              <View style={styles.contactTextWrap}>
                <Text style={styles.additionalOwnerLabel}>
                  Owner #{idx + 2}
                </Text>
                <Text style={styles.additionalOwnerName}>{owner.name}</Text>
                <Text style={styles.additionalOwnerPhone}>
                  {owner.mobile_number}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.smallCallBtn}
                activeOpacity={0.85}
                onPress={() => callPhoneNumber(owner.mobile_number, owner.name)}
              >
                <AppIcon name="phone" size={16} color="#FFFFFF" />
                <Text style={styles.smallCallBtnText}>Call</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {/* Full Vehicle Specifications */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Registered Vehicle Details</Text>
        <DetailRow label="Vehicle Number" value={vehicle.vehicle_number} />
        <DetailRow label="Vehicle Type" value={vehicle.vehicle_type} />
        <DetailRow label="Vehicle Brand" value={vehicle.vehicle_brand} />
        <DetailRow label="Vehicle Model" value={vehicle.vehicle_model} />
        <DetailRow label="Vehicle Color" value={vehicle.vehicle_color} />
        <DetailRow label="QR Code ID" value={vehicle.qr_code_id} mono last />
      </View>

      {/* Management Actions */}
      <View style={styles.managementRow}>
        <TouchableOpacity
          style={styles.qrBtn}
          onPress={() => navigation.navigate('VehicleQr', { vehicle })}
        >
          <AppIcon name="qr" size={18} color={colors.primary} />
          <Text style={styles.qrBtnText}>View QR</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => navigation.navigate('VehicleForm', { vehicle })}
        >
          <AppIcon name="edit" size={18} color={colors.warning} />
          <Text style={styles.editBtnText}>Edit</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={handleDelete}
          disabled={deleting}
        >
          {deleting ? (
            <ActivityIndicator size="small" color={colors.danger} />
          ) : (
            <AppIcon name="trash" size={18} color={colors.danger} />
          )}
          <Text style={styles.deleteBtnText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

function DetailRow({
  label,
  value,
  mono,
  last,
}: {
  label: string;
  value: string;
  mono?: boolean;
  last?: boolean;
}) {
  return (
    <View style={[styles.detailRow, !last && styles.detailRowBorder]}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text
        style={[styles.detailValue, mono && styles.monoText]}
        selectable={mono}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl * 2,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.background,
    gap: spacing.md,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.danger,
  },
  centerText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: 12,
    borderRadius: radius.md,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  scanVerifiedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.successLight,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  scanVerifiedText: {
    color: colors.successDark,
    fontSize: 13,
    fontWeight: '700',
  },
  plateCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  plateBadge: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: radius.md,
    marginBottom: spacing.md,
  },
  plateNumber: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
  vehicleHeadline: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  tag: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  tagText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.md,
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactTextWrap: {
    flex: 1,
  },
  ownerName: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  ownerPhone: {
    fontSize: 15,
    color: colors.textSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
  callOwnerBtn: {
    backgroundColor: colors.success,
    borderRadius: radius.md,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: colors.success,
    shadowOpacity: 0.28,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  callOwnerBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  whatsappBtn: {
    marginTop: spacing.sm,
    backgroundColor: colors.successLight,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: radius.md,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  whatsappBtnText: {
    color: '#15803D',
    fontSize: 14,
    fontWeight: '700',
  },
  additionalOwnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  additionalOwnerDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
    marginTop: spacing.xs,
  },
  additionalOwnerLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
  },
  additionalOwnerName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  additionalOwnerPhone: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  smallCallBtn: {
    backgroundColor: colors.success,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  smallCallBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    gap: spacing.md,
  },
  detailRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  detailLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '700',
    textAlign: 'right',
    flexShrink: 1,
  },
  monoText: {
    fontFamily: 'monospace',
    fontSize: 12,
  },
  managementRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  qrBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primarySoft,
    paddingVertical: 13,
    borderRadius: radius.md,
  },
  qrBtnText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.warningLight,
    paddingVertical: 13,
    borderRadius: radius.md,
  },
  editBtnText: {
    color: colors.warning,
    fontWeight: '700',
    fontSize: 13,
  },
  deleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.dangerLight,
    paddingVertical: 13,
    borderRadius: radius.md,
  },
  deleteBtnText: {
    color: colors.danger,
    fontWeight: '700',
    fontSize: 13,
  },
});
