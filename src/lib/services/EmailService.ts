import { logger } from "@/lib/monitoring/logger";

const RESEND_API_URL = "https://api.resend.com/emails";

export interface SendEmailResult {
  /** true when the email was handed to Resend for delivery. */
  sent: boolean;
  /**
   * The verification URL. Only present when RESEND_API_KEY is unset
   * (dev mode) — never populated in a configured environment, so a
   * verification token is never leaked into a response or log in prod.
   */
  devUrl?: string;
}

function buildVerificationEmail(verifyUrl: string): string {
  const accent = "#8ab4ff";
  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:0;background:#050506;color:#fafafa;font-family:Inter,-apple-system,Segoe UI,Roboto,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#050506;">
      <tr><td align="center" style="padding:48px 16px;">
        <table role="presentation" width="100%" max-width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#0d0d12;border:1px solid rgba(255,255,255,0.08);border-radius:16px;">
          <tr><td style="padding:32px;">
            <p style="margin:0 0 8px;font-size:13px;letter-spacing:0.16em;text-transform:uppercase;color:#71717a;">WallpaperMart</p>
            <h1 style="margin:0 0 12px;font-size:22px;font-weight:600;letter-spacing:-0.01em;">Verify your email</h1>
            <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#a1a1aa;">
              Confirm this address so your WallpaperMart account stays secure and you receive
              updates on your uploads. This link expires in 24 hours.
            </p>
            <a href="${verifyUrl}" style="display:inline-block;padding:12px 28px;border-radius:999px;background:${accent};color:#0a0a0b;font-size:14px;font-weight:600;text-decoration:none;">
              Verify email address
            </a>
            <p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#71717a;">
              If the button doesn&apos;t work, paste this link into your browser:<br/>
              <span style="color:#8ab4ff;word-break:break-all;">${verifyUrl}</span>
            </p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

function buildPasswordResetEmail(resetUrl: string): string {
  const accent = "#8ab4ff";
  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:0;background:#050506;color:#fafafa;font-family:Inter,-apple-system,Segoe UI,Roboto,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#050506;">
      <tr><td align="center" style="padding:48px 16px;">
        <table role="presentation" width="100%" max-width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#0d0d12;border:1px solid rgba(255,255,255,0.08);border-radius:16px;">
          <tr><td style="padding:32px;">
            <p style="margin:0 0 8px;font-size:13px;letter-spacing:0.16em;text-transform:uppercase;color:#71717a;">WallpaperMart</p>
            <h1 style="margin:0 0 12px;font-size:22px;font-weight:600;letter-spacing:-0.01em;">Reset your password</h1>
            <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#a1a1aa;">
              Click the button below to choose a new password. This link expires in 1 hour.
              If you didn&apos;t request a reset, you can safely ignore this email.
            </p>
            <a href="${resetUrl}" style="display:inline-block;padding:12px 28px;border-radius:999px;background:${accent};color:#0a0a0b;font-size:14px;font-weight:600;text-decoration:none;">
              Reset password
            </a>
            <p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#71717a;">
              If the button doesn&apos;t work, paste this link into your browser:<br/>
              <span style="color:#8ab4ff;word-break:break-all;">${resetUrl}</span>
            </p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

class EmailService {
  /** True when a Resend API key is configured. */
  isConfigured(): boolean {
    return Boolean(process.env.RESEND_API_KEY);
  }

  /**
   * Send a verification email for the given token.
   *
   * - Configured: POST to Resend and throw on failure (a failed send must
   *   surface as an error, never silently fall back to leaking the URL).
   * - Unconfigured (dev): log the verification link so the flow can be
   *   exercised without a provider, returning it via `devUrl`.
   */
  async sendVerificationEmail(to: string, token: string): Promise<SendEmailResult> {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://wallpapermart.com";
    const verifyUrl = `${siteUrl}/verify-email?token=${encodeURIComponent(token)}`;

    if (!this.isConfigured()) {
      logger.info("verification_email_dev_mode", { to, url: verifyUrl });
      return { sent: false, devUrl: verifyUrl };
    }

    const from = process.env.EMAIL_FROM ?? "WallpaperMart <no-reply@wallpapermart.com>";
    const res = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to,
        subject: "Verify your WallpaperMart email",
        html: buildVerificationEmail(verifyUrl),
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      logger.error("verification_email_resend_error", { to, status: res.status, body: body.slice(0, 300) });
      throw new Error(`Verification email failed to send (Resend ${res.status})`);
    }

    logger.info("verification_email_sent", { to });
    return { sent: true };
  }

  /**
   * Send a password-reset email for the given token.
   *
   * Same contract as `sendVerificationEmail`: configured → POST to Resend and
   * throw on failure; unconfigured (dev) → log the link and return it via
   * `devUrl` so the flow can be exercised without a provider.
   */
  async sendPasswordResetEmail(to: string, token: string): Promise<SendEmailResult> {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://wallpapermart.com";
    const resetUrl = `${siteUrl}/reset-password?token=${encodeURIComponent(token)}`;

    if (!this.isConfigured()) {
      logger.info("password_reset_email_dev_mode", { to, url: resetUrl });
      return { sent: false, devUrl: resetUrl };
    }

    const from = process.env.EMAIL_FROM ?? "WallpaperMart <no-reply@wallpapermart.com>";
    const res = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to,
        subject: "Reset your WallpaperMart password",
        html: buildPasswordResetEmail(resetUrl),
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      logger.error("password_reset_email_resend_error", { to, status: res.status, body: body.slice(0, 300) });
      throw new Error(`Password reset email failed to send (Resend ${res.status})`);
    }

    logger.info("password_reset_email_sent", { to });
    return { sent: true };
  }
}

export const emailService = new EmailService();
