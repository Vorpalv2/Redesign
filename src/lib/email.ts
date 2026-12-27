import "server-only";
import { Resend } from "resend";

const DEFAULT_ADMIN_EMAIL = "vorpalv2@yahoo.in";

export function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
}

export function getOtpDeliveryEmail(): string {
  return (process.env.RESEND_TO_EMAIL?.trim() || getAdminEmail())
    .trim()
    .toLowerCase();
}

function getResendClient(): Resend | null {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return null;
  return new Resend(key);
}

function getFromAddress(): string {
  return (
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Aakash Portfolio <onboarding@resend.dev>"
  );
}

function getDeliveryRecipient(defaultTo: string): string {
  return (process.env.RESEND_TO_EMAIL?.trim() || defaultTo).trim().toLowerCase();
}

export async function sendOtpEmail(to: string, otp: string) {
  const resend = getResendClient();
  const recipient = getDeliveryRecipient(to);
  if (!resend) {
    console.warn(`[Email OTP] RESEND_API_KEY missing. Dev OTP for ${recipient}: ${otp}`);
    return { sent: false };
  }

  const res = await resend.emails.send({
    from: getFromAddress(),
    to: recipient,
    subject: `${otp} — Your Aakash Admin 2FA Code`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 460px; margin: 0 auto; padding: 28px; border: 1px solid #f0d4d8; background: #ffffff; color: #141414;">
        <div style="font-family: monospace; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: #CF1830;">AAKASH // ADMIN 2FA</div>
        <h2 style="margin: 12px 0 8px; font-size: 22px; font-weight: 500; color: #CF1830;">Your verification code</h2>
        <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.5; color: #444;">Enter this 6-digit code to finish signing in to your portfolio dashboard. It expires in 5 minutes.</p>
        <div style="font-family: monospace; font-size: 32px; font-weight: 700; letter-spacing: 0.22em; color: #CF1830; background: #FFF5F6; border: 1px dashed #CF1830; padding: 16px; text-align: center;">
          ${otp}
        </div>
        <p style="margin: 20px 0 0; font-size: 12px; color: #888;">If you didn't request this sign-in, you can safely ignore this email.</p>
      </div>
    `,
  });

  if (res.error) {
    console.error("[Email OTP] Resend error:", res.error);
    throw new Error(res.error.message || "Failed to send 2FA email via Resend.");
  }

  return { sent: true };
}

export async function sendContactNotification(params: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  const resend = getResendClient();
  const to = getDeliveryRecipient(getAdminEmail());

  if (!resend) {
    console.warn(
      `[Contact] RESEND_API_KEY missing. Saved inquiry from ${params.name} <${params.email}> to DB only.`
    );
    return { sent: false };
  }

  const escapeHtml = (s: string) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const res = await resend.emails.send({
    from: getFromAddress(),
    to,
    replyTo: params.email,
    subject: `[Portfolio] ${params.subject} — from ${params.name}`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; padding: 28px; border: 1px solid #f0d4d8; background: #ffffff; color: #141414;">
        <div style="font-family: monospace; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: #CF1830;">AAKASH // NEW INQUIRY</div>
        <h2 style="margin: 12px 0 6px; font-size: 22px; font-weight: 500; color: #CF1830;">${escapeHtml(params.subject)}</h2>
        <p style="margin: 0 0 18px; font-size: 13px; color: #666;">
          <strong>From:</strong> ${escapeHtml(params.name)} (&lt;${escapeHtml(params.email)}&gt;)
        </p>
        <div style="padding: 16px; background: #FAFAFA; border-left: 3px solid #CF1830; font-size: 14px; line-height: 1.65; white-space: pre-wrap;">${escapeHtml(params.message)}</div>
        <p style="margin: 18px 0 0; font-size: 12px; color: #888;">Reply directly to this email to respond to ${escapeHtml(params.name)}.</p>
      </div>
    `,
  });

  if (res.error) {
    console.error("[Contact] Resend error:", res.error);
    return { sent: false, error: res.error.message };
  }

  return { sent: true };
}
