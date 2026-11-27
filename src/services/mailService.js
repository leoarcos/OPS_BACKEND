const nodemailer = require('nodemailer');
require('dotenv').config();

let transporter = null;

function getTransporter() {
  if (!process.env.SMTP_HOST) {
    throw new Error('SMTP no configurado: defina SMTP_HOST, SMTP_PORT, SMTP_USER y SMTP_PASS en .env');
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true', // true para el puerto 465
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
    });
  }
  return transporter;
}

function enviarCorreo({ to, subject, html, text }) {
  return getTransporter().sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to, subject, html, text
  });
}

module.exports = { enviarCorreo };
