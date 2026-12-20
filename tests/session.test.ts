import { afterEach, describe, expect, it, vi } from "vitest";

import {
  checkAdminPassword,
  createSessionToken,
  createUserSessionToken,
  getSecret,
  readSessionToken,
  verifySessionToken,
} from "@/lib/auth/session";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

const SECRET = "x".repeat(40);

afterEach(() => vi.unstubAllEnvs());

describe("admin session token", () => {
  it("verifies a fresh token", async () => {
    expect(await verifySessionToken(await createSessionToken(SECRET), SECRET)).toBe(true);
  });
  it("rejects tampered, wrong-secret, expired, malformed and missing tokens", async () => {
    const t = await createSessionToken(SECRET);
    const [payload, sig] = t.split(".");
    expect(await verifySessionToken(`${payload}x.${sig}`, SECRET)).toBe(false);
    expect(await verifySessionToken(`${payload}.${sig}.extra`, SECRET)).toBe(false);
    expect(await verifySessionToken(t, "y".repeat(40))).toBe(false);
    expect(await verifySessionToken(t, SECRET, Date.now() + 9 * 3600 * 1000)).toBe(false);
    expect(await verifySessionToken("garbage", SECRET)).toBe(false);
    expect(await verifySessionToken(undefined, SECRET)).toBe(false);
    expect(await verifySessionToken(t, null)).toBe(false);
  });
});

describe("admin password", () => {
  it("fails closed when not configured", async () => {
    vi.stubEnv("ADMIN_PASSWORD", "");
    vi.stubEnv("ADMIN_SESSION_SECRET", "");
    expect(await checkAdminPassword("anything")).toBe(false);
    expect(getSecret()).toBeNull();
  });
  it("rejects short secrets", () => {
    vi.stubEnv("ADMIN_SESSION_SECRET", "short");
    expect(getSecret()).toBeNull();
  });
  it("accepts only the right password", async () => {
    vi.stubEnv("ADMIN_PASSWORD", "correct horse");
    vi.stubEnv("ADMIN_SESSION_SECRET", SECRET);
    expect(await checkAdminPassword("correct horse")).toBe(true);
    expect(await checkAdminPassword("wrong")).toBe(false);
    expect(await checkAdminPassword("")).toBe(false);
  });
});

describe("RBAC user sessions & scrypt password hashing", () => {
  it("distinguishes passenger and admin roles cleanly", async () => {
    const passengerToken = await createUserSessionToken(
      { uid: "u1", email: "p@example.com", name: "Juan", role: "passenger" },
      SECRET
    );
    const adminToken = await createUserSessionToken(
      { uid: "u2", email: "ops@jetour.com", name: "Ops", role: "admin" },
      SECRET
    );

    const pSession = await readSessionToken(passengerToken, SECRET);
    expect(pSession).toMatchObject({ uid: "u1", email: "p@example.com", role: "passenger" });
    // Passenger token MUST NEVER satisfy admin verification!
    expect(await verifySessionToken(passengerToken, SECRET)).toBe(false);

    const aSession = await readSessionToken(adminToken, SECRET);
    expect(aSession).toMatchObject({ uid: "u2", email: "ops@jetour.com", role: "admin" });
    expect(await verifySessionToken(adminToken, SECRET)).toBe(true);
  });

  it("hashes and verifies passwords with unique salts via scrypt", async () => {
    const h1 = await hashPassword("SuperSecret123!");
    const h2 = await hashPassword("SuperSecret123!");
    expect(h1).toMatch(/^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/);
    expect(h1).not.toBe(h2); // unique random salt per hash
    expect(await verifyPassword("SuperSecret123!", h1)).toBe(true);
    expect(await verifyPassword("WrongPassword", h1)).toBe(false);
    expect(await verifyPassword("SuperSecret123!", null)).toBe(false);
  });
});
