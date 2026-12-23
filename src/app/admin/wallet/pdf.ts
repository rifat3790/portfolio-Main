/**
 * Makes a statement as a PDF file, without the print window.
 * The browser draws each A4 page, so Bangla names and the taka sign come out right; the pages are then packed into a PDF.
 */
export interface Statement {
  title: string; intro: string; facts: [string, string][];
  bars?: { label: string; income: number; spent: number }[];
  tables: { title: string; head: string[]; rows: string[][] }[];
}

const W = 595, H = 842, M = 40, SCALE = 3, WIDE = W - 2 * M;
const INK = '#2a0716', MUTED = '#6d4658', LINE = '#e4d8e0', SOFT = '#f6f0f5', GOLD = '#c08a2e', WINE = '#9c2f5c';
const isMoney = (s: string) => /^[-+]?৳|%$/.test(s);

export async function makePdf(s: Statement): Promise<Blob> {
  await document.fonts.ready;
  const style = getComputedStyle(document.body), sans = style.fontFamily, display = style.getPropertyValue('--display') || sans;
  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE; canvas.height = H * SCALE;
  const c = canvas.getContext('2d')!;
  const pages: Uint8Array<ArrayBuffer>[] = [];
  let y = 0;

  const font = (size: number, weight = 450, family = sans) => { c.font = `${weight} ${size}px ${family}`; };
  const text = (v: string, x: number, top: number, color = INK, align: CanvasTextAlign = 'left') => { c.fillStyle = color; c.textAlign = align; c.fillText(v, x, top); };
  const box = (x: number, top: number, w: number, h: number, r: number, color: string | CanvasGradient) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, top, w, h, r); c.fill(); };
  const foil = () => { const g = c.createLinearGradient(0, 0, W, 0); ['#b98a3e', '#f3dfa8', '#c8964a', '#f0d898', '#b98a3e'].forEach((color, i) => g.addColorStop(i / 4, color)); return g; };
  const fit = (v: string, width: number) => { if (c.measureText(v).width <= width) return v; let n = v.length; while (n > 1 && c.measureText(`${v.slice(0, n)}…`).width > width) n--; return `${v.slice(0, n)}…`; };
  /** Breaks a text into lines no wider than `width`. */
  const wrap = (v: string, width: number) => {
    const lines: string[] = [];
    let line = '';
    for (const word of v.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && c.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
    }
    return [...lines, line].slice(0, 4).map((l) => fit(l, width));
  };

  const open = () => {
    c.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    c.textBaseline = 'alphabetic';
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
    if (pages.length) {
      font(9, 550); text(s.title, M, 34, MUTED); box(M, 42, WIDE, 1.5, 0, foil()); y = 62;
      return;
    }
    const velvet = c.createRadialGradient(W, 0, 0, W, 0, W * 0.8);
    velvet.addColorStop(0, '#7a2347'); velvet.addColorStop(1, INK);
    c.fillStyle = velvet; c.fillRect(0, 0, W, 112);
    c.fillStyle = foil(); c.fillRect(0, 112, W, 4);
    font(27, 500, display); text(s.title.toUpperCase(), M, 60, '#f4dfa6');
    font(10.5); text(s.intro, M, 82, '#dcc5d2');
    font(10.5, 600); text('Rifat', W - M, 60, '#fff', 'right'); font(9); text('Personal wallet', W - M, 74, '#dcc5d2', 'right');
    y = 138;
  };
  const close = async () => {
    c.fillStyle = LINE; c.fillRect(M, H - 38, WIDE, 0.75);
    font(8.5); text(`Made on ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`, M, H - 24, MUTED); text(`Page ${pages.length + 1}`, W - M, H - 24, MUTED, 'right');
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.93));
    if (!blob) throw new Error('The PDF could not be made.');
    pages.push(new Uint8Array(await blob.arrayBuffer()));
  };
  const room = async (need: number) => { if (y + need <= H - 52) return false; await close(); open(); return true; };

  open();

  const cols = s.facts.length % 3 ? 4 : 3, cw = (WIDE - (cols - 1) * 9) / cols;
  s.facts.forEach(([label, value], i) => {
    const x = M + (i % cols) * (cw + 9), top = y + Math.floor(i / cols) * 58;
    box(x, top, cw, 49, 9, SOFT);
    font(8.5); text(fit(label, cw - 22), x + 11, top + 18, MUTED);
    font(14, 650); text(fit(value, cw - 22), x + 11, top + 37);
  });
  y += Math.ceil(s.facts.length / cols) * 58 + 16;

  if (s.bars && s.bars.length > 1) {
    const rows = s.bars.slice(-18), top = y + 22, h = 112, max = Math.max(1, ...rows.flatMap((r) => [r.income, r.spent])), step = WIDE / rows.length, bar = Math.min(18, step * 0.32);
    font(12, 650); text('Income and spending', M, y + 8);
    font(8.5); [['Spent', WINE], ['Income', GOLD]].reduce((x, [name, color]) => { text(name, x, y + 8, MUTED, 'right'); const left = x - c.measureText(name).width - 11; box(left, y + 1, 7, 7, 2, color); return left - 12; }, W - M);
    rows.forEach((r, i) => {
      const mid = M + step * (i + 0.5);
      [[r.income, GOLD, mid - bar - 1], [r.spent, WINE, mid + 1]].forEach(([v, color, x]) => { const bh = (Math.max(0, Number(v)) / max) * h; if (bh) box(Number(x), top + h - bh, bar, bh, Math.min(3, bh / 2), String(color)); });
      font(8); text(r.label, mid, top + h + 13, MUTED, 'center');
    });
    c.fillStyle = LINE; c.fillRect(M, top + h, WIDE, 0.75);
    y = top + h + 36;
  }

  for (const t of s.tables) {
    await room(74);
    font(12, 650); text(t.title, M, y + 8); y += 20;
    if (!t.rows.length) { font(9.5); text('No records.', M, y + 8, MUTED); y += 30; continue; }

    const right = t.head.map((_, i) => t.rows.every((r) => !r[i] || isMoney(r[i])));
    font(9.5, 600);
    const widths = t.head.map((h, i) => Math.max(c.measureText(h).width, ...t.rows.map((r) => c.measureText(r[i] ?? '').width)) + 14);
    const spare = WIDE - widths.reduce((a, b) => a + b, 0), longest = widths.indexOf(Math.max(...widths));
    if (spare < 0) widths[longest] = Math.max(70, widths[longest] + spare); else widths.forEach((w, i) => { widths[i] = w + spare / widths.length; });
    const lefts = widths.map((_, i) => M + widths.slice(0, i).reduce((a, b) => a + b, 0));
    const put = (v: string, i: number, top: number, color: string) => (right[i] ? text(v, lefts[i] + widths[i] - (i === widths.length - 1 ? 0 : 14), top, color, 'right') : text(v, lefts[i], top, color));
    const head = () => { font(8.5, 550); t.head.forEach((h, i) => put(h, i, y + 9, MUTED)); y += 16; c.fillStyle = GOLD; c.fillRect(M, y, WIDE, 1); y += 1; };

    head();
    for (const r of t.rows) {
      font(9.5);
      const cells = r.map((v, i) => wrap(v ?? '', widths[i] - (i === widths.length - 1 ? 0 : 10))), tall = Math.max(...cells.map((l) => l.length)) * 12.5 + 8;
      if (await room(tall)) head();
      cells.forEach((lines, i) => { font(9.5, i === widths.length - 1 ? 620 : 450); lines.forEach((l, n) => put(l, i, y + 13.5 + n * 12.5, INK)); });
      y += tall; c.fillStyle = LINE; c.fillRect(M, y, WIDE, 0.6);
    }
    y += 26;
  }
  await close();
  return pack(pages, s.title);
}

/** A PDF with one picture on each page. */
function pack(pages: Uint8Array<ArrayBuffer>[], title: string) {
  const parts: BlobPart[] = [], at: number[] = [];
  let size = 0;
  const add = (p: string | Uint8Array<ArrayBuffer>) => { parts.push(p); size += p.length; };
  const object = (body: string, data?: Uint8Array<ArrayBuffer>) => { at.push(size); add(`${at.length} 0 obj\n${body}\n`); if (data) { add('stream\n'); add(data); add('\nendstream\n'); } add('endobj\n'); };
  add('%PDF-1.4\n');
  object('<</Type/Catalog/Pages 2 0 R>>');
  object(`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}]>>`);
  object(`<</Title(${title.replace(/[^\x20-\x7e]|[()\\]/g, '')})/Producer(Personal wallet)>>`);
  pages.forEach((data, i) => {
    const id = 4 + i * 3, draw = `q ${W} 0 0 ${H} 0 0 cm /P Do Q`;
    object(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</P ${id + 2} 0 R>>>>/Contents ${id + 1} 0 R>>`);
    object(`<</Length ${draw.length}>>\nstream\n${draw}\nendstream`);
    object(`<</Type/XObject/Subtype/Image/Width ${W * SCALE}/Height ${H * SCALE}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${data.length}>>`, data);
  });
  const xref = size;
  add(`xref\n0 ${at.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${at.length + 1}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
