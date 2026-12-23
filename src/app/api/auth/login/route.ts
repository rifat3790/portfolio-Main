import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { UserError } from '@/lib/api';
import { sameSecret, signToken } from '@/lib/auth';
import { checkCode } from '@/lib/two-factor';

/** Password first, then a code from the authenticator app. Only both together give a session. */
export async function POST(req: NextRequest) {
  try {
    const { email, password, code, setup } = await req.json();
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new UserError('Admin credentials are not set on the server.', 500);

    // The wallet asks for the password only and sends no email.
    const emailOk = email === undefined || sameSecret(String(email).trim().toLowerCase(), ADMIN_EMAIL.toLowerCase());
    if (!sameSecret(String(password ?? ''), ADMIN_PASSWORD) || !emailOk) throw new UserError('The email or password is wrong.', 401);

    const next = await checkCode(String(code ?? '').replace(/\D/g, ''), typeof setup === 'string' ? setup : undefined);
    if (next) return NextResponse.json(next);

    (await cookies()).set('admin_token', signToken(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof UserError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error('Login API error:', error);
    return NextResponse.json({ error: 'The server could not finish this. Try again.' }, { status: 500 });
  }
}
