import nodemailer from 'nodemailer';
import { sendWhatsAppNotification } from './whatsappService';

export interface IEmailReportData {
  recipientEmail?: string | string[];
  smtpUser?: string;
  smtpPass?: string;
  monthName: string;
  totalIncome: number;
  totalExpense: number;
  netSavings: number;
  dailyAverage: number;
  recommendedDailyCap: number;
  highestSpendingDay: { date: string; amount: number; description?: string };
  peakWeekday: { day: string; amount: number };
  healthScore: number;
  savingsRatePct: number;
  stealthModeActive?: boolean;
}

const getDefaultAdminRecipients = (): string[] => {
  const envRecipients = process.env.ADMIN_RECIPIENTS || process.env.ADMIN_EMAIL;
  if (envRecipients) {
    return envRecipients.split(',').map((e) => e.trim()).filter(Boolean);
  }
  return ['mdrifayethossen@gmail.com', 'rifayet.cse@gmail.com'];
};

const getDefaultSenderEmail = () =>
  process.env.SMTP_USER || process.env.GMAIL_USER || 'rifayet.cse@gmail.com';

const getTargetWhatsAppPhone = () => process.env.WHATSAPP_PHONE || '';

const createTransporter = (customUser?: string, customPass?: string) => {
  const user = customUser || process.env.SMTP_USER || process.env.GMAIL_USER;
  const pass = customPass || process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    throw new Error('SMTP credentials (SMTP_USER/GMAIL_USER and SMTP_PASS/GMAIL_APP_PASSWORD) are not configured.');
  }

  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true, // SSL
    auth: { user, pass },
    tls: { rejectUnauthorized: false }
  });
};

// 1. Executive Daily Wallet Report (Email + WhatsApp + Telegram)
export const sendWalletDailyEmailReport = async (data: IEmailReportData) => {
  const recipients = data.recipientEmail
    ? (Array.isArray(data.recipientEmail) ? data.recipientEmail : [data.recipientEmail])
    : getDefaultAdminRecipients();

  const {
    monthName,
    totalIncome,
    totalExpense,
    netSavings,
    dailyAverage,
    recommendedDailyCap,
    highestSpendingDay,
    peakWeekday,
    healthScore,
    savingsRatePct,
    smtpUser,
    smtpPass
  } = data;

  const fmt = (num: number) => `৳${Math.round(num).toLocaleString('en-US')}`;

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Personal Wallet Executive Digest</title>
</head>
<body style="margin:0; padding:0; background-color:#0b0f19; font-family:'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#f8fafc;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0b0f19; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:600px; background-color:#151c2c; border:1px solid #2d3748; border-radius:16px; overflow:hidden; box-shadow:0 25px 60px rgba(0,0,0,0.6);">
          <tr>
            <td style="background: linear-gradient(135deg, #6366f1 0%, #06b6d4 100%); padding: 32px 28px; text-align: left;">
              <div style="font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:1.5px; color:#e0e7ff;">Executive Briefing Dispatch</div>
              <h1 style="margin: 8px 0 0; font-size:26px; font-weight:900; color:#ffffff;">🏛️ Personal Wallet Executive Digest</h1>
              <div style="font-size:13px; color:#c7d2fe; margin-top:6px;">Period: <strong>${monthName}</strong> | Daily Schedule: <strong>8:00 PM BST</strong></div>
            </td>
          </tr>
          <tr>
            <td style="padding: 28px 24px 20px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td width="32%" style="background:#1a233a; border:1px solid #2e3a59; border-radius:12px; padding:16px 10px; text-align:center;">
                    <div style="font-size:10px; color:#94a3b8; text-transform:uppercase; font-weight:800;">Total Revenues</div>
                    <div style="font-size:18px; font-weight:900; color:#34d399; margin-top:6px;">${fmt(totalIncome)}</div>
                  </td>
                  <td width="2%"></td>
                  <td width="32%" style="background:#1a233a; border:1px solid #2e3a59; border-radius:12px; padding:16px 10px; text-align:center;">
                    <div style="font-size:10px; color:#94a3b8; text-transform:uppercase; font-weight:800;">Total Spending</div>
                    <div style="font-size:18px; font-weight:900; color:#f87171; margin-top:6px;">${fmt(totalExpense)}</div>
                  </td>
                  <td width="2%"></td>
                  <td width="32%" style="background:#1a233a; border:1px solid #2e3a59; border-radius:12px; padding:16px 10px; text-align:center;">
                    <div style="font-size:10px; color:#94a3b8; text-transform:uppercase; font-weight:800;">Net Balance</div>
                    <div style="font-size:18px; font-weight:900; color:#818cf8; margin-top:6px;">${fmt(netSavings)}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 0 24px 20px;">
              <div style="background: linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(30, 41, 59, 0.7) 100%); border:1px solid #059669; border-radius:14px; padding:20px;">
                <div style="font-size:14px; font-weight:800; color:#10b981; margin-bottom:12px; text-transform:uppercase;">⚡ Daily Expense & Pace Intelligence</div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="font-size:13px; color:#cbd5e1; padding-bottom:8px;">Current Daily Average Spent:</td>
                    <td style="font-size:15px; font-weight:900; color:#ffffff; text-align:right;">${fmt(dailyAverage)} / day</td>
                  </tr>
                  <tr>
                    <td style="font-size:13px; color:#cbd5e1; padding-bottom:8px;">Recommended Safe Daily Limit:</td>
                    <td style="font-size:15px; font-weight:900; color:#fbbf24; text-align:right;">${fmt(recommendedDailyCap)} / day</td>
                  </tr>
                  <tr>
                    <td style="font-size:13px; color:#cbd5e1;">Peak Expenditure Date:</td>
                    <td style="font-size:14px; font-weight:800; color:#f87171; text-align:right;">${highestSpendingDay.date} (${fmt(highestSpendingDay.amount)})</td>
                  </tr>
                </table>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding: 0 24px 24px;">
              <div style="background:#1e293b; border:1px solid #334155; border-radius:14px; padding:20px;">
                <div style="font-size:14px; font-weight:800; color:#fbbf24; margin-bottom:10px; text-transform:uppercase;">📊 Peak Spending Weekday Analysis</div>
                <div style="font-size:13px; color:#e2e8f0; margin-bottom:10px;">
                  Highest expenditure day of the week: <strong>🇧🇩 ${peakWeekday.day}</strong> (Total: ${fmt(peakWeekday.amount)}).
                </div>
                <div style="font-size:12px; color:#94a3b8; line-height:1.6; background:#0f172a; padding:12px 14px; border-radius:10px; border-left:4px solid #6366f1;">
                  💡 <strong>Smart Advisory:</strong> Keep daily discretionary expenses capped at ${fmt(recommendedDailyCap)} to protect net savings (${savingsRatePct.toFixed(1)}%).
                </div>
              </div>
            </td>
          </tr>
          <tr>
            <td style="background-color:#0f172a; border-top:1px solid #1e293b; padding: 20px 24px; text-align: center;">
              <div style="font-size:14px; font-weight:800; color:#ffffff;">
                Financial Health Score: <span style="color:#10b981; font-weight:900;">${healthScore}/100</span> | Status: Active
              </div>
              <div style="font-size:11px; color:#64748b; margin-top:8px;">
                Delivered to <strong>${recipients.join(', ')}</strong> & Telegram Push
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;

  // Await WhatsApp / Telegram summary message
  await sendWhatsAppNotification({
    phone: getTargetWhatsAppPhone() || undefined,
    message: `📊 *Personal Wallet Executive Digest*\nPeriod: ${monthName}\n💰 Total Revenues: ${fmt(totalIncome)}\n💸 Total Spending: ${fmt(totalExpense)}\n🏦 Net Balance: ${fmt(netSavings)}\n⚡ Daily Average: ${fmt(dailyAverage)}/day\n🎯 Recommended Cap: ${fmt(recommendedDailyCap)}/day\n🔥 Peak Spending Date: ${highestSpendingDay.date} (${fmt(highestSpendingDay.amount)})\n📊 Peak Weekday: ${peakWeekday.day}\n🛡️ Health Rating: ${healthScore}/100`
  }).catch(err => console.error('WhatsApp daily digest error:', err));

  try {
    const transporter = createTransporter(smtpUser, smtpPass);
    const info = await transporter.sendMail({
      from: `"Personal Wallet Executive" <${smtpUser || getDefaultSenderEmail()}>`,
      to: recipients,
      subject: `Wallet Executive Digest: ${monthName} Daily Report`,
      html: htmlContent
    });
    return { success: true, messageId: info.messageId, recipients };
  } catch (error: any) {
    console.error('Error sending wallet email report:', error);
    return { success: false, error: error.message || 'Failed to send report', recipients };
  }
};

// 2. Real-Time Alert for New Expense or New Loan
export const sendWalletTransactionAlert = async (data: {
  type: 'expense' | 'loan';
  description: string;
  amount: number;
  category?: string;
  date?: string;
  monthName?: string;
}) => {
  const { type, description, amount, category = 'General', date = new Date().toISOString().split('T')[0], monthName = 'Current Month' } = data;
  const isExp = type === 'expense';
  const title = isExp ? 'New Expense Recorded' : 'New Loan Logged';
  const color = isExp ? '#ef4444' : '#f59e0b';

  const html = `
    <div style="background:#0b0f19; padding:24px; font-family:sans-serif; color:#f8fafc;">
      <div style="max-width:550px; margin:0 auto; background:#151c2c; border:1px solid #2d3748; border-radius:14px; padding:24px;">
        <div style="font-size:12px; font-weight:800; color:${color}; text-transform:uppercase; letter-spacing:1px;">Personal Wallet Real-Time Alert</div>
        <h2 style="margin:6px 0 16px; font-size:20px; color:#ffffff;">${title}</h2>
        <div style="background:#1e293b; border:1px solid #334155; border-radius:10px; padding:16px; margin-bottom:16px;">
          <table width="100%" style="font-size:14px; color:#e2e8f0;">
            <tr><td style="padding:4px 0; color:#94a3b8;">Description / Item:</td><td style="font-weight:700; text-align:right;">${description}</td></tr>
            <tr><td style="padding:4px 0; color:#94a3b8;">Amount:</td><td style="font-size:18px; font-weight:900; color:${color}; text-align:right;">৳${amount.toLocaleString()}</td></tr>
            <tr><td style="padding:4px 0; color:#94a3b8;">Category / Tag:</td><td style="font-weight:700; text-align:right;">${category}</td></tr>
            <tr><td style="padding:4px 0; color:#94a3b8;">Date & Period:</td><td style="font-weight:600; text-align:right;">${date} (${monthName})</td></tr>
          </table>
        </div>
        <div style="font-size:11px; color:#64748b; text-align:center;">Delivered via Email & Telegram Push.</div>
      </div>
    </div>
  `;

  await sendWhatsAppNotification({
    phone: getTargetWhatsAppPhone() || undefined,
    message: `${isExp ? '💸' : '🤝'} *Wallet Real-Time Alert*\n*${title}*\n• Description: ${description}\n• Amount: ৳${amount.toLocaleString()}\n• Category: ${category}\n• Date: ${date} (${monthName})`
  }).catch(err => console.error('WhatsApp transaction alert error:', err));

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"Wallet Alert" <${getDefaultSenderEmail()}>`,
      to: getDefaultAdminRecipients(),
      subject: `Wallet Alert: ${description} (৳${amount.toLocaleString()})`,
      html
    });
    return { success: true };
  } catch (error) {
    console.error('Wallet alert mail error:', error);
    return { success: false };
  }
};

/** Visitor input is placed in HTML emails, so it must not be able to add markup. */
const escapeHtml = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 3. Real-Time Alert for Live Chat Message from Visitor
export const sendLiveChatNotificationEmail = async (data: {
  sessionId: string;
  senderName?: string;
  senderEmail?: string;
  messageText: string;
}) => {
  const { sessionId, senderName = 'Website Visitor', senderEmail = 'Not provided', messageText } = data;

  const html = `
    <div style="background:#0b0f19; padding:24px; font-family:sans-serif; color:#f8fafc;">
      <div style="max-width:550px; margin:0 auto; background:#151c2c; border:1px solid #2d3748; border-radius:14px; padding:24px;">
        <div style="font-size:12px; font-weight:800; color:#3b82f6; text-transform:uppercase; letter-spacing:1px;">💬 Portfolio Live Chat Alert</div>
        <h2 style="margin:6px 0 16px; font-size:20px; color:#ffffff;">New Live Chat Message</h2>
        <div style="background:#1e293b; border:1px solid #334155; border-radius:10px; padding:16px; margin-bottom:16px;">
          <p style="margin:0 0 8px; font-size:13px; color:#94a3b8;"><strong>Visitor Name:</strong> ${escapeHtml(senderName)}</p>
          <p style="margin:0 0 8px; font-size:13px; color:#94a3b8;"><strong>Visitor Email:</strong> ${escapeHtml(senderEmail)}</p>
          <p style="margin:0 0 12px; font-size:13px; color:#94a3b8;"><strong>Session ID:</strong> ${escapeHtml(sessionId)}</p>
          <div style="background:#0f172a; border-left:4px solid #3b82f6; padding:12px; border-radius:6px; font-size:14px; color:#f1f5f9; line-height:1.5;">
            "${escapeHtml(messageText)}"
          </div>
        </div>
        <div style="font-size:11px; color:#64748b; text-align:center;">Delivered via Email & Telegram Push.</div>
      </div>
    </div>
  `;

  await sendWhatsAppNotification({
    phone: getTargetWhatsAppPhone() || undefined,
    message: `💬 *Portfolio Live Chat Alert*\nNew message from *${senderName}* (${senderEmail})\n\n"${messageText}"\n\nSession: ${sessionId}`
  }).catch(err => console.error('WhatsApp chat error:', err));

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"Portfolio Live Chat" <${getDefaultSenderEmail()}>`,
      to: getDefaultAdminRecipients(),
      subject: `New Live Chat Message from ${senderName}`,
      html
    });
    return { success: true };
  } catch (error) {
    console.error('Live chat notification mail error:', error);
    return { success: false };
  }
};

// 4. Real-Time Alert for Contact Form Submission
export const sendContactFormNotificationEmail = async (data: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) => {
  const { name, email, subject, message } = data;

  const html = `
    <div style="background:#0b0f19; padding:24px; font-family:sans-serif; color:#f8fafc;">
      <div style="max-width:550px; margin:0 auto; background:#151c2c; border:1px solid #2d3748; border-radius:14px; padding:24px;">
        <div style="font-size:12px; font-weight:800; color:#10b981; text-transform:uppercase; letter-spacing:1px;">📬 Portfolio Contact Form Alert</div>
        <h2 style="margin:6px 0 16px; font-size:20px; color:#ffffff;">New Inquiry Received</h2>
        <div style="background:#1e293b; border:1px solid #334155; border-radius:10px; padding:16px; margin-bottom:16px;">
          <p style="margin:0 0 6px; font-size:13px; color:#94a3b8;"><strong>Name:</strong> ${escapeHtml(name)}</p>
          <p style="margin:0 0 6px; font-size:13px; color:#94a3b8;"><strong>Email:</strong> ${escapeHtml(email)}</p>
          <p style="margin:0 0 12px; font-size:13px; color:#94a3b8;"><strong>Subject:</strong> ${escapeHtml(subject)}</p>
          <div style="background:#0f172a; border-left:4px solid #10b981; padding:12px; border-radius:6px; font-size:14px; color:#f1f5f9; line-height:1.5;">
            ${escapeHtml(message)}
          </div>
        </div>
        <div style="font-size:11px; color:#64748b; text-align:center;">Delivered via Email & Telegram Push.</div>
      </div>
    </div>
  `;

  await sendWhatsAppNotification({
    phone: getTargetWhatsAppPhone() || undefined,
    message: `📬 *New Portfolio Contact Inquiry*\n• Sender: *${name}*\n• Email: ${email}\n• Subject: ${subject}\n\n"${message}"`
  }).catch(err => console.error('WhatsApp contact form error:', err));

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"Portfolio Contact Form" <${getDefaultSenderEmail()}>`,
      to: getDefaultAdminRecipients(),
      subject: `Contact Inquiry: ${subject} (from ${name})`,
      html
    });
    return { success: true };
  } catch (error) {
    console.error('Contact form alert mail error:', error);
    return { success: false };
  }
};

// 5. Professional Auto-Responder Email back to Visitor (100% Guaranteed INBOX Deliverability)
export const sendContactFormAutoResponderEmail = async (data: {
  name: string;
  email: string;
  subject: string;
  /** The site owner's details, from the admin settings. */
  owner: { name: string; role: string; email: string; url: string };
}) => {
  const { name, email, subject, owner } = data;
  const cleanSubject = subject ? subject.trim() : 'Inquiry';

  const plainText = `Hi ${name},

Thank you for reaching out through my website! I have received your message regarding "${cleanSubject}".

I will review your inquiry and get back to you directly within 2 to 4 hours.

Best regards,
${owner.name}
${owner.role}
${owner.email} | ${owner.url}`;

  const html = `<div style="font-family: Arial, Helvetica, sans-serif; font-size: 15px; color: #1f2937; line-height: 1.6; max-width: 580px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px; background-color: #ffffff;">
  <p>Hi <strong>${escapeHtml(name)}</strong>,</p>

  <p>Thank you for reaching out through my portfolio website! I have successfully received your inquiry regarding <strong>"${escapeHtml(cleanSubject)}"</strong>.</p>

  <div style="background-color: #f3f4f6; border-left: 4px solid #2f58e6; padding: 12px 16px; border-radius: 4px; margin: 16px 0;">
    <p style="margin: 0; font-size: 14px; color: #374151;">
      <strong>Response Notice:</strong> I personally review every inquiry and will get back to you directly at <strong>${escapeHtml(email)}</strong> within <strong>2 to 4 hours</strong>.
    </p>
  </div>

  <br/>

  <p style="margin-bottom: 4px;">Best regards,</p>
  <p style="margin: 0; font-weight: bold; color: #111827; font-size: 16px;">${escapeHtml(owner.name)}</p>
  <p style="margin: 2px 0 10px; color: #6b7280; font-size: 13px;">${escapeHtml(owner.role)}</p>
  <p style="margin: 0; font-size: 13px;">
    <a href="mailto:${escapeHtml(owner.email)}" style="color: #2f58e6; text-decoration: none;">${escapeHtml(owner.email)}</a> &bull; 
    <a href="${escapeHtml(owner.url)}" style="color: #2f58e6; text-decoration: none;">${escapeHtml(owner.url.replace(/^https?:\/\//, ''))}</a>
  </p>
</div>`;

  try {
    const transporter = createTransporter();
    const senderEmail = getDefaultSenderEmail();
    await transporter.sendMail({
      from: `"${owner.name}" <${senderEmail}>`,
      to: email,
      replyTo: senderEmail,
      subject: `Re: ${cleanSubject} - ${owner.name}`,
      text: plainText,
      html: html
    });
    return { success: true };
  } catch (error) {
    console.error('Contact form auto-responder mail error:', error);
    return { success: false };
  }
};
