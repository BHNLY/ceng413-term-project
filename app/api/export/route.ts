import { dbError, getSql } from '@/lib/db';
import { FIELDS } from '@/lib/reading';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const rows = await getSql()`
      SELECT device_id, measured_at, temperature_c, humidity_pct, pm1_0, pm2_5, pm4_0, pm10
      FROM readings ORDER BY measured_at`;

    // device_id yalnızca harf, rakam ve _ . - içerdiği için tırnaklamaya gerek yok.
    const lines = rows.map((row) =>
      [row.device_id, row.measured_at.toISOString(), ...FIELDS.map((field) => row[field] ?? '')].join(','),
    );
    const csv = [['device_id', 'measured_at', ...FIELDS].join(','), ...lines].join('\n') + '\n';

    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="readings.csv"',
      },
    });
  } catch (error) {
    return dbError(error);
  }
}
