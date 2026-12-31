import "server-only";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { databaseUrl, db, ensureSchema } from "./db";

export const MIN_PASSWORD_LENGTH = 12;
const SESSION_DAYS = 7;
const MAX_ATTEMPTS = 5;
const WINDOW_MINUTES = 15;
const secure = process.env.NODE_ENV === "production";
const COOKIE = secure ? "__Host-panel" : "panel";

export type SetupState = { database: boolean; password: "ok" | "missing" | "short" };

export function setupState(): SetupState {
  const password = process.env.ADMIN_PASSWORD ?? "";
  return {
    database: Boolean(databaseUrl()),
    password: !password ? "missing" : password.length < MIN_PASSWORD_LENGTH ? "short" : "ok",
  };
}

export function isConfigured(): boolean {
  const state = setupState();
  return state.database && state.password === "ok";
}

// Oturum anahtarı şifreden türetilir: şifre değişince eski oturumların hepsi kapanır.
let cached: { password: string; key: Buffer } | undefined;
function sessionKey(): Buffer {
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (password.length < MIN_PASSWORD_LENGTH) throw new Error("ADMIN_PASSWORD tanımlı değil ya da çok kısa.");
  if (cached?.password !== password) {
    cached = { password, key: scryptSync(password, "elifnuroksuz-portfolio/oturum", 32) };
  }
  return cached.key;
}

function sign(payload: string): string {
  return createHmac("sha256", sessionKey()).update(payload).digest("base64url");
}

function equal(a: string, b: string): boolean {
  const key = randomBytes(32);
  const digest = (value: string) => createHmac("sha256", key).update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function createToken(now = Date.now()): string {
  const payload = `${now + SESSION_DAYS * 86_400_000}.${randomBytes(12).toString("base64url")}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyToken(token: string | undefined, now = Date.now()): boolean {
  if (!token) return false;
  const [expires, nonce, signature, ...rest] = token.split(".");
  if (!expires || !nonce || !signature || rest.length > 0) return false;
  if (!equal(signature, sign(`${expires}.${nonce}`))) return false;
  return Number(expires) > now;
}

export async function isAdmin(): Promise<boolean> {
  if (!isConfigured()) return false;
  return verifyToken((await cookies()).get(COOKIE)?.value);
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) throw new Error("Oturum kapalı. Yeniden giriş yap.");
}

async function clientKey(): Promise<string> {
  const list = await headers();
  const address = list.get("x-real-ip") ?? list.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "yerel";
  return createHmac("sha256", sessionKey()).update(address).digest("base64url");
}

export async function signIn(password: string): Promise<"ok" | "wrong" | "locked"> {
  await ensureSchema();
  const sql = db();
  const client = await clientKey();
  // Önce deneme yazılır, sonra sayılır: aynı anda gelen istekler sınırı aşamaz.
  await sql`insert into login_attempts (client) values (${client})`;
  const [row] = await sql<{ count: number }[]>`
    select count(*)::int as count from login_attempts
    where client = ${client} and at > now() - make_interval(mins => ${WINDOW_MINUTES})`;
  if ((row?.count ?? 0) > MAX_ATTEMPTS) return "locked";
  if (!equal(password, process.env.ADMIN_PASSWORD ?? "")) return "wrong";

  await sql`delete from login_attempts where client = ${client} or at < now() - interval '1 day'`;
  (await cookies()).set(COOKIE, createToken(), {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
  return "ok";
}

export async function signOut(): Promise<void> {
  (await cookies()).set(COOKIE, "", { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 0 });
}
