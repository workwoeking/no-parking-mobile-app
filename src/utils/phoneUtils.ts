import { Linking, Platform } from 'react-native';
import { showAppDialog } from '../components/AppDialog';

/**
 * Opens the device phone dialer with the given mobile number using React Native Linking API.
 * Must only be invoked explicitly from a button press — never automatically after QR scan.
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
      title: 'Dialer Unavailable',
      message: `This device does not support phone calls. You can dial ${cleaned} manually.`,
      variant: 'info',
      icon: 'phone',
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to open phone dialer.';
    showAppDialog({
      title: 'Call Failed',
      message,
      variant: 'error',
      icon: 'phone',
    });
  }
}
