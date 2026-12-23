import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import VisitorLog from '@/models/VisitorLog';

const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const data = await req.json().catch(() => ({}));

    // Extract headers for location & telemetry
    const forwardedFor = req.headers.get('x-forwarded-for');
    const realIp = req.headers.get('x-real-ip');
    const ip = (forwardedFor ? forwardedFor.split(',')[0] : realIp) || '127.0.0.1';

    // Extract Edge Country Code from Vercel / Cloudflare headers
    const vercelCountry = req.headers.get('x-vercel-ip-country') || req.headers.get('cf-ipcountry');
    const countryCode = /^[A-Za-z]{2}$/.test(vercelCountry ?? '') ? vercelCountry!.toUpperCase() : '';
    const country = (countryCode && countryNames.of(countryCode)) || 'Unknown';

    const userAgent = req.headers.get('user-agent') || '';

    // Device parsing
    let device: 'Desktop' | 'Mobile' | 'Tablet' = 'Desktop';
    if (/tablet|ipad|playbook|silk/i.test(userAgent)) {
      device = 'Tablet';
    } else if (/Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle/i.test(userAgent)) {
      device = 'Mobile';
    }

    // Browser parsing
    let browser: 'Chrome' | 'Safari' | 'Firefox' | 'Edge' | 'Other' = 'Chrome';
    if (/edg/i.test(userAgent)) {
      browser = 'Edge';
    } else if (/firefox|fxios/i.test(userAgent)) {
      browser = 'Firefox';
    } else if (/safari/i.test(userAgent) && !/chrome/i.test(userAgent)) {
      browser = 'Safari';
    } else if (/chrome|chromium|crios/i.test(userAgent)) {
      browser = 'Chrome';
    } else {
      browser = 'Other';
    }

    const action = String(data.action || 'pageview').slice(0, 40);
    const pageUrl = String(data.pageUrl || '/').slice(0, 300);

    const log = await VisitorLog.create({
      ip,
      country,
      countryCode,
      pageUrl,
      userAgent,
      device,
      browser,
      action,
      metadata: { title: String(data.metadata?.title ?? '').slice(0, 200) },
    });

    return NextResponse.json({ success: true, id: log._id });
  } catch (error) {
    console.error('Error logging visitor telemetry:', error);
    return NextResponse.json({ error: 'Failed to record analytics' }, { status: 500 });
  }
}
