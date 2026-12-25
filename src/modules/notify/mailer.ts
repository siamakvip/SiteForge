// SMTP mailer (Phase 5 — roadmap: "فرم‌ها با ارسال ایمیل").
//
// Transport comes from admin settings (Setting.smtp*). Every send is best-effort:
// - Not configured → { sent: false, reason: "not_configured" } — the form
//   submission is still stored and visible in the dashboard, email is a bonus.
// - Transport error → { sent: false, reason } and the caller logs; a broken
//   SMTP server never fails a public contact POST.

import nodemailer from "nodemailer";
import { getSystemSettings } from "@/modules/ai-gateway/config";

export type MailSendResult = { sent: boolean; reason?: string };

export type SmtpSettings = {
  host: string;
  port: number;
  secure: boolean;
  user: string | null;
  pass: string | null;
  from: string;
};

/** True only when host AND from are present (auth optional for relays). */
export function smtpConfigured(s: Partial<SmtpSettings> | null): s is SmtpSettings {
  return Boolean(s && s.host && s.from);
}

export function smtpSettingsFromRow(row: {
  smtpHost: string | null;
  smtpPort: number | null;
  smtpSecure: boolean;
  smtpUser: string | null;
  smtpPass: string | null;
  smtpFrom: string | null;
} | null): SmtpSettings | null {
  if (!row) return null;
  const candidate = {
    host: row.smtpHost ?? "",
    port: row.smtpPort ?? 587,
    secure: row.smtpSecure,
    user: row.smtpUser,
    pass: row.smtpPass,
    from: row.smtpFrom ?? "",
  };
  return smtpConfigured(candidate) ? candidate : null;
}

export async function loadSmtpSettings(): Promise<SmtpSettings | null> {
  const settings = await getSystemSettings();
  return smtpSettingsFromRow(settings);
}

/** Build the transport (exported for tests — no connection is made here). */
export function buildTransport(s: SmtpSettings) {
  return nodemailer.createTransport({
    host: s.host,
    port: s.port,
    secure: s.secure,
    auth: s.user ? { user: s.user, pass: s.pass ?? "" } : undefined,
  });
}

export async function sendMail(s: SmtpSettings, message: { subject: string; text: string; to: string; replyTo?: string }): Promise<MailSendResult> {
  try {
    const transport = buildTransport(s);
    await transport.sendMail({
      from: s.from,
      to: message.to,
      replyTo: message.replyTo,
      subject: message.subject,
      text: message.text,
    });
    return { sent: true };
  } catch (e) {
    return { sent: false, reason: e instanceof Error ? e.message : String(e) };
  }
}

/**
 * Notify the site owner about a new form submission. Best-effort — never
 * throws; failures come back as { sent: false } and are logged upstream.
 */
export async function notifyOwnerOfSubmission(args: {
  ownerEmail: string;
  siteName: string;
  fromName: string;
  fromEmail: string;
  message: string;
  pageSlug?: string | null;
}): Promise<MailSendResult> {
  const smtp = await loadSmtpSettings();
  if (!smtp) return { sent: false, reason: "not_configured" };
  const locale = /[\u0600-\u06FF]/.test(args.message) ? "fa" : "en";
  const subject =
    locale === "fa"
      ? `پیام جدید از سایت ${args.siteName}`
      : `New message from ${args.siteName}`;
  const text = [
    locale === "fa" ? "پیام تازه از فرم تماس سایت شما:" : "New contact-form message from your site:",
    "",
    `${locale === "fa" ? "نام" : "Name"}: ${args.fromName}`,
    `${locale === "fa" ? "ایمیل" : "Email"}: ${args.fromEmail}`,
    args.pageSlug ? `${locale === "fa" ? "صفحه" : "Page"}: /${args.pageSlug}` : "",
    "",
    args.message,
  ]
    .filter(Boolean)
    .join("\n");
  return sendMail(smtp, { to: args.ownerEmail, subject, text, replyTo: args.fromEmail });
}
