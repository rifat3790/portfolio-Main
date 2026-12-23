import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';

const key = () => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET environment variable is not configured.');
  return createHash('sha256').update(process.env.JWT_SECRET).digest();
};

/** Encrypts a text with AES-256-GCM. The key comes from JWT_SECRET, so a copy of the database alone cannot read it. */
export function encrypt(text: string) {
  const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', key(), iv);
  return [iv, cipher.update(text, 'utf8'), cipher.final(), cipher.getAuthTag()].map((b) => b.toString('base64url')).join('.');
}

/** Throws when the text was changed or was encrypted with another key. */
export function decrypt(sealed: string) {
  const [iv, head, tail, tag] = sealed.split('.').map((p) => Buffer.from(p, 'base64url'));
  const decipher = createDecipheriv('aes-256-gcm', key(), iv, { authTagLength: 16 });
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(head), decipher.update(tail), decipher.final()]).toString('utf8');
}
