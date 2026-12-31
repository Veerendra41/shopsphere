import nodemailer from 'nodemailer';

const transport = process.env.SMTP_HOST && nodemailer.createTransport({
  host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_PORT === '465',
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });

async function send(to, subject, text) {
  const from = process.env.MAIL_FROM || process.env.SMTP_USER;
  if (process.env.BREVO_API_KEY) {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ sender: { name: 'ShopSphere', email: from }, to: [{ email: to }], subject, textContent: text }) });
    if (!r.ok) throw new Error(`Brevo ${r.status} ${await r.text()}`);
  } else if (transport) await transport.sendMail({ from, to, subject, text });
  else console.log('Mail not sent (email not set up):', subject);
}
export function sendMail(to, subject, text) {
  if (to) send(to, subject, text).catch(e => console.error('Mail failed:', e.message));
}
