import { SITE_URL } from "@/lib/site";

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Turns a raw User-Agent header into a concise, human-readable device description. */
export function parseUserAgent(ua: string | null | undefined): string {
  const s = (ua ?? "").trim();
  if (!s) return "Unknown device";

  const browser = /Edg\//i.test(s)
    ? "Microsoft Edge"
    : /OPR\/|Opera/i.test(s)
      ? "Opera"
      : /Chrome\/|CriOS/i.test(s)
        ? "Chrome"
        : /Firefox\/|FxiOS/i.test(s)
          ? "Firefox"
          : /Safari\//i.test(s)
            ? "Safari"
            : "Web browser";

  const os = /iPhone/i.test(s)
    ? "iPhone"
    : /iPad/i.test(s)
      ? "iPad"
      : /Android/i.test(s)
        ? "Android"
        : /Windows/i.test(s)
          ? "Windows"
          : /Macintosh|Mac OS X/i.test(s)
            ? "macOS"
            : /Linux/i.test(s)
              ? "Linux"
              : "";

  return os ? `${browser} on ${os}` : browser;
}

function formatSignInTime(date: Date): string {
  try {
    return `${new Intl.DateTimeFormat("en-PH", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Manila",
    }).format(date)} (PHT)`;
  } catch {
    return date.toISOString();
  }
}

export type EmailContent = {
  subject: string;
  html: string;
  text: string;
};

function wrapLayout(opts: {
  eyebrow: string;
  heading: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaHref: string;
  footerNote: string;
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
</head>
<body style="margin:0;padding:0;background-color:#f6f5f1;font-family:Helvetica,Arial,sans-serif;color:#111113;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e4e2dc;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background-color:#09090b;padding:24px 32px;">
              <p style="margin:0;font-family:'Courier New',Courier,monospace;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#d4b078;">
                JETOUR AIRWAYS
              </p>
              <p style="margin:8px 0 0;font-size:22px;font-weight:600;letter-spacing:-0.02em;color:#f5f5f3;">
                ${opts.heading}
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;font-size:14px;line-height:1.6;color:#2c2c30;">
              <p style="margin:0 0 12px;font-family:'Courier New',Courier,monospace;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8a6128;">
                ${opts.eyebrow}
              </p>
              ${opts.bodyHtml}
              <p style="margin:24px 0 0;">
                <a href="${opts.ctaHref}" style="display:inline-block;background-color:#111113;color:#f6f5f1;text-decoration:none;font-size:14px;font-weight:600;padding:12px 22px;border-radius:8px;">
                  ${opts.ctaLabel}
                </a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="border-top:1px solid #eceae4;background-color:#faf9f6;padding:18px 32px;font-size:12px;line-height:1.5;color:#6c6b66;">
              ${opts.footerNote}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildSignInEmail(opts: {
  fullName: string;
  email: string;
  ip: string;
  userAgent?: string | null;
  portal?: string;
  at?: Date;
}): EmailContent {
  const firstName = opts.fullName.trim().split(/\s+/)[0] || "there";
  const device = parseUserAgent(opts.userAgent);
  const when = formatSignInTime(opts.at ?? new Date());
  const portal = opts.portal || "Jetour";
  const safeName = escapeHtml(firstName);
  const safeEmail = escapeHtml(opts.email);
  const safeDevice = escapeHtml(device);
  const safeIp = escapeHtml(opts.ip || "Unknown");
  const safeWhen = escapeHtml(when);
  const safePortal = escapeHtml(portal);
  const manageUrl = `${SITE_URL}/my-bookings`;

  const bodyHtml = `
    <p style="margin:0 0 16px;">Hi ${safeName},</p>
    <p style="margin:0 0 18px;">
      You&apos;ve successfully signed in to <strong>${safePortal}</strong>. Here are the details of this sign-in for your records:
    </p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e4e2dc;border-radius:8px;background-color:#faf9f6;font-size:13px;">
      <tr>
        <td style="padding:10px 14px;color:#6c6b66;border-bottom:1px solid #eceae4;width:110px;">Account</td>
        <td style="padding:10px 14px;color:#111113;font-weight:500;border-bottom:1px solid #eceae4;">${safeEmail}</td>
      </tr>
      <tr>
        <td style="padding:10px 14px;color:#6c6b66;border-bottom:1px solid #eceae4;">Time</td>
        <td style="padding:10px 14px;color:#111113;border-bottom:1px solid #eceae4;">${safeWhen}</td>
      </tr>
      <tr>
        <td style="padding:10px 14px;color:#6c6b66;border-bottom:1px solid #eceae4;">Device</td>
        <td style="padding:10px 14px;color:#111113;border-bottom:1px solid #eceae4;">${safeDevice}</td>
      </tr>
      <tr>
        <td style="padding:10px 14px;color:#6c6b66;">IP address</td>
        <td style="padding:10px 14px;color:#111113;font-family:'Courier New',Courier,monospace;">${safeIp}</td>
      </tr>
    </table>
    <p style="margin:18px 0 0;font-size:13px;color:#5c5b57;">
      If this was you, no further action is needed. If you didn&apos;t recognize this sign-in, please secure your account immediately.
    </p>`;

  const subject = `You've signed in to ${portal}`;
  const html = wrapLayout({
    eyebrow: "Security Notice",
    heading: `Signed in to ${safePortal}`,
    bodyHtml,
    ctaLabel: "View your bookings",
    ctaHref: manageUrl,
    footerNote: `This is an automated security notification from Jetour Airways sent to ${safeEmail}.`,
  });

  const text = [
    `Hi ${firstName},`,
    "",
    `You've successfully signed in to ${portal}.`,
    "",
    `Account: ${opts.email}`,
    `Time: ${when}`,
    `Device: ${device}`,
    `IP address: ${opts.ip || "Unknown"}`,
    "",
    "If this was you, no further action is needed. If you didn't recognize this sign-in, please secure your account immediately.",
    "",
    `Manage bookings: ${manageUrl}`,
  ].join("\n");

  return { subject, html, text };
}

export function buildWelcomeEmail(opts: {
  fullName: string;
  email: string;
}): EmailContent {
  const firstName = opts.fullName.trim().split(/\s+/)[0] || "there";
  const safeName = escapeHtml(firstName);
  const safeEmail = escapeHtml(opts.email);
  const flightsUrl = `${SITE_URL}/flights`;

  const bodyHtml = `
    <p style="margin:0 0 16px;">Hi ${safeName},</p>
    <p style="margin:0 0 16px;">
      Welcome to <strong>Jetour Airways</strong>. Your passenger account (<strong>${safeEmail}</strong>) is ready.
    </p>
    <p style="margin:0;font-size:13px;color:#5c5b57;">
      You can now explore global routes on the Route Atlas, select cabin seats, access all your trips automatically in Manage Booking, and check in online for an instant QR boarding pass.
    </p>`;

  const subject = "Welcome to Jetour Airways";
  const html = wrapLayout({
    eyebrow: "Account Created",
    heading: "Welcome aboard Jetour",
    bodyHtml,
    ctaLabel: "Explore flights",
    ctaHref: flightsUrl,
    footerNote: `You received this email because an account was registered on Jetour with ${safeEmail}.`,
  });

  const text = [
    `Hi ${firstName},`,
    "",
    `Welcome to Jetour Airways! Your passenger account (${opts.email}) is active.`,
    "",
    "Explore routes, pick cabin seats, and check in online anytime:",
    flightsUrl,
  ].join("\n");

  return { subject, html, text };
}
