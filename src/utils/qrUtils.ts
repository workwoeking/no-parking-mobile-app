import { Platform, PermissionsAndroid } from 'react-native';
import RNFS from 'react-native-fs';
import RNPrint from 'react-native-print';
import Share from 'react-native-share';
import { Vehicle } from '../types/vehicle';

/**
 * Generates a unique, opaque QR Code ID containing NO personal information.
 * Format: SPK-<timestamp36>-<randomHex>
 */
export function generateUniqueQrId(): string {
  const timePart = Date.now().toString(36).toUpperCase();
  const randPart1 = Math.random().toString(36).substring(2, 8).toUpperCase();
  const randPart2 = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `SPK-${timePart}-${randPart1}${randPart2}`;
}

function sanitizeFileName(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export async function downloadQrCode(
  base64Png: string,
  vehicle: Pick<Vehicle, 'vehicle_number' | 'qr_code_id'>,
): Promise<string> {
  if (Platform.OS === 'android' && Platform.Version <= 28) {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
    );
    if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
      throw new Error('Storage permission is required to save the QR code.');
    }
  }

  const fileName = `ParkingQR_${sanitizeFileName(vehicle.vehicle_number)}_${sanitizeFileName(vehicle.qr_code_id)}.png`;
  const dir =
    Platform.OS === 'android'
      ? RNFS.DownloadDirectoryPath
      : RNFS.DocumentDirectoryPath;
  const filePath = `${dir}/${fileName}`;

  await RNFS.writeFile(filePath, base64Png, 'base64');
  return filePath;
}

export async function shareQrCode(
  base64Png: string,
  vehicle: Pick<Vehicle, 'vehicle_number' | 'qr_code_id'>,
): Promise<void> {
  const fileName = `ParkingQR_${sanitizeFileName(vehicle.vehicle_number)}.png`;
  const tempPath = `${RNFS.CachesDirectoryPath}/${fileName}`;
  await RNFS.writeFile(tempPath, base64Png, 'base64');

  try {
    await Share.open({
      title: `Parking QR - ${vehicle.vehicle_number}`,
      message: `Smart Parking QR Pass\nVehicle: ${vehicle.vehicle_number}\nQR ID: ${vehicle.qr_code_id}`,
      url: Platform.OS === 'android' ? `file://${tempPath}` : tempPath,
      type: 'image/png',
      filename: fileName,
      failOnCancel: false,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (!message.toLowerCase().includes('cancel')) {
      throw err;
    }
  }
}

export async function printQrCode(
  base64Png: string,
  vehicle: Pick<
    Vehicle,
    'vehicle_number' | 'vehicle_brand' | 'vehicle_model' | 'vehicle_type' | 'qr_code_id'
  >,
): Promise<void> {
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            background: #ffffff;
          }
          .card {
            border: 2px solid #1D4ED8;
            border-radius: 16px;
            padding: 32px;
            text-align: center;
            width: 340px;
          }
          .badge {
            display: inline-block;
            background: #DBEAFE;
            color: #1D4ED8;
            font-weight: 700;
            font-size: 12px;
            letter-spacing: 1px;
            padding: 6px 14px;
            border-radius: 999px;
            margin-bottom: 16px;
          }
          .plate {
            font-size: 28px;
            font-weight: 800;
            color: #0F172A;
            letter-spacing: 1.5px;
            margin: 0 0 6px 0;
          }
          .meta {
            font-size: 14px;
            color: #475569;
            margin: 0 0 24px 0;
          }
          .qr-box {
            padding: 16px;
            border: 1px solid #E2E8F0;
            border-radius: 12px;
            display: inline-block;
            margin-bottom: 16px;
          }
          .qr-box img {
            width: 220px;
            height: 220px;
            display: block;
          }
          .qr-id {
            font-family: monospace;
            font-size: 13px;
            color: #334155;
            background: #F1F5F9;
            padding: 6px 12px;
            border-radius: 8px;
            display: inline-block;
          }
          .footer {
            margin-top: 16px;
            font-size: 11px;
            color: #64748B;
          }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="badge">SMART PARKING PASS</div>
          <h1 class="plate">${vehicle.vehicle_number}</h1>
          <p class="meta">${vehicle.vehicle_brand} ${vehicle.vehicle_model} &bull; ${vehicle.vehicle_type}</p>
          <div class="qr-box">
            <img src="data:image/png;base64,${base64Png}" alt="Parking QR Code" />
          </div>
          <div class="qr-id">${vehicle.qr_code_id}</div>
          <p class="footer">Scan with Smart Parking Management Staff App</p>
        </div>
      </body>
    </html>
  `;

  await RNPrint.print({ html });
}
