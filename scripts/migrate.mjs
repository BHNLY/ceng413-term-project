// db/schema.sql dosyasını Neon veritabanına uygular.
// Kullanım: node scripts/migrate.mjs
import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';

process.loadEnvFile('.env.local');
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL .env.local içinde boş.');
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);

// Neon HTTP sürücüsü her sorguda tek komut çalıştırır; dosyayı ';' ile bölüyoruz.
const statements = readFileSync('db/schema.sql', 'utf8')
  .split(';')
  .map((s) => s.trim())
  .filter(Boolean);

for (const statement of statements) {
  await sql.query(statement);
  console.log('Tamam:', statement.split('\n')[0]);
}
