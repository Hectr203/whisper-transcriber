const crypto = require('crypto');
const { env } = require('../../config/env');

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;

function cifrarSecreto(textoPlano) {
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, env.encryptionKeyBuffer, iv);
  const cifrado = Buffer.concat([cipher.update(String(textoPlano), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64')}:${tag.toString('base64')}:${cifrado.toString('base64')}`;
}

function descifrarSecreto(payload) {
  const partes = String(payload || '').split(':');
  if (partes.length !== 3) {
    throw new Error('Formato de secreto cifrado inválido');
  }
  const [ivB64, tagB64, dataB64] = partes;
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    env.encryptionKeyBuffer,
    Buffer.from(ivB64, 'base64')
  );
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  const descifrado = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64')),
    decipher.final(),
  ]);
  return descifrado.toString('utf8');
}

function enmascararClave(clave) {
  const limpia = String(clave || '').trim();
  if (limpia.length <= 8) return '****';
  const prefijo = limpia.slice(0, 6);
  const sufijo = limpia.slice(-4);
  return `${prefijo}...${sufijo}`;
}

module.exports = {
  cifrarSecreto,
  descifrarSecreto,
  enmascararClave,
};
