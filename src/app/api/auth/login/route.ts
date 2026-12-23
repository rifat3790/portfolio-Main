import { NextRequest, NextResponse } from 'next/server';
import { sameSecret, signToken } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
      return NextResponse.json(
        { error: 'Admin credentials are not set on the server. Contact administrator.' },
        { status: 500 }
      );
    }

    // The wallet app asks for the password only and sends no email.
    const emailOk = email === undefined || sameSecret(String(email).trim().toLowerCase(), adminEmail.toLowerCase());
    if (!sameSecret(String(password ?? ''), adminPassword) || !emailOk) {
      return NextResponse.json(
        { error: 'The email or password is wrong.' },
        { status: 401 }
      );
    }

    const token = signToken();
    const cookieStore = await cookies();
    cookieStore.set('admin_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });

    return NextResponse.json({ success: true, message: 'Logged in successfully' });
  } catch (error) {
    console.error('Login API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
