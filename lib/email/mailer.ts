import { buildSignInEmail, buildWelcomeEmail, type EmailContent } from "./templates";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DEFAULT_FROM = "Jetour Airways <onboarding@resend.dev>";
const TIMEOUT_MS = 8_000;

export type SendEmailResult =
  | { sent: true; id: string | null }
  | { sent: false; reason: "not_configured" | "provider_error" };

/**
 * Sends a transactional email via Resend's HTTPS API (no native SMTP deps).
 * Never throws: email delivery must never break or fail an auth request.
 * In local dev without RESEND_API_KEY, logs a clean preview to the server console.
 */
export async function sendEmail(
  to: string,
  content: EmailContent,
  env: Record<string, string | undefined> = process.env
): Promise<SendEmailResult> {
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.EMAIL_FROM?.trim() || DEFAULT_FROM;

  if (!apiKey) {
    console.info(
      `[MAIL:DEV] RESEND_API_KEY not set — skipped live send | To: ${to} | Subject: "${content.subject}"`
    );
    return { sent: false, reason: "not_configured" };
  }

  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: content.subject,
        html: content.html,
        text: content.text,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      const body = (await res.text().catch(() => "")).slice(0, 300);
      console.error("EMAIL_PROVIDER_ERROR:", res.status, body);
      return { sent: false, reason: "provider_error" };
    }
    const json = (await res.json().catch(() => null)) as { id?: string } | null;
    return { sent: true, id: json?.id ?? null };
  } catch (error) {
    console.error(
      "EMAIL_FETCH_ERROR:",
      error instanceof Error ? error.message : error
    );
    return { sent: false, reason: "provider_error" };
  }
}

export async function sendSignInAlert(opts: {
  fullName: string;
  email: string;
  ip: string;
  userAgent?: string | null;
  portal?: string;
}): Promise<SendEmailResult> {
  return sendEmail(opts.email, buildSignInEmail(opts));
}

export async function sendWelcomeEmail(opts: {
  fullName: string;
  email: string;
}): Promise<SendEmailResult> {
  return sendEmail(opts.email, buildWelcomeEmail(opts));
}
