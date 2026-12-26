import { dbError, getSql } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const rows = await getSql()`
      SELECT device_id, measured_at, temperature_c, humidity_pct, pm1_0, pm2_5, pm4_0, pm10
      FROM readings ORDER BY measured_at DESC LIMIT 1`;
    return Response.json(rows[0] ?? null);
  } catch (error) {
    return dbError(error);
  }
}
