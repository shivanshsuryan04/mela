const nodemailer = require('nodemailer');
const { formatDate, formatTime } = require('./helpers');

const transporter = process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    })
  : null;

async function sendConfirmation(event, reg) {
  const link = `${process.env.BASE_URL || 'http://localhost:3000'}/event/${event.slug}/confirmation/${reg.reg_code}`;
  const text = [
    `Hi ${reg.name},`,
    '',
    `You are registered for ${event.name}.`,
    `Registration ID: ${reg.reg_code}`,
    `Ticket: ${reg.ticket_name}`,
    `When: ${formatDate(event.event_date)}, ${formatTime(event.start_time)} to ${formatTime(event.end_time)}`,
    `Where: ${event.venue}`,
    '',
    `Your confirmation page: ${link}`,
    '',
    `Organized by ${event.organizer_name}`
  ].join('\n');

  if (!transporter) {
    console.log('[mail skipped, SMTP not configured]\n' + text);
    return;
  }

  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to: reg.email,
    subject: `You're registered: ${event.name}`,
    text
  });
}

module.exports = { sendConfirmation };
