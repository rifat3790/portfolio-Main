'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { sectionOf, toPath } from '@/lib/paths';
import type Lenis from 'lenis';

/**
 * One loop drives all scroll motion. It only writes a few CSS variables; site.css decides what they do.
 *   data-in     gets the class "in" when it first enters the screen
 *   data-scene  gets --p from 0 to 1 ("pin": while its sticky child is held, "enter": while it comes into view)
 *               ("step": the same as "pin", but it clicks from one [data-step] child to the next and sets --k)
 *   data-swing  gets --a, the angle of a pendulum pushed by scrolling, by a sideways swipe or by dragging
 *   data-tape   runs faster while the page scrolls
 *   data-tilt   gets --tx and --ty, where the mouse is from -1 to 1, so it can lean towards it
 *   .live       letters that grow wider near the pointer
 * Nothing runs for visitors who prefer reduced motion: the page is complete without it.
 */
interface Pendulum { el: HTMLElement; angle: number; speed: number; held: boolean }
interface Letters { el: HTMLElement; size: [number, number][]; base: number; now: number[]; items: HTMLElement[] }

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));

function scrollToSection(el: HTMLElement, lenis: Lenis | null, instant = !('motion' in document.documentElement.dataset)) {
  const top = el.id === 'top' ? 0 : el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0) - (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
  if (lenis && !instant) lenis.scrollTo(top, { duration: Math.min(1.8, 0.7 + Math.abs(top - scrollY) / 9000), easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) });
  else scrollTo({ top, behavior: instant ? 'instant' : 'smooth' });
  if (el.id === 'top') return;
  el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

export default function Motion() {
  const path = usePathname();
  const lenis = useRef<Lenis | null>(null);
  const shown = useRef<string>(undefined);

  // Smooth wheel scrolling: loaded after the page is ready, and never on touch screens.
  useEffect(() => {
    if (!('motion' in document.documentElement.dataset) || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let gone = false;
    const timer = setTimeout(() => import('lenis').then(({ default: L }) => {
      if (!gone) lenis.current = new L({ autoRaf: true, lerp: 0.13 });
    }), 600);
    return () => { gone = true; clearTimeout(timer); lenis.current?.destroy(); lenis.current = null; };
  }, []);

  // Links to a section of the page that is open scroll there. The address changes to "/about", never to "#about".
  useEffect(() => {
    const click = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href]');
      if (!link || e.button || e.ctrlKey || e.metaKey || e.shiftKey || link.target || link.origin !== location.origin) return;
      const within = link.getAttribute('href')!.startsWith('#');
      const id = within ? link.hash.slice(1) : document.querySelector('.hero') ? sectionOf(link.pathname) : undefined;
      const target = id && document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      if (!within && link.pathname !== location.pathname) {
        shown.current = link.pathname;
        history.pushState(null, '', link.pathname);
      }
      scrollToSection(target, lenis.current);
    };
    // An old "/#about" link becomes "/about"; the effect below then scrolls there.
    const tidy = () => { const to = toPath(location.hash); if (location.pathname === '/' && to !== '/' && to.startsWith('/')) history.replaceState(null, '', to); };
    tidy();
    document.addEventListener('click', click, true);
    addEventListener('hashchange', tidy);
    return () => { document.removeEventListener('click', click, true); removeEventListener('hashchange', tidy); };
  }, []);

  // Arriving at "/about" from another page, or by typing it, opens the homepage at that section.
  useEffect(() => {
    const first = shown.current === undefined, known = shown.current === path;
    shown.current = path;
    const id = sectionOf(path), target = id && id !== 'top' && document.getElementById(id);
    if (known || !target) return;
    const timer = setTimeout(() => scrollToSection(target, first ? null : lenis.current, first), 60);
    return () => clearTimeout(timer);
  }, [path]);

  useEffect(() => {
    const root = document.documentElement;
    const main = document.querySelector('.site');
    if (!main || !('motion' in root.dataset)) return;

    const scenes = new Map<HTMLElement, number>();
    const swings = new Map<Element, Pendulum>();
    const words = new Map<Element, Letters>();
    const tapes = new Set<Element>();
    const tilts = new Set<HTMLElement>();
    const seen = new WeakSet<Element>();
    let frame = 0, lastY = scrollY, push = 0, turnY = scrollY;
    const pointer = { x: 0, y: 0, on: false };

    const wake = () => { frame ||= requestAnimationFrame(tick); };

    const tick = () => {
      frame = 0;
      let busy = false;
      const vh = innerHeight;
      push += (clamp(scrollY - lastY, -90, 90) - push) * 0.3;
      lastY = scrollY;

      // Read everything first, then write, so the browser lays the page out only once.
      const reads = [...scenes].map(([el, old]) => {
        const r = el.getBoundingClientRect();
        const p = el.dataset.scene !== 'enter' ? clamp(-r.top / Math.max(1, r.height - vh)) : clamp((vh * 0.92 - r.top) / Math.min(r.height, vh * 0.8));
        return { el, p, old };
      });
      // How far each tag on the rail is from the middle of the screen, from -1 to 1.
      const depths = [...swings.keys()].filter((el) => el.classList.contains('rail-track')).flatMap((el) => [...el.querySelectorAll<HTMLElement>('.hanger')]
        .map((h) => ({ h, d: clamp((h.offsetLeft + h.offsetWidth / 2 + (innerWidth > 900 ? el.getBoundingClientRect().left : -el.scrollLeft) - innerWidth / 2) / innerWidth, -1, 1) })));
      const boxes = pointer.on ? [...words.values()].map((w) => w.el.getBoundingClientRect()) : [];

      for (const { el, p, old } of reads) {
        if (Math.abs(p - old) <= 0.0004) continue;
        scenes.set(el, p);
        el.style.setProperty('--p', p.toFixed(4));
        const steps = Number(el.dataset.steps);
        if (!steps) continue;
        const k = Math.min(steps - 1, Math.floor(p * steps));
        if (el.style.getPropertyValue('--k') === String(k)) continue;
        el.style.setProperty('--k', String(k));
        el.querySelectorAll<HTMLElement>('[data-step]').forEach((c) => c.toggleAttribute('data-on', Number(c.dataset.step) === k));
      }

      for (const { h, d } of depths) h.style.setProperty('--d', d.toFixed(3));

      for (const s of swings.values()) {
        if (!s.held) {
          s.speed += push * 0.012 - s.angle * 0.02;
          s.speed *= 0.955;
          s.angle = clamp(s.angle + s.speed, -38, 38);
        }
        if (Math.abs(s.angle) + Math.abs(s.speed) > 0.02) busy = true;
        s.el.style.setProperty('--a', `${s.angle.toFixed(2)}deg`);
      }

      if (Math.abs(push) > 0.1) busy = true;
      for (const t of tapes) for (const a of t.getAnimations({ subtree: true })) a.playbackRate = 1 + Math.min(7, Math.abs(push) * 0.22);

      [...words.values()].forEach((w, n) => {
        const box = boxes[n];
        const near = box && pointer.y > box.top - 120 && pointer.y < box.bottom + 120;
        const em = parseFloat(getComputedStyle(w.el).fontSize);
        let x = 0;
        const wish = w.size.map(([lo, hi], i) => {
          const wide = ((lo + w.now[i] * (hi - lo)) / 1000) * em;
          const away = near ? (pointer.x - box.left - x - wide / 2) / (box.width * 0.16) : 9;
          x += wide;
          return 0.75 * Math.exp(-away * away);
        });
        // What some letters gain, the others give back, so the line keeps its length.
        const range = w.size.reduce((sum, [lo, hi]) => sum + hi - lo, 0);
        const give = w.size.reduce((sum, [lo, hi], i) => sum + wish[i] * (hi - lo), 0) / range;
        let moved = false;
        w.now = w.now.map((t, i) => {
          const step = (clamp(w.base + wish[i] - give) - t) * 0.16;
          if (Math.abs(step) > 0.0008) moved = true;
          return t + step;
        });
        if (!moved) return;
        busy = true;
        let at = 0;
        w.items.forEach((item, i) => {
          item.style.transform = `translateX(${at.toFixed(3)}em)`;
          item.style.fontVariationSettings = `'wdth' ${(50 + w.now[i] * 100).toFixed(1)}`;
          at += (w.size[i][0] + w.now[i] * (w.size[i][1] - w.size[i][0])) / 1000;
        });
      });
      if (busy) wake();
    };

    const reveal = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      reveal.unobserve(e.target);
    }), { rootMargin: '0px 0px -10% 0px' });

    const active = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting: on } of entries) {
        const el = target as HTMLElement;
        if (el.dataset.scene) { if (on) scenes.set(el, -1); else scenes.delete(el); }
        if ('swing' in el.dataset) { if (on) swings.set(el, swings.get(el) ?? { el, angle: Number(el.dataset.swing) || 0, speed: 0, held: false }); else swings.delete(el); }
        if ('tape' in el.dataset) { if (on) tapes.add(el); else tapes.delete(el); el.toggleAttribute('data-off', !on); }
        if ('tilt' in el.dataset) { if (on) tilts.add(el); else tilts.delete(el); }
        if (el.classList.contains('live')) {
          if (!on) words.delete(el);
          else if (!words.has(el)) {
            const base = Number(el.dataset.t);
            const size = el.dataset.l!.split(' ').map((l) => l.split(',').map(Number) as [number, number]);
            words.set(el, { el, base, size, now: size.map(() => base), items: [...el.children] as HTMLElement[] });
          }
        }
      }
      wake();
    }, { rootMargin: '15%' });

    const scan = () => main.querySelectorAll('[data-in], [data-scene], [data-swing], [data-tape], [data-tilt], .live').forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      if (el.matches('[data-in]')) reveal.observe(el);
      if (el.matches('[data-scene], [data-swing], [data-tape], [data-tilt], .live')) active.observe(el);
    });

    // Dragging a pendulum: it follows the hand and is let go with its speed.
    const grab = (e: PointerEvent) => {
      const s = e.pointerType === 'mouse' && e.button === 0 && swings.get((e.target as Element).closest('[data-grab]')?.closest('[data-swing]') as Element);
      if (!s) return;
      e.preventDefault();
      s.held = true;
      const from = e.clientX, start = s.angle;
      const move = (m: PointerEvent) => { const next = clamp(start - (m.clientX - from) * 0.11, -38, 38); s.speed = (next - s.angle) * 0.5; s.angle = next; wake(); };
      const drop = () => { s.held = false; removeEventListener('pointermove', move); wake(); };
      addEventListener('pointermove', move);
      addEventListener('pointerup', drop, { once: true });
      addEventListener('pointercancel', drop, { once: true });
    };

    // Tab key: bring the focused project on the held rail into view by scrolling the page.
    const onFocus = (e: FocusEvent) => {
      const item = (e.target as Element).closest<HTMLElement>('.rail-track > *');
      const rail = item?.closest<HTMLElement>('.rail');
      if (!item || !rail || innerWidth <= 900 || !(e.target as Element).matches(':focus-visible')) return;
      const p = clamp((item.offsetLeft - (innerWidth - item.offsetWidth) / 2) / (item.parentElement!.offsetWidth - innerWidth));
      scrollTo({ top: rail.getBoundingClientRect().top + scrollY + p * (rail.offsetHeight - innerHeight), behavior: 'instant' });
    };

    const lefts = new WeakMap<Element, number>();
    const onScroll = (e: Event) => {
      const t = e.target;
      if (t instanceof Element) { push += clamp(t.scrollLeft - (lefts.get(t) ?? t.scrollLeft), -40, 40) * 0.5; lefts.set(t, t.scrollLeft); }
      else if (Math.abs(scrollY - turnY) > 12) { root.toggleAttribute('data-down', scrollY > turnY && scrollY > 300); turnY = scrollY; }
      wake();
    };
    const onPointer = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true; if (words.size) wake();
      for (const el of tilts) { el.style.setProperty('--tx', ((e.clientX / innerWidth) * 2 - 1).toFixed(2)); el.style.setProperty('--ty', ((e.clientY / innerHeight) * 2 - 1).toFixed(2)); }
    };

    scan();
    const grown = new MutationObserver(scan);
    grown.observe(main, { childList: true, subtree: true });
    addEventListener('scroll', onScroll, { passive: true, capture: true });
    addEventListener('resize', wake, { passive: true });
    addEventListener('pointermove', onPointer, { passive: true });
    addEventListener('pointerdown', grab);
    addEventListener('focusin', onFocus);
    return () => {
      cancelAnimationFrame(frame);
      root.removeAttribute('data-down');
      reveal.disconnect(); active.disconnect(); grown.disconnect();
      removeEventListener('scroll', onScroll, { capture: true });
      removeEventListener('resize', wake);
      removeEventListener('pointermove', onPointer);
      removeEventListener('pointerdown', grab);
      removeEventListener('focusin', onFocus);
    };
  }, [path]);

  return null;
}
