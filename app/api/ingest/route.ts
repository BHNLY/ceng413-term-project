import { createHash, timingSafeEqual } from 'node:crypto';
import { dbError, getSql } from '@/lib/db';
import { FIELDS, type Reading } from '@/lib/reading';
import { validateBody } from '@/lib/validate';

export const dynamic = 'force-dynamic';

// Özetler hep aynı uzunlukta olduğu için karşılaştırma süresi anahtar hakkında bilgi vermez.
function isAuthorized(request: Request) {
  const key = process.env.DEVICE_KEY;
  if (!key) return false;
  const hash = (text: string) => createHash('sha256').update(text).digest();
  const header = request.headers.get('authorization') ?? '';
  return timingSafeEqual(hash(header), hash(`Bearer ${key}`));
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json({ error: 'Yetkisiz' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Geçersiz JSON' }, { status: 400 });
  }

  const problem = validateBody(body);
  if (problem) return Response.json({ error: problem.error }, { status: problem.status });

  const { device_id, readings } = body as { device_id: string; readings: Reading[] };

  // Her ölçüm için ($1, $2, ...) grubu üretip hepsini tek INSERT ile yazıyoruz.
  const columns = ['device_id', 'measured_at', ...FIELDS];
  const params: unknown[] = [];
  const rows = readings.map((reading) => {
    const values = [device_id, reading.measured_at, ...FIELDS.map((field) => reading[field])];
    return `(${values.map((value) => `$${params.push(value)}`).join(', ')})`;
  });

  try {
    const inserted = await getSql().query(
      `INSERT INTO readings (${columns.join(', ')}) VALUES ${rows.join(', ')}
       ON CONFLICT (device_id, measured_at) DO NOTHING RETURNING id`,
      params,
    );
    return Response.json({
      inserted: inserted.length,
      duplicates: readings.length - inserted.length,
    });
  } catch (error) {
    return dbError(error);
  }
}
