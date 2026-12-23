'use client';

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Phone, Send, X } from 'lucide-react';
import { fileToDataUrl } from '@/lib/image-client';

interface ChatMessage { _id?: string; sender: 'user' | 'admin'; text: string; image?: string | null; seen?: boolean; createdAt: string }
interface Visitor { id: string; name: string; email: string }

const KEYS = { id: 'portfolio_chat_session_id', name: 'portfolio_chat_user_name', email: 'portfolio_chat_user_email' };

function savedVisitor(): Visitor | null {
  try {
    const id = localStorage.getItem(KEYS.id);
    const name = localStorage.getItem(KEYS.name);
    return id && name ? { id, name, email: localStorage.getItem(KEYS.email) ?? '' } : null;
  } catch {
    return null;
  }
}

const send = (body: object) =>
  fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export default function ChatPanel({ whatsapp, phone, onClose }: { whatsapp: string; phone: string; onClose: () => void }) {
  const [visitor, setVisitor] = useState(savedVisitor);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const [image, setImage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const lastTyping = useRef(0);
  const id = visitor?.id;

  const refresh = useCallback(async () => {
    if (!id || document.hidden) return;
    try {
      const res = await fetch(`/api/chat?sessionId=${encodeURIComponent(id)}`);
      if (!res.ok) return;
      const data = await res.json();
      setMessages(data.messages ?? []);
      setTyping(Boolean(data.session?.isAdminTyping));
    } catch {}
  }, [id]);

  // Polls only while the panel is open and the tab is visible.
  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, 3000);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, [refresh]);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages.length, typing]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [onClose]);

  const register = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const next = { id: `guest_${crypto.randomUUID()}`, name: String(form.get('name')).trim(), email: String(form.get('email')).trim() };
    if (!next.name) return;
    try {
      localStorage.setItem(KEYS.id, next.id);
      localStorage.setItem(KEYS.name, next.name);
      localStorage.setItem(KEYS.email, next.email);
    } catch {}
    setVisitor(next);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!visitor || busy || (!text.trim() && !image)) return;
    setBusy(true);
    setError('');
    try {
      const res = await send({ sessionId: visitor.id, sender: 'user', text: text.trim(), image: image || undefined, userName: visitor.name, userEmail: visitor.email });
      if (!res.ok) throw new Error();
      setText('');
      setImage('');
      await refresh();
    } catch {
      setError('Not sent. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const type = (value: string) => {
    setText(value);
    if (visitor && Date.now() - lastTyping.current > 2000) {
      lastTyping.current = Date.now();
      send({ action: 'typing', sessionId: visitor.id, sender: 'user' }).catch(() => {});
    }
  };

  const attach = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setImage(await fileToDataUrl(file, 1200));
    } catch {
      setError('That file is not an image I can open.');
    }
  };

  return (
    <section className="chat" aria-label="Live chat">
      <header>
        <strong>Live chat</strong>
        {(whatsapp || phone) && (
          <a href={whatsapp ? `https://wa.me/${whatsapp}` : `tel:${phone}`} target="_blank" rel="noreferrer" className="icon-btn" aria-label={whatsapp ? 'Continue on WhatsApp' : 'Call'}>
            <Phone size={17} aria-hidden />
          </a>
        )}
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close live chat"><X size={18} aria-hidden /></button>
      </header>

      {!visitor ? (
        <form className="form chat-join" onSubmit={register}>
          <p className="wide">Leave your name and email so I can reply even if you close this window.</p>
          <label className="wide">Your name<input name="name" autoComplete="name" required maxLength={80} /></label>
          <label className="wide">Email<input name="email" type="email" autoComplete="email" required maxLength={200} /></label>
          <button className="btn btn-main wide">Start chat</button>
        </form>
      ) : (
        <>
          <div className="chat-log" ref={log} aria-live="polite">
            {messages.length === 0 && <p className="chat-empty">Hi {visitor.name.split(' ')[0]}, what are you working on?</p>}
            {messages.map((m, i) => (
              <div key={m._id ?? i} className={`bubble ${m.sender === 'user' ? 'mine' : ''}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {m.image && <img src={m.image} alt="Attachment" />}
                {m.text}
                <small>
                  {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  {m.sender === 'user' && (m.seen ? ', seen' : ', sent')}
                </small>
              </div>
            ))}
            {typing && <div className="bubble typing" aria-label="Typing"><i /><i /><i /></div>}
          </div>
          {error && <p className="chat-error" role="alert">{error}</p>}
          {image && (
            <div className="chat-attach">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="Selected attachment" />
              <button type="button" onClick={() => setImage('')}>Remove image</button>
            </div>
          )}
          <form className="chat-send" onSubmit={submit}>
            <label className="icon-btn" title="Attach an image">
              <ImagePlus size={18} aria-hidden /><span className="sr">Attach an image</span>
              <input type="file" accept="image/*" onChange={attach} className="sr" />
            </label>
            <input value={text} onChange={(e) => type(e.target.value)} placeholder="Write a message" aria-label="Message" maxLength={4000} />
            <button className="icon-btn solid" disabled={busy} aria-label="Send"><Send size={17} aria-hidden /></button>
          </form>
        </>
      )}
    </section>
  );
}
