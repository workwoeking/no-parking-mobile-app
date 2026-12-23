import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  getModelsForBrand,
  VEHICLE_BRANDS,
  VEHICLE_COLORS,
  VEHICLE_TYPES,
} from '../constants/vehicleOptions';
import { createVehicle, updateVehicle } from '../services/vehicleService';
import { Vehicle, VehicleType } from '../types/vehicle';
import { colors, radius, spacing } from '../theme/theme';
import { PickerModal } from '../components/PickerModal';
import { AppIcon } from '../components/AppIcon';
import { showAppDialog } from '../components/AppDialog';
import { RootStackParamList } from '../navigation/types';

type FormRouteProp = RouteProp<RootStackParamList, 'VehicleForm'>;

export default function VehicleFormScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<FormRouteProp>();
  const editingVehicle: Vehicle | undefined = route.params?.vehicle;
  const isEditing = Boolean(editingVehicle);

  const [vehicleNumber, setVehicleNumber] = useState(
    editingVehicle?.vehicle_number ?? '',
  );
  const [ownerName, setOwnerName] = useState(editingVehicle?.owner_name ?? '');
  const [mobileNumber, setMobileNumber] = useState(
    editingVehicle?.mobile_number ?? '',
  );
  const [vehicleType, setVehicleType] = useState<VehicleType>(
    editingVehicle?.vehicle_type ?? 'Four Wheeler',
  );
  const [vehicleBrand, setVehicleBrand] = useState(
    editingVehicle?.vehicle_brand ?? 'Maruti Suzuki',
  );
  const [customBrand, setCustomBrand] = useState('');
  const [vehicleModel, setVehicleModel] = useState(
    editingVehicle?.vehicle_model ?? 'Swift',
  );
  const [customModel, setCustomModel] = useState('');
  const [vehicleColor, setVehicleColor] = useState(
    editingVehicle?.vehicle_color ?? 'White',
  );
  const [customColor, setCustomColor] = useState('');
  const [totalOwners, setTotalOwners] = useState<number>(
    editingVehicle?.total_owners ?? 1,
  );

  const [pickerField, setPickerField] = useState<
    'type' | 'brand' | 'model' | 'color' | null
  >(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const showValidationError = (msg: string) => {
    setErrorMessage(msg);
    showAppDialog({
      title: 'Check Form',
      message: msg,
      variant: 'warning',
    });
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, e => {
      setKeyboardHeight(e.endCoordinates?.height ?? 280);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const availableModels = getModelsForBrand(vehicleBrand);

  useEffect(() => {
    if (editingVehicle) {
      const brandKnown = VEHICLE_BRANDS.includes(editingVehicle.vehicle_brand);
      const effectiveBrand = brandKnown ? editingVehicle.vehicle_brand : 'Other';
      if (!brandKnown) {
        setVehicleBrand('Other');
        setCustomBrand(editingVehicle.vehicle_brand);
      }
      const brandModels = getModelsForBrand(effectiveBrand);
      if (!brandModels.includes(editingVehicle.vehicle_model)) {
        setVehicleModel('Other');
        setCustomModel(editingVehicle.vehicle_model);
      }
      if (!VEHICLE_COLORS.includes(editingVehicle.vehicle_color)) {
        setVehicleColor('Other');
        setCustomColor(editingVehicle.vehicle_color);
      }
    }
  }, [editingVehicle]);

  const handleSelectBrand = (brand: string) => {
    setVehicleBrand(brand);
    const nextModels = getModelsForBrand(brand);
    setVehicleModel(nextModels[0] ?? 'Other');
    setCustomModel('');
  };

  const getOrdinalOwner = (n: number) => {
    if (n === 1) return '1st Owner';
    if (n === 2) return '2nd Owner';
    if (n === 3) return '3rd Owner';
    return `${n}th Owner`;
  };

  const handleTotalOwnersChange = (delta: number) => {
    const next = Math.max(1, Math.min(10, totalOwners + delta));
    setTotalOwners(next);
  };

  const resetForm = () => {
    setVehicleNumber('');
    setOwnerName('');
    setMobileNumber('');
    setVehicleType('Four Wheeler');
    setVehicleBrand('Maruti Suzuki');
    setCustomBrand('');
    setVehicleModel('Swift');
    setCustomModel('');
    setVehicleColor('White');
    setCustomColor('');
    setTotalOwners(1);
    setErrorMessage(null);
  };

  const handleSubmit = async () => {
    setErrorMessage(null);

    const resolvedBrand =
      vehicleBrand === 'Other' ? customBrand.trim() : vehicleBrand;
    const resolvedModel =
      vehicleModel === 'Other' ? customModel.trim() : vehicleModel;
    const resolvedColor =
      vehicleColor === 'Other' ? customColor.trim() : vehicleColor;

    if (!vehicleNumber.trim()) {
      showValidationError('Vehicle Registration Number is required.');
      return;
    }
    if (!ownerName.trim()) {
      showValidationError('Current Owner Name is required.');
      return;
    }
    if (mobileNumber.replace(/[^\d]/g, '').length < 7) {
      showValidationError('Please enter a valid mobile number (at least 7 digits).');
      return;
    }
    if (!resolvedBrand) {
      showValidationError('Please specify the Vehicle Brand.');
      return;
    }
    if (!resolvedModel) {
      showValidationError('Please select or enter the Vehicle Model.');
      return;
    }
    if (!resolvedColor) {
      showValidationError('Please specify the Vehicle Color.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        vehicle_number: vehicleNumber,
        owner_name: ownerName,
        mobile_number: mobileNumber,
        vehicle_type: vehicleType,
        vehicle_brand: resolvedBrand,
        vehicle_model: resolvedModel,
        vehicle_color: resolvedColor,
        total_owners: totalOwners,
        additional_owners: [],
      };

      if (isEditing && editingVehicle) {
        await updateVehicle(editingVehicle.id, payload);
        showAppDialog({
          title: 'Vehicle Updated',
          message: 'Vehicle details have been updated successfully.',
          variant: 'success',
          buttons: [
            {
              text: 'Done',
              onPress: () => navigation.goBack(),
            },
          ],
        });
      } else {
        const created = await createVehicle(payload);
        resetForm();
        navigation.navigate('VehicleQr', {
          vehicle: created,
          justRegistered: true,
        });
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to save vehicle.';
      setErrorMessage(msg);
      showAppDialog({
        title: 'Registration Failed',
        message: msg,
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[
        styles.flex,
        Platform.OS === 'android' && keyboardHeight > 0
          ? { paddingBottom: keyboardHeight }
          : undefined,
      ]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <ScrollView
        ref={scrollRef}
        style={styles.container}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: keyboardHeight > 0 ? 48 : 120 },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={true}
      >
        {errorMessage && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        )}

        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <AppIcon name="car" size={18} color={colors.primary} />
            <Text style={styles.sectionTitle}>Vehicle Information</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Vehicle Registration Number *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. GJ-01-AB-1234"
              placeholderTextColor={colors.textMuted}
              value={vehicleNumber}
              onChangeText={val => setVehicleNumber(val.toUpperCase())}
              autoCapitalize="characters"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Vehicle Type *</Text>
            <TouchableOpacity
              style={styles.selectInput}
              onPress={() => setPickerField('type')}
            >
              <Text style={styles.selectText}>{vehicleType}</Text>
              <AppIcon
                name="chevron-down"
                size={18}
                color={colors.textSecondary}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Vehicle Brand *</Text>
            <TouchableOpacity
              style={styles.selectInput}
              onPress={() => setPickerField('brand')}
            >
              <Text style={styles.selectText}>{vehicleBrand}</Text>
              <AppIcon
                name="chevron-down"
                size={18}
                color={colors.textSecondary}
              />
            </TouchableOpacity>
            {vehicleBrand === 'Other' && (
              <TextInput
                style={[styles.input, styles.subInput]}
                placeholder="Enter custom vehicle brand"
                placeholderTextColor={colors.textMuted}
                value={customBrand}
                onChangeText={setCustomBrand}
              />
            )}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Vehicle Model *</Text>
            <TouchableOpacity
              style={styles.selectInput}
              onPress={() => setPickerField('model')}
            >
              <Text style={styles.selectText}>{vehicleModel}</Text>
              <AppIcon
                name="chevron-down"
                size={18}
                color={colors.textSecondary}
              />
            </TouchableOpacity>
            {vehicleModel === 'Other' && (
              <TextInput
                style={[styles.input, styles.subInput]}
                placeholder="Enter custom vehicle model"
                placeholderTextColor={colors.textMuted}
                value={customModel}
                onChangeText={setCustomModel}
              />
            )}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Vehicle Color *</Text>
            <TouchableOpacity
              style={styles.selectInput}
              onPress={() => setPickerField('color')}
            >
              <Text style={styles.selectText}>{vehicleColor}</Text>
              <AppIcon
                name="chevron-down"
                size={18}
                color={colors.textSecondary}
              />
            </TouchableOpacity>
            {vehicleColor === 'Other' && (
              <TextInput
                style={[styles.input, styles.subInput]}
                placeholder="Enter custom vehicle color"
                placeholderTextColor={colors.textMuted}
                value={customColor}
                onChangeText={setCustomColor}
              />
            )}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <AppIcon name="user" size={18} color={colors.primary} />
            <Text style={styles.sectionTitle}>Current Owner Details</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Current Owner Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Full name of current owner"
              placeholderTextColor={colors.textMuted}
              value={ownerName}
              onChangeText={setOwnerName}
              autoCapitalize="words"
              onFocus={() =>
                setTimeout(
                  () => scrollRef.current?.scrollToEnd({ animated: true }),
                  180,
                )
              }
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Mobile Number *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. +91 9876543210"
              placeholderTextColor={colors.textMuted}
              value={mobileNumber}
              onChangeText={setMobileNumber}
              keyboardType="phone-pad"
              onFocus={() =>
                setTimeout(
                  () => scrollRef.current?.scrollToEnd({ animated: true }),
                  180,
                )
              }
            />
          </View>

          <View style={styles.stepperRow}>
            <View style={styles.stepperLabelBox}>
              <Text style={styles.label}>Owner Number</Text>
              <Text style={styles.helperText}>
                {getOrdinalOwner(totalOwners)} (as per RC book)
              </Text>
            </View>
            <View style={styles.stepperControls}>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => handleTotalOwnersChange(-1)}
              >
                <AppIcon name="minus" size={18} color={colors.primary} />
              </TouchableOpacity>
              <Text style={styles.stepperValue}>{totalOwners}</Text>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => handleTotalOwnersChange(1)}
              >
                <AppIcon name="plus" size={18} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {errorMessage && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <View style={styles.submitRow}>
              <AppIcon
                name={isEditing ? 'check' : 'qr'}
                size={18}
                color="#FFFFFF"
              />
              <Text style={styles.submitBtnText}>
                {isEditing
                  ? 'Save Vehicle Changes'
                  : 'Register Vehicle & Generate QR'}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </ScrollView>

      <PickerModal
        visible={pickerField === 'type'}
        title="Select Vehicle Type"
        options={VEHICLE_TYPES}
        selectedValue={vehicleType}
        onSelect={val => setVehicleType(val as VehicleType)}
        onClose={() => setPickerField(null)}
      />
      <PickerModal
        visible={pickerField === 'brand'}
        title="Select Vehicle Brand"
        options={VEHICLE_BRANDS}
        selectedValue={vehicleBrand}
        onSelect={handleSelectBrand}
        onClose={() => setPickerField(null)}
      />
      <PickerModal
        visible={pickerField === 'model'}
        title={`Select ${vehicleBrand} Model`}
        options={availableModels}
        selectedValue={vehicleModel}
        onSelect={val => {
          setVehicleModel(val);
          if (val !== 'Other') {
            setCustomModel('');
          }
        }}
        onClose={() => setPickerField(null)}
      />
      <PickerModal
        visible={pickerField === 'color'}
        title="Select Vehicle Color"
        options={VEHICLE_COLORS}
        selectedValue={vehicleColor}
        onSelect={setVehicleColor}
        onClose={() => setPickerField(null)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl * 2,
  },
  errorBox: {
    backgroundColor: colors.dangerLight,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  submitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  field: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 6,
  },
  helperText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  input: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
  },
  subInput: {
    marginTop: spacing.sm,
  },
  selectInput: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: {
    fontSize: 15,
    color: colors.text,
    fontWeight: '500',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  stepperLabelBox: {
    flex: 1,
    marginRight: spacing.md,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  stepperBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnText: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.primary,
    lineHeight: 22,
  },
  stepperValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    minWidth: 24,
    textAlign: 'center',
  },
  additionalBlock: {
    paddingTop: spacing.md,
    marginTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  additionalHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  submitBtnDisabled: {
    opacity: 0.7,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
});
