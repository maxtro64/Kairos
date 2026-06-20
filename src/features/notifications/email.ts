import { env } from "@/lib/env";
import nodemailer from "nodemailer";

export async function sendNotificationEmail(input: {
  to: string | null | undefined;
  subject: string;
  body: string;
}) {
  // Verify required environment variables for SMTP
  const configured =
    env.EMAIL_FROM &&
    env.SMTP_HOST &&
    env.SMTP_PORT &&
    env.SMTP_USER &&
    env.SMTP_PASSWORD;

  if (!configured) {
    return { sent: false, reason: "Email provider is not configured" };
  }

  if (!input.to) {
    return { sent: false, reason: "No recipient specified" };
  }

  // Create transporter using Nodemailer
  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT),
    secure: Number(env.SMTP_PORT) === 465, // true for 465, false for other ports
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASSWORD,
    },
  });

  // Send email
  const info = await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: input.to,
    subject: input.subject,
    html: `<p>${input.body}</p>`,
  });

  return { sent: true, messageId: info.messageId };
}
