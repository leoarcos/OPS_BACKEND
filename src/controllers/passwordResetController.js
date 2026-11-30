const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { enviarCorreo } = require('../services/mailService');

const VIGENCIA_MS = 60 * 60 * 1000; // 1 hora

(async () => {
  try {
    await pool.query(`CREATE TABLE IF NOT EXISTS password_resets (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      token_hash CHAR(64) NOT NULL,
      expires_at DATETIME NOT NULL,
      used TINYINT(1) NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_token_hash (token_hash)
    )`);
  } catch (err) {
    console.error('Error creando tabla password_resets:', err.message);
  }
})();

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// Siempre responde lo mismo, exista o no el correo, para no revelar qué cuentas existen.
async function solicitarRecuperacion(req, res) {
  const email = String(req.body?.email || '').trim();
  const respuesta = { message: 'Si el correo está registrado, recibirá un enlace para restablecer la contraseña.' };
  if (!email) return res.status(400).json({ error: 'Debe indicar el correo' });

  try {
    const [rows] = await pool.query(
      'SELECT id, names, email FROM users WHERE (email = ? OR username = ?) AND state = 1 LIMIT 1',
      [email, email]
    );
    const user = rows[0];
    if (!user || !user.email) return res.json(respuesta);

    const token = crypto.randomBytes(32).toString('hex');
    await pool.query('UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0', [user.id]);
    await pool.query(
      'INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
      [user.id, hashToken(token), new Date(Date.now() + VIGENCIA_MS)]
    );

    const base = (process.env.PANEL_URL || 'http://localhost:4200').replace(/\/$/, '');
    const enlace = `${base}/restablecer?token=${token}`;
    await enviarCorreo({
      to: user.email,
      subject: 'Restablecer contraseña - Panel Observatorio de Frontera',
      text: `Hola ${user.names || ''}:\n\nPara restablecer su contraseña abra este enlace (vence en 1 hora):\n${enlace}\n\nSi usted no lo solicitó, ignore este correo.`,
      html: `<p>Hola ${user.names || ''}:</p>
        <p>Para restablecer su contraseña haga clic en el siguiente enlace. Vence en 1 hora.</p>
        <p><a href="${enlace}">Restablecer contraseña</a></p>
        <p>Si usted no lo solicitó, ignore este correo.</p>`
    });
    res.json(respuesta);
  } catch (err) {
    console.error('Error solicitarRecuperacion:', err.message);
    res.status(500).json({ error: 'No fue posible enviar el correo de recuperación' });
  }
}

async function restablecerPassword(req, res) {
  const { token, password } = req.body || {};
  if (!token) return res.status(400).json({ error: 'Enlace inválido' });
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, user_id FROM password_resets WHERE token_hash = ? AND used = 0 AND expires_at > NOW() LIMIT 1',
      [hashToken(String(token))]
    );
    const reset = rows[0];
    if (!reset) return res.status(400).json({ error: 'El enlace no es válido o ya venció. Solicite uno nuevo.' });

    const hashed = await bcrypt.hash(password, 10);
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashed, reset.user_id]);
    await pool.query('UPDATE password_resets SET used = 1 WHERE id = ?', [reset.id]);
    res.json({ message: 'Contraseña actualizada. Ya puede iniciar sesión.' });
  } catch (err) {
    console.error('Error restablecerPassword:', err.message);
    res.status(500).json({ error: 'No fue posible restablecer la contraseña' });
  }
}

module.exports = { solicitarRecuperacion, restablecerPassword };
