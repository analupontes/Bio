(() => {
  const $ = (s) => document.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* loader + entrada */
  addEventListener('load', () => setTimeout(() => {
    $('#loader').classList.add('off');
    document.body.classList.add('ready');
    type();
  }, reduce ? 0 : 900));

  /* texto digitado */
  const lines = ['Bem-vinda à Oi, Bonita!', 'Me siga no Instagram e no TikTok', 'Fale comigo no WhatsApp', 'Catálogo chegando em breve'];
  const el = $('#typed');
  async function type() {
    if (reduce) { el.textContent = lines[0]; return; }
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; ; i = (i + 1) % lines.length) {
      for (const c of lines[i]) { el.textContent += c; await wait(55); }
      await wait(1800);
      while (el.textContent) { el.textContent = el.textContent.slice(0, -1); await wait(26); }
      await wait(350);
    }
  }

  /* inclinação 3D + brilho do vidro que segue o ponteiro */
  const card = $('#card');
  const move = (x, y) => {
    const r = card.getBoundingClientRect();
    const px = (x - r.left) / r.width, py = (y - r.top) / r.height;
    card.style.setProperty('--mx', px * 100 + '%');
    card.style.setProperty('--my', py * 100 + '%');
    if (!reduce && matchMedia('(hover:hover)').matches) {
      card.style.setProperty('--ry', (px - .5) * 12 + 'deg');
      card.style.setProperty('--rx', (.5 - py) * 12 + 'deg');
    }
  };
  addEventListener('pointermove', (e) => move(e.clientX, e.clientY));
  card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });

  /* botões magnéticos + ripple */
  document.querySelectorAll('.btn').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      if (reduce) return;
      const r = b.getBoundingClientRect();
      b.style.setProperty('--tx', (e.clientX - r.left - r.width / 2) * .06 + 'px');
      b.style.setProperty('--ty', (e.clientY - r.top - r.height / 2) * .12 + 'px');
    });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); });
    b.addEventListener('pointerdown', (e) => {
      const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) / 2;
      const d = document.createElement('span');
      d.className = 'ripple';
      d.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
      b.appendChild(d); setTimeout(() => d.remove(), 700);
    });
  });

  /* toast do catálogo */
  const toast = $('#toast'); let t;
  $('#store').addEventListener('click', () => {
    toast.textContent = '🛍️ O catálogo está em desenvolvimento. Volte em breve!';
    toast.classList.add('show'); clearTimeout(t);
    t = setTimeout(() => toast.classList.remove('show'), 2800);
    burst(innerWidth / 2, innerHeight / 2, 40);
  });

  /* partículas: brilhos e corações */
  const cv = $('#sparkles'), ctx = cv.getContext('2d');
  let W, H, ps = [];
  const fit = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; };
  addEventListener('resize', fit); fit();
  const glyphs = ['✦', '♥', '✧', '•'];
  const spawn = (x, y, burstMode) => ({
    x, y, g: glyphs[Math.random() * glyphs.length | 0], s: 8 + Math.random() * 16,
    vx: burstMode ? (Math.random() - .5) * 9 : (Math.random() - .5) * .4,
    vy: burstMode ? (Math.random() - .8) * 9 : -.3 - Math.random() * .7,
    life: 1, decay: burstMode ? .016 : .002 + Math.random() * .002, burst: burstMode, w: Math.random() * 6
  });
  function burst(x, y, n) { if (!reduce) for (let i = 0; i < n; i++) ps.push(spawn(x, y, true)); }
  addEventListener('pointerdown', (e) => burst(e.clientX, e.clientY, 8));
  if (!reduce) setInterval(() => { if (ps.length < 60) ps.push(spawn(Math.random() * W, H + 20, false)); }, 380);
  (function loop() {
    ctx.clearRect(0, 0, W, H);
    ps = ps.filter((p) => p.life > 0 && p.y > -40);
    for (const p of ps) {
      p.w += .03; p.x += p.vx + (p.burst ? 0 : Math.sin(p.w) * .5); p.y += p.vy;
      if (p.burst) p.vy += .22;
      p.life -= p.decay;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life)) * .85;
      ctx.fillStyle = '#fff'; ctx.font = p.s + 'px Poppins,sans-serif';
      ctx.shadowColor = 'rgba(255,255,255,.9)'; ctx.shadowBlur = 10;
      ctx.fillText(p.g, p.x, p.y);
    }
    requestAnimationFrame(loop);
  })();
})();
