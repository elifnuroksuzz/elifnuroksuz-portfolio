import "server-only";
import postgres, { type Sql } from "postgres";

export function databaseUrl(): string | undefined {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || undefined;
}

// Geliştirme sunucusu modülleri yeniden yüklerken bağlantı birikmesin diye global tutulur.
const store = globalThis as unknown as { __sql?: Sql; __schema?: Promise<void> };

export function db(): Sql {
  const url = databaseUrl();
  if (!url) throw new Error("DATABASE_URL tanımlı değil.");
  store.__sql ??= postgres(url, {
    max: 3,
    idle_timeout: 20,
    connect_timeout: 15,
    prepare: false, // Neon'un havuzlu bağlantısı hazır sorguları desteklemez.
    onnotice: () => {},
  });
  return store.__sql;
}

/** Tabloları ilk kullanımda kurar; elle SQL çalıştırmak gerekmez. */
export function ensureSchema(): Promise<void> {
  store.__schema ??= createSchema().catch((error) => {
    store.__schema = undefined;
    throw error;
  });
  return store.__schema;
}

async function createSchema() {
  const sql = db();
  await sql.begin(async (tx) => {
    // Aynı anda gelen iki istek tabloları iki kez kurmaya çalışmasın.
    await tx`select pg_advisory_xact_lock(727401)`;
    await tx`
      create table if not exists site_content (
        id integer primary key default 1 check (id = 1),
        version integer not null,
        data jsonb not null,
        updated_at timestamptz not null default now()
      )`;
    await tx`
      create table if not exists site_revisions (
        version integer primary key,
        data jsonb not null,
        created_at timestamptz not null default now()
      )`;
    await tx`
      create table if not exists site_media (
        id uuid primary key default gen_random_uuid(),
        name text not null,
        mime text not null,
        size integer not null,
        bytes bytea not null,
        created_at timestamptz not null default now()
      )`;
    await tx`
      create table if not exists login_attempts (
        client text not null,
        at timestamptz not null default now()
      )`;
    await tx`create index if not exists login_attempts_client_at on login_attempts (client, at)`;
  });
}
