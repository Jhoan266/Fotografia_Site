import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;

if (email || password) {
  // Messages never include the values themselves.
  if (!email) throw new Error("BOOTSTRAP_ADMIN_EMAIL is missing.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("BOOTSTRAP_ADMIN_EMAIL is not a valid address (no quotes or spaces, needs @ and a dot).");
  }
  if (!password) throw new Error("BOOTSTRAP_ADMIN_PASSWORD is missing.");
  if (password.length < 10 || Buffer.byteLength(password) > 72) {
    throw new Error(
      `BOOTSTRAP_ADMIN_PASSWORD must be 10 characters to 72 bytes; it has ${password.length} characters.`,
    );
  }

  let keys = {};
  try {
    keys = JSON.parse(process.env.ADMIN_TOTP_SECRETS || "{}") ?? {};
  } catch {
    // A broken JSON value is ignored when ADMIN_TOTP_EXTRA provides the key.
    if (!process.env.ADMIN_TOTP_EXTRA) throw new Error("ADMIN_TOTP_SECRETS must be valid JSON.");
  }
  for (const item of (process.env.ADMIN_TOTP_EXTRA ?? "").split(",")) {
    const [extraEmail, extraKey] = item.split(":").map((part) => part.trim());
    if (extraEmail && extraKey) keys[extraEmail.toLowerCase()] = extraKey.toUpperCase();
  }
  const key = keys?.[email];
  if (typeof key !== "string" || !/^[A-Z2-7]{32}$/.test(key)) {
    throw new Error("The bootstrap administrator needs a 32-character Base32 authenticator key.");
  }

  const prisma = new PrismaClient();
  try {
    const admin = await prisma.user.upsert({
      where: { email },
      update: {},
      create: { email, passwordHash: await bcrypt.hash(password, 12), role: "ADMIN", name: "Administrador" },
      select: { role: true },
    });
    if (admin.role !== "ADMIN") throw new Error("The bootstrap email belongs to a non-admin account.");
    console.log("Administrator provisioned.");
  } finally {
    await prisma.$disconnect();
  }
}
