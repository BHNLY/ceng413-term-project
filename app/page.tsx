'use client';

import { useEffect, useState } from 'react';
import LinePanel, { type Point, type Series } from './LinePanel';
import { formatClock, formatDay, formatNumber } from '@/lib/format';
import type { Reading } from '@/lib/reading';

const REFRESH_MS = 30_000;
const OFFLINE_MS = 2 * 60 * 1000;

const RANGES = [
  { value: '1h', label: '1 saat' },
  { value: '6h', label: '6 saat' },
  { value: '24h', label: '24 saat' },
  { value: 'all', label: 'Tümü' },
];

const TEMPERATURE: Series[] = [{ field: 'temperature_c', name: 'Sıcaklık', color: '#f47230' }];
const HUMIDITY: Series[] = [{ field: 'humidity_pct', name: 'Nem', color: '#257de0' }];
const PM: Series[] = [
  { field: 'pm1_0', name: 'PM1.0', color: '#257de0' },
  { field: 'pm2_5', name: 'PM2.5', color: '#f47230' },
  { field: 'pm4_0', name: 'PM4.0', color: '#00b894' },
  { field: 'pm10', name: 'PM10', color: '#f2a600' },
];

const LEVELS = {
  good: { className: 'good', note: '● İyi' },
  warning: { className: 'warning', note: '▲ Orta' },
  critical: { className: 'critical', note: '■ Yüksek' },
};

function pmLevel(value: number | null | undefined, goodMax: number, warningMax: number) {
  if (value == null) return undefined;
  if (value <= goodMax) return LEVELS.good;
  return value <= warningMax ? LEVELS.warning : LEVELS.critical;
}

async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
}

type CardProps = { label: string; value: string; unit?: string; note?: string; className?: string };

function Card({ label, value, unit, note, className = '' }: CardProps) {
  return (
    <div className={`card ${className}`}>
      <div className="label">{label}</div>
      <div className="value">
        {value} {unit && <span className="unit">{unit}</span>}
      </div>
      <div className="note">{note}</div>
    </div>
  );
}

export default function Page() {
  const [range, setRange] = useState('1h');
  const [latest, setLatest] = useState<Reading | null>(null);
  const [points, setPoints] = useState<Point[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [now, setNow] = useState(0);

  // Açılışta, aralık değişince ve 30 saniyede bir verileri yeniden al.
  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const [last, readings] = await Promise.all([
          getJson<Reading | null>('/api/latest', controller.signal),
          getJson<Reading[]>(`/api/readings?range=${range}`, controller.signal),
        ]);
        setLatest(last);
        setPoints(readings.map((reading) => ({ ...reading, time: Date.parse(reading.measured_at) })));
        setStatus('ready');
      } catch {
        if (!controller.signal.aborted) setStatus('error');
      }
      setNow(Date.now());
    }

    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      clearInterval(timer);
      controller.abort(); // Eski aralığın geç gelen yanıtı ekrana yazılmasın.
    };
  }, [range]);

  const lastTime = latest ? Date.parse(latest.measured_at) : null;
  const isOffline = lastTime !== null && now - lastTime > OFFLINE_MS;
  const pm25 = pmLevel(latest?.pm2_5, 15, 35);
  const pm10 = pmLevel(latest?.pm10, 45, 100);

  return (
    <main>
      <header>
        <h1>Sensör İzleme</h1>
        <a className="button" href="/api/export" download="readings.csv">
          CSV indir
        </a>
      </header>

      {isOffline && (
        <div className="alert" role="alert">
          ⚠ Cihaz çevrimdışı. Son ölçüm: {formatDay(lastTime)} {formatClock(lastTime)}
        </div>
      )}
      {status === 'error' && (
        <div className="notice" role="status">
          Veriler alınamadı. 30 saniye içinde yeniden denenecek.
        </div>
      )}

      <section className="cards">
        <Card label="Sıcaklık" value={formatNumber(latest?.temperature_c)} unit="°C" />
        <Card label="Nem" value={formatNumber(latest?.humidity_pct)} unit="%" />
        <Card label="PM2.5" value={formatNumber(latest?.pm2_5)} unit="µg/m³" {...pm25} />
        <Card label="PM10" value={formatNumber(latest?.pm10)} unit="µg/m³" {...pm10} />
        <Card
          label="Son ölçüm"
          value={lastTime ? formatClock(lastTime) : '–'}
          note={lastTime ? formatDay(lastTime) : undefined}
        />
      </section>

      <div className="toolbar">
        <div className="ranges" role="group" aria-label="Zaman aralığı">
          {RANGES.map(({ value, label }) => (
            <button key={value} aria-pressed={range === value} onClick={() => setRange(value)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {points.length === 0 ? (
        <div className="chart empty">
          {status === 'loading' ? 'Yükleniyor…' : 'Bu aralıkta ölçüm yok.'}
        </div>
      ) : (
        <>
          <section className="chart">
            <h2>Sıcaklık ve nem</h2>
            <h3>Sıcaklık (°C)</h3>
            <LinePanel points={points} series={TEMPERATURE} unit="°C" height={200} />
            <h3>Nem (%)</h3>
            <LinePanel points={points} series={HUMIDITY} unit="%" height={200} />
          </section>

          <section className="chart">
            <h2>Partikül madde (µg/m³)</h2>
            <div className="legend">
              {PM.map(({ field, name, color }) => (
                <span key={field}>
                  <i style={{ background: color }} />
                  {name}: <strong>{formatNumber(latest?.[field])}</strong>
                </span>
              ))}
            </div>
            <LinePanel points={points} series={PM} unit="µg/m³" height={360} fromZero />
          </section>
        </>
      )}
    </main>
  );
}
