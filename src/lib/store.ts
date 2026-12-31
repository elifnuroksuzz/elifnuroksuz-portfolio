import "server-only";
import { defaultContent } from "@/content/default";
import { validateContent, type Content } from "@/content/schema";
import { databaseUrl, db, ensureSchema } from "./db";

const KEPT_REVISIONS = 50;

export type Stored = { content: Content; version: number; updatedAt: string | null };
export type Revision = { version: number; createdAt: string };

function read(data: unknown): Content {
  const result = validateContent(data);
  if (!result.ok) {
    throw new Error(`Kayıtlı içerik okunamadı: ${result.issues.map((i) => `${i.path} ${i.message}`).join("; ")}`);
  }
  return result.content;
}

/**
 * Veritabanı tanımlı ama ulaşılamıyorsa hata fırlatır. Böylece Next.js eldeki
 * son sayfayı göstermeye devam eder, eski içerik yanlışlıkla yayına dönmez.
 */
export async function getStored(): Promise<Stored> {
  if (!databaseUrl()) return { content: defaultContent, version: 0, updatedAt: null };
  await ensureSchema();
  const [row] = await db()<{ version: number; data: unknown; updated_at: Date }[]>`
    select version, data, updated_at from site_content where id = 1`;
  if (!row) return { content: defaultContent, version: 0, updatedAt: null };
  return { content: read(row.data), version: row.version, updatedAt: row.updated_at.toISOString() };
}

export async function saveContent(content: Content, baseVersion: number): Promise<{ version: number } | "conflict"> {
  await ensureSchema();
  return db().begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(727402)`;
    const [current] = await tx<{ version: number }[]>`select version from site_content where id = 1`;
    if ((current?.version ?? 0) !== baseVersion) return "conflict" as const;

    const version = baseVersion + 1;
    const data = tx.json(content as unknown as Parameters<typeof tx.json>[0]);
    await tx`
      insert into site_content (id, version, data, updated_at) values (1, ${version}, ${data}, now())
      on conflict (id) do update set version = excluded.version, data = excluded.data, updated_at = now()`;
    await tx`insert into site_revisions (version, data) values (${version}, ${data})`;
    await tx`delete from site_revisions where version <= ${version - KEPT_REVISIONS}`;
    return { version };
  });
}

export async function listRevisions(): Promise<Revision[]> {
  await ensureSchema();
  const rows = await db()<{ version: number; created_at: Date }[]>`
    select version, created_at from site_revisions order by version desc`;
  return rows.map((row) => ({ version: row.version, createdAt: row.created_at.toISOString() }));
}

export async function getRevision(version: number): Promise<Content | null> {
  await ensureSchema();
  const [row] = await db()<{ data: unknown }[]>`select data from site_revisions where version = ${version}`;
  return row ? read(row.data) : null;
}
