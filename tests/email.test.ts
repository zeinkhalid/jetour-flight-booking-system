import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sendEmail } from "@/lib/email/mailer";
import {
  buildSignInEmail,
  buildWelcomeEmail,
  escapeHtml,
  parseUserAgent,
} from "@/lib/email/templates";

beforeEach(() => {
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("email templates", () => {
  it("escapes HTML special characters to prevent email HTML injection", () => {
    expect(escapeHtml(`<script>"alert('x')" &</script>`)).toBe(
      "&lt;script&gt;&quot;alert(&#39;x&#39;)&quot; &amp;&lt;/script&gt;"
    );
  });

  it("parses common browser and OS user agents cleanly", () => {
    expect(parseUserAgent("Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36")).toBe(
      "Chrome on Windows"
    );
    expect(parseUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Safari/604.1")).toBe(
      "Safari on iPhone"
    );
    expect(parseUserAgent("Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Edg/131.0")).toBe(
      "Microsoft Edge on Windows"
    );
    expect(parseUserAgent("")).toBe("Unknown device");
  });

  it("builds a complete, escaped sign-in security alert email", () => {
    const mail = buildSignInEmail({
      fullName: "<Juan> Dela Cruz",
      email: "juan@example.com",
      ip: "203.0.113.10",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X) Firefox/132.0",
      at: new Date("2026-12-20T08:00:00Z"),
    });
    expect(mail.subject).toBe("You've signed in to Jetour");
    expect(mail.html).toContain("&lt;Juan&gt;");
    expect(mail.html).not.toContain("<Juan>");
    expect(mail.html).toContain("Firefox on macOS");
    expect(mail.html).toContain("203.0.113.10");
    expect(mail.text).toContain("You've successfully signed in to Jetour.");
  });

  it("builds a welcome email for newly registered passengers", () => {
    const mail = buildWelcomeEmail({ fullName: "Maria Santos", email: "maria@example.com" });
    expect(mail.subject).toContain("Welcome to Jetour");
    expect(mail.html).toContain("Hi Maria");
    expect(mail.text).toContain("maria@example.com");
  });
});

describe("sendEmail", () => {
  const sample = { subject: "Test", html: "<p>Hi</p>", text: "Hi" };

  it("fails safe and logs a preview when RESEND_API_KEY is unset", async () => {
    const res = await sendEmail("user@example.com", sample, {});
    expect(res).toEqual({ sent: false, reason: "not_configured" });
  });

  it("posts to Resend with Bearer auth when configured", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ id: "em_123" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const res = await sendEmail("user@example.com", sample, {
      RESEND_API_KEY: "re_test_key",
      EMAIL_FROM: "Jetour <no-reply@jetour.test>",
    });
    expect(res).toEqual({ sent: true, id: "em_123" });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer re_test_key");
    expect(JSON.parse(String(init.body))).toMatchObject({
      from: "Jetour <no-reply@jetour.test>",
      to: ["user@example.com"],
      subject: "Test",
    });
  });

  it("never throws when the provider returns an error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("bad key", { status: 403 })));
    const res = await sendEmail("user@example.com", sample, { RESEND_API_KEY: "re_bad" });
    expect(res).toEqual({ sent: false, reason: "provider_error" });
  });
});
