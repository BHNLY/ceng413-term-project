import { neon } from '@neondatabase/serverless';

// Bağlantı istek anında kurulur; böylece derleme DATABASE_URL olmadan da çalışır.
export function getSql() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL tanımlı değil');
  return neon(process.env.DATABASE_URL);
}

// Veritabanı hatasının ayrıntısı loga yazılır, istemciye genel bir mesaj döner.
export function dbError(error: unknown) {
  console.error('Veritabanı hatası:', error instanceof Error ? error.message : 'bilinmiyor');
  return Response.json({ error: 'Veritabanı hatası' }, { status: 500 });
}
