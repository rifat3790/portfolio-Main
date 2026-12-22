'use client';

import React, { useState, useEffect } from 'react';
import { 
  BarChart3, Globe, Mail, Eye, MousePointerClick, Users, TrendingUp, RefreshCw,
  Search, Shield, Laptop, Smartphone, Tablet, ExternalLink, Calendar,
  Activity, Award, Sparkles, Filter, CheckCircle2, MessageSquare, Send
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import styles from '../admin.module.css';

interface IEmailLead {
  id: string;
  email: string;
  name?: string;
  source: 'Contact Form' | 'Newsletter Subscriber' | 'AI Chat Guest';
  date: string;
  domain: string;
  status: 'Verified' | 'Active Lead' | 'Subscriber';
  messageCount?: number;
}

interface ICountryTraffic {
  country: string;
  code: string;
  flag: string;
  visitors: number;
  percentage: number;
  pageviews: number;
}

interface IClickTelemetry {
  actionName: string;
  category: string;
  clickCount: number;
  trend: string;
}

interface IDeviceMetrics {
  desktop: number;
  mobile: number;
  tablet: number;
  browsers: { name: string; ratio: number; color: string }[];
}

export default function VisitorAnalyticsManager({ showToast }: { showToast: (msg: string, type?: 'success' | 'error' | 'info') => void }) {
  const [loading, setLoading] = useState(true);
  const [emailLeads, setEmailLeads] = useState<IEmailLead[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSourceFilter, setSelectedSourceFilter] = useState<string>('All');
  const [analyticsTimeframe, setAnalyticsTimeframe] = useState<'24h' | '7d' | '30d' | 'all'>('30d');

  // KPI Metrics State (100% Dynamic MongoDB Data)
  const [kpiMetrics, setKpiMetrics] = useState({
    totalVisitors: 0,
    totalPageviews: 0,
    conversionRate: 0,
    activeChatCount: 0,
    contactMessageCount: 0,
    newsletterCount: 0,
  });

  // Country Traffic Distribution (100% Dynamic MongoDB Data)
  const [countryTraffic, setCountryTraffic] = useState<ICountryTraffic[]>([]);

  // Click & Action Telemetry (100% Dynamic MongoDB Data)
  const [clickTelemetry, setClickTelemetry] = useState<IClickTelemetry[]>([]);

  // Device & Browser Ratios (100% Dynamic MongoDB Data)
  const [deviceMetrics, setDeviceMetrics] = useState<IDeviceMetrics>({
    desktop: 0,
    mobile: 0,
    tablet: 0,
    browsers: []
  });

  const fetchAnalyticsData = async () => {
    setLoading(true);
    try {
      // Call 100% Real Database Analytics Endpoint
      const res = await fetch('/api/admin/visitor-analytics');
      if (res.ok) {
        const data = await res.json();
        setKpiMetrics(data.kpiMetrics || {
          totalVisitors: 0,
          totalPageviews: 0,
          conversionRate: 0,
          activeChatCount: 0,
          contactMessageCount: 0,
          newsletterCount: 0,
        });
        setCountryTraffic(data.countryTraffic || []);
        setClickTelemetry(data.clickTelemetry || []);
        setDeviceMetrics(data.deviceMetrics || { desktop: 0, mobile: 0, tablet: 0, browsers: [] });
        setEmailLeads(data.emailLeads || []);
      } else {
        showToast('Failed to load real database analytics', 'error');
      }
    } catch (err) {
      console.error('Error loading analytics data:', err);
      showToast('Error connecting to database analytics server', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  const filteredEmailLeads = emailLeads.filter(lead => {
    const matchesSource = selectedSourceFilter === 'All' || lead.source === selectedSourceFilter;
    const matchesQuery = lead.email.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (lead.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.domain.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSource && matchesQuery;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Top Header Banner */}
      <div className={styles.walletCard} style={{ background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.8) 0%, rgba(30, 41, 59, 0.5) 100%)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '16px', padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(0, 229, 255, 0.15)', border: '1px solid rgba(0, 229, 255, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#00e5ff' }}>
                <BarChart3 size={24} />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 900, color: '#fff' }}>100% Real Audience & Visitor Intelligence</h2>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  MongoDB ডেটাবেজ ও Vercel Edge IP হরাইজন থেকে ১০০% আসল ট্রাফিক, ইমেইল লিড ও ইউজার ক্লিক অ্যানালিটিক্স।
                </p>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', background: 'rgba(7, 8, 15, 0.6)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '8px', padding: '3px' }}>
              {(['24h', '7d', '30d', 'all'] as const).map(tf => (
                <button
                  key={tf}
                  onClick={() => setAnalyticsTimeframe(tf)}
                  style={{
                    background: analyticsTimeframe === tf ? 'var(--accent-gold)' : 'transparent',
                    color: analyticsTimeframe === tf ? '#000' : 'var(--text-secondary)',
                    border: 'none',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {tf.toUpperCase()}
                </button>
              ))}
            </div>

            <button
              onClick={fetchAnalyticsData}
              disabled={loading}
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#fff',
                padding: '8px 14px',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh Live DB
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div style={{ background: 'rgba(15, 23, 42, 0.5)', border: '1px solid rgba(0, 229, 255, 0.2)', borderRadius: '14px', padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '0.78rem', color: '#00e5ff', fontWeight: 600 }}>Total Visitors (ইউনিক ভিজিটর)</span>
            <Users size={18} style={{ color: '#00e5ff' }} />
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#fff' }}>{kpiMetrics.totalVisitors.toLocaleString()}</div>
          <div style={{ fontSize: '0.72rem', color: '#10b981', marginTop: '4px', fontWeight: 600 }}>✓ Real IP Telemetry</div>
        </div>

        <div style={{ background: 'rgba(15, 23, 42, 0.5)', border: '1px solid rgba(245, 158, 11, 0.2)', borderRadius: '14px', padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '0.78rem', color: '#fbbf24', fontWeight: 600 }}>Total Pageviews & Hits</span>
            <Eye size={18} style={{ color: '#fbbf24' }} />
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#fff' }}>{kpiMetrics.totalPageviews.toLocaleString()}</div>
          <div style={{ fontSize: '0.72rem', color: '#fbbf24', marginTop: '4px', fontWeight: 600 }}>⚡ Real DB logs</div>
        </div>

        <div style={{ background: 'rgba(15, 23, 42, 0.5)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: '14px', padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '0.78rem', color: '#34d399', fontWeight: 600 }}>Captured Email Leads</span>
            <Mail size={18} style={{ color: '#34d399' }} />
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#fff' }}>{emailLeads.length}</div>
          <div style={{ fontSize: '0.72rem', color: '#34d399', marginTop: '4px', fontWeight: 600 }}>
            {kpiMetrics.contactMessageCount} Messages • {kpiMetrics.newsletterCount} Subs
          </div>
        </div>

        <div style={{ background: 'rgba(15, 23, 42, 0.5)', border: '1px solid rgba(129, 140, 248, 0.2)', borderRadius: '14px', padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '0.78rem', color: '#818cf8', fontWeight: 600 }}>AI Chat Sessions Logged</span>
            <MessageSquare size={18} style={{ color: '#818cf8' }} />
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#fff' }}>{kpiMetrics.activeChatCount}</div>
          <div style={{ fontSize: '0.72rem', color: '#818cf8', marginTop: '4px', fontWeight: 600 }}>💬 Real AI conversations</div>
        </div>
      </div>

      {/* Main Analytics Content Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        
        {/* 🌐 Geographic Country Distribution */}
        <div className={styles.walletCard} style={{ background: 'rgba(15, 23, 42, 0.4)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Globe size={18} style={{ color: '#00e5ff' }} /> Geographic Traffic Breakdown (কোন দেশ থেকে ভিজিট)
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Vercel Edge IP</span>
          </div>

          {countryTraffic.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)', background: 'rgba(7, 8, 15, 0.2)', borderRadius: '8px' }}>
              <Globe size={28} style={{ opacity: 0.5, marginBottom: '6px' }} />
              <p style={{ margin: 0, fontSize: '0.82rem' }}>এখনও কোনো ভিজিটর ডেটা ডেটাবেজে লগ হয়নি। নতুন ভিজিটর এলেই এখানে রিয়েল ডাটা শো করবে।</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {countryTraffic.map((c) => (
                <div key={c.code} style={{ background: 'rgba(7, 8, 15, 0.4)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '10px', padding: '12px 14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', marginBottom: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#fff' }}>
                      <span style={{ fontSize: '1.2rem' }}>{c.flag}</span>
                      <span>{c.country}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>{c.visitors.toLocaleString()} visitors</span>
                      <span style={{ fontWeight: 800, color: '#00e5ff' }}>{c.percentage}%</span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div style={{ height: '6px', width: '100%', background: 'rgba(255,255,255,0.06)', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${Math.max(c.percentage, 5)}%`, background: 'linear-gradient(90deg, #00e5ff 0%, #3b82f6 100%)', borderRadius: '3px', transition: 'width 0.5s ease' }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ⚡ User Action & Click Telemetry */}
        <div className={styles.walletCard} style={{ background: 'rgba(15, 23, 42, 0.4)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MousePointerClick size={18} style={{ color: '#fbbf24' }} /> User Clicks & Action Telemetry (কতটা ক্লিক হচ্ছে)
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Live Action Events</span>
          </div>

          {clickTelemetry.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)', background: 'rgba(7, 8, 15, 0.2)', borderRadius: '8px' }}>
              <MousePointerClick size={28} style={{ opacity: 0.5, marginBottom: '6px' }} />
              <p style={{ margin: 0, fontSize: '0.82rem' }}>ইউজার বাটনে ক্লিক করার সাথে সাথে রিয়েল ইভেন্ট ক্লিক ডেটা এখানে দেখা যাবে।</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {clickTelemetry.map((click, idx) => (
                <div key={idx} style={{ background: 'rgba(7, 8, 15, 0.4)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '10px', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: '#fff', fontSize: '0.85rem' }}>{click.actionName}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>Category: {click.category}</div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 900, color: '#fbbf24', fontSize: '0.98rem' }}>{click.clickCount.toLocaleString()} clicks</div>
                    <div style={{ fontSize: '0.68rem', color: '#10b981', fontWeight: 700 }}>Real DB Event</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* ✉️ User Email Intelligence & Leads Table */}
      <div className={styles.walletCard} style={{ background: 'rgba(15, 23, 42, 0.4)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Mail size={20} style={{ color: '#34d399' }} /> User Email & Contact Intelligence (কোন ইমেইল থেকে যোগাযোগ)
            </h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              কন্টাক্ট মেসেজ, নিউজলেটার সাবস্ক্রিপশন এবং AI চ্যাটবট ডেটাবেজ থেকে আসল সংগৃহীত ভিজিটর ইমেইল লিস্ট।
            </p>
          </div>

          {/* Search & Source Filters */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '4px', background: 'rgba(7, 8, 15, 0.6)', padding: '3px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)' }}>
              {['All', 'Contact Form', 'Newsletter Subscriber', 'AI Chat Guest'].map(src => (
                <button
                  key={src}
                  onClick={() => setSelectedSourceFilter(src)}
                  style={{
                    background: selectedSourceFilter === src ? 'rgba(52, 211, 153, 0.2)' : 'transparent',
                    color: selectedSourceFilter === src ? '#34d399' : 'var(--text-secondary)',
                    border: selectedSourceFilter === src ? '1px solid #34d399' : 'none',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {src === 'All' ? 'All Leads' : src.replace(' Subscriber', '').replace(' Guest', '')}
                </button>
              ))}
            </div>

            <input
              type="text"
              placeholder="Search email, name or domain..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{
                background: '#07070b',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '8px',
                padding: '6px 12px',
                color: '#fff',
                fontSize: '0.8rem',
                minWidth: '220px'
              }}
            />
          </div>
        </div>

        {/* Email Leads Table */}
        {filteredEmailLeads.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)', background: 'rgba(7, 8, 15, 0.2)', borderRadius: '10px', border: '1px dashed rgba(255,255,255,0.05)' }}>
            <Mail size={32} style={{ color: 'var(--text-muted)', marginBottom: '8px', opacity: 0.5 }} />
            <p style={{ margin: 0, fontSize: '0.85rem' }}>এখনও ডেটাবেজে কোনো রিয়েল ইমেইল সংগৃহীত হয়নি।</p>
          </div>
        ) : (
          <div className={styles.walletTableWrapper}>
            <table style={{ width: '100%', minWidth: '600px', borderCollapse: 'collapse', fontSize: '0.82rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-secondary)', background: 'rgba(15, 23, 42, 0.5)' }}>
                  <th style={{ padding: '10px 12px' }}>Visitor Name & Email</th>
                  <th style={{ padding: '10px 12px' }}>Email Provider</th>
                  <th style={{ padding: '10px 12px' }}>Channel Source</th>
                  <th style={{ padding: '10px 12px' }}>Recorded Date</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmailLeads.map((lead) => (
                  <tr key={lead.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                    <td style={{ padding: '12px' }}>
                      <div style={{ fontWeight: 800, color: '#fff' }}>{lead.email}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{lead.name}</div>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', padding: '2px 8px', borderRadius: '4px', fontSize: '0.72rem', color: '#a5b4fc', fontWeight: 600 }}>
                        @{lead.domain}
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span style={{
                        background: lead.source === 'Contact Form' ? 'rgba(52, 211, 153, 0.15)' : lead.source === 'Newsletter Subscriber' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(129, 140, 248, 0.15)',
                        color: lead.source === 'Contact Form' ? '#34d399' : lead.source === 'Newsletter Subscriber' ? '#fbbf24' : '#818cf8',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        fontSize: '0.72rem',
                        fontWeight: 700
                      }}>
                        {lead.source}
                      </span>
                    </td>
                    <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>
                      {new Date(lead.date).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '2px 8px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700 }}>
                        ✓ {lead.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Device & Technology Ratio Section */}
      <div className={styles.walletCard} style={{ background: 'rgba(15, 23, 42, 0.4)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '20px' }}>
        <h3 style={{ margin: '0 0 16px 0', fontSize: '1.05rem', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Laptop size={18} style={{ color: '#818cf8' }} /> Real Device & Technology Matrix
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
          {/* Devices */}
          <div style={{ background: 'rgba(7, 8, 15, 0.4)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '12px', padding: '16px' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '12px', fontWeight: 600 }}>Device Distribution Ratio</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#fff' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Laptop size={14} /> Desktop</span>
                <strong style={{ color: '#38bdf8' }}>{deviceMetrics.desktop}%</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#fff' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Smartphone size={14} /> Mobile Phone</span>
                <strong style={{ color: '#fbbf24' }}>{deviceMetrics.mobile}%</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#fff' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Tablet size={14} /> Tablet / iPad</span>
                <strong style={{ color: '#a5b4fc' }}>{deviceMetrics.tablet}%</strong>
              </div>
            </div>
          </div>

          {/* Browsers */}
          <div style={{ background: 'rgba(7, 8, 15, 0.4)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '12px', padding: '16px' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '12px', fontWeight: 600 }}>Browser Ratio Breakdown</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {deviceMetrics.browsers.length === 0 ? (
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>No browser data logged yet</div>
              ) : (
                deviceMetrics.browsers.map(b => (
                  <div key={b.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', color: '#fff' }}>
                    <span>{b.name}</span>
                    <strong style={{ color: b.color }}>{b.ratio}%</strong>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
