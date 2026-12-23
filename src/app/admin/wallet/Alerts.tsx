'use client';

import { useState } from 'react';
import { Bell, CalendarCheck, CalendarPlus, Clock, Mail, Send, Zap } from 'lucide-react';
import { useFeedback } from '../ui';
import { Card, Note, Table, useSend, useWallet } from './parts';

const TIMES = [
  ['9am', '9:00 AM', 'Morning start', 'What you can spend today'], ['3pm', '3:00 PM', 'Midday pace', 'Warning for categories over their limit'], ['6pm', '6:00 PM', 'Savings', 'Net worth and open loans'],
  ['9pm', '9:00 PM', 'Advisor', 'How the month can end'], ['11pm', '11:30 PM', 'End of day', 'Charts of the day'], ['weekly_phase', 'Sunday, 8:00 PM', 'Weekly report', 'The four weeks of the month'],
];
const STARTS = [['Announcement', '<b>Announcement</b>\n\n<b>Subject:</b> \n<b>Details:</b> '], ['Warning', '<b>Budget warning</b>\n\n<b>Problem:</b> \n<b>What to do:</b> '], ['Table', '<b>Summary</b>\n\n<pre>\nIncome   |  ৳\nSpending |  ৳\n</pre>']];

export default function Alerts() {
  const { toast, confirm } = useFeedback();
  const { month, reload } = useWallet();
  const { busy, send } = useSend(toast);
  const [text, setText] = useState(''), [image, setImage] = useState(''), [group, setGroup] = useState(false), [groupId, setGroupId] = useState(''), [password, setPassword] = useState('');
  const [needsPassword, setNeedsPassword] = useState(false);
  const mail = password ? { appPassword: password } : {};
  const checkMail = (error: string) => { if (/Authentication|App Password|535/.test(error)) setNeedsPassword(true); };
  const report = async (slot: string, name: string) => checkMail(await send(slot, 'ai-advisor', { channel: 'all', slot, ...mail }, `${name} sent.`));

  const broadcast = async () => {
    if (!text.trim()) return toast('Write a message first.', 'error');
    if ((await send('own', 'ai-advisor', { slot: 'custom_broadcast', customText: text, customImageUrl: image, sendToGroup: group, groupChatId: groupId }, group ? 'Sent to you and the group.' : 'Sent to your Telegram.')) === '') { setText(''); setImage(''); }
  };
  const all = async () => { if (await confirm('Send every report now, by email and Telegram?', 'Send all')) await report('all', 'All reports'); };

  return (
    <div className="w-page">
      <div className="w-grid">
        <Card wide title="Daily reports" icon={Bell} intro="Sent by email and Telegram, Bangladesh time" tools={<button type="button" className="a-btn main" disabled={!!busy} onClick={all}><Zap size={16} /> {busy === 'all' ? 'Sending' : 'Send all now'}</button>}>
          <Table head={['Report', 'When', 'What it says', '']} empty="" rows={TIMES.map(([id, time, name, about]) => ({ key: id, cells: [<strong key="n">{name}</strong>, time, about, <button key="b" type="button" className="a-btn" disabled={!!busy} onClick={() => report(id, name)}>{busy === id ? 'Sending' : 'Send now'}</button>] }))} />
        </Card>
        <Card title="New month" icon={CalendarPlus} intro="On the 1st, by itself">
          <p className="a-muted">নতুন মাসের শিট নিজে থেকেই তৈরি হয়। আগের মাসের ব্যালেন্স ও পাওনা টাকা সাথে চলে আসে।</p>
          <button type="button" className="a-btn" disabled={!!busy} onClick={async () => { await report('auto_create_month', 'Month check'); await reload(); }}>{busy === 'auto_create_month' ? 'Checking' : 'Check it now'}</button>
        </Card>
        <Card title="End of month" icon={CalendarCheck} intro="On the last day">
          <p className="a-muted">মাসের মোট ইনকাম, খরচ, জমা ও সবচেয়ে বেশি খরচের খাত চার্ট সহ পাঠানো হয়।</p>
          <button type="button" className="a-btn" disabled={!!busy} onClick={() => report('month_end', 'Month report')}>{busy === 'month_end' ? 'Sending' : 'Send now'}</button>
        </Card>
        <Card title="Quick reports" icon={Clock}>
          <div className="w-tools">
            <button type="button" className="a-btn" disabled={!!busy} onClick={() => send('pace', 'telegram-pace', { targetDailyCap: month.targetDailyCap || 2000 }, 'Daily pace sent to Telegram.')}><Send size={16} /> {busy === 'pace' ? 'Sending' : 'Pace to Telegram'}</button>
            <button type="button" className="a-btn" disabled={!!busy} onClick={async () => checkMail(await send('mail', 'email-report', mail, 'Report sent by email.'))}><Mail size={16} /> {busy === 'mail' ? 'Sending' : 'Report by email'}</button>
          </div>
          {needsPassword && (
            <div className="w-stack">
              <Note tone="warn">Gmail refused the login. Create an app password under Google Account, Security, 2-Step Verification, App passwords. Save it as GMAIL_APP_PASSWORD on the server, or enter it here to use it until you leave this page.</Note>
              <div className="a-field"><label className="a-label" htmlFor="app-password">Gmail app password</label><input id="app-password" type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
            </div>
          )}
        </Card>
        <Card title="Own message" icon={Send} intro="To your Telegram">
          <div className="w-quick"><span>Start with</span>{STARTS.map(([name, start]) => <button key={name} type="button" onClick={() => setText(start)}>{name}</button>)}</div>
          <div className="a-field"><label className="a-label" htmlFor="own-text">Message</label><textarea id="own-text" rows={5} value={text} onChange={(e) => setText(e.target.value)} /><small>You can use &lt;b&gt;, &lt;i&gt; and &lt;pre&gt;.</small></div>
          <div className="a-field"><label className="a-label" htmlFor="own-image">Image link</label><input id="own-image" type="url" value={image} onChange={(e) => setImage(e.target.value)} /></div>
          <label className="a-check"><input type="checkbox" checked={group} onChange={(e) => setGroup(e.target.checked)} /><span>Also send to the group</span></label>
          {group && <div className="a-field"><label className="a-label" htmlFor="own-group">Group chat id</label><input id="own-group" value={groupId} onChange={(e) => setGroupId(e.target.value)} /><small>Leave empty to use the saved group.</small></div>}
          <button type="button" className="a-btn main" disabled={!!busy} onClick={broadcast}><Send size={16} /> {busy === 'own' ? 'Sending' : 'Send message'}</button>
        </Card>
      </div>
    </div>
  );
}
