import { createHmac, randomBytes } from 'crypto';
import jwt from 'jsonwebtoken';
import { renderSVG } from 'uqr';
import AdminAuth from '@/models/AdminAuth';
import { UserError } from './api';
import { sameSecret } from './auth';
import { decrypt, encrypt } from './cryptoService';
import dbConnect from './db';

/** Codes from an authenticator app (TOTP, RFC 6238): 6 digits, new every 30 seconds. */
const ID = 'admin', MAX_TRIES = 5, LOCK_MINUTES = 15;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

const toBase32 = (bytes: Buffer) => [...bytes].map((b) => b.toString(2).padStart(8, '0')).join('').match(/.{5}/g)!.map((bits) => ALPHABET[parseInt(bits, 2)]).join('');
const fromBase32 = (text: string) => Buffer.from([...text].map((c) => ALPHABET.indexOf(c).toString(2).padStart(5, '0')).join('').match(/.{8}/g)!.map((bits) => parseInt(bits, 2)));

export function codeAt(secret: string, step: number) {
  const count = Buffer.alloc(8);
  count.writeBigUInt64BE(BigInt(step));
  const hash = createHmac('sha1', fromBase32(secret)).update(count).digest();
  return String((hash.readUInt32BE(hash[19] & 15) & 0x7fffffff) % 1e6).padStart(6, '0');
}
/** The step a code belongs to. One step to either side is allowed, for clocks that differ a little. */
function stepOf(secret: string, code: string) {
  const now = Math.floor(Date.now() / 30_000);
  return [now, now - 1, now + 1].find((step) => sameSecret(codeAt(secret, step), code));
}

/** The key for a new authenticator app. It is only saved once a code from the app proves that it was scanned. */
function newSetup() {
  const secret = toBase32(randomBytes(20));
  const uri = `otpauth://totp/${encodeURIComponent('Rifat Admin')}:admin?secret=${secret}&issuer=${encodeURIComponent('Rifat Admin')}`;
  return { step: 'setup' as const, key: secret, uri, qr: `data:image/svg+xml,${encodeURIComponent(renderSVG(uri, { border: 2 }))}`, setup: jwt.sign({ setup: secret }, process.env.JWT_SECRET!, { expiresIn: '15m' }) };
}

/** Runs after the password was right. Returns what is still needed, or nothing when the code was accepted. */
export async function checkCode(code: string, setup?: string) {
  await dbConnect();
  const saved = await AdminAuth.findById(ID).lean();

  if (!saved) {
    if (!setup) return newSetup();
    let secret: string | undefined;
    try { secret = (jwt.verify(setup, process.env.JWT_SECRET!) as { setup?: string }).setup; } catch { /* expired or changed */ }
    if (!secret) throw new UserError('This QR code is too old. Go back and scan a new one.', 401);
    const step = stepOf(secret, code);
    if (step === undefined) throw new UserError('That code is not right. Type the one your app shows now.', 401);
    // The fixed id lets only one app be connected, also when two people try at once.
    try { await AdminAuth.create({ _id: ID, secret: encrypt(secret), lastStep: step }); } catch (e) {
      if ((e as { code?: number }).code === 11000) throw new UserError('An authenticator is already connected. Go back and use its code.', 409);
      throw e;
    }
    return;
  }

  if (!code) return { step: 'code' as const };
  // Counted before the code is checked, so many guesses at once do not get around the limit.
  const now = new Date(), wait = () => new UserError(`Too many wrong codes. Try again in ${LOCK_MINUTES} minutes.`, 429);
  const auth = await AdminAuth.findOneAndUpdate({ _id: ID, lockedUntil: { $not: { $gt: now } } }, { $inc: { tries: 1 } }, { returnDocument: 'after' }).lean();
  if (!auth) throw wait();
  if (auth.tries > MAX_TRIES) {
    await AdminAuth.updateOne({ _id: ID }, { lockedUntil: new Date(+now + LOCK_MINUTES * 60_000), tries: 0 });
    throw wait();
  }
  let secret: string;
  try { secret = decrypt(auth.secret); } catch { throw new UserError('This server cannot read the saved authenticator. Its JWT_SECRET is not the one it was connected with.', 500); }
  const step = stepOf(secret, code);
  if (step === undefined) throw new UserError('That code is not right. Type the one your app shows now.', 401);
  const used = await AdminAuth.updateOne({ _id: ID, lastStep: { $lt: step } }, { lastStep: step, tries: 0 });
  if (!used.modifiedCount) throw new UserError('That code was already used. Wait for the next one.', 401);
}
