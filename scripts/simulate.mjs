// ESP32'yi taklit eder (sadece test için).
// Canlı:  node scripts/simulate.mjs http://localhost:3000
// Geçmiş: node scripts/simulate.mjs http://localhost:3000 --backfill 6
import { parseArgs } from 'node:util';

process.loadEnvFile('.env.local');

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { backfill: { type: 'string' } },
});
const apiUrl = positionals[0] ?? process.env.API_URL;
const deviceKey = process.env.DEVICE_KEY;
if (!apiUrl || !deviceKey) {
  console.error('API_URL (argüman veya ortam değişkeni) ve .env.local içinde DEVICE_KEY gerekli.');
  process.exit(1);
}

const STEP_MS = 30_000;
const BATCH_SIZE = 50;

const round = (value) => Math.round(value * 10) / 10;
const noise = (size) => (Math.random() - 0.5) * size;

// Sıcaklık ve nem gün içinde yavaşça salınır; PM değerleri birlikte artıp azalır.
function makeReading(time) {
  const hour = time / 3_600_000;
  const day = Math.sin((hour / 24) * 2 * Math.PI);
  const pm = 8 + 5 * Math.sin(hour * 1.7) + noise(1);
  return {
    measured_at: new Date(time).toISOString(),
    temperature_c: round(22.5 + 2 * day + noise(0.3)),
    humidity_pct: round(45 - 6 * day + noise(1)),
    pm1_0: round(pm * 0.65),
    pm2_5: round(pm),
    pm4_0: round(pm * 1.15),
    pm10: round(pm * 1.25),
  };
}

async function send(readings) {
  try {
    const response = await fetch(new URL('/api/ingest', apiUrl), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${deviceKey}` },
      body: JSON.stringify({ device_id: 'esp32-sim', readings }),
      signal: AbortSignal.timeout(15_000),
    });
    console.log(response.status, await response.text());
  } catch (error) {
    console.log('Bağlantı hatası:', error.message);
  }
}

if (values.backfill !== undefined) {
  const hours = Number(values.backfill);
  if (!(hours > 0 && hours < 168)) {
    console.error('--backfill 0 ile 168 saat arasında olmalı.');
    process.exit(1);
  }
  // Zamanlar 30 saniyenin katlarına oturur; aynı aralık yeniden gönderilirse yinelenen sayılır.
  const end = Math.floor(Date.now() / STEP_MS) * STEP_MS;
  const count = Math.floor((hours * 3_600_000) / STEP_MS);
  const readings = Array.from({ length: count }, (_, i) => makeReading(end - (count - 1 - i) * STEP_MS));
  for (let i = 0; i < count; i += BATCH_SIZE) await send(readings.slice(i, i + BATCH_SIZE));
} else {
  const sendNow = () => send([makeReading(Date.now())]);
  await sendNow();
  setInterval(sendNow, STEP_MS);
}
