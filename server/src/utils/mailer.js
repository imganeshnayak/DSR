import nodemailer from 'nodemailer';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });
  return transporter;
}

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const tx = getTransporter();
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@example.com';

  if (!tx) {
    console.log(`[Password Reset] (SMTP not configured) ${to}: ${resetUrl}`);
    return false;
  }

  await tx.sendMail({
    from,
    to,
    subject: 'Password Reset Request — AL Shetty Advisories',
    text: `Hi ${name || 'User'},\n\nYou requested a password reset. Open this link within 30 minutes to set a new password:\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    html: `
      <p>Hi ${name || 'User'},</p>
      <p>You requested a password reset. Click the button below within 30 minutes to set a new password:</p>
      <p><a href="${resetUrl}" style="display:inline-block;padding:10px 18px;background:#022448;color:#fff;text-decoration:none;border-radius:8px;font-weight:700;">Reset Password</a></p>
      <p>Or copy this link: <a href="${resetUrl}">${resetUrl}</a></p>
      <p style="color:#555F70;font-size:13px;">If you did not request this, you can safely ignore this email.</p>
    `,
  });
  return true;
}
