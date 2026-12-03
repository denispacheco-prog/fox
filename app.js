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
    const chave = [p.abertura, p.dx, p.dy, p.antena, p.boca, tinta || ''].join();
    let c = guardados.get(chave);
    if (!c) {
      let g; [c, g] = novaTela(Sprites.W, Sprites.H);
      Sprites.desenhar(g, Sprites.quadro(p), 0, 0, paleta);
      if (tinta) { g.globalCompositeOperation = 'source-in'; g.fillStyle = tinta; g.fillRect(0, 0, Sprites.W, Sprites.H); }
      if (guardados.size > 250) guardados.clear();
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
  const pose = { abertura: 1, dx: 0, dy: 0, antena: 0, boca: 0 };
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
    pose.boca = falando() ? [1, 2, 3, 2, 0][Math.floor(n / 2) % 5] : 0;
    pose.antena = [0, 1, 0, -1][Math.floor(n / 7) % 4];
  }

  // ---------- Janela: o tempo lá fora ----------
  const JAN = { x: 5, y: 17, l: 170, a: 90 };
  const [janela, jc] = novaTela(JAN.l, JAN.a);
  let semente = 7;
  const fixo = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const PREDIOS = [];
  for (let x = 0; x < JAN.l;) { const l = 9 + (fixo() * 13 | 0); PREDIOS.push({ x, l, a: 14 + (fixo() * 30 | 0), antena: fixo() < 0.3 }); x += l; }
  const LUZES = [];
  for (const p of PREDIOS) for (let x = 2; x < p.l - 3; x += 4) for (let y = 3; y < p.a - 2; y += 5)
    if (fixo() < 0.4) LUZES.push({ x: p.x + x, y: JAN.a - p.a + y, fase: fixo() });
  const ESTRELAS = Array.from({ length: 26 }, () => ({ x: fixo() * JAN.l | 0, y: fixo() * 50 | 0, fase: fixo() * 60 | 0 }));
  const GOTAS = Array.from({ length: 70 }, () => ({ x: fixo() * JAN.l, y: fixo() * JAN.a, v: 0.8 + fixo() * 0.4 }));
  const NUVENS = Array.from({ length: 5 }, (_, i) => ({ x: i * 46, y: 6 + (fixo() * 22 | 0), v: 0.03 + fixo() * 0.05, l: 30 + (fixo() * 16 | 0) }));
  const CEUS = {                                   // faixas de cima para baixo
    sol: ['#0f3a6b', '#174d86', '#22619f', '#3277b3'], nublado: ['#3a444f', '#465260', '#536170', '#617080'],
    garoa: ['#323d49', '#3c4956', '#475664', '#526372'], chuva: ['#25303c', '#2e3b49', '#374656', '#405163'],
    tempestade: ['#1c1a2a', '#252338', '#2e2c45', '#383652'], noite: ['#000', '#02030a', '#050614', '#0a0a1e'],
  };
  const COR_NUVEM = { sol: '#7d9bb8', nublado: '#8994a0', garoa: '#6c7986', chuva: '#56626f', tempestade: '#3d394f' };
  let raioAte = 0, raioEm = 0, raioX = 80;
  function desenharJanela(c) {
    const tipo = c.tipo || 'nublado', chove = ['garoa', 'chuva', 'tempestade'].includes(tipo);
    const R = (x, y, l, a, cor) => { jc.fillStyle = cor; jc.fillRect(x | 0, y | 0, l, a); };
    const ceu = CEUS[c.noite ? 'noite' : tipo];
    for (let i = 0; i < 4; i++) {
      const y = Math.round(i * JAN.a / 4);
      R(0, y, JAN.l, 24, ceu[i]);
      if (i) for (let x = 0; x < JAN.l; x += 2) R(x, y - 1, 1, 1, ceu[i]);
    }
    if (c.noite && tipo === 'sol') for (const e of ESTRELAS) R(e.x, e.y, 1, 1, (n + e.fase) % 60 < 6 ? '#2c3048' : '#7c84a8');
    if (tipo === 'sol' || tipo === 'nublado') {
      const p = c.noite ? ((Clima.minutos() + 360) % 1440) / 720 : c.sol;       // arco do sol ou da lua
      const x = Math.round(14 + Math.min(1, p) * (JAN.l - 28)), y = Math.round(44 - Math.sin(Math.min(1, p) * Math.PI) * 30);
      for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
        if (i * i + j * j > 50) continue;
        if (c.noite) { if ((i - 3) ** 2 + (j + 2) ** 2 > 40) R(x + i, y + j, 1, 1, '#a9aec4'); }
        else R(x + i, y + j, 1, 1, tipo === 'nublado' ? '#a39a78' : i * i + j * j > 34 ? '#b8801c' : '#e0aa30');
      }
      if (!c.noite && tipo === 'sol') for (let k = 0; k < 8; k++) {
        const t = k * Math.PI / 4 + n / 120, d = 10 + (n / 8 + k | 0) % 2;
        R(x + Math.round(Math.cos(t) * d), y + Math.round(Math.sin(t) * d), 2, 1, '#b8801c');
      }
    }
    const nuvens = tipo === 'sol' ? 1 : 5, corN = c.noite ? '#12141f' : COR_NUVEM[tipo];
    for (let i = 0; i < nuvens; i++) {
      const v = NUVENS[i], x = (v.x + n * v.v) % (JAN.l + 60) - 50;
      R(x + 6, v.y, v.l - 18, 4, corN); R(x + 2, v.y + 4, v.l - 6, 4, corN); R(x, v.y + 8, v.l, 3, corN);
    }
    if (tipo === 'tempestade') {                    // raio curto, sem piscar a tela inteira
      if (n >= raioEm) { raioAte = n + 3; raioEm = n + seg(entre(6, 18)); raioX = 20 + Math.random() * 130 | 0; }
      if (n < raioAte) for (let y = 12, x = raioX; y < 62; y += 5) { const z = x + (Math.sin(y * 7 + raioX) * 6 | 0); R(Math.min(x, z), y, Math.abs(z - x) + 1, 1, '#c9b8ff'); R(z, y, 1, 5, '#c9b8ff'); x = z; }
    }
    const [pred, topo, lado] = c.noite ? ['#06070b', '#141823', '#10131c'] : ['#151b24', '#2b3542', '#222b36'];
    for (const p of PREDIOS) {
      const y = JAN.a - p.a;
      R(p.x, y, p.l, p.a, pred); R(p.x, y, p.l, 1, topo); R(p.x, y, 1, p.a, lado);
      if (p.antena) { R(p.x + (p.l >> 1), y - 8, 1, 8, topo); if (n % 24 < 12) R(p.x + (p.l >> 1), y - 9, 1, 1, '#a02030'); }
    }
    // Janelas acesas: trocam aos poucos, para não marcar a tela
    const acesas = c.noite ? 0.55 : tipo === 'tempestade' ? 0.25 : chove ? 0.1 : 0;
    for (const l of LUZES) if ((l.fase + n / 9000) % 1 < acesas) R(l.x, l.y, 2, 2, c.noite ? '#8a6a24' : '#4a3c1c');
    if (chove) {
      const garoa = tipo === 'garoa', qtd = garoa ? 26 : tipo === 'chuva' ? 48 : 70, v = garoa ? 2.5 : 7;
      for (let i = 0; i < qtd; i++) {
        const g = GOTAS[i], y = (g.y + n * v * g.v) % (JAN.a + 8) - 8;
        R((g.x + (garoa ? 0 : -y * 0.2) + JAN.l) % JAN.l, y, 1, garoa ? 2 : 5, c.noite ? (garoa ? '#34506a' : '#3f6f96') : garoa ? '#8fa6ba' : '#7fa9cc');
      }
    }
  }

  // ---------- Letreiro ----------
  const LET = { x: 8, y: 332, l: 164, a: 40, colunas: 20, linhas: 4 };
  const [letreiro, lc] = novaTela(LET.l, LET.a);
  const COR_FALA = '#3fb6c8', COR_TEMP = '#d9a53a';
  function quebrar(texto) {
    const linhas = [];
    for (const p of texto.split(' ')) {
      const u = linhas.length - 1;
      if (u >= 0 && linhas[u].length + 1 + p.length <= LET.colunas) linhas[u] += ' ' + p; else linhas.push(p);
    }
    return linhas;
  }
  const cabe = ls => ls.length <= LET.linhas && ls.every(l => l.length <= LET.colunas);
  // Trava e repete a primeira sílaba de uma palavra: "chu-chu-chuva".
  function gaguejar(texto) {
    const ps = texto.split(' '), cand = ps.map((p, i) => [p, i]).filter(([p]) => /^[a-záéíóúâêôãõç]{5,}/i.test(p));
    if (!cand.length) return texto;
    const [p, i] = cand[Math.random() * cand.length | 0];
    const m = /^[^aeiouáéíóúâêôãõ]*[aeiouáéíóúâêôãõ]/i.exec(p);
    if (!m) return texto;
    const s = m[0].toLowerCase();
    ps[i] = m[0] + '-' + s + '-' + p.toLowerCase();
    const novo = ps.join(' ');
    return cabe(quebrar(novo)) ? novo : texto;
  }
  const FALAS = {
    sol: ['Sol na cidade! Meus alfinetes até brilham.', 'Céu limpo, moicano em pé. Segue o programa.', 'Dia claro em São Paulo. Eu vejo tudo daqui.'],
    solNoite: ['Noite limpa. Dá quase para ver meu planeta.', 'Lua no ar e jaqueta fechada. Boa noite!'],
    nublado: ['Nublado. O céu está fora do ar.', 'Muita nuvem. Alguém ajusta a antena?'],
    garoa: ['Garoa fina. Clássico paulistano no ar!', 'Garoando. Minhas tachinhas vão enferrujar.'],
    chuva: ['Chuva lá fora! Leve o guarda-chuva.', 'Chovendo! Meu moicano não aceita água.'],
    tempestade: ['Tempestade! Fique longe da janela.', 'Raios no ar! Minhas antenas estão tremendo.'],
    calor: ['Calorão! Meu moicano está derretendo.', 'Que calor! Beba água, terráqueo.'],
    frio: ['Que frio! Cadê o meu cachecol?'],
    semDados: ['Sintonizando o clima...'],
  };
  let fala = { linhas: [], ini: 0, total: 0 }, falaEm = seg(2), ultimaFala = '';
  function escolherFala(c) {
    if (!c.tipo) return c.falhou ? 'Sem sinal. Sigo procurando o clima.' : FALAS.semDados[0];
    if (c.velho && Math.random() < 0.5) return `Sem sinal novo. Clima das ${c.hora}.`;
    let op = [...(FALAS[c.noite && c.tipo === 'sol' ? 'solNoite' : c.tipo] || FALAS.nublado)];
    if (c.sens >= 32) op.push(...FALAS.calor);
    if (c.temp <= 15) op.push(...FALAS.frio);
    const outras = op.filter(f => f !== ultimaFala);
    return (outras.length ? outras : op)[Math.random() * (outras.length || op.length) | 0];
  }
  function falar(texto) {
    ultimaFala = texto;
    const linhas = quebrar(Math.random() < 0.6 ? gaguejar(texto) : texto);
    fala = { linhas, ini: n, total: linhas.join('').length };
  }
  const falando = () => (n - fala.ini) * 1.5 < fala.total;
  let marcaLetreiro = '';
  function desenharLetreiro(c) {
    if (n >= falaEm) { falar(escolherFala(c)); falaEm = n + seg(c.tipo ? 45 : 12); }
    if (n - fala.ini > seg(30)) fala.linhas = [];   // descansa a tela
    const temp = c.tipo ? Math.round(c.temp) + '°' : '--°';
    const visiveis = Math.min(fala.total, Math.floor((n - fala.ini) * 1.5));
    const marca = fala.ini + '|' + fala.linhas.length + '|' + visiveis + '|' + temp;
    if (marca === marcaLetreiro) return;
    marcaLetreiro = marca;
    lc.clearRect(0, 0, LET.l, LET.a);
    let resta = visiveis;
    fala.linhas.forEach((l, i) => {
      if (resta <= 0) return;
      Sprites.texto(lc, l.slice(0, resta), 0, i * 10, COR_FALA, 1);
      resta -= l.length;
    });
    Sprites.texto(lc, temp, 124 + Math.max(0, (40 - temp.length * 12) >> 1), 10, COR_TEMP, 2);
  }

  // ---------- Moicano conforme o clima: chuva, calor, noite, normal ----------
  const MOICANOS = {
    rosa: ['#e0369a', '#8f1c6b', '#ff7fca'], azul: ['#2f7de0', '#1a3f8f', '#7fc0ff'],
    laranja: ['#f0801c', '#9a4410', '#ffc060'], roxo: ['#8a3fe0', '#4f1c8f', '#c08fff'],
  };
  const paleta = { ...Sprites.PALETA };
  let corMoicano = 'rosa';
  function pintarMoicano(c) {
    const cor = ['garoa', 'chuva', 'tempestade'].includes(c.tipo) ? 'azul' : c.sens >= 32 ? 'laranja' : c.noite ? 'roxo' : 'rosa';
    if (cor === corMoicano) return;
    corMoicano = cor;
    [paleta.moicano, paleta.moicanoSombra, paleta.moicanoLuz] = MOICANOS[cor];
    guardados.clear();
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
    const c = Clima.agora();
    pintarMoicano(c); desenharLetreiro(c); desenharJanela(c);
    atuar(); sortearGlitch();
    // "trava": congela a imagem da TV e depois solta
    if (!(glitch && glitch.tipo === 'trava')) desenharTV();
    const [dx, dy] = passoCena();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, LARG, ALT);
    ctx.translate(dx, dy);
    ctx.drawImage(cenario, 0, 0);
    ctx.drawImage(janela, JAN.x, JAN.y);
    ctx.fillStyle = '#141a28'; ctx.fillRect(89, 17, 1, 90);      // divisão da janela
    ctx.drawImage(letreiro, LET.x, LET.y);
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
    Clima.toque();
    if (!document.fullscreenElement && !matchMedia('(display-mode: fullscreen)').matches && palco.requestFullscreen)
      document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  });
  document.addEventListener('contextmenu', e => e.preventDefault());

  Clima.iniciar(); quadro(); ligar(); manterAcesa();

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
