(() => {
  const $ = (s) => document.querySelector(s), root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer:coarse)').matches;
  const vib = (n) => navigator.vibrate && navigator.vibrate(n);

  /* nome em letras animadas */
  const nm = $('#name');
  nm.innerHTML = [...nm.textContent].map((c, i) => `<span class="l" style="--i:${i}" aria-hidden="true">${c === ' ' ? '&nbsp;' : c}</span>`).join('');

  /* início */
  let started = false;
  const start = () => {
    if (started) return; started = true;
    $('#loader').classList.add('off');
    document.body.classList.add('ready');
    type(); watch();
  };
  addEventListener('load', () => setTimeout(start, reduce ? 0 : 800));
  setTimeout(start, 3500);

  /* frases digitadas */
  const h = new Date().getHours();
  const hi = h < 5 ? 'Boa madrugada' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const lines = [hi + '! Seja bem-vinda à Oi, Bonita!', 'Siga a Oi, Bonita! no Instagram', 'Me acompanhe no TikTok', 'Entre em contato com a Oi, Bonita!', 'Catálogo chegando em breve'];
  const el = $('#typed');
  async function type() {
    if (reduce) { el.textContent = lines[0]; return; }
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; ; i = (i + 1) % lines.length) {
      for (const c of lines[i]) { el.textContent += c; await wait(55); }
      await wait(1900);
      while (el.textContent) { el.textContent = el.textContent.slice(0, -1); await wait(24); }
      await wait(350);
    }
  }

  /* brilho do vidro + tilt (desktop) + giroscópio (celular), tudo via rAF */
  const card = $('#card'), par = $('#par');
  let px = .5, py = 0, tick = false, tx = 0, ty = 0;
  const apply = () => {
    tick = false;
    card.style.setProperty('--mx', px * 100 + '%');
    card.style.setProperty('--my', py * 100 + '%');
    if (!coarse) { card.style.setProperty('--ry', (px - .5) * 11 + 'deg'); card.style.setProperty('--rx', (.5 - py) * 11 + 'deg'); }
    if (tx || ty) par.style.transform = `translate3d(${tx}px,${ty}px,0)`;
  };
  const queue = () => { if (!tick) { tick = true; requestAnimationFrame(apply); } };
  addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    px = (e.clientX - r.left) / r.width; py = (e.clientY - r.top) / r.height;
    if (!coarse) { tx = (e.clientX / innerWidth - .5) * -22; ty = (e.clientY / innerHeight - .5) * -22; trail(e.clientX, e.clientY); }
    queue();
  }, { passive: true });
  card.addEventListener('pointerleave', () => { px = .5; py = 0; queue(); });

  let gyroOn = false;
  const gyro = (e) => {
    if (e.gamma == null) return;
    const gx = Math.max(-1, Math.min(1, e.gamma / 30)), gy = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
    px = .5 + gx * .45; py = .35 + gy * .45; tx = gx * -16; ty = gy * -16; queue();
  };
  addEventListener('pointerdown', async () => {
    if (gyroOn || reduce) return;
    const D = window.DeviceOrientationEvent;
    if (!D) return;
    if (D.requestPermission) { try { if (await D.requestPermission() !== 'granted') return; } catch { return; } }
    gyroOn = true; addEventListener('deviceorientation', gyro, { passive: true });
  }, { once: true });

  /* botões: magnético, ripple, vibração */
  document.querySelectorAll('.btn').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      if (reduce || coarse) return;
      const r = b.getBoundingClientRect();
      b.style.setProperty('--tx', (e.clientX - r.left - r.width / 2) * .06 + 'px');
      b.style.setProperty('--ty', (e.clientY - r.top - r.height / 2) * .12 + 'px');
    });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); });
    b.addEventListener('pointerdown', (e) => {
      vib(12);
      const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) / 2, d = document.createElement('span');
      d.className = 'ripple';
      d.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
      b.appendChild(d); setTimeout(() => d.remove(), 700);
    });
  });

  /* toast */
  const toast = $('#toast'); let tt;
  const msg = (t) => { toast.textContent = t; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 2800); };
  $('#store').addEventListener('click', () => { msg('🛍️ O catálogo está em desenvolvimento. Volte em breve!'); burst(innerWidth / 2, innerHeight / 2, 34); });

  /* compartilhar */
  $('#share').addEventListener('click', async () => {
    vib(10);
    const d = { title: document.title, text: 'Conheça a Oi, Bonita! 💖', url: location.href };
    if (navigator.share) { try { await navigator.share(d); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(d.url); msg('🔗 Link copiado!'); } catch { msg('Copie o link na barra do navegador'); }
  });

  /* foto: corações */
  $('#avatarBtn').addEventListener('click', (e) => {
    const b = e.currentTarget, r = b.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, 20, '♥');
    b.classList.remove('squish'); void b.offsetWidth; b.classList.add('squish'); vib(15);
  });

  /* título ao sair da aba */
  const t0 = document.title;
  document.addEventListener('visibilitychange', () => { document.title = document.hidden ? 'Volta aqui, bonita! 💖' : t0; });

  /* partículas: sprites pré-renderizados, sem shadowBlur por frame */
  const cv = $('#sparkles'), ctx = cv.getContext('2d');
  let W, H, ps = [], MAX = coarse ? 22 : 55;
  const dpr = coarse ? 1 : Math.min(devicePixelRatio || 1, 1.5);
  const fit = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  addEventListener('resize', fit); fit();
  const glyphs = ['✦', '♥', '✧', '•'], sprites = {};
  glyphs.forEach((g) => {
    const c = document.createElement('canvas'); c.width = c.height = 48;
    const x = c.getContext('2d');
    x.font = '28px Poppins,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#fff'; x.shadowColor = 'rgba(255,255,255,.9)'; x.shadowBlur = 8; x.fillText(g, 24, 25);
    sprites[g] = c;
  });
  const spawn = (x, y, mode, g) => ({
    x, y, g: g || glyphs[Math.random() * glyphs.length | 0], s: 14 + Math.random() * 16, w: Math.random() * 6, mode,
    vx: mode === 1 ? (Math.random() - .5) * 9 : mode === 2 ? (Math.random() - .5) * 1.2 : (Math.random() - .5) * .4,
    vy: mode === 1 ? (Math.random() - .85) * 9 : mode === 2 ? -.5 - Math.random() : -.3 - Math.random() * .7,
    life: 1, decay: mode === 1 ? .017 : mode === 2 ? .03 : .0025
  });
  function burst(x, y, n, g) { if (reduce) return; for (let i = 0; i < n && ps.length < 140; i++) ps.push(spawn(x, y, 1, g)); }
  let lastTrail = 0;
  function trail(x, y) { const t = performance.now(); if (reduce || t - lastTrail < 70) return; lastTrail = t; ps.push(spawn(x, y, 2)); }
  addEventListener('pointerdown', (e) => burst(e.clientX, e.clientY, coarse ? 6 : 9));
  if (!reduce) setInterval(() => { if (!document.hidden && ps.length < MAX) ps.push(spawn(Math.random() * W, H + 20, 0)); }, 420);
  let last = 0;
  const loop = (t) => {
    requestAnimationFrame(loop);
    if (document.hidden || (coarse && t - last < 33)) return;
    const k = Math.min((t - last) / 16.7, 3); last = t;
    ctx.clearRect(0, 0, W, H);
    ps = ps.filter((p) => p.life > 0 && p.y > -40);
    for (const p of ps) {
      p.w += .03 * k; p.x += (p.vx + (p.mode === 0 ? Math.sin(p.w) * .5 : 0)) * k; p.y += p.vy * k;
      if (p.mode === 1) p.vy += .22 * k;
      p.life -= p.decay * k;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life)) * .85;
      ctx.drawImage(sprites[p.g], p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    }
  };
  requestAnimationFrame(loop);

  /* modo leve automático: se o aparelho engasgar, reduz só blur e quantidade de partículas */
  function watch() {
    if (reduce) return;
    let n = 0, sum = 0, prev = performance.now();
    const f = (t) => {
      const d = t - prev; prev = t;
      if (d < 200) { sum += d; n++; }
      if (n < 90) requestAnimationFrame(f);
      else if (sum / n > 26) { root.classList.add('lite'); MAX = Math.round(MAX / 2); }
    };
    requestAnimationFrame(f);
  }
})();
