const nodemailer = require("nodemailer");

class EmailNotConfiguredError extends Error {
  constructor(message) {
    super(message);
    this.name = "EmailNotConfiguredError";
    this.statusCode = 503;
  }
}

class EmailDeliveryError extends Error {
  constructor(message) {
    super(message);
    this.name = "EmailDeliveryError";
    this.statusCode = 502;
  }
}

function getEmailConfigStatus() {
  const user = (process.env.EMAIL_USER || "").trim();
  const appPassword = (process.env.EMAIL_APP_PASSWORD || "").trim();
  const from = (process.env.EMAIL_FROM || user).trim();

  const configured = Boolean(user && appPassword);
  let reason = "";
  if (!user && !appPassword) {
    reason = "EMAIL_USER and EMAIL_APP_PASSWORD are not configured.";
  } else if (!user) {
    reason = "EMAIL_USER is not configured.";
  } else if (!appPassword) {
    reason = "EMAIL_APP_PASSWORD is not configured.";
  }

  return {
    configured,
    user,
    from,
    reason
  };
}

function createGmailTransporter() {
  const status = getEmailConfigStatus();
  if (!status.configured) {
    throw new EmailNotConfiguredError(
      `Email OTP delivery unavailable: ${status.reason}`
    );
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: status.user,
      pass: process.env.EMAIL_APP_PASSWORD.trim()
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 12000
  });
}

function buildOtpEmailContent(otp) {
  const subject = "Eligibility Screener — Your Login Verification OTP";

  const text = [
    "Government Scheme Gap Detector — Eligibility Screener",
    "",
    `Your one-time verification code (OTP) is: ${otp}`,
    "",
    "This OTP will expire in 5 minutes.",
    "For your security, do not share this OTP with anyone, including portal staff or officials.",
    "",
    "If you did not request this verification code, please ignore this email."
  ].join("\n");

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Eligibility Screener OTP</title>
</head>
<body style="margin:0;padding:24px;background-color:#faf9f7;font-family:'Segoe UI',Arial,sans-serif;color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background-color:#ffffff;border:1px solid #e5e7eb;border-top:4px solid #b91c1c;border-radius:8px;overflow:hidden;">
    <tr>
      <td style="padding:20px 24px;background-color:#fef2f2;border-bottom:1px solid #fecaca;">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#991b1b;">
          Government Scheme Gap Detector
        </div>
        <div style="font-size:20px;font-weight:700;color:#111827;margin-top:4px;">
          Eligibility Screener
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;">
        <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#374151;">
          Use the following one-time password (OTP) to verify your email address and sign in to the Citizen Portal:
        </p>

        <div style="margin:20px 0;padding:16px 20px;background-color:#fefce8;border:1px solid #fde047;border-radius:6px;text-align:center;">
          <span style="font-size:30px;font-weight:800;letter-spacing:8px;color:#991b1b;font-family:monospace;">
            ${otp}
          </span>
        </div>

        <p style="margin:0 0 12px;font-size:14px;line-height:1.5;color:#374151;">
          <strong>Validity:</strong> This OTP expires in <strong>5 minutes</strong> and can only be used once.
        </p>

        <div style="margin-top:16px;padding:12px 14px;background-color:#fef2f2;border-left:4px solid #dc2626;border-radius:4px;font-size:13px;line-height:1.5;color:#991b1b;">
          <strong>Security Warning:</strong> Never share this OTP with anyone, including government officers or support personnel. We will never ask for your OTP over a phone call.
        </div>

        <p style="margin:18px 0 0;font-size:13px;color:#6b7280;">
          If you did not request this verification code, you may safely ignore this email.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();

  return { subject, text, html };
}

async function sendOtpEmail(recipientEmail, otp, transporterOverride = null) {
  const status = getEmailConfigStatus();
  if (!transporterOverride && !status.configured) {
    throw new EmailNotConfiguredError(
      `Email OTP delivery unavailable: ${status.reason}`
    );
  }

  const transporter = transporterOverride || createGmailTransporter();
  const fromAddress =
    status.from ||
    (process.env.EMAIL_FROM || process.env.EMAIL_USER || "noreply@localhost").trim();
  const { subject, text, html } = buildOtpEmailContent(otp);

  try {
    const info = await transporter.sendMail({
      from: fromAddress,
      to: recipientEmail,
      subject,
      text,
      html
    });
    return {
      delivered: true,
      messageId: info?.messageId || ""
    };
  } catch (error) {
    throw new EmailDeliveryError(
      `Unable to deliver verification email via SMTP: ${error.message}`
    );
  }
}

module.exports = {
  getEmailConfigStatus,
  createGmailTransporter,
  buildOtpEmailContent,
  sendOtpEmail,
  EmailNotConfiguredError,
  EmailDeliveryError
};
