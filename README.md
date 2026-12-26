# Sensör İzleme

Bir ESP32-S3'ün 30 saniyede bir gönderdiği sıcaklık, nem (SHT31) ve partikül madde (SPS30) ölçümlerini saklayan ve tek sayfada gösteren web uygulaması.

**Canlı adres:** https://ceng413-term-project.vercel.app

## Nasıl çalışır?

```
ESP32-S3 ── HTTPS POST /api/ingest ──> Next.js (Vercel, fra1) ──> Neon Postgres
                                             │
Tarayıcı <── /api/latest, /api/readings ─────┘
```

- Kartlar son ölçümü, grafikler seçilen aralığı (1 saat, 6 saat, 24 saat, tümü) gösterir.
- Sayfa 30 saniyede bir yenilenir. Son ölçüm 2 dakikadan eskiyse "Cihaz çevrimdışı" uyarısı çıkar.
- Saatler Europe/Istanbul saatiyle gösterilir; veritabanında UTC saklanır.
- "CSV indir" bütün ölçümleri `readings.csv` olarak indirir. CSV'deki saatler UTC'dir.
- Okuma uçları ve sayfa herkese açıktır; veri göndermek için cihaz anahtarı gerekir.

| Dosya | Görevi |
|---|---|
| `app/page.tsx` | Sayfa: kartlar, uyarı, aralık seçici, grafikler |
| `app/LinePanel.tsx` | Tek bir çizgi grafik |
| `app/api/*/route.ts` | API uçları |
| `lib/validate.ts` | Gelen ölçümlerin doğrulanması |
| `lib/reading.ts` | Ölçüm tipi ve sensör aralıkları |
| `lib/db.ts` | Neon bağlantısı |
| `lib/format.ts` | Saat ve sayı biçimleri |
| `db/schema.sql` | Tablo ve indeks |
| `scripts/migrate.mjs` | Şemayı veritabanına uygular |
| `scripts/simulate.mjs` | Test için cihaz simülatörü |

API sözleşmesi: [docs/API.md](docs/API.md)

## Ortam değişkenleri

| Ad | Açıklama |
|---|---|
| `DATABASE_URL` | Neon Postgres bağlantı adresi |
| `DEVICE_KEY` | Cihazın `/api/ingest` için kullandığı gizli anahtar |

Değerler yalnızca `.env.local` dosyasında ve Vercel'de durur, repoya eklenmez.

## Yerelde çalıştırma

Node.js 22 veya üstü gerekir.

```sh
npm install
cp .env.example .env.local   # değerleri doldur
npm run migrate              # tabloyu oluşturur
npm run dev                  # http://localhost:3000
```

## Simülatör (sadece test için)

```sh
# 30 saniyede bir ölçüm gönderir, Ctrl+C ile durur
node scripts/simulate.mjs http://localhost:3000

# Son 6 saatin verisini 50'lik paketlerle gönderir ve biter
node scripts/simulate.mjs http://localhost:3000 --backfill 6
```

Adres, argüman yerine `API_URL` ortam değişkeniyle de verilebilir. Simülatör ölçümleri `esp32-sim` cihaz adıyla yazar. Sayfa cihazları ayırmaz; gerçek ölçüme başlamadan önce test verileri silinmelidir (`TRUNCATE readings;`).

## Yayınlama

Repo Vercel'e bağlıdır: `main` dalına yapılan her push siteyi otomatik olarak günceller.

Projeyi sıfırdan kurmak için:

```sh
vercel link
vercel env add DATABASE_URL production
vercel env add DEVICE_KEY production
vercel --prod
```

`vercel.json`, API'nin veritabanına yakın olan Frankfurt (`fra1`) bölgesinde çalışmasını sağlar.
