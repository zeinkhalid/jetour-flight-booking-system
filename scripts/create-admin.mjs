/**
 * Server-side CLI for provisioning or promoting an admin staff account.
 * Mirrors how real airline systems provision internal operators (never via public signup).
 *
 * Usage:
 *   npm run create:admin -- ops@jetour.com "Operations Manager" "YourStrongPassword"
 */
import { randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";
import mongoose from "mongoose";

const scryptAsync = promisify(scrypt);

const [emailArg, nameArg, passwordArg] = process.argv.slice(2);
const email = (emailArg ?? "").trim().toLowerCase();
const fullName = (nameArg ?? "").trim();
const password = passwordArg ?? "";

if (!email || !email.includes("@") || fullName.length < 2 || password.length < 8) {
  console.error(
    'Usage: npm run create:admin -- <email> "<Full Name>" "<password (min 8 chars)>"'
  );
  process.exit(1);
}

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("Missing MONGODB_URI in .env.local");
  process.exit(1);
}

const salt = randomBytes(16).toString("hex");
const derived = await scryptAsync(password, salt, 64);
const passwordHash = `scrypt$${salt}$${Buffer.from(derived).toString("hex")}`;

await mongoose.connect(uri, { dbName: "jetour" });
const users = mongoose.connection.collection("users");

const now = new Date();
await users.updateOne(
  { email },
  {
    $set: {
      fullName,
      passwordHash,
      role: "admin",
      updatedAt: now,
    },
    $setOnInsert: {
      email,
      phone: "",
      createdAt: now,
    },
  },
  { upsert: true }
);

console.log(`Admin account ready: ${email} (${fullName}) [role=admin]`);
await mongoose.disconnect();
