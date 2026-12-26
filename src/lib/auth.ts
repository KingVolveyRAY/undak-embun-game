import crypto from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "undak_embun_sid";

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 16) return secret;
  // Deterministic fallback derived from DATABASE_URL in server runtime if SESSION_SECRET wasn't set
  const db = process.env.DATABASE_URL || "undak-embun-local-dev-secret-key";
  return crypto.createHash("sha256").update(db).digest("hex");
}

export function normalizeFarmerName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function hashPin(pin: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pin, salt, 32).toString("hex");
  return { hash, salt };
}

export function verifyPin(pin: string, expectedHash: string, salt: string): boolean {
  const computed = crypto.scryptSync(pin, salt, 32);
  const expected = Buffer.from(expectedHash, "hex");
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

export function signSessionToken(farmerId: string): string {
  const sig = crypto.createHmac("sha256", getSecret()).update(farmerId).digest("hex");
  return `${farmerId}.${sig}`;
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const farmerId = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = crypto.createHmac("sha256", getSecret()).update(farmerId).digest("hex");
  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  return farmerId;
}

export async function getAuthenticatedFarmerId(): Promise<string | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  return verifySessionToken(raw);
}

export function buildSessionCookieHeader(farmerId: string) {
  return {
    name: SESSION_COOKIE,
    value: signSessionToken(farmerId),
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  };
}
