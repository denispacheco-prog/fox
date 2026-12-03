'use strict';
(() => {
  const LARG = 180, ALT = 390;
  const RESERVA_TOPO = 16, RESERVA_BASE = 12;   // podem ser cortadas
  const MIOLO = ALT - RESERVA_TOPO - RESERVA_BASE;
  const QPS = 12;

  const palco = document.getElementById('palco');
  const tela = document.getElementById('tela');
  const ctx = tela.getContext('2d', { alpha: false });
  const debug = document.getElementById('debug');
  const comDebug = new URLSearchParams(location.search).has('debug');

  let medidas = '';

  // ---------- Escala inteira ----------
  function ajustar(fisica) {
    const dpr = window.devicePixelRatio || 1;
    const r = palco.getBoundingClientRect();
    const L = fisica ? fisica.l : Math.round(r.width * dpr);
    const A = fisica ? fisica.a : Math.round(r.height * dpr);
    const est = getComputedStyle(palco);
    const topo = Math.round((parseFloat(est.scrollPaddingTop) || 0) * dpr);
    const base = Math.round((parseFloat(est.scrollPaddingBottom) || 0) * dpr);
    // Tolerância de 2 px: o arredondamento do navegador não pode derrubar a escala.
    const s = Math.max(1, Math.floor(Math.min((L + 2) / LARG, (A - topo - base + 2) / MIOLO)));
    const x = Math.round((L - LARG * s) / 2);
    let y = Math.round((A - ALT * s) / 2);
    // O miolo (janela, TV e letreiro) fica fora da câmera e dos gestos.
    y = Math.min(y, A - base - (ALT - RESERVA_BASE) * s);
    y = Math.max(y, topo - RESERVA_TOPO * s);
    tela.style.width = LARG * s / dpr + 'px';
    tela.style.height = ALT * s / dpr + 'px';
    tela.style.left = x / dpr + 'px';
    tela.style.top = y / dpr + 'px';
    if (comDebug) {
      debug.hidden = false;
      medidas = `janela ${L} x ${A}\ndpr ${dpr}\nescala ${s}x = ${LARG * s} x ${ALT * s}\nposição ${x}, ${y}\nreservas ${topo} / ${base}`;
    }
  }
  const obs = new ResizeObserver(([e]) => {
    const d = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
    ajustar(d && { l: d.inlineSize, a: d.blockSize });
  });
  try { obs.observe(palco, { box: 'device-pixel-content-box' }); } catch { obs.observe(palco); }

  // ---------- Partes prontas (desenhadas uma vez só) ----------
  function novaTela(l, a) {
    const c = document.createElement('canvas'); c.width = l; c.height = a;
    return [c, c.getContext('2d')];
  }
  const TV = { x: 12, y: 140, l: 156, a: 148 };
  const FOX = { x: 30, y: 16 };                  // dentro da tela da TV
  const CORTE = 98;                              // acima: cabeça; abaixo: jaqueta

  const [cenario, cc] = novaTela(LARG, ALT);
  (function desenharCenario() {
    const ret = (x, y, l, a, cor) => { cc.fillStyle = cor; cc.fillRect(x, y, l, a); };
    const borda = (x, y, l, a, cor) => {
      ret(x, y, l, 1, cor); ret(x, y + a - 1, l, 1, cor);
      ret(x, y, 1, a, cor); ret(x + l - 1, y, 1, a, cor);
    };
    borda(4, 16, 172, 92, '#1c2436');                 // janela
    ret(89, 17, 1, 90, '#141a28');
    for (let i = 0; i < 20; i++) {                     // antenas da TV
      ret(88 - i * 2, 131 - i, 2, 1, '#2a2438'); ret(90 + i * 2, 131 - i, 2, 1, '#2a2438');
    }
    ret(4, 132, 172, 182, '#0b0912'); borda(4, 132, 172, 182, '#2a2438');
    ret(10, 138, 160, 152, '#000'); borda(10, 138, 160, 152, '#1c1828');
    for (let i = 0; i < 8; i++) ret(16 + i * 4, 296, 2, 12, '#1c1828');   // alto-falante
    borda(128, 296, 12, 12, '#2a2438'); borda(148, 296, 12, 12, '#2a2438'); // botões
    ret(133, 297, 2, 5, '#4a4060'); ret(153, 301, 6, 2, '#4a4060');
    ret(24, 314, 16, 8, '#161220'); ret(140, 314, 16, 8, '#161220');
    borda(4, 326, 172, 52, '#1c2436'); ret(129, 330, 1, 44, '#1c2436');   // letreiro
  })();

  // Cada combinação de olhos e antenas é desenhada na primeira vez e guardada.
  const guardados = new Map();
  function fox(p, tinta) {
    const chave = [p.abertura, p.dx, p.dy, p.antena, tinta || ''].join();
    let c = guardados.get(chave);
    if (!c) {
      let g; [c, g] = novaTela(Sprites.W, Sprites.H);
      Sprites.desenhar(g, Sprites.quadro(p), 0, 0, Sprites.PALETA);
      if (tinta) { g.globalCompositeOperation = 'source-in'; g.fillStyle = tinta; g.fillRect(0, 0, Sprites.W, Sprites.H); }
      guardados.set(chave, c);
    }
    return c;
  }

  // ---------- Fundo: túnel de linhas neon girando ----------
  const [neon, nc] = novaTela(TV.l, TV.a);
  const nd = nc.createImageData(TV.l, TV.a);
  const npx = new Uint32Array(nd.data.buffer);
  const CORES = [[190, 30, 150], [20, 140, 170], [95, 50, 190]];
  function tracar(x0, y0, x1, y1, cor) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    for (let e = dx + dy; ;) {
      if (x0 >= 0 && x0 < TV.l && y0 >= 0 && y0 < TV.a) npx[y0 * TV.l + x0] = cor;
      if (x0 === x1 && y0 === y1) return;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  function desenharNeon(n) {
    npx.fill(0xff000000);
    const ANEIS = 9, cx = TV.l / 2, cy = TV.a / 2;
    for (let i = 0; i < ANEIS; i++) {
      const avanco = i + n / 40, f = (avanco % ANEIS) / ANEIS;
      const raio = 8 + f * f * 150, giro = n / 90 + f * 1.4;
      const luz = 0.15 + 0.6 * f;                // fraco no fundo, mais vivo na frente
      const [r, g, b] = CORES[((i - Math.floor(avanco / ANEIS)) % 3 + 3) % 3].map(v => v * luz | 0);
      const cor = (0xff000000 | b << 16 | g << 8 | r) >>> 0;
      for (let k = 0; k < 4; k++) {
        const t = giro + k * Math.PI / 2, u = t + Math.PI / 2;
        tracar(cx + Math.cos(t) * raio, cy + Math.sin(t) * raio, cx + Math.cos(u) * raio, cy + Math.sin(u) * raio, cor);
      }
    }
    nc.putImageData(nd, 0, 0);
  }

  // ---------- Comportamento do Fox ----------
  const seg = s => Math.round(s * QPS);
  const entre = (a, b) => a + Math.random() * (b - a);
  const PISCADA = [0.5, 0, 0.5];
  const OLHARES = [[-3, 0], [3, 0], [0, -2], [-2, -2], [2, -2]];
  const pose = { abertura: 1, dx: 0, dy: 0, antena: 0 };
  let n = 0;
  let piscaEm = seg(3), piscaPasso = -1;
  let olhaEm = seg(6), olhaAte = 0;
  function atuar() {
    pose.abertura = 1;
    if (piscaPasso < 0 && n >= piscaEm) piscaPasso = 0;
    if (piscaPasso >= 0) {
      pose.abertura = PISCADA[piscaPasso++];
      if (piscaPasso === PISCADA.length) { piscaPasso = -1; piscaEm = n + seg(entre(3, 7)); }
    }
    if (n >= olhaEm) {
      [pose.dx, pose.dy] = OLHARES[Math.random() * OLHARES.length | 0];
      olhaAte = n + seg(entre(1, 2.5));
      olhaEm = n + seg(entre(8, 20));
    } else if (n === olhaAte) pose.dx = pose.dy = 0;
    pose.antena = [0, 1, 0, -1][Math.floor(n / 7) % 4];
  }

  // ---------- Glitch ----------
  let glitch = null, glitchEm = seg(comDebug ? 3 : 10);
  function sortearGlitch() {
    if (glitch && n >= glitch.ate) { glitch = null; glitchEm = n + seg(comDebug ? 3 : entre(15, 60)); }
    if (!glitch && n >= glitchEm)
      glitch = { tipo: ['corte', 'cor', 'trava', 'rola'][Math.random() * 4 | 0], ate: n + seg(entre(0.2, 0.6)) + 1, ini: n };
  }

  // ---------- Tela da TV ----------
  const [tv, tc] = novaTela(TV.l, TV.a);
  function pintarFox(img, x, y, respiro) {
    tc.drawImage(img, 0, CORTE, Sprites.W, Sprites.H - CORTE, x, y + CORTE, Sprites.W, Sprites.H - CORTE);
    tc.drawImage(img, 0, 0, Sprites.W, CORTE, x, y + respiro, Sprites.W, CORTE);
  }
  function desenharTV() {
    desenharNeon(n);
    tc.drawImage(neon, 0, 0);
    const respiro = Math.floor(n / 20) % 2;
    if (glitch && glitch.tipo === 'cor') {
      pintarFox(fox(pose, '#a0186e'), FOX.x - 4, FOX.y, respiro);
      pintarFox(fox(pose, '#147a8c'), FOX.x + 4, FOX.y, respiro);
    }
    pintarFox(fox(pose), FOX.x, FOX.y, respiro);
    tc.fillStyle = 'rgba(0,0,0,.28)';                        // scanlines
    for (let y = 1; y < TV.a; y += 2) tc.fillRect(0, y, TV.l, 1);
    tc.fillStyle = 'rgba(120,160,255,.06)';                  // faixa de varredura
    tc.fillRect(0, (n * 1.5 | 0) % (TV.a + 30) - 30, TV.l, 24);
  }
  function mostrarTV() {
    if (glitch && glitch.tipo === 'corte') {
      for (let y = 0; y < TV.a;) {
        const a = Math.min(4 + (Math.random() * 22 | 0), TV.a - y);
        const dx = Math.random() < 0.45 ? Math.round(entre(-14, 14)) : 0;
        ctx.drawImage(tv, 0, y, TV.l, a, TV.x + dx, TV.y + y, TV.l, a);
        y += a;
      }
    } else if (glitch && glitch.tipo === 'rola') {
      const d = (n - glitch.ini) * 23 % TV.a;
      ctx.drawImage(tv, TV.x, TV.y + d);
      ctx.drawImage(tv, TV.x, TV.y + d - TV.a);
    } else ctx.drawImage(tv, TV.x, TV.y);
  }

  // ---------- Proteção da tela: a cena anda até 2 pixels lógicos a cada 3 minutos ----------
  const PASSOS = [[0, 0], [1, -1], [2, 0], [1, 1], [0, 2], [-1, 1], [-2, 0], [-1, -1], [0, -2], [1, -2], [2, 1], [-1, 2], [-2, -1]];
  const passoCena = () => PASSOS[Math.floor(Date.now() / (comDebug ? 4000 : 180000)) % PASSOS.length];

  // ---------- Laço: 12 quadros/s, parado quando a aba está oculta ----------
  let timer = 0, custo = 0;
  function quadro() {
    const t0 = performance.now();
    n++;
    atuar(); sortearGlitch();
    // "trava": congela a imagem da TV e depois solta
    if (!(glitch && glitch.tipo === 'trava')) desenharTV();
    const [dx, dy] = passoCena();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, LARG, ALT);
    ctx.translate(dx, dy);
    ctx.drawImage(cenario, 0, 0);
    ctx.save();
    ctx.beginPath(); ctx.rect(TV.x, TV.y, TV.l, TV.a); ctx.clip();
    mostrarTV();
    ctx.restore();
    if (comDebug) {
      custo = custo * 0.95 + (performance.now() - t0) * 0.05;
      if (n % 6 === 0) debug.textContent = `${medidas}\nquadro ${custo.toFixed(2)} ms\nglitch ${glitch ? glitch.tipo : '-'}\ncena ${dx}, ${dy}`;
    }
  }
  function ligar() {
    clearInterval(timer);
    if (!document.hidden) timer = setInterval(quadro, 1000 / QPS);
  }

  // ---------- Tela acesa e tela cheia ----------
  let trava = null;
  async function manterAcesa() {
    if (!('wakeLock' in navigator) || document.hidden || (trava && !trava.released)) return;
    try { trava = await navigator.wakeLock.request('screen'); } catch { /* tenta de novo no próximo toque */ }
  }
  document.addEventListener('visibilitychange', () => { ligar(); manterAcesa(); });
  palco.addEventListener('click', () => {
    manterAcesa();
    if (!document.fullscreenElement && !matchMedia('(display-mode: fullscreen)').matches && palco.requestFullscreen)
      document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  });
  document.addEventListener('contextmenu', e => e.preventDefault());

  quadro(); ligar(); manterAcesa();

  // ---------- Service worker: o aparelho fica 24h ligado, então procura versão nova de hora em hora ----------
  if ('serviceWorker' in navigator) {
    const tinha = !!navigator.serviceWorker.controller;
    let recarregou = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (tinha && !recarregou) { recarregou = true; location.reload(); }
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      const procurar = () => reg.update().catch(() => {});
      setInterval(procurar, 3600000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) procurar(); });
    }).catch(() => {});
  }
})();
