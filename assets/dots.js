// Draws text as a dot matrix on a <canvas>. Dots scatter away from the pointer.
// Usage: <canvas data-dots="HARUMARU870" data-dots-narrow="HARU|MARU870"></canvas>
(function () {
  const FONT = 'Unbounded';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function DotText(el) {
    const wide = el.dataset.dots.split('|');
    const narrow = (el.dataset.dotsNarrow || el.dataset.dots).split('|');
    const color = el.dataset.dotsColor || '#F5F5F5';
    let dots = [], w = 0, h = 0, step = 9, ctx = null, t = 0;
    let mouse = { x: -9999, y: -9999 };

    function build() {
      w = el.clientWidth;
      if (!w) return;
      step = Math.max(5, Math.min(10, Math.round(w / 140)));
      const lines = w < 760 ? narrow : wide;
      const off = document.createElement('canvas');
      const oc = off.getContext('2d');
      let fs = 200;
      oc.font = '900 ' + fs + 'px ' + FONT + ', Arial Black, sans-serif';
      const maxW = Math.max(...lines.map((l) => oc.measureText(l).width));
      fs = Math.floor((fs * (w - step * 2)) / maxW);
      const lineH = fs * 0.92;
      h = Math.ceil(lineH * lines.length + step * 2);
      off.width = w; off.height = h;
      oc.font = '900 ' + fs + 'px ' + FONT + ', Arial Black, sans-serif';
      oc.fillStyle = '#fff';
      oc.textBaseline = 'middle';
      lines.forEach((l, i) => oc.fillText(l, step, step + lineH * (i + 0.5)));
      const data = oc.getImageData(0, 0, w, h).data;
      dots = [];
      for (let y = step / 2; y < h; y += step) {
        for (let x = step / 2; x < w; x += step) {
          const a = data[(Math.floor(y) * w + Math.floor(x)) * 4 + 3];
          dots.push({ x, y, lit: a > 120, ox: 0, oy: 0, ph: Math.random() * 6.28 });
        }
      }
      const dpr = window.devicePixelRatio || 1;
      el.style.height = h + 'px';
      el.width = w * dpr; el.height = h * dpr;
      ctx = el.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduce) draw();
    }

    function draw() {
      if (!ctx) return;
      t += 0.03;
      const s = step, R = s * 11;
      const sweep = ((t * 120) % (w + 400)) - 200;
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        const dx = d.x - mouse.x, dy = d.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d.lit) {
          const push = dist < R ? (1 - dist / R) * R * 0.7 : 0;
          d.ox += ((dx / dist) * push - d.ox) * 0.14;
          d.oy += ((dy / dist) * push - d.oy) * 0.14;
          const glow = reduce ? 0 : Math.max(0, 1 - Math.abs(d.x - sweep) / 120);
          ctx.globalAlpha = reduce ? 0.9 : 0.72 + 0.18 * Math.sin(t * 2 + d.ph) + 0.1 * glow;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(d.x + d.ox, d.y + d.oy, s * (0.36 + 0.08 * glow), 0, 6.283);
          ctx.fill();
        } else {
          ctx.globalAlpha = dist < R ? 0.25 + 0.5 * (1 - dist / R) : 0.18;
          ctx.fillStyle = dist < R ? color : '#4A4A4A';
          ctx.fillRect(d.x - 1, d.y - 1, 2, 2);
        }
      }
      ctx.globalAlpha = 1;
    }

    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (reduce) draw();
    });
    el.addEventListener('pointerleave', () => {
      mouse = { x: -9999, y: -9999 };
      if (reduce) draw();
    });

    new ResizeObserver(() => { if (el.clientWidth !== w) build(); }).observe(el);
    if (document.fonts) document.fonts.load('900 120px ' + FONT).then(build);
    build();
    if (!reduce) (function loop() { draw(); requestAnimationFrame(loop); })();
  }

  document.querySelectorAll('canvas[data-dots]').forEach(DotText);
})();
