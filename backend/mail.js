import nodemailer from 'nodemailer';

const transport = process.env.SMTP_HOST && nodemailer.createTransport({
  host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_PORT === '465',
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });

// A mail failure must never fail the order itself
export function sendMail(to, subject, text) {
  if (!transport || !to) return console.log('Mail not sent (SMTP not set):', subject);
  transport.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text })
    .catch(e => console.error('Mail failed', e.message));
}
