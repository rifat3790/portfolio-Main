import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import VisitorLog from '@/models/VisitorLog';
import ContactMessage from '@/models/ContactMessage';
import Subscriber from '@/models/Subscriber';
import { ChatSession } from '@/models/Chat';
import { isAuthenticated } from '@/lib/auth';

const COUNTRY_FLAGS: Record<string, string> = {
  BD: '🇧🇩',
  US: '🇺🇸',
  GB: '🇬🇧',
  DE: '🇩🇪',
  CA: '🇨🇦',
  AU: '🇦🇺',
  IN: '🇮🇳',
  SG: '🇸🇬',
  AE: '🇦🇪',
  JP: '🇯🇵',
  FR: '🇫🇷',
  NL: '🇳🇱',
  SE: '🇸🇪',
  CH: '🇨🇭',
  BR: '🇧🇷',
  ZA: '🇿🇦',
};

export async function GET(req: NextRequest) {
  try {
    if (!isAuthenticated(req)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    // 1. Total counts from VisitorLog
    const totalLogs = await VisitorLog.countDocuments({});
    const totalPageviews = await VisitorLog.countDocuments({ action: 'pageview' });
    const distinctIps = await VisitorLog.distinct('ip');
    const totalVisitors = distinctIps.length;

    // 2. Real Country Aggregation Pipeline
    const countryAgg = await VisitorLog.aggregate([
      {
        $group: {
          _id: { country: '$country', code: '$countryCode' },
          visitors: { $addToSet: '$ip' },
          pageviews: { $sum: 1 },
        }
      },
      { $sort: { pageviews: -1 } }
    ]);

    const countryTraffic = countryAgg.map((c) => {
      const visitorCount = (c.visitors || []).length || 1;
      const pct = totalLogs > 0 ? Math.round(((c.pageviews / totalLogs) * 100) * 10) / 10 : 0;
      return {
        country: c._id.country || 'Bangladesh',
        code: c._id.code || 'BD',
        flag: COUNTRY_FLAGS[c._id.code] || '🇧🇩',
        visitors: visitorCount,
        percentage: pct,
        pageviews: c.pageviews,
      };
    });

    // 3. Real Click Telemetry Aggregation
    const clickAgg = await VisitorLog.aggregate([
      { $match: { action: { $ne: 'pageview' } } },
      {
        $group: {
          _id: '$action',
          count: { $sum: 1 },
        }
      },
      { $sort: { count: -1 } }
    ]);

    const ACTION_LABELS: Record<string, { label: string; category: string }> = {
      click_project: { label: 'Featured Project Details Modal View', category: 'Portfolio' },
      download_cv: { label: 'Download CV / Resume PDF', category: 'Hero & Bio' },
      open_chat: { label: 'Open AI Assistant Chat Drawer', category: 'AI Copilot' },
      submit_contact: { label: 'Contact Form Message Submit', category: 'Conversion' },
      click_github: { label: 'GitHub Profile Link Click', category: 'Socials' },
      click_linkedin: { label: 'LinkedIn Profile Link Click', category: 'Socials' },
      click_service: { label: 'Service Inquiry CTA Click', category: 'Services' },
    };

    const clickTelemetry = clickAgg.map((cl) => {
      const info = ACTION_LABELS[cl._id] || { label: cl._id, category: 'General' };
      return {
        actionName: info.label,
        category: info.category,
        clickCount: cl.count,
        trend: '+100% real DB',
      };
    });

    // 4. Real Device & Browser Aggregations
    const deviceAgg = await VisitorLog.aggregate([
      { $group: { _id: '$device', count: { $sum: 1 } } }
    ]);

    const browserAgg = await VisitorLog.aggregate([
      { $group: { _id: '$browser', count: { $sum: 1 } } }
    ]);

    let desktopCount = 0;
    let mobileCount = 0;
    let tabletCount = 0;

    deviceAgg.forEach((d) => {
      if (d._id === 'Desktop') desktopCount = d.count;
      if (d._id === 'Mobile') mobileCount = d.count;
      if (d._id === 'Tablet') tabletCount = d.count;
    });

    const totalDevices = (desktopCount + mobileCount + tabletCount) || 1;
    const deviceMetrics = {
      desktop: Math.round((desktopCount / totalDevices) * 100),
      mobile: Math.round((mobileCount / totalDevices) * 100),
      tablet: Math.round((tabletCount / totalDevices) * 100),
      browsers: browserAgg.map((b) => ({
        name: b._id || 'Chrome',
        ratio: Math.round((b.count / totalLogs) * 100) || 0,
        color: b._id === 'Chrome' ? '#4285F4' : b._id === 'Safari' ? '#00C7FF' : b._id === 'Firefox' ? '#FF7139' : '#0078D4',
      }))
    };

    // 5. Fetch Real Captured Emails from Messages, Newsletter, Chat
    const messages = await ContactMessage.find({}).lean();
    const subscribers = await Subscriber.find({}).lean();
    const chats = await ChatSession.find({}).lean();

    const leadsMap = new Map<string, any>();

    messages.forEach((m: any) => {
      if (m.email) {
        const key = m.email.toLowerCase().trim();
        leadsMap.set(key, {
          id: m._id.toString(),
          email: m.email,
          name: m.name || 'Contact Visitor',
          source: 'Contact Form',
          date: m.createdAt ? new Date(m.createdAt).toISOString() : new Date().toISOString(),
          domain: m.email.split('@')[1] || 'unknown',
          status: 'Active Lead',
        });
      }
    });

    subscribers.forEach((s: any) => {
      if (s.email) {
        const key = s.email.toLowerCase().trim();
        if (!leadsMap.has(key)) {
          leadsMap.set(key, {
            id: s._id.toString(),
            email: s.email,
            name: 'Newsletter Subscriber',
            source: 'Newsletter Subscriber',
            date: s.createdAt ? new Date(s.createdAt).toISOString() : new Date().toISOString(),
            domain: s.email.split('@')[1] || 'unknown',
            status: 'Subscriber',
          });
        }
      }
    });

    chats.forEach((c: any) => {
      if (c.userEmail) {
        const key = c.userEmail.toLowerCase().trim();
        if (!leadsMap.has(key)) {
          leadsMap.set(key, {
            id: c._id.toString(),
            email: c.userEmail,
            name: c.userName || 'AI Chat Visitor',
            source: 'AI Chat Guest',
            date: c.createdAt ? new Date(c.createdAt).toISOString() : new Date().toISOString(),
            domain: c.userEmail.split('@')[1] || 'unknown',
            status: 'Verified',
            messageCount: (c.messages || []).length,
          });
        }
      }
    });

    const emailLeads = Array.from(leadsMap.values());

    return NextResponse.json({
      kpiMetrics: {
        totalVisitors: totalVisitors > 0 ? totalVisitors : 1,
        totalPageviews: totalPageviews > 0 ? totalPageviews : 1,
        conversionRate: totalVisitors > 0 ? Math.round(((emailLeads.length / totalVisitors) * 100) * 10) / 10 : 0,
        activeChatCount: chats.length,
        contactMessageCount: messages.length,
        newsletterCount: subscribers.length,
      },
      countryTraffic,
      clickTelemetry,
      deviceMetrics,
      emailLeads,
    });

  } catch (error) {
    console.error('Error fetching visitor analytics:', error);
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
}
