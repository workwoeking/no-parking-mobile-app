import { supabase } from '../config/supabase';
import {
  AdditionalOwner,
  DashboardStats,
  Vehicle,
  VehicleFormInput,
} from '../types/vehicle';
import { generateUniqueQrId } from '../utils/qrUtils';

function normalizeVehicle(row: any): Vehicle {
  return {
    ...row,
    additional_owners: Array.isArray(row.additional_owners)
      ? (row.additional_owners as AdditionalOwner[])
      : [],
  };
}

async function requireAuthenticatedUserId(): Promise<string> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error('You must be signed in to perform this action.');
  }
  return user.id;
}

export async function getVehicles(searchQuery?: string): Promise<Vehicle[]> {
  let query = supabase
    .from('vehicles')
    .select('*')
    .order('created_at', { ascending: false });

  const trimmed = searchQuery?.trim();
  if (trimmed) {
    const escaped = trimmed.replace(/[%_]/g, '');
    query = query.or(
      `vehicle_number.ilike.%${escaped}%,owner_name.ilike.%${escaped}%,mobile_number.ilike.%${escaped}%`,
    );
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []).map(normalizeVehicle);
}

export async function getVehicleById(id: string): Promise<Vehicle> {
  const { data, error } = await supabase
    .from('vehicles')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Vehicle not found.');
  }
  return normalizeVehicle(data);
}

export async function getVehicleByQrCodeId(qrCodeId: string): Promise<Vehicle | null> {
  const cleaned = qrCodeId.trim();
  if (!cleaned) {
    return null;
  }

  const { data, error } = await supabase
    .from('vehicles')
    .select('*')
    .eq('qr_code_id', cleaned)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  return data ? normalizeVehicle(data) : null;
}

export async function createVehicle(input: VehicleFormInput): Promise<Vehicle> {
  const userId = await requireAuthenticatedUserId();
  const qrCodeId = generateUniqueQrId();

  const payload = {
    user_id: userId,
    vehicle_number: input.vehicle_number.trim().toUpperCase(),
    owner_name: input.owner_name.trim(),
    mobile_number: input.mobile_number.trim(),
    vehicle_type: input.vehicle_type,
    vehicle_brand: input.vehicle_brand.trim(),
    vehicle_model: input.vehicle_model.trim(),
    vehicle_color: input.vehicle_color.trim(),
    total_owners: input.total_owners,
    additional_owners: input.additional_owners
      .filter(o => o.name.trim() || o.mobile_number.trim())
      .map(o => ({
        name: o.name.trim(),
        mobile_number: o.mobile_number.trim(),
      })),
    qr_code_id: qrCodeId,
  };

  const { data, error } = await supabase
    .from('vehicles')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(
        `Vehicle number "${payload.vehicle_number}" is already registered.`,
      );
    }
    throw new Error(error.message);
  }

  return normalizeVehicle(data);
}

export async function updateVehicle(
  id: string,
  input: VehicleFormInput,
): Promise<Vehicle> {
  const payload = {
    vehicle_number: input.vehicle_number.trim().toUpperCase(),
    owner_name: input.owner_name.trim(),
    mobile_number: input.mobile_number.trim(),
    vehicle_type: input.vehicle_type,
    vehicle_brand: input.vehicle_brand.trim(),
    vehicle_model: input.vehicle_model.trim(),
    vehicle_color: input.vehicle_color.trim(),
    total_owners: input.total_owners,
    additional_owners: input.additional_owners
      .filter(o => o.name.trim() || o.mobile_number.trim())
      .map(o => ({
        name: o.name.trim(),
        mobile_number: o.mobile_number.trim(),
      })),
  };

  const { data, error } = await supabase
    .from('vehicles')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(
        `Vehicle number "${payload.vehicle_number}" is already registered.`,
      );
    }
    throw new Error(error.message);
  }

  return normalizeVehicle(data);
}

export async function regenerateVehicleQrCode(id: string): Promise<Vehicle> {
  const newQrCodeId = generateUniqueQrId();

  const { data, error } = await supabase
    .from('vehicles')
    .update({ qr_code_id: newQrCodeId })
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to regenerate QR code.');
  }

  return normalizeVehicle(data);
}

export async function deleteVehicle(id: string): Promise<void> {
  const { error } = await supabase.from('vehicles').delete().eq('id', id);
  if (error) {
    throw new Error(error.message);
  }
}

export async function logQrScan(vehicle: Pick<Vehicle, 'id' | 'qr_code_id'>): Promise<void> {
  const userId = await requireAuthenticatedUserId();
  const { error } = await supabase.from('qr_scan_logs').insert({
    vehicle_id: vehicle.id,
    qr_code_id: vehicle.qr_code_id,
    scanned_by: userId,
  });

  if (error) {
    // Do not block opening vehicle details if audit logging fails
    console.warn('Failed to log QR scan:', error.message);
  }
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [vehiclesResult, scansResult] = await Promise.all([
    supabase
      .from('vehicles')
      .select('*')
      .order('created_at', { ascending: false }),
    supabase
      .from('qr_scan_logs')
      .select('id', { count: 'exact', head: true })
      .gte('scanned_at', startOfToday.toISOString()),
  ]);

  if (vehiclesResult.error) {
    throw new Error(vehiclesResult.error.message);
  }

  const vehicles = (vehiclesResult.data ?? []).map(normalizeVehicle);

  let totalCars = 0;
  let totalTwoWheelers = 0;
  let totalThreeWheelers = 0;
  let totalOtherVehicles = 0;

  for (const v of vehicles) {
    if (v.vehicle_type === 'Four Wheeler' || v.vehicle_type === 'SUV') {
      totalCars += 1;
    } else if (v.vehicle_type === 'Two Wheeler') {
      totalTwoWheelers += 1;
    } else if (v.vehicle_type === 'Three Wheeler') {
      totalThreeWheelers += 1;
    } else {
      totalOtherVehicles += 1;
    }
  }

  return {
    totalVehicles: vehicles.length,
    totalCars,
    totalTwoWheelers,
    totalThreeWheelers,
    totalOtherVehicles,
    qrScansToday: scansResult.count ?? 0,
    recentVehicles: vehicles.slice(0, 5),
  };
}
