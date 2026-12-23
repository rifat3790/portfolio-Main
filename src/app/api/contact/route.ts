import { NextRequest, NextResponse, after } from 'next/server';
import dbConnect from '@/lib/db';
import { getSite } from '@/lib/site';
import ContactMessage from '@/models/ContactMessage';
import { sendContactFormAutoResponderEmail, sendContactFormNotificationEmail } from '@/lib/emailService';

const LIMITS = { name: 100, email: 200, subject: 200, message: 5000 };

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const field = (key: keyof typeof LIMITS) => (typeof body[key] === 'string' ? body[key].trim().slice(0, LIMITS[key]) : '');
    const data = { name: field('name'), email: field('email'), subject: field('subject').replace(/\s+/g, ' '), message: field('message') };
    if (!data.name || !data.subject || !data.message) return NextResponse.json({ error: 'Fill in every field.' }, { status: 400 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });

    await dbConnect();
    await ContactMessage.create({ ...data, read: false });
    // The message is stored, so the visitor does not have to wait for the emails.
    after(async () => {
      const { settings, assetUrl } = await getSite();
      const owner = { name: settings.name, role: settings.role, email: settings.email, url: assetUrl };
      await Promise.allSettled([sendContactFormNotificationEmail(data), sendContactFormAutoResponderEmail({ ...data, owner })]);
    });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error('Contact POST error:', error);
    return NextResponse.json({ error: 'The message could not be sent. Try again.' }, { status: 500 });
  }
}
