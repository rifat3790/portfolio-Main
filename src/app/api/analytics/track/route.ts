import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import VisitorLog from '@/models/VisitorLog';

// Helper to map country codes to full country names
const COUNTRY_MAP: Record<string, string> = {
  BD: 'Bangladesh',
  US: 'United States',
  GB: 'United Kingdom',
  DE: 'Germany',
  CA: 'Canada',
  AU: 'Australia',
  IN: 'India',
  SG: 'Singapore',
  AE: 'United Arab Emirates',
  JP: 'Japan',
  FR: 'France',
  NL: 'Netherlands',
  SE: 'Sweden',
  CH: 'Switzerland',
  BR: 'Brazil',
  ZA: 'South Africa',
};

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
    const countryCode = (vercelCountry ? vercelCountry.toUpperCase() : 'BD');
    const country = COUNTRY_MAP[countryCode] || 'Bangladesh';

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

    const action = data.action || 'pageview';
    const pageUrl = data.pageUrl || '/';

    const log = await VisitorLog.create({
      ip,
      country,
      countryCode,
      pageUrl,
      userAgent,
      device,
      browser,
      action,
      metadata: data.metadata || {},
    });

    return NextResponse.json({ success: true, id: log._id });
  } catch (error) {
    console.error('Error logging visitor telemetry:', error);
    return NextResponse.json({ error: 'Failed to record analytics' }, { status: 500 });
  }
}
