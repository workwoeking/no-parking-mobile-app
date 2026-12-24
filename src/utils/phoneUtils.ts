import {
  Linking,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import { showAppDialog } from '../components/AppDialog';

interface DirectCallNativeModule {
  callNumber: (phoneNumber: string) => Promise<boolean>;
}

const DirectCallModule = NativeModules.DirectCallModule as
  | DirectCallNativeModule
  | undefined;

/**
 * Places a direct phone call from inside the Smart Parking app on Android
 * (using ACTION_CALL after requesting CALL_PHONE runtime permission),
 * with graceful fallback to the dialer on iOS or if permission is denied.
 */
export async function callPhoneNumber(
  rawNumber: string,
  ownerLabel?: string,
): Promise<void> {
  const cleaned = rawNumber.replace(/[^\d+]/g, '').trim();

  if (!cleaned || cleaned.length < 5) {
    showAppDialog({
      title: 'Invalid Mobile Number',
      message: `The mobile number${ownerLabel ? ` for ${ownerLabel}` : ''} is invalid or incomplete.`,
      variant: 'warning',
      icon: 'phone',
    });
    return;
  }

  // Android: request CALL_PHONE permission and place direct call from the app
  if (Platform.OS === 'android' && DirectCallModule) {
    try {
      let granted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.CALL_PHONE,
      );

      if (!granted) {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CALL_PHONE,
          {
            title: 'Phone Call Permission',
            message:
              'Smart Parking needs permission to call the vehicle owner directly from the app.',
            buttonPositive: 'Allow',
            buttonNegative: 'Cancel',
          },
        );
        granted = result === PermissionsAndroid.RESULTS.GRANTED;

        if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
          showAppDialog({
            title: 'Call Permission Required',
            message:
              'Please enable Phone permission in app settings to place direct calls from Smart Parking.',
            variant: 'warning',
            icon: 'phone',
            buttons: [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open Settings', onPress: () => Linking.openSettings() },
            ],
          });
          return;
        }
      }

      if (granted) {
        await DirectCallModule.callNumber(cleaned);
        return;
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to place direct call.';
      showAppDialog({
        title: 'Direct Call Failed',
        message,
        variant: 'error',
        icon: 'phone',
      });
      return;
    }
  }

  // iOS or fallback when direct call module is unavailable
  const url = Platform.OS === 'ios' ? `telprompt:${cleaned}` : `tel:${cleaned}`;
  const fallbackUrl = `tel:${cleaned}`;

  try {
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
      return;
    }

    const canOpenFallback = await Linking.canOpenURL(fallbackUrl);
    if (canOpenFallback) {
      await Linking.openURL(fallbackUrl);
      return;
    }

    showAppDialog({
      title: 'Calling Unavailable',
      message: `This device does not support phone calls. You can dial ${cleaned} manually.`,
      variant: 'info',
      icon: 'phone',
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to initiate phone call.';
    showAppDialog({
      title: 'Call Failed',
      message,
      variant: 'error',
      icon: 'phone',
    });
  }
}

/**
 * Opens WhatsApp with a pre-filled parking alert message for the vehicle owner.
 */
export async function openWhatsAppAlert(
  rawNumber: string,
  ownerName: string,
  vehicleNumber: string,
): Promise<void> {
  const digitsOnly = rawNumber.replace(/[^\d]/g, '');
  if (!digitsOnly || digitsOnly.length < 7) {
    showAppDialog({
      title: 'Invalid Mobile Number',
      message: `Cannot open WhatsApp for ${ownerName} — mobile number is incomplete.`,
      variant: 'warning',
      icon: 'phone',
    });
    return;
  }

  const normalized = digitsOnly.length === 10 ? `91${digitsOnly}` : digitsOnly;
  const text = encodeURIComponent(
    `Hello ${ownerName}, this is a parking alert regarding your vehicle (${vehicleNumber}). Please contact the parking staff or attend to your vehicle.`,
  );
  const url = `https://wa.me/${normalized}?text=${text}`;

  try {
    await Linking.openURL(url);
  } catch (error) {
    showAppDialog({
      title: 'WhatsApp Unavailable',
      message:
        error instanceof Error
          ? error.message
          : 'Unable to open WhatsApp on this device.',
      variant: 'error',
      icon: 'share',
    });
  }
}
