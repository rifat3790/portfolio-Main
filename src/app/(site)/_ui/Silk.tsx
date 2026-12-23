'use client';

import { useEffect, useRef } from 'react';

const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

// Folded cloth: a few warped waves give the height, its slope decides where the light falls.
const FRAGMENT = `precision highp float;
uniform vec2 size,hand;uniform float time;uniform vec3 base,shade,light;
float fold(vec2 p){
  float t=time*.11;
  for(float i=1.;i<4.;i++){p.x+=.55/i*sin(i*1.7*p.y+t+i);p.y+=.42/i*cos(i*1.3*p.x-t*.8);}
  return sin(p.x*1.6+p.y*2.1)*.5+.5;
}
void main(){
  vec2 p=gl_FragCoord.xy/size.y*1.5+hand*.16;
  float e=.012,h=fold(p);
  vec2 slope=vec2(fold(p+vec2(e,0.))-h,fold(p+vec2(0.,e))-h)/e;
  float lit=dot(normalize(vec3(-slope,1.5)),normalize(vec3(-.5+hand.x*.5,.65,.8)));
  vec3 c=mix(shade,base,smoothstep(.1,.78,lit));
  c=mix(c,light,smoothstep(.8,1.,lit)*.9);
  gl_FragColor=vec4(c,1.);
}`;

/** Slowly moving silk drawn on the graphics card. The CSS background shows until it is ready. */
export default function Silk() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const root = document.documentElement;
    if (!canvas || !('motion' in root.dataset)) return;
    let stop = () => {};

    const start = () => {
      const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
      if (!gl) return;
      const program = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.bindAttribLocation(program, 0, 'a');
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const at = (name: string) => gl.getUniformLocation(program, name);
      const [size, hand, time] = [at('size'), at('hand'), at('time')];

      const colours = () => {
        const style = getComputedStyle(canvas);
        for (const name of ['base', 'shade', 'light']) {
          // The build shortens #ffffff to #fff.
          const hex = style.getPropertyValue(`--silk-${name}`).trim().slice(1);
          const n = parseInt(hex.length === 3 ? hex.replace(/./g, '$&$&') : hex, 16);
          gl.uniform3f(at(name), (n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
        }
      };
      // Cloth has no sharp edges, so a third of the pixels is enough, and phones get by with less.
      const phone = matchMedia('(pointer: coarse)').matches, part = phone ? 5 : 3, pause = phone ? 48 : 32;
      const fit = () => {
        canvas.width = Math.max(1, Math.round(canvas.clientWidth / part));
        canvas.height = Math.max(1, Math.round(canvas.clientHeight / part));
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(size, canvas.width, canvas.height);
      };
      const to = { x: 0, y: 0 }, now = { x: 0, y: 0 };
      let frame = 0, last = 0;
      const draw = (t: number) => {
        frame = requestAnimationFrame(draw);
        if (t - last < pause) return;
        last = t;
        now.x += (to.x - now.x) * 0.06;
        now.y += (to.y - now.y) * 0.06;
        gl.uniform2f(hand, now.x, now.y);
        gl.uniform1f(time, t / 1000 + 40);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      const move = (e: PointerEvent) => { to.x = e.clientX / innerWidth - 0.5; to.y = 0.5 - e.clientY / innerHeight; };
      const seen = new IntersectionObserver(([e]) => { cancelAnimationFrame(frame); if (e.isIntersecting) frame = requestAnimationFrame(draw); });
      const resized = new ResizeObserver(fit);
      const theme = new MutationObserver(colours);
      colours();
      fit();
      seen.observe(canvas);
      resized.observe(canvas);
      theme.observe(root, { attributeFilter: ['data-theme'] });
      addEventListener('pointermove', move, { passive: true });
      canvas.dataset.on = '';
      stop = () => {
        cancelAnimationFrame(frame);
        seen.disconnect(); resized.disconnect(); theme.disconnect();
        removeEventListener('pointermove', move);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      };
    };

    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      timer = window.setTimeout(start, performance.now() < 3000 ? 1500 : 60);
    }, { rootMargin: '300px' });
    let timer = 0;
    near.observe(canvas);
    return () => { near.disconnect(); clearTimeout(timer); stop(); };
  }, []);

  return <canvas ref={ref} className="silk" aria-hidden />;
}
