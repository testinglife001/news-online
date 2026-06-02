const nodemailer = require("nodemailer");

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (
    process.env.SMTP_HOST &&
    process.env.SMTP_PORT &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS
  ) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  return transporter;
}

async function sendMail({ to, subject, html }) {
  const transport = getTransporter();
  if (!transport) {
    console.log(`[email] SMTP not configured. Would send to ${to}: ${subject}`);
    return { sent: false, reason: "SMTP not configured" };
  }

  try {
    const info = await transport.sendMail({
      from: process.env.SMTP_FROM || `"Newsletter" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    });
    console.log(`[email] Sent to ${to}: ${info.messageId}`);
    return { sent: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[email] Failed to send to ${to}:`, error.message);
    return { sent: false, error: error.message };
  }
}

async function sendConfirmation(email, token) {
  const baseUrl = process.env.SITE_URL || "http://localhost:3000";
  const confirmLink = token
    ? `${baseUrl}/newsletter/confirmed?token=${token}`
    : null;
  const confirmHtml = confirmLink
    ? `<p style="margin-top:16px"><a href="${confirmLink}" style="display:inline-block;padding:10px 24px;background:#1a73e8;color:#fff;text-decoration:none;border-radius:6px">Confirm Subscription</a></p><p>Or click this link: <a href="${confirmLink}">${confirmLink}</a></p>`
    : "";
  return sendMail({
    to: email,
    subject: "Please confirm your subscription",
    html: `<p>Thanks for subscribing to our newsletter!</p>${confirmHtml}<p>You'll receive the latest stories and updates straight to your inbox.</p><p>If you didn't sign up, you can ignore this email.</p>`,
  });
}

async function sendUnsubscribeConfirmation(email) {
  return sendMail({
    to: email,
    subject: "Unsubscribed successfully",
    html: `<p>You've been unsubscribed from our newsletter.</p><p>If this was a mistake, you can resubscribe anytime on our website.</p>`,
  });
}

module.exports = { sendMail, sendConfirmation, sendUnsubscribeConfirmation };
