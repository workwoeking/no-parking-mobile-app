import { supabase, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../config/supabase';

export type LicenseStatus =
  | 'active'
  | 'expired'
  | 'inactive'
  | 'not_started'
  | 'missing'
  | 'error';

export interface LicenseCheckResult {
  valid: boolean;
  status: LicenseStatus;
  license_key?: string;
  start_date?: string;
  end_date?: string;
  server_date?: string;
  days_remaining?: number;
  message: string;
}

/**
 * Verifies live internet connectivity by pinging the Supabase backend with a short timeout.
 * Returns true if reachable, false if offline / unreachable.
 */
export async function checkInternetConnection(): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/`, {
      method: 'HEAD',
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
      },
      signal: controller.signal,
    });
    return response.status > 0;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Validates the user's app license against Supabase server date (IST) using DD-MM-YYYY format.
 */
export async function checkAppLicense(): Promise<LicenseCheckResult> {
  const { data, error } = await supabase.rpc('check_app_license');

  if (error) {
    return {
      valid: false,
      status: 'error',
      message: error.message || 'Unable to verify license with server.',
    };
  }

  if (!data || typeof data !== 'object') {
    return {
      valid: false,
      status: 'missing',
      message: 'No license record found. Please contact administrator.',
    };
  }

  return data as LicenseCheckResult;
}
