import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Vehicle } from '../types/vehicle';
import { colors, radius, spacing } from '../theme/theme';
import { callPhoneNumber } from '../utils/phoneUtils';
import { AppIcon } from './AppIcon';

interface VehicleCardProps {
  vehicle: Vehicle;
  onPress: () => void;
  onPressQr?: () => void;
  onPressEdit?: () => void;
  onPressDelete?: () => void;
}

export function VehicleCard({
  vehicle,
  onPress,
  onPressQr,
  onPressEdit,
  onPressDelete,
}: VehicleCardProps) {
  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.85}
      onPress={onPress}
    >
      <View style={styles.topRow}>
        <View style={styles.plateContainer}>
          <Text style={styles.plateText}>{vehicle.vehicle_number}</Text>
        </View>
        <View style={styles.typeBadge}>
          <Text style={styles.typeBadgeText}>{vehicle.vehicle_type}</Text>
        </View>
      </View>

      <Text style={styles.vehicleName}>
        {vehicle.vehicle_brand} {vehicle.vehicle_model} • {vehicle.vehicle_color}
      </Text>

      <View style={styles.ownerRow}>
        <View style={styles.ownerInfo}>
          <AppIcon name="user" size={14} color={colors.textSecondary} />
          <Text style={styles.ownerText} numberOfLines={1}>
            {vehicle.owner_name}
          </Text>
        </View>
        <View style={styles.ownerInfo}>
          <AppIcon name="phone" size={14} color={colors.textSecondary} />
          <Text style={styles.ownerText}>{vehicle.mobile_number}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.qrIdText} numberOfLines={1}>
          QR: {vehicle.qr_code_id}
        </Text>
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.callIconBtn}
            onPress={() =>
              callPhoneNumber(vehicle.mobile_number, vehicle.owner_name)
            }
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <AppIcon name="phone" size={16} color={colors.success} />
          </TouchableOpacity>
          {onPressQr && (
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={onPressQr}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <AppIcon name="qr" size={17} color={colors.primary} />
            </TouchableOpacity>
          )}
          {onPressEdit && (
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={onPressEdit}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <AppIcon name="edit" size={17} color={colors.warning} />
            </TouchableOpacity>
          )}
          {onPressDelete && (
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={onPressDelete}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <AppIcon name="trash" size={17} color={colors.danger} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  plateContainer: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  plateText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1,
  },
  typeBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  typeBadgeText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  vehicleName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  ownerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  ownerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  ownerText: {
    fontSize: 13,
    color: colors.textSecondary,
    flexShrink: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  qrIdText: {
    fontSize: 11,
    fontFamily: 'monospace',
    color: colors.textMuted,
    flex: 1,
    marginRight: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBtn: {
    padding: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
  },
  callIconBtn: {
    padding: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.successLight,
  },
});
