# Cihaz API'si

ESP32'nin ölçümleri göndermek için kullanacağı sözleşme.

## POST /api/ingest

Tam adres: `https://ceng413-term-project.vercel.app/api/ingest` (yalnızca HTTPS)

| Başlık | Değer |
|---|---|
| `Content-Type` | `application/json` |
| `Authorization` | `Bearer <DEVICE_KEY>` |

Anahtarı proje sahibinden özel olarak al; koda gömülü halde herkese açık bir repoya koyma.

### Örnek istek

```http
POST /api/ingest HTTP/1.1
Content-Type: application/json
Authorization: Bearer <DEVICE_KEY>

{
  "device_id": "esp32-lab-1",
  "readings": [
    {
      "measured_at": "2026-12-27T21:30:00Z",
      "temperature_c": 22.4,
      "humidity_pct": 41.2,
      "pm1_0": 3.1,
      "pm2_5": 4.8,
      "pm4_0": 5.6,
      "pm10": 6.0
    }
  ]
}
```

### Alanlar

| Alan | Birim | Kabul edilen değer |
|---|---|---|
| `device_id` | – | 1–64 karakter: harf, rakam, `_`, `.`, `-` |
| `readings` | – | 1–50 ölçüm |
| `measured_at` | UTC | ISO 8601, sonunda `Z` |
| `temperature_c` | °C | −40…85 veya `null` |
| `humidity_pct` | % | 0…100 veya `null` |
| `pm1_0`, `pm2_5`, `pm4_0`, `pm10` | µg/m³ | 0…1000 veya `null` |

- Bütün alanlar gönderilmelidir. Okunamayan sensör için alanı silme, `null` gönder.
- Sayılar tırnaksız yazılır: `22.4` doğru, `"22.4"` hatalı. JSON'da `NaN` yoktur; onun yerine `null` gönder.

### Zaman

- Biçim: `2026-12-27T21:30:00Z`. İsteğe bağlı milisaniye olabilir: `2026-12-27T21:30:00.000Z`.
- Saat Türkiye saati değil, **UTC** olmalıdır. Cihaz saatini NTP ile ayarla.
- Sunucu saatine göre en fazla 5 dakika ileride, en fazla 7 gün geride olabilir.
- `measured_at` ölçümün yapıldığı andır, gönderildiği an değil. Tekrar denerken değiştirme.

### Yanıtlar

| Kod | Anlamı | Tekrar dene? |
|---|---|---|
| 200 | `{ "inserted": n, "duplicates": m }` | Hayır, kaydedildi |
| 400 | Hatalı istek; `error` alanı nedenini söyler | Hayır, aynı istek yine reddedilir |
| 401 | Anahtar yanlış veya eksik | Hayır, anahtarı düzelt |
| 413 | 50'den fazla ölçüm | Aynı haliyle hayır, daha küçük paketlere böl |
| 5xx | Sunucu veya veritabanı hatası | Evet |
| Zaman aşımı, bağlantı hatası | Yanıt alınamadı | Evet |

- Hata gövdesi: `{ "error": "readings[0].humidity_pct: 0 ile 100 arasında sayı veya null olmalı" }`
- Bir ölçüm hatalıysa paketin tamamı reddedilir, hiçbiri kaydedilmez.
- Aynı `device_id` ve `measured_at` ikinci kez yazılmaz, `duplicates` olarak sayılır. Bu yüzden zaman aşımından sonra aynı paketi yeniden göndermek güvenlidir.
- Bağlantı yokken ölçümleri biriktir, bağlantı gelince en fazla 50'lik paketlerle gönder.
- Tekrar denemeler arasında bekle; örneğin 5, 10, 20 saniye, en fazla 60 saniye.

## Okuma uçları

Anahtar gerektirmez.

| Uç | Yanıt |
|---|---|
| `GET /api/latest` | Son ölçüm, hiç yoksa `null` |
| `GET /api/readings?range=1h` | Aralıktaki ölçümler, eskiden yeniye. `range`: `1h`, `6h`, `24h`, `all` |
| `GET /api/export` | Bütün ölçümler, `readings.csv` |
