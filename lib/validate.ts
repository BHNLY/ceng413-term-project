import { FIELDS, LIMITS } from './reading';

export const MAX_READINGS = 50;
const MAX_FUTURE_MS = 5 * 60 * 1000;
const MAX_PAST_MS = 7 * 24 * 60 * 60 * 1000;
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function checkTime(value: unknown, now: number): string | null {
  if (typeof value !== 'string' || !ISO_UTC.test(value)) return 'ISO UTC zaman olmalı';
  const time = Date.parse(value);
  // 30 Şubat gibi tarihleri JavaScript kaydırır; geri çevirip aynı mı diye bakıyoruz.
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 19) !== value.slice(0, 19)) {
    return 'geçersiz tarih';
  }
  if (time > now + MAX_FUTURE_MS) return '5 dakikadan fazla ileride';
  if (time < now - MAX_PAST_MS) return '7 günden eski';
  return null;
}

// Gövdeyi denetler. Hata varsa durum kodu ve mesaj, yoksa null döner.
export function validateBody(body: unknown, now = Date.now()): { status: number; error: string } | null {
  const bad = (error: string) => ({ status: 400, error });

  if (!isObject(body)) return bad('Gövde bir JSON nesnesi olmalı');
  if (typeof body.device_id !== 'string' || !/^[\w.-]{1,64}$/.test(body.device_id)) {
    return bad('device_id 1-64 karakter olmalı (harf, rakam, _ . -)');
  }
  if (!Array.isArray(body.readings) || body.readings.length === 0) {
    return bad('readings en az 1 ölçüm içermeli');
  }
  if (body.readings.length > MAX_READINGS) {
    return { status: 413, error: `En fazla ${MAX_READINGS} ölçüm gönderilebilir` };
  }

  for (const [i, reading] of body.readings.entries()) {
    if (!isObject(reading)) return bad(`readings[${i}] bir nesne olmalı`);

    const timeError = checkTime(reading.measured_at, now);
    if (timeError) return bad(`readings[${i}].measured_at: ${timeError}`);

    for (const field of FIELDS) {
      const value = reading[field];
      const [min, max] = LIMITS[field];
      if (value === null) continue;
      if (typeof value !== 'number' || value < min || value > max) {
        return bad(`readings[${i}].${field}: ${min} ile ${max} arasında sayı veya null olmalı`);
      }
    }
  }
  return null;
}
