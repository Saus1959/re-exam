import path from "node:path";
import nodemailer, { type Transporter } from "nodemailer";

let cachedTransporter: Transporter | null = null;

function buildVerificationHtml(code: string, logoSrc?: string): string {
  const logoCell = logoSrc
    ? `<td valign="middle" style="padding-right: 12px; vertical-align: middle;">
            <img
              src="${logoSrc}"
              alt="Re:exam logo"
              height="40"
              style="display: block; height: 40px; width: auto; border: 0;"
            />
          </td>`
    : "";

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Verify your email</title>
  </head>
  <body style="margin: 0; padding: 0; background-color: #f4f5f7; font-family: Arial, Helvetica, sans-serif; color: #111827;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f4f5f7; padding: 32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 480px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e5e7eb;">
            <tr>
              <td style="padding: 32px 32px 16px 32px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    ${logoCell}
                    <td valign="middle" style="vertical-align: middle; font-size: 20px; font-weight: 700; line-height: 1.2; color: #111827;">
                      Re:exam - Verify your email
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding: 0 32px 24px 32px; font-size: 14px; line-height: 1.5; color: #4b5563;">
                Use the verification code below to confirm your email and finish signing up.
              </td>
            </tr>
            <tr>
              <td align="center" style="padding: 0 32px 24px 32px;">
                <div style="display: inline-block; background-color: #f3f4f6; border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px 28px; font-family: 'Courier New', Courier, monospace; font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #111827;">
                  ${code}
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding: 0 32px 20px 32px; font-size: 13px; line-height: 1.5; color: #6b7280;">
                This code expires in 15 minutes.
              </td>
            </tr>
            <tr>
              <td style="padding: 16px 32px 28px 32px; font-size: 12px; line-height: 1.5; color: #9ca3af; border-top: 1px solid #e5e7eb;">
                If you didn't request this email, you can safely ignore it.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function getTransporter(): Transporter {
  if (cachedTransporter) return cachedTransporter;

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = Number(process.env.SMTP_PORT) || 587;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (!smtpHost || !smtpUser || !smtpPass) {
    throw new Error("SMTP settings are not defined in .env");
  }

  cachedTransporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 8000,
  });

  return cachedTransporter;
}

async function sendViaBrevo(to: string, code: string): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.MAIL_FROM_EMAIL || process.env.SMTP_USER;
  const senderName = process.env.MAIL_FROM_NAME || "Re:exam";
  const logoUrl = process.env.MAIL_LOGO_URL?.trim() || undefined;

  if (!apiKey || !senderEmail) {
    throw new Error("BREVO_API_KEY or MAIL_FROM_EMAIL are not defined");
  }

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: to }],
      subject: "Verification code",
      htmlContent: buildVerificationHtml(code, logoUrl),
      textContent: `${code}`,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const details = await res.text().catch(() => "");
    throw new Error(`Brevo API ${res.status}: ${details}`);
  }
}

export const sendVerificationCode = async (to: string, code: string) => {
  const brevoApiKey = process.env.BREVO_API_KEY?.trim();

  console.log("[mail] mode:", brevoApiKey ? "brevo" : "smtp");

  if (brevoApiKey) {
    await sendViaBrevo(to, code);
    return;
  }

  const smtpFrom = (process.env.SMTP_FROM || process.env.SMTP_USER)?.trim();

  if (!smtpFrom) {
    throw new Error("SMTP_USER or SMTP_FROM are not defined in .env");
  }

  await getTransporter().sendMail({
    from: smtpFrom,
    to,
    subject: "Verification code",
    html: buildVerificationHtml(code, "cid:reexam-logo"),
    text: `${code}`,
    attachments: [
      {
        filename: "logo.png",
        path: path.join(import.meta.dirname, "../assets/photos/logo.png"),
        cid: "reexam-logo",
      },
    ],
  });
};
