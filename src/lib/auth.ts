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
  exp: number;
}

export function signToken(): string {
  // Signs token valid for 7 days
  return jwt.sign({ isAdmin: true }, getJwtSecret(), { expiresIn: '7d' });
}

export function verifyToken(token: string): DecodedToken | null {
  try {
    return jwt.verify(token, getJwtSecret()) as DecodedToken;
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
