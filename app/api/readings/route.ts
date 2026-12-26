import { dbError, getSql } from '@/lib/db';

export const dynamic = 'force-dynamic';

// "all" için sınır yok; diğerleri saat cinsinden.
const RANGES = new Map<string, number | null>([['1h', 1], ['6h', 6], ['24h', 24], ['all', null]]);

export async function GET(request: Request) {
  const hours = RANGES.get(new URL(request.url).searchParams.get('range') ?? '');
  if (hours === undefined) {
    return Response.json({ error: 'range 1h, 6h, 24h veya all olmalı' }, { status: 400 });
  }
  const since = new Date(hours === null ? 0 : Date.now() - hours * 60 * 60 * 1000).toISOString();

  try {
    const rows = await getSql()`
      SELECT device_id, measured_at, temperature_c, humidity_pct, pm1_0, pm2_5, pm4_0, pm10
      FROM readings WHERE measured_at >= ${since} ORDER BY measured_at`;
    return Response.json(rows);
  } catch (error) {
    return dbError(error);
  }
}
