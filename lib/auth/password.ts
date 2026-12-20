import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);
const KEYLEN = 64;
const SALT_BYTES = 16;

// Precomputed dummy hash used when an email is not found, so login latency doesn't
// reveal whether an account exists.
let dummyHashPromise: Promise<string> | null = null;
function getDummyHash(): Promise<string> {
  if (!dummyHashPromise) {
    dummyHashPromise = hashPassword("jetour-dummy-timing-equalizer-password");
  }
  return dummyHashPromise;
}

/** Hashes a plaintext password with a random 16-byte salt using scrypt (OWASP-recommended KDF). */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES).toString("hex");
  const derived = (await scryptAsync(password, salt, KEYLEN)) as Buffer;
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

/** Constant-time password verification against a stored `scrypt$<salt>$<hash>` digest. */
export async function verifyPassword(
  password: string,
  stored: string | null | undefined
): Promise<boolean> {
  const target = stored && stored.startsWith("scrypt$") ? stored : await getDummyHash();
  const isReal = Boolean(stored && stored.startsWith("scrypt$"));
  const parts = target.split("$");
  if (parts.length !== 3) return false;
  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  try {
    const expected = Buffer.from(hashHex, "hex");
    const derived = (await scryptAsync(password, salt, expected.length)) as Buffer;
    const match =
      expected.length === derived.length && timingSafeEqual(expected, derived);
    return isReal && match;
  } catch {
    return false;
  }
}
