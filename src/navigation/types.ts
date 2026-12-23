import { Vehicle } from '../types/vehicle';

export type MainTabParamList = {
  Dashboard: undefined;
  Vehicles: undefined;
  Scanner: undefined;
  Register: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  VehicleForm: { vehicle?: Vehicle } | undefined;
  VehicleQr: { vehicle: Vehicle; justRegistered?: boolean };
  VehicleDetails: { vehicleId: string; initialVehicle?: Vehicle; fromScan?: boolean };
};
