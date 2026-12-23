import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { QrCodeCard } from '../components/QrCodeCard';
import { AppIcon } from '../components/AppIcon';
import { regenerateVehicleQrCode } from '../services/vehicleService';
import { Vehicle } from '../types/vehicle';
import { colors, radius, spacing } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

type QrRouteProp = RouteProp<RootStackParamList, 'VehicleQr'>;

export default function VehicleQrScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<QrRouteProp>();
  const [vehicle, setVehicle] = useState<Vehicle>(route.params.vehicle);
  const justRegistered = route.params.justRegistered;

  const handleRegenerate = async () => {
    const updated = await regenerateVehicleQrCode(vehicle.id);
    setVehicle(updated);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      {justRegistered && (
        <View style={styles.successBanner}>
          <View style={styles.successIcon}>
            <AppIcon name="check" size={18} color="#FFFFFF" />
          </View>
          <View style={styles.successTextWrap}>
            <Text style={styles.successTitle}>Vehicle Registered!</Text>
            <Text style={styles.successSub}>
              A unique QR code has been automatically generated and saved.
            </Text>
          </View>
        </View>
      )}

      <QrCodeCard vehicle={vehicle} onRegenerate={handleRegenerate} />

      <View style={styles.footerButtons}>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() =>
            navigation.navigate('VehicleDetails', {
              vehicleId: vehicle.id,
              initialVehicle: vehicle,
            })
          }
        >
          <Text style={styles.primaryBtnText}>View Full Vehicle Details</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => navigation.navigate('MainTabs')}
        >
          <Text style={styles.secondaryBtnText}>Back to Dashboard</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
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
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  successIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTextWrap: {
    flex: 1,
  },
  successTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.successDark,
  },
  successSub: {
    fontSize: 13,
    color: colors.successDark,
    marginTop: 2,
  },
  footerButtons: {
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryBtnText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
});
