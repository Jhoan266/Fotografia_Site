import { createHmac, timingSafeEqual } from "node:crypto";

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** Keys from ADMIN_TOTP_SECRETS (JSON) plus ADMIN_TOTP_EXTRA ("email:KEY,email:KEY", no JSON needed). */
export function adminTotpSecrets(json = process.env.ADMIN_TOTP_SECRETS, extra = process.env.ADMIN_TOTP_EXTRA): Record<string, unknown> {
  let base: unknown = {};
  try {
    base = JSON.parse(json || "{}");
  } catch {
    base = {};
  }
  const secrets: Record<string, unknown> = base && typeof base === "object" ? { ...(base as object) } : {};
  for (const item of (extra ?? "").split(",")) {
    const [email, key] = item.split(":").map((part) => part.trim());
    if (email && key) secrets[email.toLowerCase()] = key.toUpperCase();
  }
  return secrets;
}

export function adminTotpStep(email: string, code: string, now = Date.now()): number | null {
  if (!/^[0-9]{6}$/.test(code)) return null;

  const secrets = adminTotpSecrets();
  if (!Object.hasOwn(secrets, email)) return null;
  const secret = secrets[email];
  if (typeof secret !== "string" || !/^[A-Z2-7]{32}$/.test(secret)) return null;

  const key = Buffer.alloc(20);
  let pending = 0;
  let bits = 0;
  let index = 0;
  for (const character of secret) {
    pending = (pending << 5) | alphabet.indexOf(character);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      key[index++] = (pending >> bits) & 255;
    }
  }

  const currentStep = Math.floor(now / 30_000);
  const provided = Buffer.from(code);
  for (const step of [currentStep, currentStep - 1, currentStep + 1]) {
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(step));
    const digest = createHmac("sha1", key).update(counter).digest();
    const offset = digest[digest.length - 1] & 15;
    const value = (digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
    const expected = Buffer.from(String(value).padStart(6, "0"));
    if (timingSafeEqual(expected, provided)) return step;
  }
  return null;
}
