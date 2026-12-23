'use client';

import { useEffect, useRef } from 'react';

/**
 * The contribution calendar as a solid model, drawn on a plain 2D canvas (no 3D library).
 * Scrolling (--p of the scene around it) tips the flat calendar over, raises a bar for every active day and turns the model.
 * It is only redrawn when something changed, and never while it is off screen.
 */
type Rgb = [number, number, number];
const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: Rgb, light = 1) => `rgb(${c.map((v) => Math.min(255, Math.round(v * light))).join()})`;

const TALL = 8, THIN = 0.14, SIZE = 0.82;
const BRASS: Rgb = [205, 150, 76], GOLD: Rgb = [250, 226, 168], WHITE: Rgb = [255, 250, 236];
/** By night solid gold on velvet; by day wine bars with a gold lid on silk. `low` and `high` colour the sides of short and tall bars. */
const LOOKS: Record<'light' | 'dark', { tile: Rgb; base: Rgb; low: Rgb; high: Rgb; shade: number; label: string; line: string }> = {
  dark: { tile: [92, 34, 62], base: [74, 28, 34], low: BRASS, high: GOLD, shade: 0.42, label: '#d9bfcc', line: '#fff3cf99' },
  light: { tile: [246, 239, 246], base: [58, 12, 32], low: [150, 52, 88], high: [122, 30, 64], shade: 0.6, label: '#5c3548', line: '#fff8e4cc' },
};
const DAY = 864e5;

export default function City({ days, start }: { days: number[]; start: string }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), note = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = box.current!, cv = canvas.current!, tip = note.current!, scene = el.closest<HTMLElement>('[data-scene]')!;
    const ctx = cv.getContext('2d')!;
    const moving = 'motion' in document.documentElement.dataset;
    const weeks = Math.ceil(days.length / 7), top = Math.max(1, ...days), best = days.indexOf(top);
    // Square root, so quiet days stay visible next to very busy ones.
    const tall = days.map((n) => (n ? 0.5 + Math.sqrt(n / top) * (TALL - 0.5) : 0));
    const first = Date.parse(start);
    const dayOf = (i: number) => new Date(first + i * DAY);
    const months: [number, string][] = [];
    for (let w = 1, last = dayOf(0).getUTCMonth(); w < weeks - 1; w++) {
      const m = dayOf(w * 7).getUTCMonth();
      if (m !== last) months.push([w, dayOf(w * 7).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })]);
      last = m;
    }

    let w = 0, h = 0, p = moving ? 0 : 1, turn = 0, wish = 0, hover = -1, drawn = '', frame = 0, font = '';
    let project = (x: number, y: number, z: number): [number, number] => [x + y + z, 0];
    let order: number[] = [];
    let height: (i: number) => number = () => THIN;

    const measure = () => {
      w = el.clientWidth; h = el.clientHeight;
      const ratio = Math.min(2, devicePixelRatio || 1);
      cv.width = w * ratio; cv.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      font = getComputedStyle(el).fontFamily;
      drawn = '';
    };

    const draw = () => {
      const theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light', look = LOOKS[theme];
      const key = [p.toFixed(4), turn.toFixed(3), hover, theme].join();
      if (key === drawn || !w || !h) return;
      drawn = key;

      // On a tall screen the weeks run down the page, on a wide one across it.
      const upright = h > w * 0.95;
      const tip1 = ease(clamp((p - 0.06) / 0.5)), grow = clamp((p - 0.12) / 0.55), orbit = clamp((p - 0.5) / 0.5);
      const yaw = ((upright ? 90 - tip1 * 32 + orbit * 9 : tip1 * 30 - orbit * 13) + turn * 7 * tip1) * (Math.PI / 180);
      const pitch = (90 - tip1 * (upright ? 50 : 60)) * (Math.PI / 180);
      const [sa, ca, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
      const cx = weeks / 2, cz = 3.5;
      const flat = (x: number, y: number, z: number): [number, number] => {
        const dx = x - cx, dz = z - cz;
        return [dx * ca - dz * sa, (dx * sa + dz * ca) * sp - y * cp];
      };

      // Scale and place the model so that it always fits its box.
      const edge = 1.6, lift = upright ? 1 : 1.4, high = TALL * lift * ease(grow);
      const xs: number[] = [], ys: number[] = [];
      for (const x of [0, weeks]) for (const z of [0, 7 + edge]) for (const y of [0, high]) { const [a, b] = flat(x, y, z); xs.push(a); ys.push(b); }
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const scale = Math.min(w / (x1 - x0), h / (y1 - y0), 46);
      const [ox, oy] = [w / 2 - ((x0 + x1) / 2) * scale, h / 2 - ((y0 + y1) / 2) * scale];
      project = (x, y, z) => { const [a, b] = flat(x, y, z); return [ox + a * scale, oy + b * scale]; };

      height = (i) => (tall[i] ? Math.max(THIN, tall[i] * lift * ease(clamp(grow * 1.9 - (Math.floor(i / 7) / weeks) * 0.9))) : THIN);
      order = days.map((_, i) => i).sort((a, b) => {
        const depth = (i: number) => (Math.floor(i / 7) * sa) + (i % 7) * ca;
        return depth(a) - depth(b);
      });

      const face = (points: [number, number][], fill: string | CanvasGradient) => {
        ctx.beginPath();
        points.forEach(([x, y], n) => (n ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      };

      ctx.clearRect(0, 0, w, h);
      ctx.font = `500 ${clamp(scale * 0.95, 11, 17)}px ${font}`;
      ctx.fillStyle = look.label;
      ctx.textBaseline = 'middle';
      ctx.textAlign = upright ? 'right' : 'center';
      let free = -1e9;
      for (const [week, name] of months) {
        const [x, y] = project(week + 0.5, 0, 7 + edge * 0.6);
        const along = upright ? y : x;
        if (along - free < (upright ? 18 : 38)) continue;
        ctx.fillText(name, x, y);
        free = along;
      }

      // A band of light that crosses the bars while the page scrolls and the mouse moves.
      const light = -8 + p * (weeks + 22) + turn * 8;
      for (const i of order) {
        const x = Math.floor(i / 7) + (1 - SIZE) / 2, z = (i % 7) + (1 - SIZE) / 2, y = height(i);
        const near = Math.exp(-(((x + z * 0.6 - light) / 4) ** 2));
        const share = clamp(tall[i] / TALL), on = i === hover;
        const colour = tall[i] ? mix(BRASS, GOLD, share) : look.tile, wall = mix(look.low, look.high, share);
        const lid = on ? WHITE : mix(colour, WHITE, near * (tall[i] ? 0.75 : theme === 'dark' ? 0.16 : 0.7));
        const [x2, z2] = [x + SIZE, z + SIZE];
        if (cp > 0.02) {
          const side = (a: [number, number], b: [number, number], shade: number) => {
            const pts = [project(a[0], y, a[1]), project(b[0], y, b[1]), project(b[0], 0, b[1]), project(a[0], 0, a[1])];
            if (!tall[i]) return face(pts, css(look.tile, shade * (theme === 'dark' ? 0.7 : 0.9)));
            const g = ctx.createLinearGradient(0, pts[0][1], 0, pts[3][1] + 0.01);
            g.addColorStop(0, css(mix(wall, WHITE, on ? 0.5 : near * 0.4), shade));
            g.addColorStop(1, css(mix(look.base, wall, 0.18), shade));
            face(pts, g);
          };
          if (Math.abs(sa) > 0.01) { const at = sa > 0 ? x2 : x; side([at, z], [at, z2], look.shade + 0.4 * Math.abs(sa)); }
          if (ca > 0.01) side([x, z2], [x2, z2], look.shade + 0.08 + 0.42 * ca);
        }
        const lidPoints = [project(x, y, z), project(x2, y, z), project(x2, y, z2), project(x, y, z2)];
        face(lidPoints, css(lid));
        if (tall[i] && scale > 7) { ctx.strokeStyle = look.line; ctx.lineWidth = 0.7; ctx.stroke(); }
      }

      // The note names the day under the pointer, or the busiest day once its bar stands.
      const named = hover >= 0 ? hover : grow > 0.95 ? best : -1;
      tip.toggleAttribute('data-on', named >= 0);
      if (named >= 0) {
        const n = days[named];
        const text = `${n || 'No'} contribution${n === 1 ? '' : 's'}`, when = dayOf(named).toLocaleDateString('en-GB', { weekday: hover >= 0 ? 'long' : undefined, day: 'numeric', month: 'long', timeZone: 'UTC' });
        const [x, y] = project(Math.floor(named / 7) + 0.5, height(named), (named % 7) + 0.5);
        tip.firstElementChild!.textContent = text;
        tip.lastElementChild!.textContent = hover >= 0 ? when : `Best day, ${when}`;
        const half = tip.offsetWidth / 2, at = clamp(x, half, Math.max(half, w - half));
        tip.style.transform = `translate(${(at - half).toFixed(1)}px, ${(y - tip.offsetHeight - 14).toFixed(1)}px)`;
        tip.style.setProperty('--foot', `${(x - at + half).toFixed(1)}px`);
      }
    };

    const tick = () => {
      frame = requestAnimationFrame(tick);
      const goal = moving ? Number(scene.style.getPropertyValue('--p')) || 0 : 1;
      p = Math.abs(goal - p) < 0.0005 ? goal : p + (goal - p) * 0.2;
      turn = Math.abs(wish - turn) < 0.002 ? wish : turn + (wish - turn) * 0.09;
      draw();
    };

    /** The front-most bar whose lid or sides are under the pointer. */
    const pick = (px: number, py: number) => {
      const pad = (1 - SIZE) / 2;
      for (let n = order.length - 1; n >= 0; n--) {
        const i = order[n], x = Math.floor(i / 7) + pad, z = (i % 7) + pad, y = height(i);
        const corners = [[x, z], [x + SIZE, z], [x + SIZE, z + SIZE], [x, z + SIZE]] as const;
        const lid = corners.map(([a, b]) => project(a, y, b)), floor = corners.map(([a, b]) => project(a, 0, b));
        const faces = [lid, ...[0, 1, 2, 3].map((k) => [lid[k], lid[(k + 1) % 4], floor[(k + 1) % 4], floor[k]])];
        if (faces.some((f) => f.reduce((inside, [ax, ay], k) => { const [bx, by] = f[(k + 3) % 4]; return (ay > py) !== (by > py) && px < ((bx - ax) * (py - ay)) / (by - ay) + ax ? !inside : inside; }, false))) return i;
      }
      return -1;
    };
    const point = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      if (moving && e.pointerType === 'mouse') wish = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      hover = pick(e.clientX - r.left, e.clientY - r.top);
    };
    const leave = (e: PointerEvent) => { if (e.pointerType === 'mouse') { hover = -1; wish = 0; } };

    const size = new ResizeObserver(measure);
    const seen = new IntersectionObserver(([e]) => { cancelAnimationFrame(frame); if (e.isIntersecting) tick(); }, { rootMargin: '10%' });
    size.observe(el); seen.observe(el);
    cv.addEventListener('pointermove', point); cv.addEventListener('pointerdown', point); cv.addEventListener('pointerleave', leave);
    return () => { cancelAnimationFrame(frame); size.disconnect(); seen.disconnect(); cv.removeEventListener('pointermove', point); cv.removeEventListener('pointerdown', point); cv.removeEventListener('pointerleave', leave); };
  }, [days, start]);

  return (
    <div className="city" ref={box}>
      <canvas ref={canvas} role="img" aria-label="Calendar of my GitHub contributions over the last year, one bar for each active day" />
      <p ref={note} aria-hidden><strong /><span /></p>
    </div>
  );
}
