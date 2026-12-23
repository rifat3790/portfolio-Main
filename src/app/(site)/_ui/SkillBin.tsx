'use client';

import { useEffect, useRef, type CSSProperties } from 'react';

export interface Pill { name: string; note: string; group: number; size: number }

/** Skills fall into a box and can be thrown around. The physics engine loads when the box comes near. */
export default function SkillBin({ pills }: { pills: Pill[] }) {
  const box = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || !('motion' in document.documentElement.dataset)) return;
    let stop = () => {}, gone = false;

    const start = async () => {
      const { Bodies, Body, Composite, Engine, Query } = (await import('matter-js')).default;
      if (gone) return;
      const W = el.clientWidth, H = el.clientHeight;
      const items = [...el.children] as HTMLElement[];
      const engine = Engine.create({ enableSleeping: true, gravity: { x: 0, y: 1.1 } });
      const wall = (x: number, y: number, w: number, h: number) => Bodies.rectangle(x, y, w, h, { isStatic: true });
      Composite.add(engine.world, [wall(W / 2, H + 50, W * 3, 100), wall(-50, 0, 100, H * 6), wall(W + 50, 0, 100, H * 6)]);
      const parts = items.map((item, i) => {
        const w = item.offsetWidth, h = item.offsetHeight;
        const body = Bodies.rectangle(w / 2 + Math.random() * Math.max(1, W - w), -h - i * 62, w, h, { chamfer: { radius: h / 2 - 1 }, restitution: 0.32, friction: 0.25, angle: Math.random() - 0.5 });
        return { item, body, x: item.offsetLeft + w / 2, y: item.offsetTop + h / 2 };
      });
      const bodies = parts.map((p) => p.body);
      Composite.add(engine.world, bodies);

      let frame = 0, last = 0, held: { body: Matter.Body; dx: number; dy: number } | null = null;
      const hand = { x: 0, y: 0 };
      const draw = (now: number) => {
        frame = requestAnimationFrame(draw);
        const step = Math.min(32, now - last || 16);
        last = now;
        if (held) Body.setVelocity(held.body, { x: (hand.x + held.dx - held.body.position.x) * 0.25, y: (hand.y + held.dy - held.body.position.y) * 0.25 });
        Engine.update(engine, step / 2);
        Engine.update(engine, step / 2);
        for (const { item, body, x, y } of parts) item.style.transform = `translate(${(body.position.x - x).toFixed(1)}px, ${(body.position.y - y).toFixed(1)}px) rotate(${body.angle.toFixed(3)}rad)`;
      };
      const at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); hand.x = e.clientX - r.left; hand.y = e.clientY - r.top; };
      const wake = () => bodies.forEach((b) => { b.isSleeping = false; });
      const down = (e: PointerEvent) => {
        at(e);
        wake();
        const body = Query.point(bodies, hand)[0];
        if (!body) return;
        if (e.pointerType === 'mouse') { held = { body, dx: body.position.x - hand.x, dy: body.position.y - hand.y }; e.preventDefault(); }
        // A finger has to be able to scroll the page, so a tap throws the pill up instead.
        else Body.setVelocity(body, { x: (Math.random() - 0.5) * 12, y: -15 });
      };
      const up = () => { held = null; };
      el.addEventListener('pointerdown', down);
      addEventListener('pointermove', at, { passive: true });
      addEventListener('pointerup', up);
      const onScreen = new IntersectionObserver(([e]) => { cancelAnimationFrame(frame); last = 0; if (e.isIntersecting) { el.dataset.on = ''; frame = requestAnimationFrame(draw); } });
      onScreen.observe(el);
      let width = innerWidth;
      const resize = () => { if (innerWidth === width) return; width = innerWidth; stop(); items.forEach((i) => { i.style.transform = ''; }); start(); };
      addEventListener('resize', resize);
      stop = () => {
        cancelAnimationFrame(frame);
        onScreen.disconnect();
        el.removeEventListener('pointerdown', down);
        removeEventListener('pointermove', at);
        removeEventListener('pointerup', up);
        removeEventListener('resize', resize);
        Engine.clear(engine);
      };
    };

    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); start().catch(() => { el.dataset.on = ''; }); } }, { rootMargin: '500px' });
    near.observe(el);
    return () => { gone = true; near.disconnect(); stop(); };
  }, []);

  return (
    <ul className="bin" ref={box}>
      {pills.map((p) => <li key={p.name} data-group={p.group} style={{ '--s': p.size } as CSSProperties}>{p.name}<small>{p.note}</small></li>)}
    </ul>
  );
}
