// Sensör alanları ve kabul edilen aralıkları: [en az, en çok].
export const LIMITS = {
  temperature_c: [-40, 85],
  humidity_pct: [0, 100],
  pm1_0: [0, 1000],
  pm2_5: [0, 1000],
  pm4_0: [0, 1000],
  pm10: [0, 1000],
} as const;

export type SensorField = keyof typeof LIMITS;
export const FIELDS = Object.keys(LIMITS) as SensorField[];

// measured_at, ISO 8601 biçiminde UTC zamandır.
export type Reading = { device_id: string; measured_at: string } & Record<SensorField, number | null>;
