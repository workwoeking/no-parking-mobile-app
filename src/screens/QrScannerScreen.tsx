import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useFocusEffect,
  useIsFocused,
  useNavigation,
} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Camera,
  CameraDevice,
  isScannedCode,
  useCameraDevice,
  useCameraPermission,
  useObjectOutput,
} from 'react-native-vision-camera';
import { getVehicleByQrCodeId, logQrScan } from '../services/vehicleService';
import { colors, radius, spacing } from '../theme/theme';
import { AppIcon } from '../components/AppIcon';
import { showAppDialog } from '../components/AppDialog';
import { RootStackParamList } from '../navigation/types';

function IosQrCamera({
  device,
  isActive,
  torchOn,
  onScan,
}: {
  device: CameraDevice;
  isActive: boolean;
  torchOn: boolean;
  onScan: (value: string) => void;
}) {
  const objectOutput = useObjectOutput({
    types: ['qr'],
    onObjectsScanned: objects => {
      for (const obj of objects) {
        if (isScannedCode(obj) && obj.value) {
          onScan(obj.value);
          break;
        }
      }
    },
  });

  return (
    <Camera
      style={StyleSheet.absoluteFill}
      device={device}
      isActive={isActive}
      outputs={[objectOutput]}
      torchMode={torchOn ? 'on' : 'off'}
    />
  );
}

export default function QrScannerScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isFocused = useIsFocused();
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('back');

  const [torchOn, setTorchOn] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [manualQrId, setManualQrId] = useState('');
  const [showManual, setShowManual] = useState(false);
  const scanLockRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      scanLockRef.current = false;
      setLookingUp(false);
      return () => {
        setTorchOn(false);
      };
    }, []),
  );

  const processQrValue = useCallback(
    async (rawValue: string) => {
      const value = rawValue.trim();
      if (!value || scanLockRef.current) {
        return;
      }

      scanLockRef.current = true;
      setLookingUp(true);

      try {
        const vehicle = await getVehicleByQrCodeId(value);

        if (!vehicle) {
          showAppDialog({
            title: 'Unregistered QR Code',
            message: `No registered vehicle found for QR ID:\n"${value}"\n\nPlease verify the QR pass or register this vehicle first.`,
            variant: 'error',
            icon: 'qr',
            dismissible: false,
            buttons: [
              {
                text: 'Scan Again',
                onPress: () => {
                  scanLockRef.current = false;
                },
              },
            ],
          });
          return;
        }

        // Log scan in database (non-blocking if audit fails)
        await logQrScan(vehicle);
        setManualQrId('');
        setShowManual(false);

        // Open Vehicle Details immediately (never auto-call)
        navigation.navigate('VehicleDetails', {
          vehicleId: vehicle.id,
          initialVehicle: vehicle,
          fromScan: true,
        });
      } catch (err) {
        showAppDialog({
          title: 'Lookup Error',
          message:
            err instanceof Error
              ? err.message
              : 'Unable to fetch vehicle details.',
          variant: 'error',
          dismissible: false,
          buttons: [
            {
              text: 'Try Again',
              onPress: () => {
                scanLockRef.current = false;
              },
            },
          ],
        });
      } finally {
        setLookingUp(false);
      }
    },
    [navigation],
  );

  const handleRequestPermission = async () => {
    const granted = await requestPermission();
    if (!granted) {
      showAppDialog({
        title: 'Camera Permission Required',
        message:
          'Please enable camera access in your device settings to scan QR codes.',
        variant: 'warning',
        icon: 'scan',
        buttons: [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ],
      });
    }
  };

  const cameraActive = isFocused && !showManual;
  const canUseTorch = Boolean(device?.hasTorch);

  return (
    <View style={styles.root}>
      {hasPermission && device ? (
        Platform.OS === 'ios' ? (
          <IosQrCamera
            device={device}
            isActive={cameraActive}
            torchOn={canUseTorch && torchOn}
            onScan={val => {
              if (!scanLockRef.current && !lookingUp) {
                processQrValue(val);
              }
            }}
          />
        ) : (
          <Camera
            style={StyleSheet.absoluteFill}
            device={device}
            isActive={cameraActive}
            {...(canUseTorch ? { torchMode: torchOn ? 'on' : 'off' } : {})}
          />
        )
      ) : (
        <View style={styles.permissionFallback}>
          <View style={styles.permissionCard}>
            <AppIcon name="scan" size={40} color={colors.primary} />
            <Text style={styles.permissionTitle}>
              {!hasPermission ? 'Camera Access Needed' : 'No Camera Detected'}
            </Text>
            <Text style={styles.permissionSub}>
              {!hasPermission
                ? 'Allow camera access to scan registered vehicle QR codes instantly.'
                : 'No back camera is available on this device/emulator. You can still look up vehicles using Manual QR ID below.'}
            </Text>
            {!hasPermission && (
              <TouchableOpacity
                style={styles.permissionBtn}
                onPress={handleRequestPermission}
              >
                <Text style={styles.permissionBtnText}>Grant Camera Access</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Overlay UI */}
      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        <View style={styles.topBar}>
          <View>
            <Text style={styles.headerTitle}>QR Code Scanner</Text>
            <Text style={styles.headerSub}>
              Point camera at a vehicle's parking QR pass
            </Text>
          </View>
          {hasPermission && device && canUseTorch && (
            <TouchableOpacity
              style={[styles.torchBtn, torchOn && styles.torchBtnActive]}
              onPress={() => setTorchOn(prev => !prev)}
            >
              <AppIcon
                name="flash"
                size={20}
                color={torchOn ? '#0F172A' : '#FFFFFF'}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Viewfinder Frame */}
        {hasPermission && device && !showManual && (
          <View style={styles.viewfinderWrap} pointerEvents="none">
            <View style={styles.viewfinder}>
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />
              {lookingUp && (
                <View style={styles.scanBusy}>
                  <ActivityIndicator size="large" color="#FFFFFF" />
                  <Text style={styles.scanBusyText}>
                    Identifying vehicle...
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Bottom Manual Lookup Panel */}
        <View style={styles.bottomPanel}>
          {showManual ? (
            <View style={styles.manualCard}>
              <Text style={styles.manualTitle}>Enter QR Code ID</Text>
              <View style={styles.manualRow}>
                <TextInput
                  style={styles.manualInput}
                  placeholder="e.g. SPK-M1A2B3-XYZ123"
                  placeholderTextColor={colors.textMuted}
                  value={manualQrId}
                  onChangeText={setManualQrId}
                  autoCapitalize="characters"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={styles.lookupBtn}
                  onPress={() => processQrValue(manualQrId)}
                  disabled={lookingUp || !manualQrId.trim()}
                >
                  {lookingUp ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.lookupBtnText}>Lookup</Text>
                  )}
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={styles.cancelManualBtn}
                onPress={() => setShowManual(false)}
              >
                <Text style={styles.cancelManualText}>Back to Camera</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.manualToggleBtn}
              onPress={() => setShowManual(true)}
            >
              <AppIcon name="qr" size={18} color="#FFFFFF" />
              <Text style={styles.manualToggleText}>
                Enter QR Code ID Manually
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const CORNER_SIZE = 32;
const CORNER_THICKNESS = 4;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    padding: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    padding: spacing.md,
    borderRadius: radius.lg,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  headerSub: {
    color: '#CBD5E1',
    fontSize: 12,
    marginTop: 2,
  },
  torchBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  torchBtnActive: {
    backgroundColor: '#FACC15',
  },
  viewfinderWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewfinder: {
    width: 250,
    height: 250,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderColor: '#38BDF8',
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderTopLeftRadius: 12,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderTopRightRadius: 12,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderBottomLeftRadius: 12,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderBottomRightRadius: 12,
  },
  scanBusy: {
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderRadius: radius.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  scanBusyText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  permissionFallback: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  permissionCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    width: '100%',
  },
  permissionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    marginTop: spacing.md,
  },
  permissionSub: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
    lineHeight: 19,
  },
  permissionBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: 12,
    borderRadius: radius.md,
  },
  permissionBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  bottomPanel: {
    marginBottom: 88,
  },
  manualToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    paddingVertical: 14,
    borderRadius: radius.lg,
  },
  manualToggleText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  manualCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
  },
  manualTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  manualRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  manualInput: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
  },
  lookupBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lookupBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  cancelManualBtn: {
    marginTop: spacing.md,
    alignItems: 'center',
  },
  cancelManualText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
});
