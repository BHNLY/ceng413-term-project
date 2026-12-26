CREATE TABLE IF NOT EXISTS readings (
  id            bigserial PRIMARY KEY,
  device_id     text        NOT NULL,
  measured_at   timestamptz NOT NULL,
  temperature_c real, humidity_pct real,
  pm1_0 real, pm2_5 real, pm4_0 real, pm10 real,
  UNIQUE (device_id, measured_at)
);
CREATE INDEX IF NOT EXISTS readings_device_time ON readings (device_id, measured_at DESC);
