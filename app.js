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
      debug.textContent = `janela ${L} x ${A}\ndpr ${dpr}\nescala ${s}x = ${LARG * s} x ${ALT * s}\nposição ${x}, ${y}\nreservas ${topo} / ${base}`;
    }
  }
  const obs = new ResizeObserver(([e]) => {
    const d = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
    ajustar(d && { l: d.inlineSize, a: d.blockSize });
  });
  try { obs.observe(palco, { box: 'device-pixel-content-box' }); } catch { obs.observe(palco); }

  // ---------- Desenho ----------
  function ret(x, y, l, a, cor) { ctx.fillStyle = cor; ctx.fillRect(x, y, l, a); }
  function borda(x, y, l, a, cor) {
    ret(x, y, l, 1, cor); ret(x, y + a - 1, l, 1, cor);
    ret(x, y, 1, a, cor); ret(x + l - 1, y, 1, a, cor);
  }
  function cenario() {
    ret(0, 0, LARG, ALT, '#000');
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
  }
  function desenhar(olho) {
    cenario();
    ctx.save();
    ctx.beginPath(); ctx.rect(12, 140, 156, 148); ctx.clip();
    Sprites.desenhar(ctx, Sprites.QUADROS[olho], 42, 156, Sprites.PALETA);
    ctx.restore();
  }

  // ---------- Laço: 12 quadros/s, redesenha só quando algo muda ----------
  const PISCADA = ['meio', 'fechado', 'meio'];
  let passo = -1, proxima = 0, atual = '', timer = 0;
  const marcarPiscada = () => { proxima = performance.now() + 3000 + Math.random() * 4000; };
  function quadro() {
    if (passo < 0 && performance.now() >= proxima) passo = 0;
    let olho = 'aberto';
    if (passo >= 0) {
      if (passo < PISCADA.length) olho = PISCADA[passo++];
      else { passo = -1; marcarPiscada(); }
    }
    if (olho !== atual) desenhar(atual = olho);
  }
  function ligar() {
    clearInterval(timer);
    if (document.hidden) return;
    quadro();
    timer = setInterval(quadro, 1000 / QPS);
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

  marcarPiscada(); ligar(); manterAcesa();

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
