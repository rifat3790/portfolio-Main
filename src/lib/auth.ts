import { createHash, timingSafeEqual } from 'crypto';
import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }
  return secret;
}

export interface DecodedToken {
  isAdmin: boolean;
  /** Set when the login was confirmed with a code. Sessions from before that do not count. */
  mfa: boolean;
  exp: number;
}

/** A session of 7 days. Only call this after the password and the code were both right. */
export function signToken(): string {
  return jwt.sign({ isAdmin: true, mfa: true }, getJwtSecret(), { expiresIn: '7d' });
}

export function verifyToken(token: string): DecodedToken | null {
  try {
    const session = jwt.verify(token, getJwtSecret()) as DecodedToken;
    return session.mfa === true ? session : null;
  } catch {
    return null;
  }
}

/** Constant-time comparison, so response times reveal nothing about the secret. */
export function sameSecret(a: string, b: string): boolean {
  const hash = (v: string) => createHash('sha256').update(v).digest();
  return timingSafeEqual(hash(a), hash(b));
}

/** The admin cookie, or the same token as a Bearer header for app clients. */
export function isAuthenticated(req: NextRequest): boolean {
  const token = req.cookies.get('admin_token')?.value ?? req.headers.get('authorization')?.replace(/^Bearer /, '');
  return !!token && !!verifyToken(token)?.isAdmin;
}
