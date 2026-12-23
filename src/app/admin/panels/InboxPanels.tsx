'use client';

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, Download, ImagePlus, Mail, Send, Trash2, X } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { fileToDataUrl } from '@/lib/image-client';
import { LoadState, PanelHead, api, useFeedback, useLoad } from '../ui';

const time = (iso: string) => new Date(iso).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/* ---------- Contact form messages ---------- */

interface ContactMessage { _id: string; name: string; email: string; subject: string; message: string; read: boolean; createdAt: string }

export function MessagesPanel() {
  const { toast } = useFeedback();
  const { data, setData, error, reload } = useLoad<ContactMessage[]>('messages');
  const [openId, setOpenId] = useState('');
  const current = data?.find((m) => m._id === openId);

  const mark = async (m: ContactMessage, read: boolean) => {
    if (m.read === read) return;
    setData((list) => list?.map((x) => (x._id === m._id ? { ...x, read } : x)) ?? null);
    try { await api('messages', 'PATCH', { id: m._id, read }); } catch (e) { toast((e as Error).message, 'error'); void reload(); }
  };

  return (
    <>
      <PanelHead title="Messages" intro="Sent through the contact form." />
      {!data ? <LoadState error={error} retry={reload} /> : data.length === 0 ? <div className="a-empty"><p>No messages yet.</p></div> : (
        <div className={`a-inbox${current ? ' is-open' : ''}`}>
          <ul>
            {data.map((m) => (
              <li key={m._id}>
                <button type="button" aria-current={m._id === openId} className={m.read ? '' : 'unread'} onClick={() => { setOpenId(m._id); void mark(m, true); }}>
                  <strong>{m.name}</strong><small>{formatDate(m.createdAt)}</small><span>{m.subject}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="a-reader">
            {!current ? <p className="a-muted a-center">Choose a message to read it.</p> : (
              <article>
                <button type="button" className="a-btn a-back" onClick={() => setOpenId('')}><ArrowLeft size={17} /> All messages</button>
                <h2>{current.subject}</h2>
                <p className="a-muted">{current.name}, {current.email}<br />{time(current.createdAt)}</p>
                <p className="a-message">{current.message}</p>
                <div className="a-head-actions">
                  <a className="a-btn main" href={`mailto:${current.email}?subject=${encodeURIComponent(`Re: ${current.subject}`)}`}><Mail size={17} /> Reply by email</a>
                  <button type="button" className="a-btn" onClick={() => { void mark(current, false); setOpenId(''); }}>Mark as unread</button>
                </div>
              </article>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/* ---------- Live chat ---------- */

interface Session { sessionId: string; userName: string; userEmail?: string; unreadCount: number; updatedAt: string }
interface ChatMessage { _id: string; sender: 'user' | 'admin'; text: string; image?: string; seen?: boolean; createdAt: string }

const send = (body: object) => fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export function ChatPanel({ active }: { active: boolean }) {
  const { toast, confirm } = useFeedback();
  const { data: sessions, setData: setSessions, error, reload } = useLoad<Session[]>('chat');
  const [openId, setOpenId] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const [image, setImage] = useState('');
  const [busy, setBusy] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const lastTyping = useRef(0);
  const openRef = useRef('');
  const current = sessions?.find((s) => s.sessionId === openId);

  const refresh = useCallback(async (id: string) => {
    if (!id) return;
    try {
      const d = await api<{ messages: ChatMessage[]; session: { isUserTyping: boolean } | null }>(`chat?sessionId=${encodeURIComponent(id)}`);
      if (openRef.current !== id) return;
      setMessages(d.messages);
      setTyping(!!d.session?.isUserTyping);
    } catch {}
  }, []);

  // Refreshes only while this panel is on screen.
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      void reload();
      void refresh(openRef.current);
    }, 3000);
    return () => clearInterval(timer);
  }, [active, reload, refresh]);

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [messages.length, typing, openId]);

  const open = (id: string) => {
    openRef.current = id;
    setOpenId(id);
    setMessages([]);
    setText('');
    setImage('');
    setSessions((list) => list?.map((s) => (s.sessionId === id ? { ...s, unreadCount: 0 } : s)) ?? null);
    void refresh(id);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!openId || busy || (!text.trim() && !image)) return;
    setBusy(true);
    try {
      const res = await send({ sessionId: openId, sender: 'admin', text: text.trim(), image: image || undefined });
      if (!res.ok) throw new Error();
      setText('');
      setImage('');
      await refresh(openId);
    } catch {
      toast('The reply was not sent. Try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const type = (value: string) => {
    setText(value);
    if (Date.now() - lastTyping.current > 2000) {
      lastTyping.current = Date.now();
      send({ action: 'typing', sessionId: openId, sender: 'admin' }).catch(() => {});
    }
  };

  const attach = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) try { setImage(await fileToDataUrl(file, 1200)); } catch { toast('That image could not be opened.', 'error'); }
  };

  const remove = async () => {
    if (!current || !(await confirm(`Delete the chat with ${current.userName}? All messages will be removed.`, 'Delete chat'))) return;
    try {
      await api(`chat/${encodeURIComponent(openId)}`, 'DELETE');
      open('');
      void reload();
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  return (
    <>
      <PanelHead title="Live chat" intro="Replies appear in the visitor's chat window within a few seconds." />
      {!sessions ? <LoadState error={error} retry={reload} /> : sessions.length === 0 ? <div className="a-empty"><p>No chats yet.</p></div> : (
        <div className={`a-inbox a-chat${current ? ' is-open' : ''}`}>
          <ul>
            {sessions.map((s) => (
              <li key={s.sessionId}>
                <button type="button" aria-current={s.sessionId === openId} className={s.unreadCount ? 'unread' : ''} onClick={() => open(s.sessionId)}>
                  <strong>{s.userName || 'Visitor'}</strong><small>{time(s.updatedAt)}</small><span>{s.userEmail || 'No email given'}</span>{s.unreadCount > 0 && <em>{s.unreadCount}</em>}
                </button>
              </li>
            ))}
          </ul>
          <div className="a-reader">
            {!current ? <p className="a-muted a-center">Choose a chat to answer.</p> : (
              <>
                <header>
                  <button type="button" className="a-icon a-back" onClick={() => open('')} aria-label="All chats"><ArrowLeft size={18} /></button>
                  <div><strong>{current.userName || 'Visitor'}</strong><span className="a-muted">{current.userEmail}</span></div>
                  <button type="button" className="a-icon danger" onClick={remove} aria-label="Delete chat"><Trash2 size={17} /></button>
                </header>
                <div className="a-log" ref={log}>
                  {messages.map((m) => (
                    <div key={m._id} className={m.sender === 'admin' ? 'mine' : ''}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {m.image && <img src={m.image} alt="Attachment" />}{m.text}
                      <small>{time(m.createdAt)}{m.sender === 'admin' && m.seen && ', seen'}</small>
                    </div>
                  ))}
                  {typing && <p className="a-muted">{current.userName} is typing</p>}
                </div>
                {image && <div className="a-attached">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image} alt="Selected attachment" /><button type="button" className="a-icon" onClick={() => setImage('')} aria-label="Remove image"><X size={15} /></button></div>}
                <form onSubmit={submit}>
                  <label className="a-icon" title="Attach an image"><ImagePlus size={18} /><input type="file" accept="image/*" onChange={attach} aria-label="Attach an image" /></label>
                  <input value={text} onChange={(e) => type(e.target.value)} placeholder="Write a reply" aria-label="Reply" />
                  <button className="a-btn main" disabled={busy}><Send size={17} /> Send</button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/* ---------- Newsletter and database ---------- */

interface Subscriber { _id: string; email: string; createdAt: string }
interface DbStats { storageSizeMB: string; limitMB: number; dataSizeMB: string; objects: number; collections: number }

export function NewsletterPanel() {
  const { toast, confirm } = useFeedback();
  const { data, setData, error, reload } = useLoad<Subscriber[]>('newsletter');
  const { data: db } = useLoad<DbStats>('db-stats');

  const remove = async (s: Subscriber) => {
    if (!(await confirm(`Remove ${s.email} from the newsletter?`, 'Remove'))) return;
    try {
      await api(`newsletter?id=${s._id}`, 'DELETE');
      setData((list) => list?.filter((x) => x._id !== s._id) ?? null);
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };
  const download = () => {
    // A leading quote stops spreadsheet programs from running an address as a formula.
    const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
    const csv = ['Email,Subscribed', ...(data ?? []).map((s) => `${cell(s.email)},${s.createdAt.slice(0, 10)}`)].join('\n');
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: 'subscribers.csv' });
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <>
      <PanelHead title="Newsletter" intro={data ? `${data.length} subscribers` : undefined}>
        <button type="button" className="a-btn" onClick={download} disabled={!data?.length}><Download size={17} /> Download list</button>
      </PanelHead>
      {db && (
        <section className="a-card a-db">
          <h2>Database storage</h2>
          <p>{db.storageSizeMB} MB of {db.limitMB} MB used, {db.objects} documents in {db.collections} collections</p>
          <progress max={db.limitMB} value={Number(db.storageSizeMB)} aria-label="Database storage used" />
        </section>
      )}
      {!data ? <LoadState error={error} retry={reload} /> : data.length === 0 ? <div className="a-empty"><p>No subscribers yet.</p></div> : (
        <ul className="a-rows">{data.map((s) => <li key={s._id}><div className="a-row-main"><strong>{s.email}</strong><span>Since {formatDate(s.createdAt)}</span></div><div className="a-row-tools"><button type="button" className="a-icon danger" onClick={() => remove(s)} aria-label={`Remove ${s.email}`}><Trash2 size={16} /></button></div></li>)}</ul>
      )}
    </>
  );
}
