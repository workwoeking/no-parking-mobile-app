export type VehicleType =
  | 'Two Wheeler'
  | 'Three Wheeler'
  | 'Four Wheeler'
  | 'SUV'
  | 'Truck'
  | 'Bus'
  | 'Other';

export interface AdditionalOwner {
  name: string;
  mobile_number: string;
}

export interface Vehicle {
  id: string;
  user_id: string;
  vehicle_number: string;
  owner_name: string;
  mobile_number: string;
  vehicle_type: VehicleType;
  vehicle_brand: string;
  vehicle_model: string;
  vehicle_color: string;
  total_owners: number;
  additional_owners: AdditionalOwner[];
  qr_code_id: string;
  created_at: string;
  updated_at: string;
}

export interface VehicleFormInput {
  vehicle_number: string;
  owner_name: string;
  mobile_number: string;
  vehicle_type: VehicleType;
  vehicle_brand: string;
  vehicle_model: string;
  vehicle_color: string;
  total_owners: number;
  additional_owners: AdditionalOwner[];
}

export interface DashboardStats {
  totalVehicles: number;
  totalCars: number;
  totalTwoWheelers: number;
  totalThreeWheelers: number;
  totalOtherVehicles: number;
  qrScansToday: number;
  recentVehicles: Vehicle[];
}
