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
  const qs = new URLSearchParams(location.search);
  const comDebug = qs.has('debug');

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
    // O miolo (cena e console) fica fora da câmera e dos gestos.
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

  let corRoupa = '';

  // ---------- Partes prontas (desenhadas uma vez só) ----------
  function novaTela(l, a) {
    const c = document.createElement('canvas'); c.width = l; c.height = a;
    return [c, c.getContext('2d')];
  }
  // A cena do Fox é desenhada em tamanho normal (TV.l x TV.a) e ampliada duas vezes na
  // tela. Só a faixa de x entre 33 e 123 aparece; o que passar disso fica fora da tela.
  const TV = { l: 156, a: 148 };
  const CENA = { x: -66, y: 16, fim: 314 };      // onde a cena ampliada começa e onde o console começa
  const JANELINHA = { x: 12, y: 96 };            // menu, vinhetas e comerciais: por cima do Fox, sem ampliar
  const FOX = { x: 30, y: 16 };                  // dentro da cena
  const CORTE = 98;                              // acima: cabeça; abaixo: jaqueta

  const CONS = { y: 314, botao: { x: 96, y: 341 }, menu: { x: 128, y: 330, l: 42, a: 16 } };
  const VISOR = { y: 278 };                       // na cena lofi, o console cresce e o topo vai para um visor nele
  const [cenario, cc] = novaTela(LARG + 8, 84);  // com sobra em volta, porque a cena anda até 2 pixels
  // Plástico transparente, como nos consoles do começo dos anos 2000: primeiro as peças
  // de dentro, depois a cor do casco por cima e, no fim, os brilhos.
  const CASCOS = {                                 // [cor do plástico, opacidade, borda clara, brilho, nome]
    roxo: ['100,40,190', 0.54, '#8a5ad0', '190,150,255', 'ROXO'], turquesa: ['0,120,140', 0.5, '#3aa6b4', '150,240,250', 'TURQUESA'],
    rosa: ['205,30,120', 0.62, '#d05a9c', '255,170,215', 'ROSA'],
  };
  function desenharConsole(nome) {
    const [tom, opaco, borda, luz] = CASCOS[nome] || CASCOS.roxo;
    cc.setTransform(1, 0, 0, 1, 4, -CONS.y);
    const R = (x, y, l, a, cor) => { cc.fillStyle = cor; cc.fillRect(x, y, l, a); };
    const trilha = (cor, ...ps) => {               // só trechos retos
      for (let k = 1; k < ps.length; k++) { const [x0, y0] = ps[k - 1], [x1, y1] = ps[k]; R(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) + 1, Math.abs(y1 - y0) + 1, cor); }
    };
    const chip = (x, y, l, a, t) => {
      for (let k = 2; k < l - 1; k += 3) { R(x + k, y - 2, 1, a + 4, '#b9c0cc'); }
      R(x, y, l, a, '#101018'); R(x, y, l, 1, '#34364a'); R(x + 2, y + 2, 1, 1, '#8a92a0');
      if (t) Sprites.texto(cc, t, x + ((l - t.length * 6 + 1) >> 1), y, '#9aa2b4', 1);
    };
    R(-4, 314, 188, 84, '#0c0b14');
    // Placa, com recortes e furos de solda
    R(3, 321, 174, 74, '#1f7a4a'); R(3, 321, 174, 1, '#48b878'); R(74, 321, 44, 4, '#0c0b14');
    const T = '#49b878';
    trilha(T, [8, 349], [72, 349], [72, 372], [60, 372]); trilha(T, [8, 365], [66, 365], [66, 376], [60, 376]);
    trilha(T, [6, 324], [6, 388], [20, 388]); trilha(T, [70, 324], [70, 345]);
    trilha(T, [120, 324], [120, 366], [112, 366], [112, 374]); trilha(T, [123, 326], [123, 370], [116, 370], [116, 374]);
    trilha(T, [126, 352], [174, 352], [174, 326], [126, 326]); trilha(T, [104, 378], [122, 378]); trilha(T, [104, 382], [122, 382]);
    trilha(T, [152, 368], [152, 372], [172, 372], [172, 366]); trilha(T, [60, 380], [68, 380]);
    for (const [x, y] of [[8, 349], [8, 365], [70, 324], [120, 324], [123, 326], [126, 352], [72, 360], [66, 370], [174, 340], [112, 366], [56, 324], [30, 324], [150, 324]]) { R(x - 1, y - 1, 3, 3, '#e0b040'); R(x, y, 1, 1, '#0c0b14'); }
    chip(22, 370, 38, 13, 'FOX-85'); chip(68, 375, 36, 11, 'SP-011'); chip(122, 374, 24, 11, '');
    // Cristal, capacitores e resistores
    R(152, 376, 18, 7, '#b9c0cc'); R(152, 376, 18, 1, '#eef0f4'); R(152, 382, 18, 1, '#6f7684');
    for (const [x, y, cor] of [[58, 353, '#2f7de0'], [9, 372, '#e0801c'], [14, 372, '#e0801c'], [148, 378, '#2f7de0']]) { R(x, y, 4, 8, cor); R(x, y, 4, 2, '#d8d4c8'); }
    for (const [x, y] of [[78, 367], [106, 372], [56, 366]]) { R(x - 1, y + 1, 9, 1, '#b9c0cc'); R(x, y, 7, 3, '#d8b880'); R(x + 1, y, 1, 3, '#c0283a'); R(x + 3, y, 1, 3, '#23212e'); R(x + 5, y, 1, 3, '#e0801c'); }
    // Fita do visor e ímã do alto-falante
    for (let k = 0; k < 6; k++) R(28 + k * 4, 344, 3, 26, k % 2 ? '#c87a2a' : '#e09a40');
    for (let y = -8; y <= 8; y++) { const l = Math.floor(Math.sqrt(70 - y * y)); R(154 - l, 359 + y, l * 2 + 1, 1, '#8a92a0'); }
    for (let y = -5; y <= 5; y++) { const l = Math.floor(Math.sqrt(30 - y * y)); R(154 - l, 359 + y, l * 2 + 1, 1, '#34364a'); }
    // O plástico: cor, luz entrando por cima e sombra embaixo
    R(-4, 314, 188, 84, `rgba(${tom},${opaco})`); R(-4, 314, 188, 84, 'rgba(5,4,12,.24)');
    for (let k = 0; k < 4; k++) R(-4, 317, 188, 10 - k * 2, `rgba(${luz},.06)`);
    for (let k = 0; k < 4; k++) R(-4, 380 + k * 4, 188, 18 - k * 4, 'rgba(0,0,0,.12)');
    for (const [x, l] of [[22, 12], [38, 4]]) for (let y = 0; y < 66; y++) R(x + 44 - (y >> 1), 318 + y, l, 1, `rgba(${luz},.09)`);   // reflexo na diagonal
    R(-4, 314, 188, 1, '#05040a'); R(-4, 315, 188, 1, borda); R(-4, 316, 188, 1, `rgba(${luz},.35)`);
    for (const x of [4, 171]) {                    // parafusos nos pinos do casco
      R(x, 319, 5, 5, `rgba(${luz},.35)`); R(x + 1, 320, 3, 3, '#b9c0cc'); R(x + 1, 321, 3, 1, '#34364a');
    }
    R(10, 326, 60, 20, `rgba(${luz},.4)`); R(11, 327, 58, 18, '#14121c'); R(12, 328, 56, 16, '#020504');   // visor do relógio
    for (let k = 0; k < 6; k++) R(141 + k * 5, 354, 2, 10, '#05040a');                                  // alto-falante
  }
  // Caixa com os cantos cortados
  function caixa(g, x, y, l, a, fundo, borda) {
    g.fillStyle = borda; g.fillRect(x + 1, y, l - 2, a); g.fillRect(x, y + 1, l, a - 2);
    g.fillStyle = fundo; g.fillRect(x + 1, y + 1, l - 2, a - 2);
  }

  // Cada combinação de olhos e antenas é desenhada na primeira vez e guardada.
  const guardados = new Map();
  function fox(p, tinta) {
    const chave = [p.abertura, p.dx, p.dy, p.antena, p.boca, p.susto, p.bracos, p.costas, corMoicano, p.roupa, p.estilo, p.ocupado, p.brilho, p.aberto, p.rindo, corRoupa, tinta || ''].join();
    let c = guardados.get(chave);
    if (!c) {
      let g; [c, g] = novaTela(Sprites.W, Sprites.H);
      Sprites.desenhar(g, (Estilos[p.estilo] || Sprites).quadro(p), 0, 0, paleta);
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
  const canal8 = v => Math.max(0, Math.min(255, v | 0));
  const rgb = (r, g, b) => (0xff000000 | canal8(b) << 16 | canal8(g) << 8 | canal8(r)) >>> 0;
  const px = (x, y, cor) => { x |= 0; y |= 0; if (x >= 0 && x < TV.l && y >= 0 && y < TV.a) npx[y * TV.l + x] = cor; };
  const PRETO = rgb(0, 0, 0);
  // Fundos de neon (modo foco e alertas): todos escuros (a tela fica ligada o dia todo) e sempre em movimento.
  const VIAGEM = Array.from({ length: 130 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() }));
  const CEU_FIXO = Array.from({ length: 46 }, () => ({ x: Math.random() * TV.l | 0, y: Math.random() * TV.a | 0, fase: Math.random() * 90 | 0 }));
  const ONDA = Array.from({ length: 256 }, (_, i) => Math.round(32 + 31 * Math.sin(i / 128 * Math.PI)));
  const TINTA_PLASMA = Array.from({ length: 256 }, (_, i) => {
    const t = i / 128 * Math.PI;
    return rgb(40 + 34 * Math.sin(t), 22 + 20 * Math.sin(t + 2.1), 56 + 40 * Math.sin(t + 4.2));
  });
  const FAIXAS_PLANETA = [[150, 82, 52], [188, 120, 70], [120, 62, 48], [200, 150, 96], [140, 76, 60]];
  function estrelinhas(n) {
    for (const e of CEU_FIXO) px(e.x, e.y, (n + e.fase) % 90 < 8 ? rgb(30, 32, 50) : rgb(96, 100, 130));
  }
  const FUNDOS = {
    tunel(n) {                                      // linhas neon girando
      npx.fill(PRETO);
      const ANEIS = 9, cx = TV.l / 2, cy = TV.a / 2;
      for (let i = 0; i < ANEIS; i++) {
        const avanco = i + n / 40, f = (avanco % ANEIS) / ANEIS;
        const raio = 8 + f * f * 150, giro = n / 90 + f * 1.4;
        const luz = 0.15 + 0.6 * f;                // fraco no fundo, mais vivo na frente
        const [r, g, b] = CORES[((i - Math.floor(avanco / ANEIS)) % 3 + 3) % 3].map(v => v * luz);
        const cor = rgb(r, g, b);
        for (let k = 0; k < 4; k++) {
          const t = giro + k * Math.PI / 2, u = t + Math.PI / 2;
          tracar(cx + Math.cos(t) * raio, cy + Math.sin(t) * raio, cx + Math.cos(u) * raio, cy + Math.sin(u) * raio, cor);
        }
      }
    },
    estrelas() {                                    // dobra espacial: estrelas vindo na direção da tela
      npx.fill(rgb(2, 2, 10));
      const cx = TV.l / 2, cy = TV.a / 2 - 10;
      for (const e of VIAGEM) {
        e.z -= 0.012;
        if (e.z < 0.04) { e.z = 1; e.x = Math.random() * 2 - 1; e.y = Math.random() * 2 - 1; }
        const luz = 1 - e.z, a = 46 / e.z, b = 46 / (e.z + 0.05);
        tracar(cx + e.x * b, cy + e.y * b, cx + e.x * a, cy + e.y * a, rgb(70 + 140 * luz, 80 + 130 * luz, 120 + 110 * luz));
      }
    },
    grade(n) {                                      // sol listrado e chão quadriculado
      const H = 84, sx = 78, sy = 56, R = 36;
      for (let y = 0; y < H; y++) {
        const f = y / H;
        npx.fill(rgb(10 + 50 * f, 4 + 8 * f, 30 + 40 * f), y * TV.l, (y + 1) * TV.l);
        const dy = y - sy;
        if (Math.abs(dy) >= R) continue;
        if (dy > 0 && (y + n * 0.25) % 8 < dy / R * 5) continue;      // frestas que descem
        const l = Math.sqrt(R * R - dy * dy), g = (y - sy + R) / (2 * R);
        const cor = rgb(190 - 30 * g, 140 - 110 * g, 40 + 60 * g);
        for (let x = Math.ceil(sx - l); x <= sx + l; x++) px(x, y, cor);
      }
      npx.fill(rgb(8, 2, 18), H * TV.l);
      for (let k = 0; k < 9; k++) {
        const f = (k + n / 18 % 1) / 9, y = H + (TV.a - H) * f * f, luz = 0.3 + f * 0.7;
        tracar(0, y, TV.l - 1, y, rgb(170 * luz, 40 * luz, 150 * luz));
      }
      for (let i = -9; i <= 9; i++) tracar(sx + i * 5, H, sx + i * 30, TV.a - 1, rgb(110, 26, 100));
    },
    planeta(n) {                                    // planeta com anéis e uma lua
      npx.fill(rgb(2, 2, 8));
      estrelinhas(n);
      const cx = 30, cy = 36, R = 25;
      const anel = frente => {
        for (let r = 32; r <= 42; r++) for (let k = 0; k < 280; k++) {
          const t = k / 280 * Math.PI * 2;
          if ((Math.sin(t) > 0) !== frente || r === 38) continue;   // a 38 é a fresta entre os anéis
          const luz = (r < 38 ? 0.75 : 0.5) * (0.8 + 0.2 * Math.sin(t * 3 + n / 40));
          px(cx + Math.cos(t) * r, cy + Math.sin(t) * r * 0.24 + Math.cos(t) * r * 0.12, rgb(160 * luz, 140 * luz, 110 * luz));
        }
      };
      anel(false);
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const d = (x * x + y * y) / (R * R);
        if (d > 1) continue;
        const faixa = Math.floor((y / R * 2.6 + Math.sin(x / 7 + n / 60) * 0.18 + 3) * 1.6) % FAIXAS_PLANETA.length;
        const luz = Math.max(0.12, Math.min(1, 0.55 + (x * 0.6 - y * 0.5) / R * 0.7 - d * 0.25)) * 0.75;
        const [r, g, b] = FAIXAS_PLANETA[faixa];
        px(cx + x, cy + y, rgb(r * luz, g * luz, b * luz));
      }
      anel(true);
      const lx = 132 + Math.cos(n / 160) * 14, ly = 26 + Math.sin(n / 160) * 6;
      for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++)
        if (x * x + y * y <= 25) px(lx + x, ly + y, x + y > 2 ? rgb(40, 44, 60) : rgb(120, 124, 140));
    },
    plasma(n) {                                     // nuvem de cores, em blocos de 2 × 2
      const t = n * 2;
      for (let y = 0; y < TV.a; y += 2) for (let x = 0; x < TV.l; x += 2) {
        const v = ONDA[(x * 3 + t) & 255] + ONDA[(y * 2.5 - t * 0.7) & 255] + ONDA[((x + y) * 2 + t * 1.3) & 255] + ONDA[(Math.abs(x - 78) * 2 + Math.abs(y - 74) * 2 - t) & 255];
        const cor = TINTA_PLASMA[v & 255], i = y * TV.l + x;
        npx[i] = npx[i + 1] = npx[i + TV.l] = npx[i + TV.l + 1] = cor;
      }
    },
    cabine(n) {                                     // cabine de nave: para-brisa, estrelas de lado, painéis
      npx.fill(rgb(8, 8, 16));
      const V = { x0: 6, x1: 150, y0: 6, y1: 92 };
      for (let y = V.y0; y < V.y1; y++) npx.fill(rgb(1, 1, 6), y * TV.l + V.x0, y * TV.l + V.x1);
      for (const e of CEU_FIXO) {
        const camada = 1 + e.fase % 3, x = ((e.x - n * camada * 0.5) % TV.l + TV.l) % TV.l;
        if (x > V.x0 && x < V.x1 && e.y > V.y0 && e.y < V.y1) tracar(x, e.y, x + camada * 2, e.y, rgb(50 * camada, 52 * camada, 70 * camada));
      }
      const quadro = rgb(42, 46, 64);
      for (let k = 0; k < 3; k++) {
        tracar(V.x0, V.y0 + k, V.x1, V.y0 + k, quadro); tracar(V.x0, V.y1 - k, V.x1, V.y1 - k, quadro);
        tracar(V.x0 + k, V.y0, V.x0 + k, V.y1, quadro); tracar(V.x1 - k, V.y0, V.x1 - k, V.y1, quadro);
        tracar(40 + k, V.y0, 6 + k, 60, quadro); tracar(116 - k, V.y0, 150 - k, 60, quadro);
      }
      const LUZES = [rgb(170, 40, 40), rgb(50, 150, 80), rgb(190, 140, 40), rgb(50, 110, 180)], APAGADA = rgb(26, 28, 40);
      for (const x0 of [4, 128]) for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) {
        const s = (i * 7 + j * 13 + x0 + Math.floor(n / (6 + (i + j) % 5))) % 11;
        const cor = s < 4 ? LUZES[(i + j + x0) % 4] : APAGADA;
        for (let b = 0; b < 2; b++) for (let a = 0; a < 4; a++) px(x0 + i * 6 + a, 100 + j * 7 + b, cor);
      }
      for (let i = 0; i < 24; i++) px(8 + i * 6, 2, (i + Math.floor(n / 4)) % 9 === 0 ? rgb(190, 140, 40) : APAGADA);
    },
  };
  const NOMES_FUNDO = Object.keys(FUNDOS);
  // Um fundo a cada 20 minutos, sorteado pelo horário e nunca igual ao anterior.
  // Astronauta puxa estrelas e planeta.
  const FUNDO_MS = 20 * 60000;
  let fundoAtual = '';
  function fundoDaVez() {
    if (comDebug && FUNDOS[qs.get('fundo')]) return qs.get('fundo');
    const extra = pose.roupa.includes('a') ? ['estrelas', 'planeta'] : [];
    return semRepetir(NOMES_FUNDO, extra, Math.floor(Date.now() / FUNDO_MS));
  }
  function desenharNeon(n) {
    const nome = fundoDaVez();
    if (fundoAtual && nome !== fundoAtual) chiadoAte = n + 5;   // troca com um chuvisco
    fundoAtual = nome;
    FUNDOS[nome](n);
    nc.putImageData(nd, 0, 0);
  }

  // ---------- Comportamento do Fox ----------
  const seg = s => Math.round(s * QPS);
  const entre = (a, b) => a + Math.random() * (b - a);
  const PISCADA = [0.5, 0, 0.5];
  const OLHARES = [[-3, 0], [3, 0], [0, -2], [-2, -2], [2, -2]];
  const pose = { abertura: 1, dx: 0, dy: 0, antena: 0, boca: 0, susto: 0, bracos: 0, costas: 0, roupa: '', estilo: '', ocupado: 0, brilho: 0, aberto: 0, rindo: 0 };
  let abertoAte = 0;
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
    if (humor() === 'entediado' && !alerta && !foco && n % 120 < 70 && pose.abertura === 1) pose.abertura = 0.5;
    if (Bateria.fome() && pose.abertura === 1 && !alerta) pose.abertura = 0.5;
    const ac = acao();
    pose.susto = ac === 'susto' || n < sustoAte ? 1 : 0;
    if (alerta || n < resumoAte) { pose.dx = 0; pose.dy = n < resumoAte ? 3 : 0; }
    if (ac === 'susto' || n < sustoAte) pose.abertura = 1;
    if (ac === 'olhos') pose.abertura = Math.floor(n / 30) % 2 ? 0.5 : 0;
    if (ac === 'dormir') pose.abertura = Math.floor(n / 24) % 2 ? 0 : 0.5;
    if (briga && !alerta && !objeto) { pose.dx = 0; pose.dy = -3; }   // assiste à briga
    if (foco && !alerta) {
      if (pensando()) { pose.dx = 2; pose.dy = -2; }                    // para e pensa, olhando para cima
      else { pose.dx = Math.floor(n / 30) % 3 - 1; pose.dy = 3; }            // digitando no notebook
    }
    if (objeto && objeto.tipo === 'guitarra' && n % 24 < 12) pose.abertura = 0.5;
    if (dormindo()) { pose.abertura = 0; pose.dx = pose.dy = 0; }
    pose.bracos = ac === 'susto' || ac === 'festa' || n < felizAte || n < acenoAte ? 1 + Math.floor(n / 4) % 2 : ac === 'levantar' ? 1 + Math.floor(n / 12) % 2 : 0;
    pose.boca = ac === 'dormir' ? (n % 48 < 24 ? 3 : 0) : ac === 'agua' || ac === 'olhos' || dormindo() ? 0 : alerta || falando() ? [1, 2, 3, 2, 0][Math.floor(n / 2) % 5] : 0;
    pose.antena = [0, 1, 0, -1][Math.floor(n / (humor() === 'animado' ? 3 : 7)) % 4];
    if (objeto && !alerta && !dormindo()) poseDoObjeto(objeto);
    // Na cena lofi ele trabalha de lado; olha de relance de vez em quando e vira a cabeça
    // quando fala com você, reage, está numa ação ou num aviso.
    lofiOlhar = viradoNoLofi() ? 'virado' : seguraDeLado() ? (objeto.tipo === 'celular' && !objeto.selfie || objeto.tipo === 'livro' ? 'baixo' : 'tela') : foco ? (pensando() ? 'voce' : 'tela') : pose.dx || pose.dy ? 'voce' : 'tela';
  }
  let lofiOlhar = 'tela';
  const seguraDeLado = () => !!objeto && Lofi.DE_LADO.includes(objeto.tipo);
  const viradoNoLofi = () => !!(alerta || gesto || objeto && !seguraDeLado() || briga || visita || fantasma || pose.bracos || pose.susto || n < resumoAte || n < felizAte || n < acenoAte || (falando() && !dormindo()));
  // Por enquanto só o visual de couro tem o Fox de lado; os outros ficam na cena de sempre.
  const topoDoConsole = () => comLofi() ? VISOR.y : CONS.y;
  const comLofi = () => !jogo && !(comDebug && qs.get('lofi') === '0') && !pose.estilo && !/[aebkpvm]/.test(pose.roupa);
  const FORA_DO_LOFI = ['lados', 'costas', 'espiar', 'perto', 'fora', 'planta', 'flutuar', 'parafuso'];
  // Olhos, boca e braços durante as ações do dia a dia
  function poseDoObjeto(o) {
    if (o.tipo === 'jornal') { pose.dx = [-3, -1, 1, 3][Math.floor(n / 9) % 4]; pose.dy = 2; }
    else if (o.tipo === 'celular') {
      if (o.selfie) { pose.dx = 3; pose.dy = -2; pose.boca = 0; } else { pose.dx = 0; pose.dy = 3; }
      if (n < o.riso) { pose.boca = [1, 2, 3, 2][Math.floor(n / 2) % 4]; pose.abertura = 0.5; }
    } else if (o.tipo === 'cafe') { if (o.gole > 0.9) { pose.abertura = 0.5; pose.dx = pose.dy = 0; } }
    else if (o.tipo === 'comida') { pose.dy = 2; if (n < o.mastiga) pose.boca = Math.floor(n / 3) % 2; }
    else if (o.tipo === 'chiclete') { if (n < o.susto) { pose.susto = 1; pose.abertura = 1; } else pose.dy = 1; }
    else if (o.tipo === 'alongar') { pose.bracos = 1; if (o.bocejo) { pose.boca = 2; pose.abertura = 0; } }
    else if (o.tipo === 'fone') { if (n % 24 < 12) pose.abertura = 0.5; if (Math.floor(n / 48) % 3 === 0) pose.boca = [1, 2, 1, 0][Math.floor(n / 4) % 4]; }
    else if (o.tipo === 'videogame') { pose.dx = Math.floor(n / 6) % 2 ? 1 : -1; pose.dy = 0; }
    else if (o.tipo === 'pipoca') { pose.dx = 0; pose.dy = -3; if (n < o.mastiga) pose.boca = Math.floor(n / 3) % 2; }
    else if (o.tipo === 'guarda') { pose.dx = 2; pose.dy = -2; }
    else if (o.tipo === 'aviao' && o.voo >= 0) { const [x, y] = rotaDoAviao(o.voo); pose.dx = x < 70 ? -3 : x > 100 ? 3 : 0; pose.dy = y < 50 ? -2 : 0; }
    else if (o.tipo === 'parafuso') { pose.dx = 3; pose.dy = 3; }
    else if (o.tipo === 'livro') { pose.dx = [-2, 0, 2][Math.floor(n / 10) % 3]; pose.dy = 3; }
  }
  const rotaDoAviao = t => [96 - 200 * t, 70 - 50 * Math.sin(t * Math.PI) + Math.sin(t * 14) * 4];

  // ---------- Janela: o tempo lá fora ----------
  // A cidade também é ampliada duas vezes. ceu: pixels de céu acima da altura original.
  const JAN = { l: 170, a: 90, ceu: 44, y: -4 };
  const [janela, jc] = novaTela(JAN.l, JAN.a + JAN.ceu);
  jc.translate(0, JAN.ceu);
  // A vista desliza devagar de uma ponta à outra do bairro (um minuto e meio cada
  // lado, com uma parada), porque o Fox cobre o meio. Na briga, para no centro.
  let vistaX = -1;
  function deslizar() {
    const t = Date.now() / 100000 % 2, ida = t < 1 ? t : 2 - t;
    const alvo = briga ? 40 : Math.round(Math.max(0, Math.min(1, ida * 1.2 - 0.1)) * (JAN.l - LARG / 2));
    if (vistaX < 0) vistaX = alvo;
    else if (vistaX !== alvo && n % 2 === 0) vistaX += Math.sign(alvo - vistaX);
  }
  let semente = 7;
  const fixo = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  // ---------- Bairros de São Paulo: um por hora ----------
  // Cada bairro é uma fila de prédios (os monstros derrubam qualquer um). Os prédios
  // comuns são retângulos; os marcos têm forma própria, desenhada a partir do topo
  // (um prédio danificado afunda). Enfeites ficam na frente e não caem.
  const PREDIOS = [], LUZES = [];
  let enfeites = [], bairro = '';
  const predio = (x, l, a, extra) => { const p = { x, l, a, antena: false, dano: 0, ...extra }; PREDIOS.push(p); return p; };
  function encher(x0, x1, amin, amax) {
    for (let x = x0; x < x1;) {
      const l = x1 - x < 14 ? x1 - x : 8 + (fixo() * 9 | 0);
      predio(x, l, amin + (fixo() * (amax - amin) | 0), { antena: fixo() < 0.25 });
      x += l;
    }
  }
  const pisca = (n, periodo, fase = 0) => (n + fase) % periodo < periodo / 2;
  // Torre de TV em treliça, listrada de vermelho e branco, com luz de aviso
  function torre(R, p, y, k) {
    const listra = j => k.noite ? '#1a1e2a' : Math.floor(j / 8) % 2 ? '#7a3434' : '#8a929e';
    for (let j = 0; j < p.a; j++) {
      const w = Math.round(1 + (p.l - 2) * j / p.a), x = p.x + ((p.l - w) >> 1);
      R(x, y + j, 1, 1, listra(j)); R(x + w, y + j, 1, 1, listra(j));
      if (j % 6 === 0) R(x, y + j, w + 1, 1, listra(j));
      if (j % 6 === 3) R(x + (w >> 1), y + j, 1, 1, listra(j));
    }
    const pl = Math.round(p.a * 0.3), wp = Math.round(1 + (p.l - 2) * 0.3);
    R(p.x + ((p.l - wp) >> 1) - 2, y + pl, wp + 5, 2, listra(pl));            // plataforma
    if (pisca(n, 24, p.x)) { R(p.x + (p.l >> 1), y - 1, 1, 1, '#e03a3a'); R(p.x + (p.l >> 1), y + pl - 1, 1, 1, '#a02030'); }
  }
  // MASP: caixa suspensa por dois pórticos vermelhos, com o vão livre embaixo
  function masp(R, p, y, k) {
    const vermelho = k.noite ? '#5a1418' : '#a8262a';
    R(p.x + 3, y + 5, p.l - 6, 12, k.noite ? '#0c0e14' : '#2b3542');
    R(p.x + 3, y + 9, p.l - 6, 1, k.noite ? '#141823' : '#3c4a5a'); R(p.x + 3, y + 13, p.l - 6, 1, k.noite ? '#141823' : '#3c4a5a');
    if (k.noite) { for (let x = p.x + 5; x < p.x + p.l - 6; x += 4) if ((x * 7) % 5 < 3) R(x, y + 10, 2, 2, '#8a6a24'); R(p.x + 3, y + 17, p.l - 6, 1, '#4a3c1c'); }
    R(p.x, y, 3, p.a, vermelho); R(p.x + p.l - 3, y, 3, p.a, vermelho); R(p.x, y, p.l, 3, vermelho);
  }
  // FIESP: pirâmide cortada com fachada quadriculada; à noite, a fachada de luzes muda de cor
  const FACHADA = ['#4a1a5a', '#1a3a6a', '#1a5a5a', '#5a1a3a', '#5a4a1a'];
  function fiesp(R, p, y, k) {
    for (let j = 0; j < p.a; j++) {
      const recuo = Math.round((1 - j / p.a) * 5), x = p.x + recuo, l = p.l - 2 * recuo;
      R(x, y + j, l, 1, j % 3 === 0 ? k.lado : k.pred);
      for (let i = 2; i < l - 1; i += 3) {
        if (j % 3 === 0) continue;
        R(x + i, y + j, 1, 1, k.noite ? FACHADA[(Math.floor(i / 3) + Math.floor(j / 3) + Math.floor(n / 8)) % FACHADA.length] : k.lado);
      }
    }
  }
  // Portal vermelho da Liberdade, com prédios baixos atrás
  function portal(R, p, y, k) {
    const vermelho = k.noite ? '#6a1c1a' : '#b0302a';
    R(p.x + 2, y + 14, 16, p.a, k.pred); R(p.x + 30, y + 10, 16, p.a, k.pred);
    if (k.noite) for (const [i, j] of [[5, 18], [9, 22], [33, 14], [41, 20], [37, 26]]) R(p.x + i, y + j, 2, 2, '#8a6a24');
    R(p.x + 10, y + 4, 3, p.a, vermelho); R(p.x + p.l - 13, y + 4, 3, p.a, vermelho);
    R(p.x + 1, y, p.l - 2, 3, vermelho); R(p.x + 2, y - 1, p.l - 4, 1, '#14121c');
    R(p.x, y - 1, 2, 1, vermelho); R(p.x + p.l - 2, y - 1, 2, 1, vermelho);       // pontas viradas
    R(p.x + 6, y + 8, p.l - 12, 2, vermelho);
    R(p.x + (p.l >> 1) - 2, y + 3, 4, 5, vermelho);
  }
  // Poste de luminárias vermelho, com três lanternas
  function poste(R, x, k) {
    const vermelho = k.noite ? '#6a1c1a' : '#a8302a', luz = k.noite ? '#f0c870' : '#d8d0c0';
    R(x, 66, 1, 24, vermelho); R(x - 3, 68, 7, 1, vermelho);
    for (const [i, j] of [[-3, 69], [3, 69], [0, 63]]) {
      if (k.noite) R(x + i - 2, j - 1, 5, 5, '#3a2814');
      R(x + i - 1, j, 3, 3, luz);
    }
  }
  // Varal de lanternas de papel entre dois postes
  function varal(R, x0, x1, k) {
    for (let x = x0 + 3; x < x1 - 2; x += 5) {
      const y = 66 + Math.round(Math.sin((x - x0) / (x1 - x0) * Math.PI) * 5);
      R(x, y, 2, 3, k.noite ? (pisca(n, 48, x * 5) ? '#e0603a' : '#c84a2a') : '#b8302a');
    }
  }
  // Catedral da Sé: duas torres de agulha, cúpula de cobre e rosácea
  function catedral(R, p, y, k) {
    const pedra = k.noite ? '#0c0d12' : '#4e505a', luz = k.noite ? '#16171e' : '#62646e', cx = p.x + (p.l >> 1);
    const agulha = (x0, l, topo, base) => {
      for (let j = 0; j < base - topo; j++) { const w = Math.max(1, Math.round(l * (j + 1) / (base - topo))); R(x0 + ((l - w) >> 1), y + topo + j, w, 1, pedra); }
    };
    for (const x0 of [p.x + 2, p.x + p.l - 14]) {
      agulha(x0, 12, 0, 20); R(x0, y + 20, 12, p.a, pedra); R(x0, y + 20, 1, p.a, luz);
      for (const i of [0, 10]) agulha(x0 + i, 2, 14, 21);                       // pináculos
      R(x0 + 4, y + 26, 4, 7, k.noite ? '#2a2010' : '#2a2c36');
    }
    const cupula = k.noite ? '#0e1a18' : '#3e6a5e';
    for (let j = -13; j <= 0; j++) { const w = Math.round(Math.sqrt(169 - j * j)); R(cx - w, y + 30 + j, w * 2, 1, j < -9 ? (k.noite ? '#16221f' : '#5a8a7a') : cupula); }
    R(cx - 1, y + 9, 3, 8, cupula); R(cx, y + 5, 1, 4, cupula);
    R(p.x + 14, y + 38, p.l - 28, p.a, pedra);
    agulha(p.x + 14, p.l - 28, 28, 38);
    for (let j = -3; j <= 3; j++) { const w = Math.round(Math.sqrt(9 - j * j)); R(cx - w, y + 46 + j, w * 2 + 1, 1, k.noite ? '#a07a30' : '#22303a'); }
    R(cx - 3, y + 60, 7, p.a, k.noite ? '#3a2c14' : '#1a1c24'); agulha(cx - 3, 7, 56, 60);
  }
  // Palmeira da praça
  function palmeira(R, x, k) {
    const tronco = k.noite ? '#0e0c0a' : '#3a2e24', folha = k.noite ? '#0a120c' : '#2a4a30';
    for (let j = 0; j < 22; j++) R(x + Math.round(Math.sin(j / 9) * 2), 90 - j, 2, 1, tronco);
    const tx = x + Math.round(Math.sin(21 / 9) * 2), ty = 68;
    for (const [dx, dy] of [[-7, 2], [-5, -2], [0, -4], [5, -2], [7, 2], [-3, 4], [3, 4]])
      for (let i = 1; i <= 4; i++) R(tx + Math.round(dx * i / 4), ty + Math.round(dy * i / 4 + (i > 2 ? i - 2 : 0)), 2, 1, folha);
  }
  // Torres de vidro da Faria Lima, com reflexo de dia e andares acesos à noite
  function vidro(R, p, y, k) {
    const corpo = k.noite ? '#0a0e18' : '#24405e', reflexo = k.noite ? '#111827' : '#3a6088', linha = k.noite ? '#121a2a' : '#1c3450';
    let y0 = y;
    if (p.topo === 'chanfro') { for (let j = 0; j < 8; j++) { const w = Math.round(p.l * (j + 1) / 8); R(p.inv ? p.x : p.x + p.l - w, y + j, w, 1, corpo); } y0 = y + 8; }
    if (p.topo === 'coroa') {
      R(p.x + 3, y, p.l - 6, 4, corpo); R(p.x + (p.l >> 1), y - 7, 1, 7, k.topo);
      if (pisca(n, 24, p.x)) R(p.x + (p.l >> 1), y - 8, 1, 1, '#e03a3a');
      y0 = y + 4;
    }
    const h = p.a - (y0 - y);
    R(p.x, y0, p.l, h, corpo);
    if (!k.noite) R(p.inv ? p.x + p.l - 4 : p.x + 1, y0 + 1, 3, h * 0.6 | 0, reflexo);
    for (let j = y0 + 3; j < y + p.a; j += 3) R(p.x, j, p.l, 1, linha);
    for (let i = 4; i < p.l; i += 4) R(p.x + i, y0, 1, h, linha);
    if (k.noite) for (let j = y0 + 1; j < y + p.a - 1; j += 3) {
      const s = Math.imul(j - y + 7, 2654435761 + p.x) >>> 16;
      if (s % 3 === 0) R(p.x + 1 + s % 5, j, 2 + (s >> 4) % (p.l - 6), 2, '#36425c');
    }
  }
  // Centro: Banespa em degraus, Martinelli com a casinha no topo, Copan ondulado e Itália
  function banespa(R, p, y, k) {
    const pedra = k.noite ? '#0a0a10' : '#3e3c48';
    R(p.x + (p.l >> 1) - 1, y, 2, 14, pedra); R(p.x + 6, y + 14, p.l - 12, 10, pedra);
    R(p.x + 3, y + 24, p.l - 6, 16, pedra); R(p.x, y + 40, p.l, p.a, pedra);
    R(p.x + (p.l >> 1), y - 6, 1, 6, k.topo);
    if (pisca(n, 24, 5)) R(p.x + (p.l >> 1), y - 7, 1, 1, '#e03a3a');
  }
  function martinelli(R, p, y, k) {
    const corpo = k.noite ? '#140e10' : '#5e423c', escuro = k.noite ? '#0a0708' : '#3e2a28';
    R(p.x + 8, y + 3, p.l - 16, 5, corpo);
    for (let j = 0; j < 3; j++) R(p.x + 7 + j, y + 2 - j, p.l - 14 - j * 2, 1, escuro);   // telhado
    R(p.x + 3, y + 8, p.l - 6, 6, corpo); R(p.x, y + 14, p.l, p.a, corpo);
    for (let j = y + 17; j < y + p.a - 2; j += 4) for (let i = 2; i < p.l - 2; i += 3) R(p.x + i, j, 1, 2, escuro);
  }
  function copan(R, p, y, k) {
    const tons = k.noite ? ['#07080c', '#0e1018', '#161a24'] : ['#3a4452', '#55616f', '#717e8e'];
    for (let i = 0; i < p.l; i += 2) R(p.x + i, y, 2, p.a, tons[Math.round(1 + Math.sin(i / p.l * Math.PI * 2.4))]);
    jc.globalAlpha = k.noite ? 0.5 : 0.45;
    for (let j = 1; j < p.a; j += 2) R(p.x, y + j, p.l, 1, '#05070a');            // brises
    jc.globalAlpha = 1;
  }
  function italia(R, p, y, k) {
    R(p.x, y, p.l, p.a, k.pred);
    for (let i = 3; i < p.l; i += 3) R(p.x + i, y + 5, 1, p.a, k.lado);
    R(p.x, y, p.l, 4, k.noite ? '#4a3a1a' : '#3a4656');                         // terraço
    R(p.x + 3, y - 5, 1, 5, k.topo);
  }
  // Ponte Estaiada: mastro em X, cabos em leque e o rio embaixo
  const CORES_PONTE = ['#7a2a6a', '#2a5a8a', '#2a7a5a', '#8a5a2a'];
  function ponte(R, p, y, k) {
    R(p.x, y + 62, 14, p.a, k.pred); R(p.x + 16, y + 56, 12, p.a, k.pred); R(p.x + p.l - 26, y + 58, 12, p.a, k.pred); R(p.x + p.l - 12, y + 52, 12, p.a, k.pred);
    const cx = p.x + (p.l >> 1), deck = y + 66, mastro = k.noite ? CORES_PONTE[Math.floor(n / 60) % 4] : '#b9c0cc', cabo = k.noite ? '#2a2f40' : '#56606e';
    const abertura = yy => yy < deck ? 10 * (deck - yy) / (deck - y) : 12 * (yy - deck) / (y + p.a - deck);   // X cruzando na pista
    for (let c = 0; c < 8; c++) {                                                // cabos, pontilhados, saindo dos braços
      const ty = y + 3 + c * 4, w = abertura(ty);
      for (const lado of [-1, 1]) {
        const x0 = cx + lado * w, dx = lado * (16 + c * 6) - lado * w, passos = Math.max(Math.abs(dx), deck - ty);
        for (let s = 0; s < passos; s += 2) R(x0 + dx * s / passos, ty + (deck - ty) * s / passos, 1, 1, cabo);
      }
    }
    R(p.x, deck, p.l, 2, k.noite ? '#1a1c26' : '#6f7684'); R(p.x, deck + 2, p.l, 1, k.noite ? '#0a0b10' : '#3a3f4c');
    for (let j = 0; j < p.a; j++) {
      const w = Math.round(abertura(y + j));
      R(cx - w - 1, y + j, 2, 1, mastro); R(cx + w - 1, y + j, 2, 1, mastro);
    }
  }
  function rio(R, k) {
    R(0, 85, JAN.l, 5, k.noite ? '#050c14' : '#1c3a52');
    for (let i = 0; i < 14; i++) R((i * 29 + n / 3) % JAN.l, 86 + i % 3, 4, 1, k.noite ? '#1a2a3a' : '#3a6080');
  }
  const BAIRROS = {
    se() {
      encher(0, 44, 22, 40);
      predio(44, 76, 74, { forma: catedral, janelas: false });
      encher(120, 170, 24, 44);
      return [(R, k) => { for (const x of [36, 124, 150]) palmeira(R, x, k); }];
    },
    farialima() {
      encher(0, 10, 30, 40);
      predio(10, 16, 70, { forma: vidro, topo: 'chanfro', janelas: false });
      predio(28, 20, 56, { forma: vidro, janelas: false });
      encher(48, 60, 20, 34);
      predio(60, 18, 82, { forma: vidro, topo: 'coroa', janelas: false });
      predio(80, 24, 48, { forma: vidro, janelas: false });
      predio(106, 16, 74, { forma: vidro, topo: 'chanfro', inv: true, janelas: false });
      encher(122, 134, 26, 40);
      predio(134, 18, 64, { forma: vidro, topo: 'coroa', janelas: false });
      encher(152, 170, 24, 38);
      return [];
    },
    centro() {
      predio(2, 20, 84, { forma: banespa, janelas: false });
      encher(22, 30, 30, 40);
      predio(30, 24, 56, { forma: martinelli, janelas: false });
      encher(54, 60, 26, 34);
      predio(60, 48, 52, { forma: copan });
      predio(110, 14, 80, { forma: italia });
      encher(124, 170, 22, 46);
      return [];
    },
    estaiada() {
      encher(0, 30, 20, 42);
      predio(30, 110, 84, { forma: ponte, janelas: false });
      encher(140, 170, 20, 40);
      return [rio];
    },
    paulista() {
      predio(0, 12, 46, { antena: true });
      predio(13, 11, 82, { forma: torre, janelas: false });
      encher(24, 44, 30, 46);
      predio(44, 50, 28, { forma: masp, janelas: false });
      predio(96, 22, 50, { forma: fiesp, janelas: false });
      predio(118, 14, 60, { antena: true });
      predio(133, 9, 72, { forma: torre, janelas: false });
      encher(142, 170, 28, 44);
      return [];
    },
    liberdade() {
      encher(0, 58, 24, 46);
      predio(58, 48, 38, { forma: portal, janelas: false });
      encher(106, 170, 22, 48);
      for (const p of PREDIOS) if (!p.forma && p.l > 8 && p.a > 28 && fixo() < 0.7) p.placa = { dx: 2 + (fixo() * (p.l - 6) | 0), cor: fixo() < 0.5 ? 0 : 1 };
      return [
        (R, k) => { varal(R, 8, 40, k); varal(R, 116, 144, k); varal(R, 144, 166, k); },
        (R, k) => { for (const x of [8, 40, 116, 144, 166]) poste(R, x, k); },
      ];
    },
  };
  const NOMES_BAIRRO = Object.keys(BAIRROS);
  function montarBairro(nome) {
    semente = 7 + nome.length * 101 + nome.charCodeAt(0);
    PREDIOS.length = LUZES.length = 0;
    enfeites = BAIRROS[nome]();
    for (const p of PREDIOS) if (p.janelas !== false) for (let x = 2; x < p.l - 3; x += 4) for (let y = 3; y < p.a - 2; y += 5)
      if (fixo() < 0.4 && !(p.placa && x >= p.placa.dx - 3 && x <= p.placa.dx + 3)) LUZES.push({ p, x: p.x + x, y: JAN.a - p.a + y, fase: fixo() });
    bairro = nome;
  }
  // Sorteio pelo relógio que nunca repete a vez anterior (serve para bairros e fundos)
  function semRepetir(nomes, extra, vez) {
    const lista = [...nomes, ...extra];
    const sorteio = v => lista[(Math.imul(v, 2654435761) >>> 8) % lista.length];
    let antes = sorteio(vez - 8), este = antes;
    for (let v = vez - 7; v <= vez; v++) {          // refaz as últimas vezes para saber o que de fato passou
      este = sorteio(v);
      if (este === antes) este = nomes[(nomes.indexOf(este) + 1) % nomes.length];
      antes = este;
    }
    return este;
  }
  function bairroDaVez() {
    if (comDebug && BAIRROS[qs.get('bairro')]) return qs.get('bairro');
    return semRepetir(NOMES_BAIRRO, [], Math.floor(Date.now() / 3600000));
  }
  montarBairro(bairroDaVez());
  const ESTRELAS = Array.from({ length: 26 }, () => ({ x: fixo() * JAN.l | 0, y: fixo() * 50 | 0, fase: fixo() * 60 | 0 }));
  const GOTAS = Array.from({ length: 70 }, () => ({ x: fixo() * JAN.l, y: fixo() * JAN.a, v: 0.8 + fixo() * 0.4 }));
  const NUVENS = Array.from({ length: 11 }, (_, i) => ({ x: (i * 41) % 230, y: 4 + (fixo() * (i < 5 ? 22 : 34) | 0), v: 0.03 + fixo() * 0.05, l: 30 + (fixo() * 22 | 0) }));
  // Nublado em SP é quase todo dia: o céu continua azul, só que cheio de nuvens.
  const CEUS = {                                   // faixas de cima para baixo
    sol: ['#0f3a6b', '#174d86', '#22619f', '#3277b3'], nublado: ['#1d4670', '#285984', '#356b98', '#457ca8'],
    garoa: ['#323d49', '#3c4956', '#475664', '#526372'], chuva: ['#25303c', '#2e3b49', '#374656', '#405163'],
    tempestade: ['#1c1a2a', '#252338', '#2e2c45', '#383652'], noite: ['#000', '#02030a', '#050614', '#0a0a1e'],
  };
  const COR_NUVEM = { sol: '#7d9bb8', nublado: '#93a2b4', garoa: '#6c7986', chuva: '#56626f', tempestade: '#3d394f' };
  // Voadores: passam pela janela de tempos em tempos, atrás dos prédios.
  // Desenhados voando para a direita; para a esquerda, são espelhados.
  const VOADORES = {
    aviao: { v: 1, y: [8, 24], des: [
      '...WW...............', '...WWW..............', 'W..WWWWWWWWWWWWWW...', 'WWWWWWkWkWkWkWkWWWW.', '.WWWWWWWWWWWWWWWWW..', '......GGGGG.........', '.....GGGG...........'] },
    balao: { v: 0.2, y: [8, 22], des: [
      '....RRRRR....', '..RRYYRYYRR..', '.RRYYRRRYYRR.', '.RRYYRRRYYRR.', '.RRYYRRRYYRR.', '..RRYYRYYRR..', '...RRYRYRR...', '....RRRRR....', '....G...G....', '.....G.G.....', '.....BBB.....', '.....BBB.....'] },
    disco: { v: 0.8, y: [8, 26], des: [
      '......CCCCC......', '.....CCcPcCC.....', '....CCCPPPCCC....', '..GGGGGGGGGGGGG..', 'GGWGGGWGGGWGGGWGG', '..GGGGGGGGGGGGG..', '....kkkkkkkkk....'] },
    helicoptero: { v: 1.1, y: [6, 22], des: [
      '...HHHHHHHHHHHH...', '..........G.......', '........GGGGGG....', 'GGGGGGGGGGGGGccG..', 'G.......GGGGGGGG..', '.........k...k....', '.......kkkkkkkk...'] },
    heroi: { v: 1.8, y: [8, 26], des: [
      '..VVVVVV............', 'VVVVVVVVV..SS.......', '.VVVVVVVTTSSSS......', '..VVTTTTTTTSS..TTTS.', 'YYTTTTTTTTTTTTTTT...', 'YYTT..TTTT..........'] },
  };
  const CORES_V = { H: '#8a929e', W: '#b9c0cc', G: '#6f7684', k: '#2a3a52', R: '#b03a4a', Y: '#d9a53a', B: '#7a5230', C: '#5f9fb0', c: '#8fd0dc', P: '#4fae6a', V: '#7a3fb0', T: '#2f8f7a', S: '#a8744a' };
  let voador = null, voadorEm = seg(comDebug ? 4 : 40), heliFalouEm = 0;
  function cuidarDoVoador(c, R) {
    if (!voador && n >= voadorEm && !dormindo() && !foco && !jogo) {
      const ruim = ['chuva', 'tempestade'].includes(c.tipo);      // com chuva forte, só disco e herói
      const nomes = Object.keys(VOADORES).filter(k => !ruim || k === 'disco' || k === 'heroi');
      const pedido = comDebug && qs.get('voador');
      // Helicóptero de verdade por perto (ADS-B, via Cidade): ele aparece na janela
      const real = !ruim && !pedido && Cidade.heliPerto();
      const nome = VOADORES[pedido] ? pedido : real && Math.random() < 0.7 ? 'helicoptero'
        : bairro === 'farialima' && Math.random() < 0.6 ? 'helicoptero' : nomes[Math.random() * nomes.length | 0];
      const t = VOADORES[nome], dir = Math.random() < 0.5 ? 1 : -1, l = t.des[0].length;
      voador = { nome, dir, l, x: dir > 0 ? -l - 20 : JAN.l + 20, y: Math.round(entre(...t.y)) - 12, ini: n, pausa: 0 };
      if (nome === 'helicoptero' && real && !alerta && Date.now() - heliFalouEm > 10 * 60000) {
        const texto = `Esse é de verdade: ${real.nome}${real.alt ? ` a ${real.alt} m` : ''}!`;
        if (cabe(quebrar(texto))) { heliFalouEm = Date.now(); falar(texto); falaEm = n + seg(45); }
      }
    }
    if (!voador) return;
    const t = VOADORES[voador.nome], idade = n - voador.ini;
    let y = voador.y;
    if (voador.nome === 'disco') {
      y += Math.round(Math.sin(idade / 8) * 3);
      if (!voador.pausa && Math.abs(voador.x + voador.l / 2 - JAN.l / 2) < 8) voador.pausa = n + seg(3);   // para e espia
    } else if (voador.nome !== 'aviao') y += Math.round(Math.sin(idade / 20) * 2);
    const parado = voador.pausa > n;
    if (!parado) voador.x += t.v * voador.dir * (voador.pausa ? 2.5 : 1);
    const x0 = Math.round(voador.x);
    if (parado) for (let j = 0; j < 34; j += 2) R(x0 + 6 - (j >> 3), y + 8 + j, 5 + (j >> 2), 1, c.noite ? '#2a4a3a' : '#7fae8c');   // feixe de luz
    if (voador.nome === 'aviao') for (let i = 1; i < 16; i += 2) R(voador.dir > 0 ? x0 - i - 1 : x0 + voador.l + i, y + 3, 1, 1, c.noite ? '#3a4152' : '#a8b4c2');
    t.des.forEach((linha, j) => {
      for (let i = 0; i < linha.length; i++) {
        const letra = linha[i];
        if (letra === '.') continue;
        let cor = CORES_V[letra];
        if (voador.nome === 'disco' && j === 4 && letra === 'W') cor = ['#e0369a', '#f0d040', '#3fb6c8'][(Math.floor(n / 4) + i) % 3];
        if (letra === 'H' && (i + n) % 3 === 0) continue;                    // hélice girando
        if (voador.nome === 'helicoptero' && c.noite && letra === 'G') cor = '#3a4152';
        R(x0 + (voador.dir > 0 ? i : voador.l - 1 - i), y + j, 1, 1, cor);
      }
    });
    if (voador.nome === 'helicoptero' && n % 12 < 4) R(x0 + (voador.dir > 0 ? 9 : voador.l - 10), y + 6, 1, 1, '#e03a3a');
    if (voador.nome === 'aviao' && n % 12 < 4) R(x0 + (voador.dir > 0 ? 3 : voador.l - 4), y - 1, 1, 1, '#e03a3a');
    if (voador.nome === 'balao' && n % 24 < 8) R(x0 + 6, y + 9, 1, 1, '#f0b040');
    if (voador.x < -60 || voador.x > JAN.l + 60) { voador = null; voadorEm = n + seg(comDebug ? 4 : entre(60, 240)); }
  }

  // Monstros: de vez em quando, dois gigantes brigam atrás dos prédios.
  // Os prédios atingidos desabam e depois são reconstruídos aos poucos.
  let briga = null, brigaEm = seg(comDebug ? (qs.has('kaiju') ? 4 : 1e7) : 300), poeira = [], tremor = 0;
  function estourar(x, y, cores, qtd) {
    for (let i = 0; i < qtd && poeira.length < 80; i++)
      poeira.push({ x, y, vx: entre(-1.6, 1.6), vy: entre(-2.2, -0.2), vida: 10 + Math.random() * 14 | 0, cor: cores[i % cores.length] });
  }
  function demolir(x, quanto) {
    const p = PREDIOS.find(q => x >= q.x && x < q.x + q.l);
    if (!p || p.dano >= 0.8) return;
    estourar(p.x + p.l / 2, JAN.a - p.a * (1 - p.dano), ['#6f7684', '#4a525e', '#b8641c'], 10);
    p.dano = Math.min(0.8, p.dano + quanto);
    tremor = n + 4;
  }
  function* roteiroDaBriga(b) {
    const { a, o } = b;                            // a: besouro, à esquerda; o: polvo, à direita
    const pausa = function* (q) { while (q-- > 0) yield; };
    while (a.x < 50 || o.x > 120) {                // chegam pisando nos prédios
      if (a.x < 50) a.x += 0.8;
      if (o.x > 120) o.x -= 0.8;
      a.anda = o.anda = true;
      if (n % 14 === 0) { demolir(a.x + 6, 0.3); demolir(o.x - 6, 0.3); }
      yield;
    }
    a.anda = o.anda = false;
    yield* pausa(10);
    for (let k = 0; k < 6; k++) {
      const [bate, leva] = k % 2 ? [o, a] : [a, o];
      if (k === 2 || k === 5) {                    // golpe à distância: raio ou jato
        bate.braco = 1; b.raio = { de: bate, para: leva };
        for (let i = 0; i < 16; i++) { if (i % 5 === 0) estourar(leva.x, 52, ['#f0d040', '#ff9a4a'], 6); if (i > 4) leva.x += bate.dir * 0.5; yield; }
        b.raio = null; bate.braco = 0;
        demolir(leva.x, 0.4);
      } else {                                     // investida
        const volta = bate.x;
        for (let i = 0; i < 9; i++) { bate.x += bate.dir * 4; bate.braco = 1; yield; }
        estourar((bate.x + leva.x) / 2, 50, ['#f0d040', '#fff0b0'], 12);
        tremor = n + 4;
        for (let i = 0; i < 6; i++) { leva.x += bate.dir * 1.5; yield; }
        demolir(leva.x + bate.dir * 4, 0.5);
        while ((volta - bate.x) * bate.dir < 0) { bate.x -= bate.dir; yield; }
        bate.braco = 0;
      }
      yield* pausa(6 + Math.random() * 8 | 0);
    }
    const [vence, perde] = Math.random() < 0.5 ? [a, o] : [o, a];
    tremor = n + 12;
    demolir(perde.x, 0.8);
    while (perde.y < 64) { perde.y += 2; if (n % 4 === 0) estourar(perde.x, 84, ['#6f7684', '#4a525e'], 4); yield; }
    for (let i = 0; i < 30; i++) { vence.braco = Math.floor(i / 5) % 2; yield; }   // comemora
    vence.braco = 0; vence.anda = true; vence.dir *= -1;
    while (vence.x > -34 && vence.x < JAN.l + 34) { vence.x += vence.dir; if (n % 14 === 0) demolir(vence.x, 0.3); yield; }
  }
  function cuidarDaBriga() {
    if (briga && !briga.duelo && (dormindo() || foco)) { briga = null; brigaEm = n + seg(600); }
    if (!briga && n >= brigaEm && !dormindo() && !foco && !alerta && !jogo) {
      const b = { a: { x: -30, y: 0, dir: 1, braco: 0, anda: true }, o: { x: JAN.l + 30, y: 0, dir: -1, braco: 0, anda: true }, raio: null };
      b.passos = roteiroDaBriga(b);
      briga = b;
      falar('Monstros na cidade! Que programa!'); falaEm = n + seg(45);
      if (!passeio) { passeio = PASSEIOS.pipoca(); ultimoPasseio = 'pipoca'; }   // assiste de pipoca na mão
    }
    if (briga && briga.passos.next().done) { briga = null; brigaEm = n + seg(comDebug ? 15 : entre(900, 2400)); }
    if (!briga) for (const p of PREDIOS) p.dano = Math.max(0, p.dano - 0.004);
    poeira = poeira.filter(q => { q.x += q.vx; q.y += q.vy; q.vy += 0.18; return --q.vida > 0; });
  }
  function desenharBesouro(R, m) {
    const B = (x, y, l, a, cor) => R(Math.round(m.dir > 0 ? m.x + x : m.x - x - l), 90 + m.y + y, l, a, cor);
    const p = m.anda ? Math.floor(n / 5) % 2 : 0;
    B(-15, -38, 6, 24, '#1c4f50'); B(-17, -34, 3, 16, '#1c4f50');                          // asas
    B(-9, -9 - p * 2, 7, 9, '#235f60'); B(3, -9 - (1 - p) * 2, 7, 9, '#235f60');           // pernas
    B(-11, -34, 22, 26, '#2f7a78'); B(-8, -37, 16, 3, '#2f7a78');
    for (let k = 0; k < 4; k++) B(0, -30 + k * 6, 10, 3, '#7ab8a4');                       // barriga
    B(0, -47, 15, 12, '#2f7a78'); B(2, -49, 10, 2, '#2f7a78');                             // cabeça
    B(12, -55, 3, 9, '#d8c48a'); B(14, -59, 3, 6, '#d8c48a'); B(17, -61, 3, 4, '#d8c48a'); // chifre
    B(8, -44, 4, 3, '#f0d040'); B(10, -43, 2, 2, '#120a18'); B(3, -44, 3, 3, '#f0d040');
    B(7, -38, 8, 2, '#120a18');
    const y = m.braco ? -36 : -26;
    B(8, y, 13, 4, '#235f60'); B(19, y - 4, 4, 5, '#d8c48a'); B(19, y + 3, 4, 5, '#d8c48a');
  }
  function desenharPolvo(R, m) {
    const B = (x, y, l, a, cor) => R(Math.round(m.dir > 0 ? m.x + x : m.x - x - l), 90 + m.y + y, l, a, cor);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++)                                // tentáculos
      B(-13 + i * 6 + Math.round(Math.sin(n / 6 + i + j / 2) * 2), -18 + j * 2.25, 4, 3, i % 2 ? '#a84e2e' : '#8a3c24');
    B(-10, -28, 20, 14, '#b85a34');
    B(-13, -48, 26, 22, '#c8643a'); B(-10, -52, 20, 4, '#c8643a'); B(-6, -54, 12, 2, '#c8643a');
    B(-10, -46, 4, 4, '#e08a54'); B(-7, -38, 3, 3, '#e08a54'); B(-3, -50, 4, 3, '#e08a54'); // manchas
    B(1, -43, 10, 9, '#e8e4c8'); B(6, -41, 4, 5, '#120a18');                               // um olho só
    B(2, -29, 3, 7, '#e8e4c8'); B(8, -29, 3, 7, '#e8e4c8');                                // presas
    for (let j = 0; j < 7; j++) B(8 + j * 2, (m.braco ? -32 - j * 1.5 : -24) + Math.round(Math.sin(n / 4 + j) * 2), 3, 4, '#a84e2e');
  }
  function desenharBriga(R) {
    if (!briga) return;
    if (!briga.a.pisca) desenharBesouro(R, briga.a);
    if (!briga.o.pisca) desenharPolvo(R, briga.o);
    for (const m of [briga.a, briga.o]) if (m.escudo) for (let j = -30; j <= 30; j++) {   // escudo de energia, em arco
      const x = m.x + m.dir * (8 + 16 * Math.sqrt(1 - (j / 31) ** 2));
      if ((j + n) % 5) R(Math.round(x), 58 + j, 2, 1, (j + n) % 3 ? '#8fd0dc' : '#d8f4ff');
    }
    if (briga.raio) {
      const { de, para } = briga.raio, cor = de === briga.a ? ['#5ad0ff', '#d8f4ff'] : ['#8a3fe0', '#c08fff'];
      const x0 = Math.min(de.x + de.dir * 14, para.x), x1 = Math.max(de.x + de.dir * 14, para.x);
      for (let x = x0; x < x1; x += 2) { const y = 49 + Math.round(Math.sin(x / 4 + n) * 1.5); R(x, y, 2, 5, cor[0]); R(x, y + 2, 2, 1, cor[1]); }
    }
  }

  let raioAte = 0, raioEm = 0, raioX = 80;
  function desenharJanela(c) {
    const tipo = c.tipo || 'nublado', chove = ['garoa', 'chuva', 'tempestade'].includes(tipo);
    const R = (x, y, l, a, cor) => { jc.fillStyle = cor; jc.fillRect(x | 0, y | 0, l, a); };
    if (!briga && n % QPS === 0) { const nome = bairroDaVez(); if (nome !== bairro) montarBairro(nome); }
    const ceu = CEUS[c.noite ? 'noite' : tipo];
    for (let i = 0; i < 4; i++) {
      const y = Math.round(i * (JAN.a + JAN.ceu) / 4) - JAN.ceu;
      R(0, y, JAN.l, 35, ceu[i]);
      if (i) for (let x = 0; x < JAN.l; x += 2) R(x, y - 1, 1, 1, ceu[i]);
    }
    if (c.noite && tipo === 'sol') for (const e of ESTRELAS) R(e.x, e.y * 1.7 - 36, 1, 1, (n + e.fase) % 60 < 6 ? '#2c3048' : '#7c84a8');
    if (tipo === 'sol' || tipo === 'nublado') {
      const p = c.noite ? ((Clima.minutos() + 360) % 1440) / 720 : c.sol;       // arco do sol ou da lua
      const x = Math.round(14 + Math.min(1, p) * (JAN.l - 28)), y = Math.round(30 - Math.sin(Math.min(1, p) * Math.PI) * 30);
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
    const nuvens = tipo === 'sol' ? 1 : tipo === 'nublado' ? 11 : 5, corN = c.noite ? '#12141f' : COR_NUVEM[tipo];
    for (let i = 0; i < nuvens; i++) {
      const v = NUVENS[i], x = (v.x + n * v.v) % (JAN.l + 60) - 50;
      const y = Math.round(v.y * 1.6) - 30;
      R(x + 6, y, v.l - 18, 4, corN); R(x + 2, y + 4, v.l - 6, 4, corN); R(x, y + 8, v.l, 3, corN);
    }
    cuidarDoVoador(c, R);
    if (tipo === 'tempestade') {                    // raio curto, sem piscar a tela inteira
      if (n >= raioEm) { raioAte = n + 3; raioEm = n + seg(entre(6, 18)); raioX = 20 + Math.random() * 130 | 0; }
      if (n < raioAte) for (let y = -24, x = raioX; y < 62; y += 5) { const z = x + (Math.sin(y * 7 + raioX) * 6 | 0); R(Math.min(x, z), y, Math.abs(z - x) + 1, 1, '#c9b8ff'); R(z, y, 1, 5, '#c9b8ff'); x = z; }
    }
    cuidarDaBriga(); if (!(briga && briga.duelo)) desenharBriga(R);
    const [pred, topo, lado] = c.noite ? ['#06070b', '#141823', '#10131c'] : ['#151b24', '#2b3542', '#222b36'];
    const k = { pred, topo, lado, noite: c.noite };
    const PLACAS = c.noite ? [['#7a2a3a', '#e0708a'], ['#7a5a1a', '#f0c060']] : [['#5a2030', '#8a3a4a'], ['#5a4418', '#8a6a2a']];
    for (const p of PREDIOS) {
      const alt = Math.round(p.a * (1 - p.dano)), y = JAN.a - alt + (n < tremor ? n % 2 : 0);
      if (p.dano > 0.05) {                           // topo quebrado e, durante a briga, um foguinho
        for (let x = 0; x < p.l; x += 3) R(p.x + x, y - (x * 7 + p.x) % 5, 2, 5, pred);
        if (briga && p.dano > 0.5) for (let x = 2; x < p.l - 2; x += 4) R(p.x + x, y - 2 - (n + x * 3) % 4, 2, 3, (n + x >> 2) % 2 ? '#d9682a' : '#e0a030');
      }
      if (p.forma) { p.forma(R, p, y, k); continue; }
      R(p.x, y, p.l, p.a, pred); R(p.x, y, p.l, 1, topo); R(p.x, y, 1, p.a, lado);
      if (p.antena && p.dano < 0.05) { R(p.x + (p.l >> 1), y - 8, 1, 8, topo); if (n % 24 < 12) R(p.x + (p.l >> 1), y - 9, 1, 1, '#a02030'); }
      if (p.placa) {                                 // letreiro vertical
        const [fundo, letra] = PLACAS[p.placa.cor], h = Math.min(16, p.a - 8);
        R(p.x + p.placa.dx - 1, y + 4, 4, h, fundo);
        for (let j = 1; j < h - 1; j += 3) R(p.x + p.placa.dx, y + 4 + j, 2, 2, letra);
      }
    }
    // Janelas acesas: trocam aos poucos, para não marcar a tela
    const acesas = c.noite ? 0.55 : tipo === 'tempestade' ? 0.25 : chove ? 0.1 : 0;
    for (const l of LUZES) if (l.y > JAN.a - l.p.a * (1 - l.p.dano) && (l.fase + n / 9000) % 1 < acesas) R(l.x, l.y, 2, 2, c.noite ? '#8a6a24' : '#4a3c1c');
    for (const e of enfeites) e(R, k);
    if (briga && briga.duelo) desenharBriga(R);       // no duelo, os monstros ficam na frente dos prédios
    for (const q of poeira) R(q.x, q.y, 2, 2, q.cor);
    if (chove) {
      const garoa = tipo === 'garoa', qtd = garoa ? 26 : tipo === 'chuva' ? 48 : 70, v = garoa ? 2.5 : 7;
      for (let i = 0; i < qtd; i++) {
        const g = GOTAS[i], y = (g.y * 1.5 + n * v * g.v) % (JAN.a + JAN.ceu + 8) - 8 - JAN.ceu;
        R((g.x + (garoa ? 0 : -y * 0.2) + JAN.l) % JAN.l, y, 1, garoa ? 2 : 5, c.noite ? (garoa ? '#34506a' : '#3f6f96') : garoa ? '#8fa6ba' : '#7fa9cc');
      }
    }
  }

  // ---------- Letreiro ----------
  const LET = { x: 12, y: 267, l: 156, a: 43, colunas: 24, linhas: 4 };
  const [letreiro, lc] = novaTela(LET.l, LET.a);
  const COR_FALA = '#5ccbd9', COR_TEMP = '#d9a53a';
  function quebrar(texto, colunas = LET.colunas) {
    const linhas = [];
    for (const p of texto.split(' ')) {
      const u = linhas.length - 1;
      if (u >= 0 && linhas[u].length + 1 + p.length <= colunas) linhas[u] += ' ' + p; else linhas.push(p);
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
    sol: ['Sol na cidade! Meus alfinetes até brilham.', 'Céu limpo, moicano em pé. Segue o programa.', 'Dia claro em São Paulo. Eu vejo tudo daqui.',
      'Sol forte. Meu moicano virou painel solar.', 'Céu azul. Dá para ver até a Serra da Cantareira.', 'Dia bonito. Bom para andar na Paulista.', 'Sol! Passe protetor, terráqueo.'],
    solNoite: ['Noite limpa. Dá quase para ver meu planeta.', 'Lua no ar e jaqueta fechada. Boa noite!',
      'Céu limpo. Contei três estrelas. Em SP é recorde.', 'Noite clara. Meus parentes devem estar me vendo.', 'Lua bonita. Hora de baixar o volume.'],
    nublado: ['Nublado. O céu está fora do ar.', 'Muita nuvem. Alguém ajusta a antena?',
      'Céu cinza. O clássico paulistano.', 'Nuvem para todo lado. Pode virar garoa.', 'Nublado. Ótimo dia para ficar comigo.'],
    garoa: ['Garoa fina. Clássico paulistano no ar!', 'Garoando. Minhas tachinhas vão enferrujar.',
      'Garoa! São Paulo sendo São Paulo.', 'Garoinha. Não chega a molhar, mas incomoda.', 'Garoa fina. Cachecol e café combinam.'],
    chuva: ['Chuva lá fora! Leve o guarda-chuva.', 'Chovendo! Meu moicano não aceita água.',
      'Chuva! As marginais devem estar paradas.', 'Chovendo. Bom dia para ficar em casa.', 'Água caindo. Fecha a janela, terráqueo!'],
    tempestade: ['Tempestade! Fique longe da janela.', 'Raios no ar! Minhas antenas estão tremendo.',
      'Que trovão! Minhas antenas captaram tudo.', 'Que barulho! Ainda bem que aqui é seguro.'],
    calor: ['Calorão! Meu moicano está derretendo.', 'Que calor! Beba água, terráqueo.',
      'Que calor! Até o asfalto está suando.', 'Calor de rachar. Água gelada, já!', 'Nem no meu planeta faz tanto calor.'],
    frio: ['Que frio! Cadê o meu cachecol?', 'Frio! Hora do moletom.', 'Esfriou. Meu moicano arrepiou.', 'Frio paulistano: de manhã gela, à tarde não.'],
    semDados: ['Sintonizando o clima...'],
  };
  const FALAS_HORA = {
    manha: ['Bom dia! Já tomou café?', 'Manhã na cidade. O trânsito já acordou.', 'Bom dia, terráqueo. Vamos com calma.'],
    almoco: ['Hora do almoço! Vai de PF?', 'Meio-dia. Levanta e vai comer.', 'Almoço! Eu como pixel frito.'],
    tarde: ['Boa tarde! Metade do dia já foi.', 'Tarde tranquila. Sigo de olho na cidade.', 'Um gole de água agora cai bem.'],
    fimDeTarde: ['Fim de tarde. A cidade vai acendendo.', 'Hora do rush. Ainda bem que eu moro aqui.', 'O dia está acabando. Bom trabalho!'],
    noite: ['Boa noite! A cidade brilha daqui.', 'Noite chegou. Desacelera, terráqueo.', 'Noite em SP. Sempre tem alguém acordado.'],
  };
  const FALAS_SEMANA = {      // pelo número do dia: 0 domingo ... 6 sábado
    1: ['Segunda-feira. Coragem, terráqueo!', 'Começo de semana. Um passo de cada vez.'],
    5: ['Sextou! Até eu de havaiana.', 'Sexta! O fim de semana está logo ali.'],
    6: ['Sábado! Dia de feira e de preguiça.', 'Fim de semana! Descansa, terráqueo.'],
    0: ['Domingo! A Paulista está aberta a pé.', 'Domingo é dia de não fazer nada.'],
  };
  const FALAS_ROUPA = {       // pelo nome do canal, sem acento
    astronauta: ['Traje espacial pronto. Volto para casa?', 'Aqui dentro do capacete o ar é meu.', 'Houston, aqui é o Fox. Tudo certo.'],
    mecanico: ['Hoje eu conserto qualquer coisa.', 'Chave inglesa no bolso. Algo quebrado aí?', 'Graxa no rosto é sinal de trabalho.'],
    couro: ['Jaqueta de couro, tachinhas e atitude.', 'Punk de raiz, todo dia.'],
    escafandro: ['Vinte mil léguas debaixo da Paulista.', 'Choveu tanto que vim preparado.', 'Capitão Fox, do submarino Moicano.', 'Daqui de dentro, a cidade é um aquário.'],
    botanico: ['Anotei mais uma planta que nasceu na calçada.', 'O ipê da esquina já está dando flor.', 'Samambaia de varanda é patrimônio paulistano.', 'Cada rachadura do asfalto tem um jardim.'],
    aventura: ['Pelo poder do alfinete gigante!', 'Todo portal de volta para casa fecha na minha vez.', 'Hoje o vilão se deu mal. No próximo episódio tem mais.'],
    artdeco: ['Hoje eu sou só linha reta e mistério.', 'A noite é elegante. Eu também.', 'Meu moicano tem vinte andares.'],
    detetive: ['A cidade tem mil segredos. Anotei três.', 'Era uma tarde quente. O café, frio.', 'Siga o alfinete. Sempre siga o alfinete.'],
    armadura: ['Sistemas ligados. Moicano em 100%.', 'O visor abre. Só falo olhando no olho.', 'Armadura polida. Dá para se ver no meu ombro.'],
    anime: ['Hoje acordei em outro episódio.', 'Meus olhos estão maiores ou é impressão?', 'Cabelo com brilho próprio. Literalmente.'],
  };
  const FALAS_BAIRRO = {
    paulista: ['Vista da Paulista hoje. O MASP segue de pé.', 'As torres de TV piscando. Família!', 'Dá para ver a FIESP daqui.'],
    liberdade: ['Liberdade na janela. Bateu vontade de lámen.', 'As lanternas vermelhas da Liberdade!', 'Portal vermelho à vista. Que bonito.'],
    se: ['Vista da Sé. Aqui fica o marco zero de SP.', 'A catedral está linda hoje.', 'As torres da Sé quase furam as nuvens.'],
    farialima: ['Faria Lima. Muita reunião em cada andar.', 'Olha o helicóptero passando!', 'Torres de vidro. O céu se olha no espelho.'],
    centro: ['Centrão! Copan, Itália e Martinelli.', 'O Copan parece uma onda de concreto.', 'Do Edifício Itália se vê a cidade toda.'],
    estaiada: ['A Ponte Estaiada tem 138 metros de altura.', 'Ponte Estaiada. À noite ela muda de cor.', 'O rio Pinheiros passando lá embaixo.'],
  };
  const CURIOSIDADES = ['O vão livre do MASP tem 74 metros.', 'A Paulista fecha para carros aos domingos.', 'O Martinelli foi um dos primeiros arranha-céus do Brasil.',
    'SP tem uma das maiores frotas de helicópteros do mundo.', 'São Paulo já foi chamada de terra da garoa.'];
  function periodo() {
    const m = Clima.minutos();
    return m < 690 ? 'manha' : m < 840 ? 'almoco' : m < 1020 ? 'tarde' : m < 1170 ? 'fimDeTarde' : 'noite';
  }
  let fala = { linhas: [], ini: 0, total: 0 }, falaEm = seg(2), ultimaFala = '', roupaDaFala = '';
  function escolherFala(c) {
    if (!c.tipo) return c.falhou ? 'Sem sinal. Sigo procurando o clima.' : FALAS.semDados[0];
    if (c.velho && Math.random() < 0.5) return `Sem sinal novo. Clima das ${c.hora}.`;
    const pessoal = falaPessoal();
    if (pessoal && pessoal !== ultimaFala) return pessoal;
    // Ônibus a caminho (só nas janelas de ida e volta)
    const bus = Math.random() < 0.4 && Onibus.fala();
    if (bus && bus !== ultimaFala && cabe(quebrar(bus))) return bus;
    // A cidade ao vivo (metrô e céu, as mesmas fontes do Monitor SP), de vez em quando
    if (Math.random() < 0.12 || (comDebug && qs.has('cidade'))) {
      const cid = Cidade.fala();
      if (cid && cid !== ultimaFala && cabe(quebrar(cid))) return cid;
    }
    // Mistura: clima 40%, horário 20%, roupa 15%, bairro 15%, dia da semana ou curiosidade 10%
    const sorte = Math.random();
    let op = sorte < 0.4 ? null
      : sorte < 0.6 ? FALAS_HORA[periodo()]
      : sorte < 0.75 ? FALAS_ROUPA[roupaDaFala]
      : sorte < 0.9 ? FALAS_BAIRRO[bairro]
      : [...(FALAS_SEMANA[new Date(Clima.dia() + 'T12:00:00Z').getUTCDay()] || []), ...CURIOSIDADES];
    if (!op || !op.length) {
      op = [...(FALAS[c.noite && c.tipo === 'sol' ? 'solNoite' : c.tipo] || FALAS.nublado)];
      if (c.sens >= 32) op.push(...FALAS.calor);
      if (c.temp <= 15) op.push(...FALAS.frio);
    }
    const outras = op.filter(f => f !== ultimaFala);
    return (outras.length ? outras : op)[Math.random() * (outras.length || op.length) | 0];
  }
  function falar(texto) {
    ultimaFala = texto;
    const linhas = quebrar(Math.random() < 0.6 ? gaguejar(texto) : texto);
    fala = { linhas, ini: n, total: linhas.join('').length };
  }
  const falando = () => (n - fala.ini) * 1.5 < fala.total;
  // ---------- Memória e humor (guardados só no aparelho) ----------
  const lembra = { inicio: Clima.dia(), chuvas: [], focos: { dia: '', q: 0 }, toques: [Date.now()], ...(Clima.ler('memoria') || {}) };
  if (!Array.isArray(lembra.chuvas)) lembra.chuvas = [];
  if (!Array.isArray(lembra.toques) || !lembra.toques.length) lembra.toques = [Date.now()];
  if (!lembra.focos) lembra.focos = { dia: '', q: 0 };
  if (!lembra.pausas) lembra.pausas = { dia: '' };   // lembretes cumpridos hoje: { dia, agua, olhos, levantar }
  const guardarMemoria = () => { if (!comDebug) Clima.gravar('memoria', lembra); };
  guardarMemoria();
  const DIA_MS = 86400000, emDias = s => Math.round(Date.parse(s + 'T12:00:00Z') / DIA_MS);
  const diasJuntos = () => comDebug && qs.has('dias') ? +qs.get('dias') : emDias(Clima.dia()) - emDias(lembra.inicio);
  function anotarChuva(c) {                        // chamada uma vez por minuto
    if (comDebug || c.velho || !['garoa', 'chuva', 'tempestade'].includes(c.tipo)) return;
    const hoje = Clima.dia();
    if (lembra.chuvas.includes(hoje)) return;
    lembra.chuvas = [...lembra.chuvas, hoje].slice(-30);
    guardarMemoria();
  }
  function chuvasDaSemana() {                      // semana de segunda a domingo
    const h = emDias(Clima.dia()), segunda = h - (new Date(h * DIA_MS).getUTCDay() + 6) % 7;
    return lembra.chuvas.filter(x => emDias(x) >= segunda).length;
  }
  function humor() {
    if (comDebug && qs.has('humor')) return qs.get('humor');
    const t = Date.now(), parado = t - lembra.toques[lembra.toques.length - 1];
    if (lembra.toques.filter(x => t - x < 20 * 60000).length >= 3) return 'animado';
    const carinho = lembra.reacoes && lembra.reacoes.dia === Clima.dia() && lembra.reacoes.q >= 3;   // três reações no dia deixam o Fox animado
    return parado > 4 * 3600000 ? 'carente' : parado > 90 * 60000 ? 'entediado' : carinho ? 'animado' : 'normal';
  }
  let coracoesAte = 0;
  // Qualquer sinal de gente: toque, batidinha ou celular no colo. Depois de muito
  // tempo sozinho, o Fox comemora a volta; devolve true quando já disse alguma coisa.
  function registrarToque() {
    const sozinho = Date.now() - lembra.toques[lembra.toques.length - 1];
    let disse = false;
    if (humor() === 'carente') { coracoesAte = felizAte = n + seg(4); cancelarPasseio(); }
    if (sozinho > 2 * 3600000 && !madrugada() && !alerta) {
      falar(`Voltou! Fiquei ${duracao(sozinho)} sozinho.`); falaEm = n + seg(45);
      felizAte = Math.max(felizAte, n + seg(2)); cancelarPasseio();
      disse = true;
    }
    lembra.toques = [...lembra.toques, Date.now()].slice(-10);
    guardarMemoria();
    return disse;
  }
  // 45 min, 2h, 3h20
  function duracao(ms) {
    const m = Math.max(1, Math.round(ms / 60000)), h = Math.floor(m / 60);
    return h ? h + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : '') : m + ' min';
  }
  const FALAS_HUMOR = {
    animado: ['Hoje eu estou elétrico!', 'Mais! Mais! Que dia bom!', 'Meu moicano está tinindo!'],
    entediado: ['Que tédio. Alguém aperta START?', 'Já contei meus alfinetes. São todos.', 'Nenhuma fase nova hoje. Que tédio.'],
    carente: ['Ei! Ainda tem alguém aí?', 'Um toque e eu fico feliz.', 'Senti sua falta, terráqueo.'],
  };
  function falaPessoal() {
    const sorte = Math.random(), op = [];
    if (sorte < 0.3 || (comDebug && qs.has('humor'))) return (FALAS_HUMOR[humor()] || [])[Math.random() * 3 | 0] || null;
    if (sorte > 0.45) return null;
    const dias = diasJuntos(), ch = chuvasDaSemana();
    if (dias >= 2) op.push(`Estamos juntos há ${dias} dias!`);
    if (ch >= 2) op.push(`Já choveu em ${ch} dias desta semana.`);
    if (lembra.focos.dia === Clima.dia() && lembra.focos.q) op.push(lembra.focos.q === 1 ? 'Um foco completo hoje. Boa!' : `Hoje já foram ${lembra.focos.q} focos. Boa!`);
    if (lembra.pausas.dia === Clima.dia() && lembra.pausas.agua >= 2) op.push(`Hoje já foram ${lembra.pausas.agua} copos de água.`);
    const lista = tarefasDeHoje().itens, faltam = lista.filter(i => !i.feita);
    for (const i of faltam) if (cabe(quebrar('Na lista: ' + i.t))) op.push('Na lista: ' + i.t);
    if (lista.length && !faltam.length) op.push('Tarefas do dia: todas feitas!');
    if (!emTrabalho() && Jogos.marca('palavra', Clima.ler('jogos') || {}, Clima.dia()) === 'NOVA') op.push('Já jogou a palavra do dia? Está no MENU.');
    if (!lista.length && Clima.minutos() < 720 && !emTrabalho()) op.push('Sem tarefas hoje? Anote pelo MENU.');
    return op.length ? op[Math.random() * op.length | 0] : null;
  }

  // ---------- Bateria ----------
  // Só avisa do cabo depois de a carga cair 3 pontos: com a proteção de bateria
  // da Samsung, o celular na tomada também pode dizer "não está carregando".
  const Bateria = (() => {
    let b = null, partida = null, avisou = false, fomeEm = 0, cabo = 0;
    const simulada = comDebug && qs.has('bateria') ? { level: +qs.get('bateria') / 100, charging: !qs.has('fora') } : null;
    if (simulada) { b = simulada; if (!b.charging) avisou = true; }
    else if (navigator.getBattery) navigator.getBattery().then(x => { b = x; }).catch(() => {});
    const nivel = () => Math.round(b.level * 100);
    return {
      estado: () => b && { nivel: nivel(), carregando: b.charging },
      fome: () => !!b && !b.charging && nivel() <= 20,
      // Devolve { alerta }, { fala } ou { feliz } quando há algo a dizer
      verificar() {
        if (!b) return null;
        if (b.charging) {
          const volta = avisou;
          partida = null; avisou = false; fomeEm = 0; cabo = 0;
          return volta ? { feliz: 'Oba, energia! Voltei a comer.' } : null;
        }
        if (partida === null) partida = nivel();
        if (nivel() <= 20) {
          avisou = true;
          if (Date.now() < fomeEm) return null;
          fomeEm = Date.now() + 10 * 60000;
          return { alerta: `Tô com fome! Ligue o cabo: ${nivel()}%` };
        }
        if ((partida - nivel() >= 3 || avisou) && Date.now() >= cabo) {
          avisou = true; cabo = Date.now() + 30 * 60000;
          return { fala: `Ei! Meu cabo está fora. Bateria: ${nivel()}%.` };
        }
        return null;
      },
    };
  })();

  // ---------- Alertas ----------
  let alerta = null, felizAte = 0, acenoAte = 0, sustoAte = 0;
  const VINHETA = seg(1.5), PAGINA = seg(3);
  // titulo: linhas da vinheta (sem título, não há vinheta); acao: o que o Fox faz
  function iniciarAlerta(texto, acao = 'susto', titulo = ['PLANTÃO', 'FOX']) {
    const linhas = [];
    for (const p of texto.split(' ')) {
      const u = linhas.length - 1;
      if (u >= 0 && linhas[u].length + 1 + p.length <= 13) linhas[u] += ' ' + p;
      else linhas.push(...p.match(/.{1,13}/g));     // palavra comprida é cortada
    }
    const paginas = [];
    for (let i = 0; i < linhas.length; i += 2) paginas.push(linhas.slice(i, i + 2));
    // Descansar os olhos é a regra 20-20-20: o aviso fica pelo menos 20 segundos.
    const voltas = Math.max(acao === 'susto' ? 2 : 1, Math.ceil(seg(acao === 'susto' || acao === 'noticia' ? 18 : acao === 'olhos' ? 20 : 12) / (PAGINA * paginas.length)));
    const vinheta = titulo ? VINHETA : 0;
    alerta = { paginas, acao, titulo, vinheta, ini: n, ate: n + vinheta + voltas * PAGINA * paginas.length };
    cancelarPasseio();
    fala.linhas = [];
  }
  const acao = () => alerta ? alerta.acao : '';

  // ---------- Configuração (painel do toque longo) ----------
  const PADRAO = { ini: '22:00', fim: '07:00', levantar: true, agua: true, olhos: true, dormirOn: true, dormir: '21:30', noticias: true, feriados: true, metro: true,
    onibus: true, idaIni: '05:20', idaFim: '06:20', voltaIni: '15:20', voltaFim: '16:30', onibusMin: '10' };
  let config = { ...PADRAO, ...Clima.ler('config') };
  for (const k of ['ini', 'fim', 'dormir', 'idaIni', 'idaFim', 'voltaIni', 'voltaFim']) if (!/^\d\d:\d\d$/.test(config[k])) config[k] = PADRAO[k];
  const emMin = h => { const [x, y] = h.split(':').map(Number); return x * 60 + y; };
  function silencio() {
    const m = Clima.minutos(), i = emMin(config.ini), f = emMin(config.fim);
    return i < f ? m >= i && m < f : i > f ? m >= i || m < f : false;
  }

  // ---------- Madrugada: cochilo e tela escura da 0h às 6h ----------
  // De dia, depois de 2 horas sem ninguém (nenhum toque nem batidinha), ele cochila.
  let acordadoAte = 0;
  const madrugada = () => Clima.minutos() < 360;
  const cochilo = () => comDebug ? qs.has('cochilo') : !madrugada() && !emTrabalho() && !atividade && Date.now() - lembra.toques[lembra.toques.length - 1] > 2 * 3600000;
  const dormindo = () => (madrugada() || cochilo()) && n >= acordadoAte && !alerta && !foco && !menu && !jogo;

  // ---------- Modo foco: no MENU ou com dois toques no Fox; 25 minutos de silêncio ----------
  // O Fox trabalha junto: no notebook. Depois de
  // cada foco vem uma pausa de 5 minutos; a cada quatro focos, uma de 15.
  const FOCO_MIN = 25;
  let foco = Clima.ler('foco');                    // { fim, tipo }, guardado para sobreviver a um recarregamento
  if (!foco || !(foco.fim > Date.now() - 5 * 60000) || foco.fim > Date.now() + FOCO_MIN * 60000) foco = null;
  if (comDebug) foco = +qs.get('foco') > 0 ? { fim: Date.now() + qs.get('foco') * 1000, tipo: 'trabalhar' } : null;
  const pensando = () => Math.floor(n / seg(5)) % 4 === 3;
  function gravarFoco() { if (!comDebug) Clima.gravar('foco', foco); }
  function alternarFoco(tipo = 'trabalhar') {
    cancelarPasseio();
    if (foco) { foco = null; resumoAte = 0; falar('Foco cancelado. Voltei!'); falaEm = n + seg(30); }
    else {
      atividade = null; gravarAtividade();
      foco = { fim: Date.now() + FOCO_MIN * 60000, tipo }; fala.linhas = []; resumoAte = 0; glitch = null;
    }
    vestidoEm = -1;
    gravarFoco();
  }
  function terminarFoco() {
    const tipo = foco.tipo;
    foco = null; gravarFoco(); vestidoEm = -1;
    const hoje = Clima.dia();
    lembra.focos = { dia: hoje, q: (lembra.focos.dia === hoje ? lembra.focos.q : 0) + 1 };
    guardarMemoria();
    ultimos.levantar = ultimos.olhos = Date.now();   // a pausa já vale como lembrete
    Clima.gravar('lembretes', ultimos);
    const longa = lembra.focos.q % 4 === 0;
    comecarAtividade('pausa', { min: longa ? 15 : 5, tipo });
    if (longa) iniciarAlerta('Quatro focos! Pausa longa de 15 minutos.', 'festa', ['FOCO', 'COMPLETO']);
    else iniciarAlerta('Foco completo! Pausa de 5 minutos.', 'festa', ['FOCO', 'COMPLETO']);
    felizAte = alerta.ate;
  }

  // ---------- Pausa depois do foco ----------
  // O Fox se alonga, fala menos e, no fim, chama para o próximo foco.
  const ATIVIDADES = {
    pausa: { placa: 'PAUSA', min: 5, passeio: 'alongar', chance: 0.5, quieta: true, tchau: 'Fim da pausa! Mais um foco? Está no MENU.' },
  };
  let atividade = Clima.ler('atividade');          // { id, ini, fim, tipo }
  if (!atividade || !ATIVIDADES[atividade.id] || !(atividade.fim > Date.now())) atividade = null;
  if (comDebug) atividade = ATIVIDADES[qs.get('atividade')] ? { id: qs.get('atividade'), ini: Date.now() - 12 * 60000, fim: Date.now() + 20 * 60000, tipo: 'trabalhar' } : null;
  const quieta = () => !!atividade && !!ATIVIDADES[atividade.id].quieta;
  function gravarAtividade() { if (!comDebug) Clima.gravar('atividade', atividade); }
  function comecarAtividade(id, extra = {}) {
    const a = ATIVIDADES[id], agora = Date.now();
    cancelarPasseio();
    atividade = { id, ini: agora, fim: agora + (extra.min || a.min) * 60000, tipo: extra.tipo || '' };
    gravarAtividade();
    if (a.oi) { falar(a.oi); falaEm = n + seg(45); }
    const p = typeof a.passeio === 'function' ? a.passeio() : a.passeio;
    if (p && id !== 'pausa') { passeio = PASSEIOS[p](); ultimoPasseio = p; }
  }
  function terminarAtividade(avisar = true) {
    const a = atividade && ATIVIDADES[atividade.id];
    atividade = null; gravarAtividade();
    if (avisar && a && a.tchau) { falar(a.tchau); falaEm = n + seg(45); }
  }
  // ---------- Botão MENU do console ----------
  const MENU = [['foco', 'MODO FOCO'], ['expediente', 'MODO TRABALHO'], ['tarefas', 'TAREFAS DO DIA'], ['jogos', 'JOGOS']];
  const MENU_JOGOS = [...Jogos.LISTA, ['voltar', 'VOLTAR']];
  const MENU_Y = 20, MENU_L = 28;
  const itensDoMenu = () => menu.jogos ? MENU_JOGOS : MENU;
  const alturaDoMenu = () => MENU_Y + itensDoMenu().length * MENU_L;
  let menu = comDebug && qs.has('menu') ? { ate: Infinity, jogos: qs.get('menu') === 'jogos' } : null;
  function alternarMenu() {
    if (menu) { menu = null; return; }
    alerta = null;
    menu = { ate: n + seg(20), jogos: false };
    cancelarPasseio();
  }
  function escolherNoMenu(x, y) {
    const item = itensDoMenu()[Math.floor((y - JANELINHA.y - MENU_Y) / MENU_L)], fora = x < JANELINHA.x || x >= JANELINHA.x + TV.l;
    if (fora || !item) { menu = null; return; }
    const id = item[0];
    if (id === 'jogos' || id === 'voltar') { menu = { ate: n + seg(20), jogos: id === 'jogos' }; return; }
    menu = null;
    if (id === 'foco') alternarFoco();
    else if (id === 'tarefas') abrirTarefas();
    else if (id === 'expediente') alternarTrabalho();
    else comecarJogo(id);
  }

  // ---------- Jogos (as regras e os desenhos ficam no jogos.js) ----------
  // Durante a partida, só bateria e ônibus interrompem, e o jogo espera.
  // Depois de 5 minutos sem toque, o Fox volta ao normal.
  let jogo = null, jogoAte = 0;
  const kit = {
    R: (x, y, l, a, cor) => { ctx.fillStyle = cor; ctx.fillRect(Math.round(x), Math.round(y), l, a); },
    T: (t, x, y, cor, e = 1) => Sprites.texto(ctx, t, x, y, cor, e),
    S: (t, x, y, cor) => textoComSombra(t, x, y, cor),
    caixa: (x, y, l, a, fundo, borda) => caixa(ctx, x, y, l, a, fundo, borda),
    quebrar: (t, colunas) => quebrar(t, colunas),
    cor: nome => paleta[nome],
    fox(x, y, e = 1) {                             // com contorno; e: escala (1 = tamanho normal)
      const l = Math.round(Sprites.W * e), a = Math.round(Sprites.H * e), sombra = fox(pose, '#05040a');
      for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(sombra, x + i, y + j, l, a);
      ctx.drawImage(fox(pose), x, y, l, a);
    },
    mini: (x, y, passo) => Sprites.mini(ctx, x, y, passo, paleta, pose.roupa),
    briga: b => { briga = b; poeira = []; if (b) vistaX = 40; else brigaEm = Math.max(brigaEm, n + seg(600)); },
    estourar: (...p) => estourar(...p), demolir: (...p) => demolir(...p), tremer: () => { tremor = n + 4; },
    dia: () => Clima.dia(), minutos: () => Clima.minutos(),
    forcada: () => comDebug && /^[a-zà-ú]{5}$/i.test(qs.get('palavra') || '') ? qs.get('palavra') : '',   // teste: ?debug&jogo=palavra&palavra=banco
    tela: (l, a) => novaTela(l, a), carimbo: (img, x, y) => ctx.drawImage(img, Math.round(x), Math.round(y)),
    teste: nome => comDebug ? qs.get(nome) : null,   // ?debug&jogo=xadrez&nivel=esperto&tab=2&fen=...
    recordes: () => Clima.ler('jogos') || {},
    recorde: (nome, v) => { if (!comDebug) Clima.gravar('jogos', { ...(Clima.ler('jogos') || {}), [nome]: v }); },
  };
  function comecarJogo(id) {
    if (foco) { foco = null; gravarFoco(); vestidoEm = -1; }
    if (atividade) terminarAtividade(false);
    cancelarPasseio();
    glitch = null; fala.linhas = []; resumoAte = felizAte = acenoAte = sustoAte = coracoesAte = 0;
    jogo = Jogos.criar(id, kit); jogoAte = n + seg(300);
  }
  function sairDoJogo() {
    jogo.sair(); jogo = null;
    falar(sorteio(['Bom jogo! Quando quiser, tem mais.', 'Jogar com você é mais legal.', 'Foi bom! Estica os dedos.'])); falaEm = n + seg(45);
  }

  // ---------- Modo trabalho: no menu; segue a rotina de dias úteis de 2027 ----------
  // Liga e desliga no menu (a luz verde do console acende) e desliga sozinho às 15h30. No modo trabalho,
  // o topo mostra o bloco da agenda, cada bloco é anunciado ao começar, não há
  // plantão de notícia nem eventos raros, e o Fox fala e passeia menos.
  const FIM_TRABALHO = 930;
  const AGENDA = [
    { de: 400, nome: 'CHEGADA', texto: 'Bom dia de trabalho! O expediente começa às 6h50.' },
    { de: 410, nome: 'TRABALHO', texto: 'Revisar o Monitor USP.', tarefas: { 1: 'Segunda: agendar a newsletter do USP News.' } },
    { de: 450, nome: 'NEWSLETTER', texto: 'Newsletters e Disco da Semana.', passeio: 'fone' },
    { de: 540, nome: 'USP NEWS', texto: 'Revisar, diagramar e postar o texto.', tarefas: { 2: 'Terça: selecionar matérias para tradução.' } },
    { de: 580, nome: 'CIDADE', texto: 'Momento Cidade e Pautas em Áudio.' },
    { de: 650, nome: 'PAUSA', texto: '' },
    { de: 670, nome: 'ALMOÇO', texto: 'Almoço e séries. Bom apetite!', passeio: 'comida' },
    { de: 690, nome: 'LEITURA', texto: 'Leitura ao ar livre.', passeio: 'livro' },
    { de: 720, nome: 'PAUSA', texto: '' },
    { de: 730, nome: 'JORNAL', texto: 'Jornal e Jornal da USP.', passeio: 'jornal' },
    { de: 750, nome: 'REUNIÃO', texto: 'Reunião de trabalho.' },
    { de: 800, nome: 'PAUSA', texto: '' },
    { de: 810, nome: 'LEITURA', texto: 'Poesia e não-ficção.', passeio: 'livro' },
    { de: 830, nome: 'PAUSA', texto: '' },
    { de: 840, nome: 'LANCHE', texto: 'Banana e castanhas. Último café do dia!', passeio: 'lanche' },
    { de: 850, nome: 'BIBLIOTECA', texto: 'Especial Bibliotecas e pendências.' },
  ];
  let trabalhoDia = comDebug ? (qs.has('trabalho') ? Clima.dia() : '') : (Clima.ler('trabalho') || '');
  let anunciado = '';                              // bloco já anunciado: dia + minuto de início
  const emTrabalho = () => trabalhoDia === Clima.dia() && Clima.minutos() < FIM_TRABALHO;
  function blocoAtual() {
    if (!emTrabalho()) return null;
    const m = Clima.minutos();
    let b = null;
    for (const x of AGENDA) if (m >= x.de) b = x;
    return b;
  }
  const fimDoBloco = b => (AGENDA[AGENDA.indexOf(b) + 1] || { de: FIM_TRABALHO }).de;
  function textoDoBloco(b) {
    const dia = new Date(Clima.dia() + 'T12:00:00Z').getUTCDay();
    return [b.texto, (b.tarefas || {})[dia]].filter(Boolean).join(' ');
  }
  function gravarTrabalho() { if (!comDebug) Clima.gravar('trabalho', trabalhoDia); }
  function alternarTrabalho() {
    cancelarPasseio();
    if (emTrabalho()) { trabalhoDia = ''; falar('Modo trabalho desligado.'); }
    else if (Clima.minutos() >= FIM_TRABALHO) falar('O expediente já acabou. Descansa!');
    else { trabalhoDia = Clima.dia(); anunciado = ''; falar('Modo trabalho ligado. Bom trabalho!'); }
    falaEm = n + seg(20);
    gravarTrabalho();
  }
  // Anuncia o bloco que começou (ou o atual, logo depois de ligar) e encerra o expediente
  function avisoDoTrabalho() {
    if (trabalhoDia === Clima.dia() && Clima.minutos() >= FIM_TRABALHO) {
      trabalhoDia = ''; gravarTrabalho();
      iniciarAlerta('Fim do expediente! Bom descanso.', 'festa', ['FIM DO', 'EXPEDIENTE']);
      felizAte = alerta.ate;
      return true;
    }
    const b = blocoAtual();
    if (!b || anunciado === Clima.dia() + b.de) return false;
    const recente = anunciado === '' || Clima.minutos() - b.de < 10;
    anunciado = Clima.dia() + b.de;
    if (!b.texto || !recente) return false;
    iniciarAlerta(textoDoBloco(b), 'programa', ['AGORA', b.nome]);
    return true;
  }

  // ---------- Programação do dia: uma vez por dia, dentro da janela de horário ----------
  const NOMES = { sol: 'sol', nublado: 'nublado', garoa: 'garoa', chuva: 'chuva', tempestade: 'tempestade' };
  function resumoCurto() {
    const c = Clima.agora();
    if (!c.tipo) return '';
    return ` ${Math.round(c.temp)}° e ${c.noite && c.tipo === 'sol' ? 'céu limpo' : NOMES[c.tipo]}.`;
  }
  function textoFeriado(quando, dia) {
    const f = config.feriados && Noticias.feriado(dia);
    return f ? `${quando} no calendário: ${f}!` : '';
  }
  const PROGRAMAS = {
    abertura: { de: () => 420, dura: 180, acao: 'levantar', titulo: ['BOM DIA', 'FOX NO AR'], texto: () => 'Bom dia!' + resumoCurto() + ' Começa a programação!' },
    almoco: { de: () => 720, dura: 120, acao: 'programa', titulo: ['PLANTÃO', 'DO ALMOÇO'], texto: () => 'Hora do almoço!' + resumoCurto() },
    dormir: { de: () => config.dormirOn ? emMin(config.dormir) : -1, dura: 30, acao: 'dormir', titulo: ['HORA DE', 'DORMIR'], texto: () => 'Hora de sair das telas! Prepare-se para dormir.' },
    feriadoHoje: { de: () => 480, dura: 240, acao: 'levantar', titulo: ['CALENDÁRIO', 'HOJE'], texto: () => textoFeriado('Hoje', Clima.dia()) },
    feriadoAmanha: { de: () => 1080, dura: 180, acao: 'programa', titulo: ['CALENDÁRIO', 'AMANHÃ'], texto: () => textoFeriado('Amanhã', Noticias.amanha(Clima.dia())) },
    aniversario: { de: () => 600, dura: 600, acao: 'festa', titulo: ['PARABÉNS', 'PARA NÓS'], texto: () => [7, 30, 100, 200, 365, 730].includes(diasJuntos()) ? `Estamos juntos há ${diasJuntos()} dias!` : '' },
    encerra: { de: () => 1320, dura: 90, acao: 'dormir', titulo: ['BOA NOITE', 'FOX'], texto: () => 'Fim da programação. Boa noite! Até amanhã.' },
  };
  const exibidos = Clima.ler('programas') || {};
  function proximoPrograma() {
    const m = Clima.minutos(), hoje = Clima.dia();
    for (const [id, p] of Object.entries(PROGRAMAS)) {
      const de = p.de();
      if (de < 0 || exibidos[id] === hoje || m < de || m >= de + p.dura || !p.texto()) continue;
      exibidos[id] = hoje;
      Clima.gravar('programas', exibidos);
      return p;
    }
    return null;
  }

  // ---------- Lembretes de mesa ----------
  const LEMBRETES = {
    levantar: [50, 'Hora de levantar! Estique as pernas.'],
    agua: [90, 'Hora da água! Beba um copo.'],
    olhos: [20, 'Descanse os olhos! Olhe para longe.'],
  };
  // Tocar durante o lembrete quer dizer "feito": o Fox comemora e conta quantos foram no dia.
  const FEITO = {
    agua: q => q === 1 ? 'Primeiro copo do dia. Saúde!' : `${q} copos de água hoje. Saúde!`,
    olhos: () => 'Olhos descansados. Valeu!',
    levantar: q => q === 1 ? 'Boa! Pernas esticadas.' : `Já levantou ${q} vezes hoje. Boa!`,
  };
  function pausaFeita(id) {
    const hoje = Clima.dia();
    if (lembra.pausas.dia !== hoje) lembra.pausas = { dia: hoje };
    const q = lembra.pausas[id] = (lembra.pausas[id] || 0) + 1;
    guardarMemoria();
    alerta = null; cancelarPasseio();
    felizAte = n + seg(2.5);
    falar(FEITO[id](q)); falaEm = n + seg(45);
  }
  const ultimos = Clima.ler('lembretes') || {};
  let folgaAte = 0;                                // dois lembretes nunca vêm grudados
  function proximoLembrete() {
    const t = Date.now(), quieto = silencio();
    let mudou = false, vez = null;
    for (const [id, [min]] of Object.entries(LEMBRETES)) {
      const passou = t - ultimos[id];
      // No silêncio, desligado, ou depois de muito tempo parado: recomeça a contagem.
      if (quieto || !config[id] || !(passou >= 0) || passou > (min + 30) * 60000) {
        if (!(passou >= 0 && passou < 60000)) { ultimos[id] = t; mudou = true; }
      } else if (!vez && passou >= min * 60000 && t >= folgaAte) vez = id;
    }
    if (vez) { ultimos[vez] = t; folgaAte = t + 2 * 60000; mudou = true; }
    if (mudou) Clima.gravar('lembretes', ultimos);
    return vez;
  }

  let testeFeito = false;
  function cuidarDosAlertas() {
    if (alerta) {
      if (n < alerta.ate) return;
      alerta = null; falaEm = n + seg(3);
    }
    if (n % seg(60) === 0) anotarChuva(Clima.agora());
    if (n % QPS || n < seg(2)) return;             // uma vez por segundo
    if (foco && Date.now() >= foco.fim) return terminarFoco();
    if (atividade && Date.now() >= atividade.fim) return terminarAtividade();
    if (menu && n >= menu.ate) menu = null;
    const aviso = madrugada() || foco || jogo ? null : Clima.proximoAviso();
    if (aviso) return iniciarAlerta(aviso);
    const b = Bateria.verificar();
    if (b) {
      if (b.alerta) return iniciarAlerta(b.alerta);
      if (b.feliz) { felizAte = n + seg(5); cancelarPasseio(); }
      if (jogo) { if (b.fala) iniciarAlerta(b.fala, 'programa', null); return; }
      falar(b.fala || b.feliz); falaEm = n + seg(45);
      return;
    }
    if (foco || menu) return;                      // no foco, só a bateria fala
    // Ônibus chegando: só nas janelas que você escolheu; por isso vale até no silêncio e no trabalho
    const bus = Onibus.proximoAviso();
    if (bus) return iniciarAlerta(bus.texto, 'noticia', bus.titulo);
    if (jogo) { if (n >= jogoAte) sairDoJogo(); return; }
    if (avisoDoTrabalho()) return;
    if (comDebug) {                                // no modo de teste, só o que for pedido
      if (testeFeito) return;
      testeFeito = true;
      const p = PROGRAMAS[qs.get('programa')], l = LEMBRETES[qs.get('lembrete')];
      if (p) iniciarAlerta(p.texto(), p.acao, p.titulo);
      else if (l) { iniciarAlerta(l[1], qs.get('lembrete'), null); alerta.lembrete = qs.get('lembrete'); }
      else if (qs.has('metro')) { const m = Cidade.proximoAviso(true); iniciarAlerta(m.texto, 'noticia', m.titulo); }
      else if (qs.has('noticia')) {
        const m = Noticias.proximaManchete(true);
        if (m) iniciarAlerta(m.texto, 'noticia', ['NOTÍCIA', m.tema]); else testeFeito = false;
      }
      return;
    }
    const p = proximoPrograma();
    if (p) return iniciarAlerta(p.texto(), p.acao, p.titulo);
    const l = proximoLembrete();
    if (l) {
      iniciarAlerta(l === 'levantar' && emTrabalho() ? 'Hora de levantar! Água, banheiro ou escada.' : LEMBRETES[l][1], l, null);
      alerta.lembrete = l;
      return;
    }
    if (silencio() || madrugada() || emTrabalho() || quieta()) return;   // no trabalho e no descanso, sem plantão
    const metro = config.metro && Cidade.proximoAviso();   // linha de metrô ou trem que entrou em problema
    if (metro) return iniciarAlerta(metro.texto, 'noticia', metro.titulo);
    if (!config.noticias) return;
    const noticia = Noticias.proximaManchete();
    if (noticia) iniciarAlerta(noticia.texto, 'noticia', ['NOTÍCIA', noticia.tema]);
  }

  // ---------- Toque no Fox: resumo do momento ----------
  let resumoAte = 0;
  function mostrarResumo() {
    const c = Clima.agora(), b = Bateria.estado(), linhas = [];
    if (c.tipo) {
      linhas.push(resumoCurto().trim());
      linhas.push(c.velho ? `Clima das ${c.hora}.` : `Sensação ${Math.round(c.sens)}°.`);
      const metro = Onibus.resumo() || Cidade.resumo();
      if (metro) linhas.push(metro);
      else if (Number.isFinite(c.umid)) linhas.push(`Umidade ${Math.round(c.umid)}%.`);
    } else linhas.push('Ainda sem clima.');
    if (b) linhas.push(`Bateria ${b.nivel}%.`);
    fala = { linhas, ini: n, total: linhas.join('').length };
    falaEm = n + seg(45); resumoAte = n + seg(6);
    cancelarPasseio();
  }

  let marcaLetreiro = '';
  const emHoras = m => m >= 60 ? Math.floor(m / 60) + 'H' + String(m % 60).padStart(2, '0') : m + ' MIN';
  function desenharLetreiro(c) {
    if (!alerta) {
      // Espera a ação acabar para falar: a caixa cobre o que ele tem nas mãos
      if (n >= falaEm && !objeto && !dormindo() && !foco && !jogo) { falar(escolherFala(c)); falaEm = n + seg(c.tipo ? (emTrabalho() || atividade ? 90 : 45) : 12); }
      if (n - fala.ini > seg(12)) fala.linhas = [];   // a caixa some e o Fox aparece inteiro
    }
    const visiveis = Math.min(fala.total, Math.floor((n - fala.ini) * 1.5));
    const pagina = alerta ? (n - alerta.ini < alerta.vinheta ? -1 : Math.floor((n - alerta.ini - alerta.vinheta) / PAGINA) % alerta.paginas.length) : 0;
    const marca = [alerta ? 'A' + alerta.ini + '/' + pagina : '', fala.ini, fala.linhas.length, visiveis].join('|');
    if (marca === marcaLetreiro) return;
    marcaLetreiro = marca;
    lc.clearRect(0, 0, LET.l, LET.a);
    if (alerta) {
      if (pagina >= 0) alerta.paginas[pagina].forEach((l, i) =>
        Sprites.texto(lc, l, (LET.l - l.length * 12) >> 1, i * 20, '#f0b040', 2));
      return;
    }
    const altura = fala.linhas.length > 3 ? 10 : 12;
    let resta = visiveis;
    fala.linhas.forEach((l, i) => {
      if (resta <= 0) return;
      Sprites.texto(lc, l.slice(0, resta), 2, 1 + i * altura, COR_FALA, 1);
      resta -= l.length;
    });
  }
  function mostrarFala() {
    if (menu || jogo && !alerta || !(alerta ? n - alerta.ini >= alerta.vinheta : fala.linhas.length)) return;
    // No alerta, a borda troca de cor devagar
    const borda = acao() === 'susto' && Math.floor(n / 6) % 2 ? '#a8641a' : '#8f1c6b';
    const d = comLofi() ? 14 - 262 : 0;              // na cena lofi, a fala fica no teto do quarto
    caixa(ctx, 6, 262 + d, 168, 49, '#0b0912', borda);
    ctx.fillStyle = borda; ctx.fillRect(12, 254 + d, 28, 11);
    Sprites.texto(ctx, 'FOX', 17, 254 + d, '#ffd6f2', 1);
    ctx.drawImage(letreiro, LET.x, LET.y + d);
  }

  // ---------- Topo (nome, humor, o que ele está fazendo) e console ----------
  const FAZENDO = { jornal: 'LENDO', livro: 'LENDO', celular: 'NO CELULAR', cafe: 'CAFEZINHO', comida: 'COMENDO', lanche: 'LANCHE', chiclete: 'CHICLETE',
    fone: 'NO FONE', videogame: 'JOGANDO', pipoca: 'PIPOCA', guarda: 'NA CHUVA', flutuar: 'FLUTUANDO', aviao: 'BRINCANDO', parafuso: 'CONSERTO',
    conserto: 'CONSERTO', planta: 'NA PLANTA', guitarra: 'GUITARRA', visitante: 'COM VISITA', fantasma: 'FANTASMA', alongar: 'ALONGANDO', fora: 'PASSEANDO', comercial: 'INTERVALO' };
  const minutosDoFoco = () => Math.max(1, Math.ceil((foco.fim - Date.now()) / 60000));
  function situacao() {                            // [placa, cor do ponto, segunda linha]
    const b = blocoAtual();
    if (alerta) return ['AVISO', '#f0b040', ''];
    if (foco) return ['FOCO', '#6fd08a', 'FALTAM ' + minutosDoFoco() + ' MIN'];
    if (jogo) return [jogo.placa, '#ff7fca', jogo.linha()];
    if (atividade) return [ATIVIDADES[atividade.id].placa, '#ff7fca', 'FALTAM ' + emHoras(Math.max(1, Math.ceil((atividade.fim - Date.now()) / 60000)))];
    if (dormindo()) return ['DORMINDO', '#7c84a8', ''];
    if (b) return [b.nome, '#f0b040', 'FALTAM ' + emHoras(Math.max(1, fimDoBloco(b) - Clima.minutos()))];
    return [passeio && FAZENDO[ultimoPasseio] || 'DE BOA', '#3fb6c8', ''];
  }
  const NOMES_HUMOR = { animado: 'ANIMADO', entediado: 'ENTEDIADO', carente: 'CARENTE' };
  function textoComSombra(t, x, y, cor, e = 1) {
    for (const [i, j] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) Sprites.texto(ctx, t, x + i, y + j, '#05040a', e);
    Sprites.texto(ctx, t, x, y, cor, e);
  }
  function desenharTopo(c) {
    const [placa, ponto, tempo] = situacao();
    textoComSombra('FOX', 10, 17, '#e8e4c8', 2);
    ctx.fillStyle = '#4fae6a'; ctx.fillRect(46, 31, 3, 3);
    const linha = n < cascoNomeAte ? 'CONSOLE: ' + CASCOS[cascoAtual][4] : n < nomeAte ? 'ROUPA: ' + CANAIS[visual.canal].nome : tempo || 'HUMOR: ' + (Bateria.fome() ? 'FAMINTO' : dormindo() ? 'COM SONO' : NOMES_HUMOR[humor()] || 'TRANQUILO');
    textoComSombra(linha, 10, 37, n < Math.max(nomeAte, cascoNomeAte) ? '#6fd08a' : '#8a93b8');
    const l = placa.length * 6 + 17;
    caixa(ctx, 171 - l, 19, l, 15, '#0b0912', '#3a3450');
    ctx.fillStyle = ponto; ctx.fillRect(176 - l, 25, 4, 4);
    Sprites.texto(ctx, placa, 183 - l, 20, '#b9c0cc', 1);
    const temp = c.tipo ? Math.round(c.temp) + '°' : '--°';
    textoComSombra(temp, 171 - temp.length * 6, 37, COR_TEMP);
  }
  function disco(cx, cy, r, cor) {
    ctx.fillStyle = cor;
    for (let y = -r; y <= r; y++) { const l = Math.floor(Math.sqrt(r * r + r * 0.8 - y * y)); ctx.fillRect(cx - l, cy + y, l * 2 + 1, 1); }
  }
  let apertadoAte = 0;                             // o botão principal afunda quando é tocado
  function mostrarConsole() {
    const R = (x, y, l, a, cor) => { ctx.fillStyle = cor; ctx.fillRect(x, y, l, a); };
    const T = (t, x, y, cor) => textoComSombra(t, x, y, cor);
    cuidarDoCasco();
    ctx.drawImage(cenario, -4, CONS.y);
    desenharRelogio();
    const b = Bateria.estado();
    if (b) {
      const cor = b.nivel <= 20 ? '#c03a3a' : b.nivel <= 50 ? '#b98a2a' : '#3f8f5a';
      caixa(ctx, 12, 353, 12, 9, '#0b0912', '#56606e'); R(24, 356, 1, 3, '#56606e');
      R(14, 355, Math.max(1, Math.round(b.nivel / 100 * 8)), 5, cor);
      if (b.carregando) for (const [i, j, l] of [[6, 1, 2], [5, 2, 2], [4, 3, 2], [4, 4, 4], [6, 5, 2], [5, 6, 2], [4, 7, 2]]) R(12 + i, 353 + j, l, 1, '#e8e4c8');
      T(b.nivel + '%', 29, 351, b.nivel > 50 ? '#8af0b0' : b.nivel > 20 ? '#f0c060' : '#ff7a7a');
    }
    // Botão principal: abre as reações (fica fundo enquanto estão abertas); no foco, para o foco
    const { x, y } = CONS.botao, f = n < apertadoAte || barra ? 3 : 0;
    const bt = jogo && jogo.botao();
    const [base, meio, topo, luz] = bt && bt.apagado ? ['#1c1828', '#2f2945', '#3a3450', '#5a5474'] : bt && bt.aceso ? ['#5a2a08', '#b8601c', '#e0801c', '#ffd08a'] : foco ? ['#143a2a', '#256a48', '#2f7a50', '#6fd08a'] : ['#45102f', '#8a2468', '#a52e7c', '#e07ab8'];
    disco(x, y, 18, '#0b0912'); disco(x, y + 1, 15, base); disco(x, y - 2 + f, 15, meio); disco(x, y - 3 + f, 13, topo);
    R(x - 7, y - 14 + f, 11, 1, luz); R(x - 9, y - 13 + f, 3, 1, luz);
    const I = (i, j, l, a) => R(x + i, y - 3 + f + j, l, a, bt.apagado ? '#6a6484' : '#ffe6f6');
    if (bt && bt.desenho === 'bandeira') { I(-4, -6, 1, 12); I(-3, -6, 7, 2); I(-3, -4, 6, 2); I(-3, -2, 3, 1); I(-6, 6, 6, 1); }
    else if (bt && bt.desenho === 'pa') { I(-3, -7, 7, 1); I(0, -6, 1, 6); I(-3, 0, 7, 4); I(-2, 4, 5, 2); I(-1, 6, 3, 1); }
    else if (bt && bt.desenho === 'ok') for (let d = 0; d < 12; d++) I(-6 + d, d < 4 ? d : 6 - d, 1, 3);
    else if (bt && bt.desenho === 'raio') { I(0, -7, 5, 3); I(-2, -4, 5, 3); I(-5, -1, 10, 3); I(-1, 2, 4, 3); I(-3, 5, 4, 2); }
    else if (foco) R(x - 4, y - 7 + f, 9, 9, '#e8f4e4');
    else [[-5, 4], [1, 4]].forEach(([i, l]) => R(x + i, y - 8 + f, l, 1, '#ffe6f6')), [6, 6, 5, 4, 3, 2, 1, 0].forEach((m, j) => R(x - m, y - 7 + f + j, m * 2 + 1, 1, '#ffe6f6'));   // coração
    const nome = bt ? bt.nome : foco ? minutosDoFoco() + ' MIN' : '';   // o coração já diz tudo
    T(nome, x - nome.length * 3, 359, foco ? '#8af0b0' : '#f0e6ff');
    // Menu (afunda quando está aberto) e a luz do modo trabalho
    const m = CONS.menu, g = menu ? 2 : 0;
    caixa(ctx, m.x, m.y + 3, m.l, m.a, '#05040a', '#05040a'); caixa(ctx, m.x, m.y + g, m.l, m.a, '#2f2945', menu || atividade ? '#b8801c' : '#4a4060');
    T(jogo ? 'SAIR' : 'MENU', m.x + 10, m.y + 1 + g, '#e8e4c8');
    R(130, 356, 6, 6, '#0b0912'); R(131, 357, 4, 4, emTrabalho() ? LED : LED_APAGADO);
  }

  // ---------- Passeios: cada um é uma sequência, um passo por quadro ----------
  const vista = { x: 0, y: 0, zoom: 1, larg: 1 };
  let anuncio = null, visita = null, pretoBranco = false, fantasma = false;
  let objeto = null, mini = null, passeio = null, passeioEm = seg(comDebug ? 5 : 20), ultimoPasseio = '';
  function* espera(s) { for (let i = seg(s); i > 0; i--) yield; }
  function* ir(x, y, v = 3) {
    while (vista.x !== x || vista.y !== y) {
      vista.x += Math.max(-v, Math.min(v, x - vista.x));
      vista.y += Math.max(-v, Math.min(v, y - vista.y));
      yield;
    }
  }
  function* virar(deCostas) {
    vista.larg = 0.6; yield; vista.larg = 0.25; yield;
    pose.costas = deCostas; yield;
    vista.larg = 0.6; yield; vista.larg = 1;
  }
  const RAROS = ['fantasma', 'pretobranco', 'comercial', 'visitante'];
  const ANUNCIOS = [
    { nome: 'GEL RÍGIDO', linhas: ['Moicano em pé', 'até em furacão!'] },
    { nome: 'ANTENA TURBO', linhas: ['Pega até os canais', 'de outra galáxia!'] },
    { nome: 'ALFINETÃO', linhas: ['Fura tudo,', 'menos o seu estilo!'] },
  ];
  // Capa do jornal: manchete de verdade (das que o Reader publica) ou uma inventada
  const MANCHETES_FOX = ['Fox é eleito o mais punk do console', 'Moicano bate recorde de altura', 'Antena do Fox pega 900 rádios', 'Alienígena adota planta e ela cresce'];
  function dobrar(texto, col, max) {
    const linhas = [];
    for (const p of texto.toUpperCase().split(' ')) {
      const u = linhas.length - 1;
      if (u >= 0 && linhas[u].length + 1 + p.length <= col) linhas[u] += ' ' + p; else linhas.push(p.slice(0, col));
    }
    if (linhas.length > max) { linhas.length = max; linhas[max - 1] = linhas[max - 1].slice(0, col - 3) + '...'; }
    return linhas;
  }
  function capaDoJornal() {
    const real = Noticias.umaManchete();
    return dobrar(real && Math.random() < 0.75 ? real : MANCHETES_FOX[Math.random() * MANCHETES_FOX.length | 0], 10, 3);
  }
  // Café só de manhã e comida só no almoço; no seu horário, aparecem com o dobro da chance
  // Quatro mordidas, com migalhas e boca mastigando (almoço ou lanche)
  const COMENTARIO = { coxinha: 'Coxinha de bar. Patrimônio de SP!', pastel: 'Pastel de feira. Melhor almoço!', banana: 'Banana e castanhas. Energia!' };
  function* comer(qual) {
    objeto = { tipo: 'comida', qual, resto: 1, leva: 0, mastiga: 0, migalhas: [] };
    for (let k = 0; k < 4; k++) {
      yield* espera(entre(1.5, 2.5));
      while (objeto.leva < 1) { objeto.leva = Math.min(1, objeto.leva + 0.2); yield; }
      objeto.resto -= 0.25; objeto.mastiga = n + seg(1.6);
      for (let i = 0; i < 4; i++) objeto.migalhas.push({ x: 46 + Math.random() * 8, y: 90, v: 1 + Math.random() });
      yield* espera(0.4);
      while (objeto.leva > 0) { objeto.leva = Math.max(0, objeto.leva - 0.2); yield; }
    }
    falar(COMENTARIO[qual]); falaEm = n + seg(45);
    yield* espera(2);
    objeto = null;
  }
  // Guarda-chuva só com chuva lá fora; flutuar e parafuso só com a roupa certa;
  // a pipoca nunca é sorteada: começa sozinha quando os monstros aparecem.
  const QUANDO = {
    cafe: () => periodo() === 'manha', comida: () => periodo() === 'almoco',
    guarda: () => ['garoa', 'chuva', 'tempestade'].includes(Clima.agora().tipo),
    flutuar: () => pose.roupa.includes('a'), aviao: () => !/[ak]/.test(pose.roupa), parafuso: () => pose.roupa.includes('k'),
    pipoca: () => false, lanche: () => false,       // o lanche só vem pela agenda do trabalho
  };
  const PASSEIOS = {
    *fone() {
      objeto = { tipo: 'fone', ini: n };
      for (let i = seg(entre(8, 12)); i > 0; i--) { vista.y = Math.floor(n / 4) % 2 * 2; yield; }   // cabeça no ritmo
      vista.y = 0;
      objeto = null;
    },
    *videogame() {
      objeto = { tipo: 'videogame', aperta: 0 };
      for (let i = seg(entre(7, 10)); i > 0; i--) { if (Math.random() < 0.25) objeto.aperta = Math.random() * 4 | 0; yield; }
      if (Math.random() < 0.5) { felizAte = n + seg(2); falar('Zerei! Recorde do Fox!'); } else falar('Game over. Mais uma?');
      falaEm = n + seg(45);
      yield* espera(2);
      objeto = null;
    },
    *pipoca() {
      objeto = { tipo: 'pipoca', mao: 0, mastiga: 0 };
      while (briga) {
        yield* espera(entre(1.5, 3));
        for (let i = 0; i <= 5; i++) { objeto.mao = i / 5; yield; }
        objeto.mastiga = n + seg(1.2);
        for (let i = 5; i >= 0; i--) { objeto.mao = i / 5; yield; }
      }
      objeto = null;
    },
    *guarda() {
      objeto = { tipo: 'guarda', abre: 0 };
      while (objeto.abre < 1) { objeto.abre = Math.min(1, objeto.abre + 0.1); yield; }
      falar('Chove lá fora. Aqui dentro, por garantia.'); falaEm = n + seg(45);
      yield* espera(entre(7, 10));
      while (objeto.abre > 0) { objeto.abre = Math.max(0, objeto.abre - 0.1); yield; }
      objeto = null;
    },
    *flutuar() {
      falar('Gravidade zero! Uhuu!'); falaEm = n + seg(45);
      for (let i = 0; i < seg(9); i++) { vista.y = Math.round(Math.sin(i / 10) * 10) - 6; vista.x = Math.round(Math.sin(i / 23) * 8); yield; }
      yield* ir(0, 0, 2);
    },
    *aviao() {
      objeto = { tipo: 'aviao', voo: -1 };          // -1: ainda na mão
      yield* espera(1.5);
      objeto.voo = 0;
      while (objeto.voo < 1) { objeto.voo += 0.012; yield; }
      objeto = null;
    },
    *parafuso() {
      objeto = { tipo: 'parafuso', gira: 0, brilho: 0 };
      yield* ir(-26, 0, 2);
      for (let i = seg(4); i > 0; i--) { objeto.gira++; yield; }
      objeto.brilho = n + seg(1);
      yield* espera(1.5);
      falar('Parafuso apertado. Console novo!'); falaEm = n + seg(45);
      objeto = null;
      yield* ir(0, 0, 2);
    },
    *jornal() {
      objeto = { tipo: 'jornal', linhas: capaDoJornal(), vira: -1 };
      for (let k = 2 + (Math.random() * 2 | 0); k > 0; k--) {
        yield* espera(entre(3, 5));
        for (let i = 0; i < 8; i++) { objeto.vira = i; yield; }               // vira a página
        objeto.vira = -1; objeto.linhas = capaDoJornal();
      }
      yield* espera(2);
      objeto = null;
    },
    *celular() {
      objeto = { tipo: 'celular', riso: 0, selfie: false, flash: 0 };
      for (let i = seg(entre(6, 10)); i > 0; i--) {
        if (Math.random() < 0.012 && n > objeto.riso + seg(3)) objeto.riso = n + seg(1.5);   // achou graça
        yield;
      }
      if (Math.random() < 0.4 || (comDebug && qs.has('selfie'))) {
        objeto.selfie = true; yield* espera(1.5);
        objeto.flash = n + 3; yield* espera(1.5);
        objeto.selfie = false;
      }
      yield* espera(1);
      objeto = null;
    },
    *cafe() {
      objeto = { tipo: 'cafe', gole: 0 };
      for (let k = 0; k < 3; k++) {
        yield* espera(entre(2, 3.5));
        while (objeto.gole < 1) { objeto.gole = Math.min(1, objeto.gole + 0.15); yield; }
        yield* espera(1.2);
        while (objeto.gole > 0) { objeto.gole = Math.max(0, objeto.gole - 0.15); yield; }
      }
      falar('Ahh, um cafezinho!'); falaEm = n + seg(45);
      yield* espera(1.5);
      objeto = null;
    },
    *comida() { yield* comer(Math.random() < 0.5 ? 'coxinha' : 'pastel'); },
    *lanche() { yield* comer('banana'); },
    *livro() {
      objeto = { tipo: 'livro', vira: -1, capa: ['#2a5a8a', '#8a2a3a', '#2a6a4a'][Math.random() * 3 | 0] };
      for (let k = 2 + (Math.random() * 2 | 0); k > 0; k--) {
        yield* espera(entre(4, 6));
        for (let i = 0; i < 6; i++) { objeto.vira = i; yield; }
        objeto.vira = -1;
      }
      yield* espera(1.5);
      objeto = null;
    },
    *chiclete() {
      objeto = { tipo: 'chiclete', r: 0, mancha: 0, susto: 0 };
      for (let v = Math.random() < 0.5 ? 1 : 2; v > 0; v--) {
        yield* espera(1);
        while (objeto.r < 14) { objeto.r += 0.25; yield; }
        yield* espera(0.4);
        objeto.r = 0; objeto.mancha = n + seg(2.5); objeto.susto = n + seg(1);   // ploft
        yield* espera(3);
      }
      objeto = null;
    },
    *alongar() {
      objeto = { tipo: 'alongar', bocejo: false };
      for (let i = 0; i < seg(4); i++) { vista.x = Math.round(Math.sin(i / 7) * 8); yield; }
      vista.x = 0; objeto.bocejo = true; yield* espera(1.8);
      objeto.bocejo = false; yield* espera(0.6);
      objeto = null;
    },
    *fantasma() {
      fantasma = true;
      for (let i = 0; i < seg(9); i++) { vista.x = Math.round(Math.sin(i / 16) * 14); vista.y = Math.round(Math.sin(i / 9) * 8) - 6; yield; }
      fantasma = false;
      yield* ir(0, 0, 3);
    },
    *pretobranco() {
      pretoBranco = true;
      glitch = { tipo: 'corte', ini: n, ate: n + 8 };
      yield* espera(14);
      glitch = { tipo: 'corte', ini: n, ate: n + 6 };
    },
    *comercial() {
      chiadoAte = n + 5; yield* espera(0.5);
      anuncio = { ...ANUNCIOS[Math.random() * ANUNCIOS.length | 0], ini: n };
      yield* espera(10);
      anuncio = null; chiadoAte = n + 5;
    },
    *visitante() {
      if (!voador && !dormindo()) voador = { nome: 'disco', dir: 1, l: 17, x: -30, y: 18, ini: n, pausa: 0 };
      yield* espera(10);
      yield* ir(-32, 0, 2);
      visita = { feixe: 0, corpo: 0 };
      while (visita.feixe < 20) { visita.feixe++; yield; }
      while (visita.corpo < 1) { visita.corpo = Math.min(1, visita.corpo + 0.06); yield; }
      while (visita.feixe > 0) { visita.feixe--; yield; }
      falar('Visita no estúdio! Esta figura é Zuzu.'); falaEm = n + seg(45);
      for (let i = 0; i < seg(14); i++) { visita.fala = Math.floor(i / 20) % 2; visita.aceno = i < 40; yield; }
      visita.aceno = true; yield* espera(2);
      while (visita.feixe < 20) { visita.feixe++; yield; }
      while (visita.corpo > 0) { visita.corpo = Math.max(0, visita.corpo - 0.06); yield; }
      while (visita.feixe > 0) { visita.feixe--; yield; }
      visita = null;
      yield* ir(0, 0, 2);
    },
    *planta() {
      objeto = { tipo: 'planta', cresce: 0, rega: false };
      yield* ir(-20, 0, 2); yield* espera(1);
      objeto.rega = true;
      while (objeto.cresce < 60) { objeto.cresce++; yield; }
      objeto.rega = false;
      yield* espera(4);
      objeto = null;
      yield* ir(0, 0, 2);
    },
    *guitarra() {
      objeto = { tipo: 'guitarra', ini: n };
      for (let i = seg(entre(8, 13)); i > 0; i--) { vista.y = Math.floor(n / 3) % 2 * 2; yield; }
      vista.y = 0; objeto = null;
    },
    *conserto() {
      glitch = { tipo: 'corte', ini: n, ate: n + seg(1) }; yield* espera(1.5);
      objeto = { tipo: 'chave' };
      yield* ir(6, 0, 2);
      for (let k = 0; k < 4; k++) {
        yield* espera(entre(0.8, 1.6));
        objeto.bate = n + 4;
        glitch = { tipo: k % 2 ? 'cor' : 'corte', ini: n, ate: n + 5 };
        yield* espera(0.6);
      }
      yield* espera(1);
      objeto = null;
      if (!dormindo()) { falar('Consertei o console. Ou quase.'); falaEm = n + seg(45); }
      yield* ir(0, 0, 2);
    },
    *lados() {
      const lado = Math.random() < 0.5 ? -1 : 1;
      yield* ir(lado * 14, 0, 1); yield* espera(entre(1, 3));
      yield* ir(-lado * 14, 0, 1); yield* espera(entre(1, 3));
      yield* ir(0, 0, 2);
    },
    *costas() {
      yield* virar(1); yield* espera(entre(3, 6));
      if (Math.random() < 0.5) { yield* ir(Math.random() < 0.5 ? -14 : 14, 0, 1); yield* espera(1.5); yield* ir(0, 0, 2); }
      yield* virar(0);
    },
    *espiar() {
      yield* ir(0, 130, 6); yield* espera(1.5);
      yield* ir(0, 66, 3); yield* espera(entre(2, 4));
      yield* ir(0, 0, 8);
    },
    *perto() {
      vista.zoom = 2; yield* espera(entre(3, 5)); vista.zoom = 1;
    },
    *fora() {
      const lado = Math.random() < 0.5 ? -1 : 1;
      yield* ir(lado * 130, 0, 4); yield* espera(1);
      const de = lado > 0 ? 148 : 16, ate = 164 - de;
      mini = { x: de, y: 132, anda: false };
      while (mini.y > 110) { mini.y -= 2; yield; }   // sobe por trás do console
      const meio = 40 + Math.random() * 80 | 0;
      for (const alvo of [meio, ate]) {
        mini.anda = true;
        while (mini.x !== alvo) { mini.x += Math.sign(alvo - mini.x); yield; }
        mini.anda = false; yield* espera(entre(1, 2.5));
      }
      while (mini.y < 132) { mini.y += 2; yield; }
      mini = null;
      vista.x = -lado * 130;                         // volta pelo outro lado
      yield* ir(0, 0, 4);
    },
  };
  function cancelarPasseio() {
    passeio = null; mini = null; objeto = null; anuncio = null; visita = null; pretoBranco = false; fantasma = false; pose.costas = 0;
    Object.assign(vista, { x: 0, y: 0, zoom: 1, larg: 1 });
    passeioEm = n + seg((humor() === 'animado' ? entre(10, 20) : entre(20, 45)) * (emTrabalho() ? 1.5 : 1));
  }
  function passear() {
    if (dormindo() && passeio) cancelarPasseio();
    if (passeio) { if (passeio.next().done) { cancelarPasseio(); if (comDebug) passeioEm = n + seg(3); } return; }
    if (alerta || fala.linhas.length || n < felizAte || n < passeioEm || dormindo() || foco || jogo || menu || barra || gesto) return;
    const teste = comDebug && qs.get('passeio');
    const raro = !emTrabalho() && !atividade && Math.random() < 0.03;   // no trabalho e nas atividades, nada de eventos raros
    const nomes = Object.keys(PASSEIOS).filter(k => k !== ultimoPasseio && RAROS.includes(k) === raro && (!QUANDO[k] || QUANDO[k]()) && !(comLofi() && FORA_DO_LOFI.includes(k)));
    nomes.push(...nomes.filter(k => QUANDO[k]));
    // A ação da atividade (ou, no trabalho, a do bloco da agenda) vem mais vezes
    const at = atividade && ATIVIDADES[atividade.id];
    const doBloco = at ? (typeof at.passeio === 'function' ? at.passeio() : at.passeio) : (blocoAtual() || {}).passeio;
    ultimoPasseio = PASSEIOS[teste] ? teste : doBloco && Math.random() < (at ? at.chance : 0.5) ? doBloco : nomes[Math.random() * nomes.length | 0];
    passeio = PASSEIOS[ultimoPasseio]();
  }

  // ---------- Reações: cinco ícones que aparecem ao tocar no Fox e somem sozinhos ----------
  // O afago também é um gesto: esfregar o dedo no Fox, indo e voltando.
  const ICONES = {                                 // y mão, b punho, r vermelho, l luz, k traço, w branco, p moicano
    joinha: ['....yy.....', '....yy.....', '...yyy.....', '..yyyyyyy..', 'bbyyyyyyy..', 'bbyyyyyyy..', 'bbyyyyyyy..', 'bbyyyyyy...', 'bb.yyyyy...'],
    coracao: ['.rr...rr.', 'rllr.rrrr', 'rlrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'],
    risada: ['...yyyyy...', '.yyyyyyyyy.', '.yykyyykyy.', 'yykykykykyy', 'yyyyyyyyyyy', 'yykkkkkkkyy', 'yykwwwwwkyy', '.yykrrrkyy.', '.yyykkkyyy.', '...yyyyy...'],
    afago: ['..yyyyyyybb', '.yyyyyyyybb', 'yyyyyyyyybb', 'y.y.y.y....', '...........', '.p..p..p..p', '.pp.pp.pp.p', '.pppppppppp', '..pppppppp.'],
    tchau: ['...y.y.....', '.y.y.y.y...', '.y.y.y.y...', '.y.y.y.y.y.', '.yyyyyyyyy.', '.yyyyyyyy..', '.yyyyyyy...', '..yyyyy....', '..bbbbb....'],
  };
  const COR_ICONE = { y: '#f6d06a', b: '#5ad0ff', r: '#ff4f7a', l: '#ffc0d4', k: '#3a1c14', w: '#ffffff', p: '#ff4fae' };
  const REACOES = Object.keys(ICONES), BARRA = { x: 12, y: 223, l: 28, a: 27, passo: 32 };
  const MAO = ['................bbbbb...', '...............bbbbbbb..', '..............bbbbbbbb..', '............yywwbbbbb...', '.........yyyyyyywwb.....', '......yyyyyyyyyyyy......', '...yyyyyyyyyyyyyyy......', '.yyyyyyyyyyyyyyyyy......', 'yyyyyyyyyyyyyyyyy.......', 'yysyyyysyyyysyyyy.......', 'yy.syyy.syyy.syyy.......', '.y..yyy..yyy..yyy.......', '.....y....y....y........'];
  // O que ele responde. chuva e transito: quando a última fala era sobre isso. estilo: só naquele visual.
  const RESPOSTAS = {
    joinha: {
      geral: ['Joinha para você também!', 'Aprovado? Vou pôr no currículo.', 'Tamo junto, terráqueo.', 'Isso! Dupla boa é assim.'],
      chuva: ['Joinha para a chuva? Você é do contra. Gostei.', 'Combinado: guarda-chuva na mão.'], transito: ['Informação boa é informação útil.', 'De nada! Boa viagem.'],
      estilo: { aventura: ['Juntos, ninguém vence a gente!'], detetive: ['Caso encerrado, parceiro.'], armadura: ['Confirmação recebida.'] },
    },
    coracao: {
      geral: ['Ai, assim eu fico sem jeito.', 'Meu coração tem três câmaras. Todas suas.', 'Guardei esse no bolso da jaqueta.', 'Também gosto de você, viu?'],
      chuva: ['Com você, até dia de chuva é bom.'], transito: ['Vai com calma. Eu espero aqui.'],
      estilo: { anime: ['Meu coração fez doki-doki!'], deco: ['Que gesto elegante. Corei em linha reta.'], detetive: ['Eu não choro. É fumaça no olho.'], armadura: ['Alerta: temperatura do peito subindo.'] },
    },
    risada: {
      geral: ['Hahaha! Eu sabia que essa era boa!', 'Kkkk! Para, que eu solto o moicano!', 'Sua risada é melhor que a minha.', 'Rir junto é bem melhor.'],
      chuva: ['Está rindo de quê? Vai molhar!', 'Ri agora, quero ver sem guarda-chuva.'], transito: ['Rindo do transporte? Então é nervoso!', 'Melhor rir mesmo. Respira!'],
      estilo: { anime: ['Kyahaha! Minha barriga!'], aventura: ['Hahaha! Até o vilão achou graça.'], armadura: ['Ha. Ha. Módulo de riso ativado.'] },
    },
    afago: {
      geral: ['Hmmm... mais para a esquerda.', 'Cuidado com os alfinetes! Mas continua.', 'Assim eu durmo em pé.', 'O moicano agradece o carinho.'],
      estilo: { deco: ['Cuidado, levei horas para alinhar.'], detetive: ['Por cima do chapéu também vale.'], armadura: ['Sensores de carinho: no máximo.'], aventura: ['Todo herói precisa de um descanso.'] },
    },
    tchau: {
      manha: ['Tchau! Um bom dia por aí!', 'Vai lá! Eu cuido da mesa.'], almoco: ['Bom almoço! Traz sobremesa?', 'Tchau! Come direitinho.'], tarde: ['Até já! Fico de olho na cidade.', 'Tchau! Boa tarde por aí.'],
      noite: ['Boa noite! Até amanhã.', 'Tchau! Descansa bem.'], geral: ['Tchau! Volta logo.', 'Até mais, terráqueo!'],
      estilo: { aventura: ['Até o próximo episódio!'], detetive: ['Até mais. A cidade nunca dorme.'] },
    },
  };
  let barra = null, gesto = null;                  // barra: { ini, ate, antes }; gesto: { tipo, ini, ate, dedo }
  function alternarReacoes() {                     // botão redondo do console
    if (barra) { barra = null; return; }
    const antes = n - fala.ini < seg(40) && n >= resumoAte ? ultimaFala : '';   // a que ele estava reagindo, para a resposta fazer sentido
    barra = { ini: n, ate: n + seg(6), antes };
  }
  const reacaoEm = (x, y) => {
    const i = Math.floor((x - BARRA.x + 3) / BARRA.passo);
    return barra && y >= BARRA.y - 4 && y < BARRA.y + BARRA.a + 3 && i >= 0 && i < REACOES.length ? REACOES[i] : '';
  };
  function resposta(tipo, antes) {
    const r = RESPOSTAS[tipo], assunto = /chuv|garoa|tempestade|molha/i.test(antes) ? 'chuva' : /linha \d|metr[ôo]|trem|trens|[ôo]nibus/i.test(antes) ? 'transito' : '';
    if (r[assunto]) return sorteio(r[assunto]);
    const doEstilo = r.estilo[pose.estilo];
    if (doEstilo && Math.random() < 0.4) return sorteio(doEstilo);
    return sorteio(r[tipo !== 'tchau' ? 'geral' : madrugada() ? 'noite' : periodo()] || r.geral);
  }
  function reagir(tipo, dedo) {                    // dedo: afago feito com o próprio dedo na tela
    const antes = barra ? barra.antes : '', hoje = Clima.dia();
    barra = null; cancelarPasseio(); glitch = null; resumoAte = felizAte = acenoAte = 0;
    gesto = { tipo, ini: n, ate: n + seg(tipo === 'afago' ? 3.5 : 4), dedo };
    if (tipo === 'coracao') coracoesAte = gesto.ate;
    if (tipo === 'tchau') acenoAte = n + seg(3);
    falar(resposta(tipo, antes)); falaEm = n + seg(tipo === 'tchau' ? 90 : 45);
    lembra.reacoes = { dia: hoje, q: (lembra.reacoes && lembra.reacoes.dia === hoje ? lembra.reacoes.q : 0) + 1 };   // só melhora o humor do dia
    guardarMemoria();
  }
  function cuidarDasReacoes() {
    if (barra && (n >= barra.ate || alerta || foco || jogo || menu)) barra = null;
    if (gesto && (n >= gesto.ate || alerta || foco || jogo || menu)) gesto = null;
    pose.rindo = 0;
    if (!gesto) return;
    const g = n - gesto.ini, fala = falando();
    pose.susto = 0;
    if (gesto.tipo === 'risada') { pose.rindo = 1; pose.abertura = g % 30 < 24 ? 0 : 1; pose.boca = [1, 2, 3, 2][Math.floor(n / 2) % 4]; pose.dx = pose.dy = 0; }
    else if (gesto.tipo === 'afago') { pose.rindo = 1; pose.abertura = 0; pose.antena = [0, 1, 0, -1][n % 4]; if (!fala) pose.boca = 0; }
    else if (gesto.tipo === 'coracao') { pose.dx = -2; pose.dy = 3; if (g % 24 < 10) pose.abertura = 0.5; }
    else if (gesto.tipo === 'joinha') { pose.dx = pose.dy = 0; }
  }
  const saltinho = () => gesto && gesto.tipo === 'risada' ? -(Math.floor((n - gesto.ini) / 2) % 2) * 2 : 0;
  const amasso = () => gesto && gesto.tipo === 'afago' ? Math.round(3 + 3 * Math.sin((n - gesto.ini) / 2.2)) : 0;   // quanto o moicano abaixa
  function desenharGesto() {                       // na cena, junto do Fox
    if (!gesto) return;
    const x0 = FOX.x + vista.x, y0 = FOX.y + vista.y, g = n - gesto.ini, N = '#07040c', P = (x, y, l, a, cor) => { tc.fillStyle = cor; tc.fillRect(Math.round(x), Math.round(y), l, a); };
    if (gesto.tipo === 'joinha') {
      const x = x0 + 64, y = y0 + 82 + Math.max(0, 5 - g) * 8 - (g > 8 && g < 12 ? 2 : 0), mao = paleta.pele, s = paleta.peleSombra;
      P(x + 1, y + 20, 15, 30, N); P(x + 2, y + 21, 13, 29, paleta.jaquetaLuz); P(x + 2, y + 21, 13, 2, paleta.jaquetaSombra);   // manga
      P(x - 1, y + 7, 19, 14, N); P(x + 3, y - 2, 8, 11, N);
      P(x, y + 8, 17, 12, mao); P(x + 4, y - 1, 6, 10, mao); P(x + 8, y, 2, 8, s); P(x + 4, y - 1, 2, 2, paleta.peleLuz);          // punho e polegar
      for (let k = 0; k < 3; k++) P(x + 8, y + 11 + k * 3, 9, 1, s);
      if (g > 8 && g < 30) for (const [i, j] of [[-5, -3], [17, -4], [20, 4]]) { P(x + i - 1, y + j, 3, 1, '#ffe98a'); P(x + i, y + j - 1, 1, 3, '#ffe98a'); }
    }
    if (gesto.tipo === 'coracao' && pose.estilo !== 'anime') for (const x of [27, 62]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) P(x0 + x + i * 3 - (j >> 1), y0 + 75 + j, 1, 1, '#ff7f9c');   // sem jeito
    if (gesto.tipo === 'afago' && !gesto.dedo) {   // a mão de quem está do outro lado da tela
      const x = x0 + 32 + Math.sin(g / 4) * 13, y = y0 + 5 + amasso() - Math.max(0, 4 - g) * 6, cores = { y: '#f6d06a', s: '#c8963a', b: '#5ad0ff', w: '#ffffff' };
      for (const contorno of [1, 0]) MAO.forEach((l, j) => [...l].forEach((c, i) => { if (c !== '.') { if (contorno) P(x + i - 1, y + j - 1, 3, 3, N); else P(x + i, y + j, 1, 1, cores[c]); } }));
    }
    if (gesto.tipo === 'risada' && g % 10 < 6) for (const [x, y] of [[8, 60], [86, 58], [4, 74], [90, 72]]) P(x0 + x, y0 + y, 3, 1, '#ffe98a');   // tracinhos de riso
  }
  function mostrarReacoes() {                      // a fileira, por cima de tudo, acima da caixa de fala
    if (!barra) return;
    const E = 2, sobe = Math.max(0, 3 - (n - barra.ini)) * 4, some = barra.ate - n < 6;
    if (some) ctx.globalAlpha = (barra.ate - n) / 6;
    REACOES.forEach((id, i) => {
      const x = BARRA.x + i * BARRA.passo, y = BARRA.y + sobe, ls = ICONES[id], l = ls[0].length;
      caixa(ctx, x, y, BARRA.l, BARRA.a, '#0b0912', '#8f1c6b');
      ls.forEach((linha, j) => [...linha].forEach((c, k) => { if (c !== '.') { ctx.fillStyle = COR_ICONE[c]; ctx.fillRect(x + ((BARRA.l - l * E) >> 1) + k * E, y + ((BARRA.a - ls.length * E) >> 1) + j * E, E, E); } }));
    });
    ctx.globalAlpha = 1;
  }

  // ---------- Moicano conforme o clima: chuva, calor, noite, normal ----------
  const MOICANOS = {
    rosa: ['#e0369a', '#8f1c6b', '#ff7fca'], azul: ['#2f7de0', '#1a3f8f', '#7fc0ff'],
    laranja: ['#f0801c', '#9a4410', '#ffc060'], roxo: ['#8a3fe0', '#4f1c8f', '#c08fff'],
  };
  const paleta = { ...Sprites.PALETA };
  let corMoicano = 'rosa', estiloMoicano = '';
  function pintarMoicano(c) {
    let cor = ['garoa', 'chuva', 'tempestade'].includes(c.tipo) ? 'azul' : c.sens >= 32 ? 'laranja' : c.noite ? 'roxo' : 'rosa';
    if (acao() === 'susto' && Math.floor(n / 6) % 2) cor = cor === 'laranja' ? 'rosa' : 'laranja';   // pisca devagar
    if (n < felizAte) cor = Object.keys(MOICANOS)[Math.floor(n / 5) % 4];
    if (cor === corMoicano && pose.estilo === estiloMoicano) return;
    corMoicano = cor; estiloMoicano = pose.estilo;
    [paleta.moicano, paleta.moicanoSombra, paleta.moicanoLuz] = (Estilos[pose.estilo] || { moicanos: MOICANOS }).moicanos[cor];
  }

  // ---------- Visuais: deslizar o dedo troca de canal ----------
  // O canal escolhido vale até o fim do dia; depois volta ao automático.
  const CANAIS = [
    { nome: 'AUTOMÁTICO' },
    { nome: 'COURO', roupa: '' },
    { nome: 'ASTRONAUTA', roupa: 'a', cores: Sprites.TRAJES.astronauta },
    { nome: 'MECÂNICO', roupa: 'k', cores: Sprites.TRAJES.mecanico },
    { nome: 'ESCAFANDRO', roupa: 'e', cores: Sprites.TRAJES.escafandro },
    { nome: 'BOTÂNICO', roupa: 'b', cores: Sprites.TRAJES.botanico },
    // Estilos: o Fox por outro artista (estilos.js)
    { nome: 'ANIME', roupa: '', estilo: 'anime' },
    { nome: 'AVENTURA 80', roupa: '', estilo: 'aventura' },
    { nome: 'ART DÉCO', roupa: '', estilo: 'deco' },
    { nome: 'DETETIVE', roupa: '', estilo: 'detetive' },
    { nome: 'ARMADURA', roupa: '', estilo: 'armadura' },
  ];
  // No automático, cada dia tem o seu visual, sorteado pela data e nunca igual ao de ontem.
  // Dezembro põe o pisca-pisca e o frio, o cachecol.
  const DO_DIA = CANAIS.map((_, i) => i).slice(1);
  const sorteioDoDia = d => (Math.imul(d, 2654435761) >>> 8) % DO_DIA.length;
  function canalDoDia(hoje) {
    if (comDebug && CANAIS[qs.get('roupa')]) return +qs.get('roupa');
    const d = emDias(hoje), k = sorteioDoDia(d);
    return DO_DIA[k === sorteioDoDia(d - 1) ? (k + 1) % DO_DIA.length : k];
  }
  const CHAVES = ['jaqueta', 'jaquetaLuz', 'jaquetaSombra', 'camiseta'];
  let visual = Clima.ler('visual'), chiadoAte = 0, nomeAte = 0;
  if (!visual || !CANAIS[visual.canal]) visual = { canal: 0, dia: '' };
  if (comDebug && CANAIS[qs.get('canal')]) visual = { canal: +qs.get('canal'), dia: Clima.dia() };
  let vestidoEm = -1, roupaBase = '';
  function vestir(c) {
    if (vestidoEm < 0 || n - vestidoEm >= QPS) {         // confere uma vez por segundo
      vestidoEm = n;
      const hoje = Clima.dia();
      if (visual.canal && visual.dia !== hoje) visual = { canal: 0, dia: hoje };
      let canal = CANAIS[visual.canal];
      if (!visual.canal) {
        canal = CANAIS[canalDoDia(hoje)];
        const quente = /[ae]/.test(canal.roupa);         // os trajes fechados dispensam cachecol
        roupaBase = canal.roupa + (hoje.slice(5, 7) === '12' ? 'n' : '') + (c.tipo && c.temp <= 15 && !quente ? 'c' : '');
      } else roupaBase = canal.roupa;
      if (foco) roupaBase += 'o';
      corRoupa = canal.cores ? canal.nome : '';
      roupaDaFala = canal.nome.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');   // MECÂNICO → mecanico
      pose.estilo = canal.estilo || '';
      const tons = { ...Sprites.PALETA, ...(Estilos[pose.estilo] || {}).paleta };
      for (const k of ['pele', 'peleSombra', 'peleLuz']) paleta[k] = tons[k];
      CHAVES.forEach((k, i) => { paleta[k] = canal.cores ? canal.cores[i] : tons[k]; });
    }
    let r = roupaBase;
    if (Math.floor(n / QPS) % 2) r = r.replace('n', 'N');       // as luzes alternam a cada segundo
    pose.roupa = r;
  }
  // O casco do console também muda: um por dia, sorteado pela data e nunca igual ao de
  // ontem. Deslizar o dedo no console escolhe outro, que vale até o fim do dia.
  const NOMES_CASCO = Object.keys(CASCOS);
  let casco = Clima.ler('casco'), cascoAtual = '', cascoNomeAte = 0;
  if (!casco || !CASCOS[casco.nome]) casco = { nome: '', dia: '' };
  function cascoDaVez() {
    if (casco.nome && casco.dia === Clima.dia()) return casco.nome;
    if (comDebug && CASCOS[qs.get('casco')]) return qs.get('casco');
    return semRepetir(NOMES_CASCO, [], emDias(Clima.dia()));
  }
  function cuidarDoCasco() {
    if (cascoAtual && n % QPS) return;             // confere uma vez por segundo
    const nome = cascoDaVez();
    if (nome !== cascoAtual) desenharConsole(cascoAtual = nome);
  }
  function trocarCasco(passo) {
    const i = NOMES_CASCO.indexOf(cascoDaVez());
    casco = { nome: NOMES_CASCO[(i + passo + NOMES_CASCO.length) % NOMES_CASCO.length], dia: Clima.dia() };
    if (!comDebug) Clima.gravar('casco', casco);
    desenharConsole(cascoAtual = casco.nome);
    acordadoAte = n + seg(30); cascoNomeAte = n + seg(3); nomeAte = 0;
  }
  function trocarCanal(passo) {
    if (alerta) return;
    visual = { canal: (visual.canal + passo + CANAIS.length) % CANAIS.length, dia: Clima.dia() };
    if (!comDebug) Clima.gravar('visual', visual);
    cancelarPasseio();
    vestidoEm = -1;
    acordadoAte = n + seg(30);
    chiadoAte = n + 7; nomeAte = n + seg(3); cascoNomeAte = 0;
    glitch = { tipo: 'corte', ini: n, ate: n + 12 };
  }

  // ---------- Glitch ----------
  let glitch = null, glitchEm = seg(comDebug ? 3 : 10);
  function sortearGlitch() {
    if (glitch && n >= glitch.ate) { glitch = null; glitchEm = n + seg(comDebug ? 3 : entre(60, 180)); }
    if (!glitch && n >= glitchEm && !dormindo() && !foco && !menu && !jogo)
      glitch = { tipo: ['corte', 'cor', 'trava'][Math.random() * 3 | 0], ate: n + seg(entre(0.2, 0.6)) + 1, ini: n };
  }

  // ---------- Cena: o Fox e o que ele tem nas mãos, com fundo transparente ----------
  const [tv, cena] = novaTela(TV.l, TV.a);
  const [pop, pc] = novaTela(TV.l, 180);           // janelinha (o menu de jogos é mais alto que a cena)
  const [silhueta, sc] = novaTela(TV.l, TV.a);     // contorno escuro que separa o Fox da cidade
  let tc = cena, popA = 0;                         // tc: onde se desenha agora; popA: altura da janelinha (0 = fechada)
  tc.imageSmoothingEnabled = false;
  function pintarFox(img, x, y, respiro) {
    if (comLofi()) { pintarLofi(img, x, y, respiro); return; }
    const z = vista.zoom, W = Sprites.W, H = Sprites.H;
    if (z > 1) { tc.drawImage(img, TV.l / 2 - W * z / 2 + x - FOX.x, -54 + respiro, W * z, H * z); return; }
    const l = Math.round(W * vista.larg), pulo = n < felizAte ? -Math.abs(6 - n % 12) : 0;
    const X = x + vista.x + ((W - l) >> 1), Y = y + vista.y + pulo + saltinho(), am = amasso();
    tc.drawImage(img, 0, CORTE, W, H - CORTE, X, Y + CORTE, l, H - CORTE);
    if (am) { tc.drawImage(img, 0, 0, W, 44, X, Y + respiro + am, l, 44 - am); tc.drawImage(img, 0, 44, W, CORTE - 44, X, Y + respiro + 44, l, CORTE - 44); }
    else tc.drawImage(img, 0, 0, W, CORTE, X, Y + respiro, l, CORTE);
  }
  // Cena lofi: o corpo de lado é desenhado direto na tela (mostrarMesa); aqui fica só onde ele
  // está e, virado para você, a cabeça de frente (img) e os braços para cima, os de sempre.
  let lofiPos = [0, 0, 0];
  function pintarLofi(img, x, y, respiro) {
    const W = Sprites.W, dx = x - FOX.x + vista.x, dy = y - FOX.y + vista.y + saltinho() + (n < felizAte ? -Math.abs(6 - n % 12) : 0);
    lofiPos = [dx, dy, respiro];
    if (lofiOlhar !== 'virado') return;
    const X = FOX.x + dx + Lofi.CABECA_DE_FRENTE.x - Lofi.FOX.x, Y = FOX.y + dy + Lofi.CABECA_DE_FRENTE.y - Lofi.FOX.y, am = amasso();
    if (pose.bracos) for (const [sx, l] of [[0, 23], [73, 23]]) tc.drawImage(img, sx, 76, l, 54, X + sx, Y + 76, l, 54);
    if (am) { tc.drawImage(img, 0, 0, W, 44, X, Y + respiro + am, W, 44 - am); tc.drawImage(img, 0, 44, W, CORTE - 44, X, Y + respiro + 44, W, CORTE - 44); }
    else tc.drawImage(img, 0, 0, W, CORTE, X, Y + respiro, W, CORTE);
  }
  function desenharObjeto() {
    const P = (x, y, l, a, cor) => { tc.fillStyle = cor; tc.fillRect(Math.round(x), Math.round(y), l, a); };
    const x0 = FOX.x + vista.x, y0 = FOX.y + vista.y;
    if (objeto.tipo === 'planta') {
      const px = 108, h = 8 + Math.round(objeto.cresce / 60 * 34);
      P(px - 9, 128, 20, 4, '#a8643c'); P(px - 7, 132, 16, 16, '#8a4c2c');
      P(px, 128 - h, 2, h, '#2f8f4a');
      for (let k = 8; k < h - 4; k += 9) { P(px - 7, 128 - k, 7, 2, '#4fae6a'); P(px - 5, 126 - k, 4, 2, '#4fae6a'); P(px + 2, 124 - k, 7, 2, '#4fae6a'); P(px + 3, 122 - k, 4, 2, '#4fae6a'); }
      if (objeto.cresce >= 50) { const fy = 126 - h; P(px - 3, fy - 4, 8, 8, '#ff7fca'); P(px - 5, fy - 2, 12, 4, '#ff7fca'); P(px - 1, fy - 2, 4, 4, '#f0d040'); }
      if (objeto.rega) {                             // regador e gotas
        P(80, 72, 16, 13, '#6f7684'); P(82, 68, 10, 3, '#56606e'); P(96, 75, 6, 3, '#6f7684'); P(101, 72, 4, 5, '#b9c0cc');
        P(75, 74, 7, 9, paleta.pele);
        for (let k = 0; k < 5; k++) P(102 + k * 3, 79 + (n * 3 + k * 11) % 50, 1, 3, '#5aa8e0');
      }
    } else if (objeto.tipo === 'guitarra') {
      for (let i = 0; i < 46; i++) P(x0 + 50 + i, y0 + 112 - i * 0.6, 3, 4, i % 6 ? '#7a5230' : '#b9c0cc');   // braço
      P(x0 + 94, y0 + 80, 9, 7, '#d8d4c8');
      for (const [x, y, l, a] of [[26, 108, 30, 18], [22, 112, 38, 10], [28, 104, 10, 4], [44, 103, 9, 5]]) P(x0 + x, y0 + y, l, a, '#c0283a');
      P(x0 + 34, y0 + 112, 16, 9, '#e8e4c8'); P(x0 + 36, y0 + 114, 3, 5, '#23212e'); P(x0 + 44, y0 + 114, 3, 5, '#23212e');
      P(x0 + 38, y0 + 108 + n % 4 * 3, 9, 8, paleta.pele); P(x0 + 74 + Math.floor(n / 5) % 3 * 4, y0 + 92 - Math.floor(n / 5) % 3 * 2, 8, 9, paleta.pele);
      for (let k = 0; k < 3; k++) {                  // notas no ar: o som é só desenho
        const f = ((n - objeto.ini) / 30 + k / 3) % 1, nx = 36 + k * 5 + Math.sin(f * 9) * 3, ny = 90 - f * 80, cor = ['#ff7fca', '#f0d040', '#5ad0ff'][k];
        P(nx, ny, 4, 3, cor); P(nx + 3, ny - 7, 1, 8, cor); P(nx + 3, ny - 7, 4, 2, cor);
      }
    } else if (objeto.tipo === 'chave') {
      const bate = n < (objeto.bate || 0) ? -7 : 0;
      const x = x0 + 78 + bate * -1, y = y0 + 84;
      P(x, y, 4, 24, '#6f7684'); P(x - 3, y - 6, 4, 8, '#b9c0cc'); P(x + 3, y - 6, 4, 8, '#b9c0cc'); P(x - 2, y, 8, 3, '#b9c0cc');
      P(x - 4, y + 16, 11, 9, paleta.pele);
      if (bate) for (const [i, j] of [[8, -8], [11, -2], [7, 4], [13, -11]]) P(x + i, y + j, 2, 2, '#f0d040');
    } else desenharDiaADia(objeto, P, x0, y0);
  }
  function desenharDiaADia(o, P, x0, y0) {
    const mao = paleta.pele, sombra = paleta.peleSombra;
    if (o.tipo === 'jornal') {
      const jx = x0 + 14, jy = y0 + 76, jl = 68, ja = 56, meio = jx + jl / 2;
      P(jx, jy, jl, ja, '#cfcabb'); P(meio, jy, 1, ja, '#a8a294');
      Sprites.texto(tc, 'GAZETA FOX', jx + 4, jy + 1, '#23212e', 1);
      P(jx + 2, jy + 12, jl - 4, 1, '#23212e');
      o.linhas.forEach((l, i) => Sprites.texto(tc, l, jx + 4, jy + 13 + i * 10, '#8a1c2a', 1));
      for (let y = jy + 46; y < jy + ja - 2; y += 3) { P(jx + 4, y, 26, 1, '#9a9488'); P(jx + 38, y, 26, 1, '#9a9488'); }
      if (o.vira >= 0) {                              // folha virando da direita para a esquerda
        const f = o.vira < 4 ? 1 - o.vira / 4 : (o.vira - 4) / 4, l = Math.round(jl / 2 * f);
        P(o.vira < 4 ? meio : meio - l, jy - 2, l, ja + 2, '#bdb8a8');
      }
      P(jx - 4, jy + 18, 6, 10, mao); P(jx + jl - 2, jy + 18, 6, 10, mao);
    } else if (o.tipo === 'celular') {
      const [px, py] = o.selfie ? [x0 + 78, y0 + 50] : [x0 + 42, y0 + 104];
      if (o.selfie) {                                                           // braço erguido, do ombro até o celular
        for (let j = 0; j < 48; j++) P(x0 + 70 + j * 0.25, y0 + 116 - j, 7, 1, j % 12 === 0 ? paleta.jaquetaSombra : paleta.jaquetaLuz);
        P(px + 1, py + 13, 10, 7, mao);
      }
      else { tc.globalAlpha = 0.12; P(x0 + 28, y0 + 60, 40, 36, '#5ad0ff'); tc.globalAlpha = 1; }   // luz da tela no rosto
      P(px - 1, py - 1, 14, 19, '#07040c'); P(px, py, 12, 17, '#2a2438');
      if (o.selfie) {
        P(px + 2, py + 2, 3, 3, '#56606e');                                       // câmera de trás
        if (n < o.flash) { P(px + 1, py - 3, 5, 11, '#f4f0e0'); P(px - 2, py + 1, 11, 5, '#f4f0e0'); tc.globalAlpha = 0.12; P(0, 0, TV.l, TV.a, '#ffffff'); tc.globalAlpha = 1; }
      } else {
        P(px + 1, py + 2, 10, 12, '#2a6a8a');
        for (let k = 0; k < 4; k++) { const yy = py + 3 + (k * 4 + Math.floor(n / 3)) % 12; if (yy < py + 13) P(px + 2, yy, 8 - (k % 3) * 2, 2, '#8fd0dc'); }
        P(px + 3 + (n % 8 < 4 ? 0 : 4), py + 12, 3, 4, mao);                      // polegar digitando
      }
      P(px - 4, py + 6, 5, 10, mao); P(px + 11, py + 6, 5, 10, mao);
    } else if (o.tipo === 'cafe') {
      const t = o.gole, mx = Math.round(x0 + 62 - 12 * t), my = Math.round(y0 + 108 - 24 * t);
      if (t < 0.1) for (let k = 0; k < 3; k++) for (let s = 0; s < 6; s++) {       // fumaça
        tc.globalAlpha = 0.7 - s * 0.1;
        P(mx + 2 + k * 4 + Math.sin(s / 2 + n / 4 + k) * 1.5, my - 3 - s * 2, 1, 2, '#9aa2ae');
      }
      tc.globalAlpha = 1;
      P(mx, my, 12, 12, '#c0283a'); P(mx, my, 12, 2, '#e05060'); P(mx + 1, my + 1, 10, 1, '#3a1a10');
      P(mx + 12, my + 3, 3, 1, '#c0283a'); P(mx + 14, my + 3, 1, 6, '#c0283a'); P(mx + 12, my + 8, 3, 1, '#c0283a');   // asa
      P(mx - 3, my + 4, 6, 8, mao);
    } else if (o.tipo === 'comida') {
      const t = o.leva, cx = Math.round(x0 + 60 - 14 * t), cy = Math.round(y0 + 104 - 18 * t);
      if (o.qual === 'banana') {                                                  // banana curva que encurta a cada mordida
        const l = Math.round(16 * o.resto);
        for (let s = 0; s < l; s++) { const yy = cy + Math.round(((s - 8) / 8) ** 2 * 5); P(cx - 8 + s, yy, 1, 4, s === 0 ? '#6a4a1a' : s % 5 ? '#f0d040' : '#d8b830'); P(cx - 8 + s, yy + 3, 1, 1, '#b8901c'); }
        if (o.resto < 1) P(cx - 9 + l, cy + Math.round(((l - 9) / 8) ** 2 * 5), 1, 3, '#f4ecd0');
      } else if (o.qual === 'coxinha') {
        const linhas = [2, 4, 6, 8, 10, 10, 10, 8], come = Math.round((1 - o.resto) * linhas.length);
        linhas.forEach((l, j) => { if (j >= come) P(cx - l / 2, cy + j * 2, l, 2, j === come && o.resto < 1 ? '#f0d090' : j < 3 ? '#e0a040' : '#c8862a'); });
      } else {
        const l = Math.round(20 * o.resto);                                       // meia-lua que encurta a cada mordida
        for (let j = 0; j < 9; j++) { const w = Math.max(1, Math.round(Math.sqrt(1 - ((j - 9) / 9.5) ** 2) * l)); P(cx - (w >> 1), cy + j, w, 1, j < 3 ? '#e8c070' : '#d8a850'); }
        for (let i = 0; i < l - 1; i += 3) P(cx - (l >> 1) + i, cy + 8, 2, 1, '#b88a3a');              // borda apertada
      }
      P(cx - 6, cy + 10, 7, 7, mao);
      o.migalhas = o.migalhas.filter(m => { m.y += m.v; m.v += 0.3; P(x0 + m.x, y0 + m.y, 2, 2, '#d8a850'); return m.y < 132; });
    } else if (o.tipo === 'chiclete') {
      const cx = x0 + 48, cy = y0 + 86;
      if (o.r > 0) {
        const r = Math.round(o.r + Math.sin(n / 3) * 0.6);
        bola(cx, cy + Math.round(r / 3), r + 1, r + 1, '#c04a8a'); bola(cx, cy + Math.round(r / 3), r, r, '#ff7fca');
        P(cx - Math.round(r / 2), cy - Math.round(r / 3), 2, 2, '#ffd0ec');
      }
      if (n < o.mancha) for (const [i, j, l, a] of [[-14, -6, 6, 3], [-8, -2, 4, 4], [4, -4, 8, 3], [10, 2, 5, 4], [-4, 4, 10, 3], [-18, 2, 4, 3], [16, -2, 4, 3], [0, 8, 5, 2]])
        P(cx + i, cy + j, l, a, '#ff7fca');
    } else if (o.tipo === 'livro') {
      const bx = x0 + 26, by = y0 + 98;
      P(bx - 2, by - 1, 48, 26, o.capa);
      P(bx, by, 21, 23, '#e8e4d4'); P(bx + 23, by, 21, 23, '#e8e4d4'); P(bx + 21, by, 2, 23, '#bdb8a8');
      for (let y = by + 3; y < by + 21; y += 3) { P(bx + 3, y, 15, 1, '#9a9488'); P(bx + 26, y, 15, 1, '#9a9488'); }
      if (o.vira >= 0) {                                                       // página virando
        const f = o.vira < 3 ? 1 - o.vira / 3 : (o.vira - 3) / 3, l = Math.round(21 * f);
        P(o.vira < 3 ? bx + 23 : bx + 21 - l, by - 1, l, 24, '#d8d4c4');
      }
      P(bx - 5, by + 8, 6, 9, mao); P(bx + 43, by + 8, 6, 9, mao);
    } else if (o.tipo === 'fone') {
      for (let j = 0; j < 16; j++) { P(x0 + 13 + j, y0 + 57 - j, 3, 2, '#23212e'); P(x0 + 80 - j, y0 + 57 - j, 3, 2, '#23212e'); }   // arco, some atrás do moicano
      for (const cx of [x0 + 14, x0 + 82]) { P(cx - 5, y0 + 57, 10, 15, '#23212e'); P(cx - 3, y0 + 59, 6, 11, '#c0283a'); P(cx - 2, y0 + 60, 2, 3, '#e05060'); }
      for (let k = 0; k < 3; k++) {                  // notas no ar, sem som
        const f = ((n - o.ini) / 30 + k / 3) % 1, nx = (k % 2 ? 114 : 37) + Math.sin(f * 9) * 3, ny = 90 - f * 70, cor = ['#ff7fca', '#f0d040', '#5ad0ff'][k];
        P(nx, ny, 4, 3, cor); P(nx + 3, ny - 7, 1, 8, cor); P(nx + 3, ny - 7, 4, 2, cor);
      }
    } else if (o.tipo === 'videogame') {
      tc.globalAlpha = 0.1; P(x0 + 26, y0 + 50, 44, 46, ['#5ad0ff', '#ff7fca', '#f0d040'][Math.floor(n / 3) % 3]); tc.globalAlpha = 1;
      const gx = x0 + 30, gy = y0 + 104;
      P(gx - 1, gy - 1, 38, 12, '#07040c'); P(gx, gy, 36, 10, '#4a4858'); P(gx - 2, gy + 6, 10, 9, '#4a4858'); P(gx + 28, gy + 6, 10, 9, '#4a4858');
      P(gx + 4, gy + 4, 7, 2, '#14121c'); P(gx + 6, gy + 2, 3, 6, '#14121c');                    // direcional
      [['#c03a3a', 26, 4], ['#f0d040', 30, 2], ['#5ad0ff', 30, 6], ['#4fae6a', 34, 4]].forEach(([cor, i, j], k) =>
        P(gx + i - 1, gy + j - 1, 3, 3, k === o.aperta && n % 4 < 2 ? '#f4f0e0' : cor));
      P(gx - 4, gy + 8, 8, 8, mao); P(gx + 32, gy + 8, 8, 8, mao);
    } else if (o.tipo === 'pipoca') {
      const bx = x0 + 60, by = y0 + 106;
      for (let j = 0; j < 20; j++) { const r = Math.round(j / 5); for (let i = r; i < 16 - r; i++) P(bx + i, by + j, 1, 1, Math.floor((i - r) / 3) % 2 ? '#e8e4dc' : '#c0283a'); }
      for (const [i, j] of [[1, -2], [4, -4], [7, -3], [10, -4], [13, -2], [3, -1], [9, -1], [6, -6]]) { P(bx + i, by + j, 3, 3, '#f4ecd0'); P(bx + i + 1, by + j + 1, 1, 1, '#e0c070'); }
      const t = o.mao, hx = Math.round(bx + 4 - 16 * t), hy = Math.round(by - 2 - 18 * t);
      P(hx, hy, 6, 6, mao); if (t > 0 && t < 1) P(hx + 1, hy - 2, 3, 3, '#f4ecd0');
      P(bx - 3, by + 8, 5, 8, mao);
    } else if (o.tipo === 'guarda') {
      const cx = x0 + 74, cy = y0 + 8, r = Math.round(40 * o.abre), H = Math.max(2, Math.round(20 * o.abre));
      for (let j = 0; j <= H; j++) {
        const w = Math.round(r * Math.sqrt(1 - ((H - j) / H) ** 2));
        for (let i = -w; i < w; i += 2) P(cx + i, cy + j, 2, 1, j < 3 ? '#14121c' : Math.floor((i + 64) / 10) % 2 ? '#23212e' : '#c0283a');
      }
      for (let i = -r; i < r; i += 8) P(cx + i + 2, cy + H + 1, 4, 1, '#14121c');                 // pontas das varetas
      P(cx, cy - 4, 1, 4, '#6f7684');
      P(cx, cy + H, 1, 96 - H, '#6f7684'); P(cx - 3, cy + 96, 4, 1, '#6f7684'); P(cx - 3, cy + 94, 1, 2, '#6f7684');
      P(cx - 3, cy + 82, 7, 8, mao);
      if (o.abre === 1) for (let k = 0; k < 5; k++) {                                         // pingos batendo
        const x = cx - 30 + k * 14, y = cy - 14 + (n * 3 + k * 7) % 14;
        P(x, y, 1, 3, '#7fa9cc');
        if ((n * 3 + k * 7) % 14 > 11) { P(x - 2, cy - 1, 1, 1, '#7fa9cc'); P(x + 2, cy - 1, 1, 1, '#7fa9cc'); }
      }
    } else if (o.tipo === 'aviao') {
      const [ax, ay] = o.voo < 0 ? [x0 + 72, y0 + 86] : rotaDoAviao(o.voo);
      ['......W', '....WWW', '..WWWWW', 'WWWWWWW', '...GGW.', '.....G.'].forEach((l, j) => {
        for (let i = 0; i < l.length; i++) if (l[i] !== '.') P(ax + i, ay + j, 1, 1, l[i] === 'W' ? '#e8e4c8' : '#9a9488');
      });
      if (o.voo < 0) P(x0 + 74, y0 + 92, 7, 7, mao);
    } else if (o.tipo === 'parafuso') {
      const sx = 114, sy = 112, k = Math.floor(o.gira / 3) % 4;
      bola(sx, sy, 3, 3, '#56606e'); bola(sx, sy, 2, 2, '#9aa2ae');
      const [[a, b], [c2, d]] = [[[-2, 0], [2, 0]], [[-1, -1], [1, 1]], [[0, -2], [0, 2]], [[-1, 1], [1, -1]]][k];
      for (let s = 0; s <= 4; s++) P(sx + a + (c2 - a) * s / 4, sy + b + (d - b) * s / 4, 1, 1, '#23212e');   // fenda girando
      if (!o.brilho) { P(sx - 16, sy - 1, 13, 2, '#b9c0cc'); P(sx - 28, sy - 3, 12, 6, '#e0b020'); P(sx - 32, sy - 4, 6, 8, mao); }
      if (n < o.brilho) for (const [i, j] of [[0, -6], [0, 5], [-6, 0], [5, 0], [4, -4]]) P(sx + i, sy + j, 2, 2, '#f0d040');
    }
  }
  function bola(cx, cy, rx, ry, cor) {
    tc.fillStyle = cor;
    for (let y = -ry; y <= ry; y++) { const l = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); tc.fillRect(cx - l, cy + y, l * 2 + 1, 1); }
  }
  function desenharAnuncio() {
    const P = (x, y, l, a, cor) => { tc.fillStyle = cor; tc.fillRect(x, y, l, a); };
    const t = n - anuncio.ini, meio = (s, y, cor, e) => Sprites.texto(tc, s, Math.round((TV.l - s.length * 6 * e) / 2), y, cor, e);
    P(0, 0, TV.l, TV.a, '#14081e');
    for (let k = 0; k < 8; k++) P(0, 96 + k * k * 1.2 | 0, TV.l, 1, '#5a1a6a');            // chão em perspectiva
    for (let k = -6; k <= 6; k++) for (let j = 0; j < 52; j += 2) P(Math.round(78 + k * (6 + j * 0.5)), 96 + j, 1, 2, '#5a1a6a');
    bola(78, 62, 34, 32, '#8a3a1c'); bola(78, 62, 28, 26, '#b8641c');
    meio('INTERVALO', 0, '#5ad0ff', 1);
    const y = 48 + Math.round(Math.sin(t / 8) * 3);
    if (anuncio.nome === 'GEL RÍGIDO') { P(64, y, 28, 32, '#2f7de0'); P(66, y - 6, 24, 6, '#d8d4c8'); P(68, y + 8, 20, 14, '#e8e4c8'); for (const [i, h] of [[70, 6], [75, 10], [80, 10], [85, 6]]) P(i, y + 20 - h, 3, h, '#e0369a'); }
    else if (anuncio.nome === 'ANTENA TURBO') { for (let k = 0; k < 24; k++) { P(77 - k, y + 24 - k, 3, 2, '#b9c0cc'); P(77 + k, y + 24 - k, 3, 2, '#b9c0cc'); } bola(55, y, 4, 4, '#f0d040'); bola(101, y, 4, 4, '#f0d040'); P(64, y + 24, 28, 10, '#6f7684'); }
    else { P(52, y + 4, 52, 3, '#b9c0cc'); P(56, y + 18, 44, 3, '#b9c0cc'); P(100, y + 4, 4, 17, '#b9c0cc'); bola(52, y + 12, 8, 10, '#6f7684'); bola(52, y + 12, 4, 6, '#b8641c'); }
    if (t > 12) meio(anuncio.nome, 14, '#f0d040', 2);
    if (t > 36) anuncio.linhas.forEach((l, i) => meio(l, 108 + i * 12, '#ff7fca', 1));
    if (t > 70) meio('NÃO VENDIDO EM LOJAS', 134, '#b9c0cc', 1);
  }
  function desenharVisita() {
    const P = (x, y, l, a, cor) => { tc.fillStyle = cor; tc.fillRect(Math.round(x), Math.round(y), l, a); };
    const cx = 98, h = visita.feixe;
    for (let y = 0; h && y < TV.a; y += 2) P(cx - h - y / 20, y, Math.round(h * 2 + y / 10), 1, '#3a7a6a');
    if (visita.corpo <= 0) return;
    tc.save();
    tc.globalAlpha = visita.corpo;
    const b = Math.floor(n / 14) % 2;
    P(cx - 1, 46 + b, 2, 14, '#6a4fa0'); bola(cx + 3, 44 + b, 4, 4, '#5ad0ff');            // antena
    P(cx - 18, 124, 37, 24, '#2f5f8f'); P(cx - 22, 128, 6, 20, '#274f78'); P(cx + 17, 128, 6, 20, '#274f78');
    P(cx - 5, 118, 11, 12, '#6a4fa0'); P(cx - 8, 126, 17, 22, '#d9a53a');
    bola(cx, 88 + b, 26, 30, '#6a4fa0'); bola(cx, 87 + b, 24, 28, '#9a7fd0');
    for (const [i, j, r] of [[-12, 84, 6], [12, 84, 6], [0, 72, 6]]) { bola(cx + i, j + b, r, r, '#e8e4c8'); bola(cx + i - 2, j + b, 3, 3, '#1a6a5a'); P(cx + i - 3, j + b - 1, 2, 2, '#120a18'); }
    if (visita.fala && Math.floor(n / 2) % 2) bola(cx, 104 + b, 6, 4, '#3a1226'); else { P(cx - 7, 102 + b, 15, 2, '#3a1226'); P(cx - 9, 100 + b, 2, 2, '#3a1226'); P(cx + 8, 100 + b, 2, 2, '#3a1226'); }
    for (const [i, j] of [[-14, 98], [-11, 101], [13, 99], [15, 95]]) P(cx + i, j + b, 2, 2, '#c08fff');
    if (visita.aceno) { const k = Math.floor(n / 4) % 2 * 3; P(cx + 20, 106, 6, 24, '#274f78'); bola(cx + 23 + k, 102, 5, 5, '#9a7fd0'); }
    tc.restore();
  }
  // Foco: o Fox trabalha junto, num notebook cheio de adesivos
  function desenharMesa() {
    const P = (x, y, l, a, cor) => { tc.fillStyle = cor; tc.fillRect(Math.round(x), Math.round(y), l, a); };
    const x0 = FOX.x + vista.x, y0 = FOX.y + vista.y, mao = paleta.pele;
    const lx = x0 + 22, ly = y0 + 98, k = pensando() ? 0 : Math.floor(n / 2) % 2;
    tc.globalAlpha = 0.1; P(x0 + 26, y0 + 54, 44, 42, '#5ad0ff'); tc.globalAlpha = 1;    // luz da tela no rosto
    P(lx - 1, ly - 1, 54, 28, '#07040c'); P(lx, ly, 52, 26, '#3a3f4c'); P(lx + 1, ly + 1, 50, 1, '#56606e');   // tampa, vista por trás
    P(lx + 5, ly + 5, 9, 7, '#ff7fca'); P(lx + 7, ly + 7, 5, 3, '#c04a8a');                 // adesivos
    bola(lx + 26, ly + 12, 6, 7, '#4fae6a'); P(lx + 22, ly + 10, 3, 3, '#07040c'); P(lx + 28, ly + 10, 3, 3, '#07040c');
    P(lx + 38, ly + 16, 10, 5, '#f0d040'); P(lx + 40, ly + 18, 6, 1, '#b8801c');
    P(lx + 6, ly + 18, 7, 4, '#5ad0ff');
    P(lx - 5, ly + 26, 62, 3, '#6f7684'); P(lx - 5, ly + 29, 62, 1, '#2a2438');            // base
    P(lx - 4, ly + 20 - k * 2, 7, 7, mao); P(lx + 49, ly + 20 - (1 - k) * 2, 7, 7, mao);   // mãos digitando
  }
  // Menu: o que você vai fazer agora
  function desenharMenu() {
    const P = (x, y, l, a, cor) => { tc.fillStyle = cor; tc.fillRect(x, y, l, a); };
    P(0, 0, TV.l, alturaDoMenu(), '#0b0912');
    const titulo = menu.jogos ? 'VAMOS JOGAR?' : 'O QUE VAMOS FAZER?';
    Sprites.texto(tc, titulo, (TV.l - titulo.length * 6) >> 1, 3, '#f0b040', 1);
    P(6, MENU_Y - 3, TV.l - 12, 1, '#2a2438');
    const feitas = tarefasDeHoje().itens;
    itensDoMenu().forEach(([id, nome], i) => {
      const y = MENU_Y + i * MENU_L, ativo = id === 'foco' ? !!foco : id === 'expediente' && emTrabalho();
      if (ativo) P(4, y, TV.l - 8, MENU_L - 2, '#1c2436');
      if (i) P(10, y - 2, TV.l - 20, 1, '#1c1828');
      P(10, y + 11, 4, 4, ['#ff7fca', '#5ad0ff', '#f0d040', '#6fd08a', '#c08fff'][i % 5]);
      Sprites.texto(tc, nome, 20, y + 7, ativo ? '#6fd08a' : '#b9c0cc', 1);
      if (ativo) Sprites.texto(tc, 'FIM', TV.l - 24, y + 7, '#ff7fca', 1);
      else if (id === 'foco') Sprites.texto(tc, FOCO_MIN + ' MIN', TV.l - 8 - 36, y + 7, '#8a86a0', 1);
      if (id === 'tarefas' && feitas.length) {
        const s = feitas.filter(t => t.feita).length + '/' + feitas.length;
        Sprites.texto(tc, s, TV.l - 8 - s.length * 6, y + 7, '#6fd08a', 1);
      }
      const m = menu.jogos && Jogos.marca(id, Clima.ler('jogos') || {}, Clima.dia());
      if (m) Sprites.texto(tc, m, TV.l - 8 - m.length * 6, y + 7, m === 'FEITA' ? '#6fd08a' : '#ff7fca', 1);
      if (id === 'jogos') for (let j = 0; j < 7; j++) P(TV.l - 14, y + 9 + j, 1 + Math.min(j, 6 - j), 1, '#ff7fca');
    });
  }
  function desenharVinheta() {
    tc.fillStyle = '#000'; tc.fillRect(0, 0, TV.l, TV.a);
    for (let i = -10; i < 22; i++) {
      tc.fillStyle = ['#4a1040', '#0c3c4a', '#2a1650'][((i % 3) + 3) % 3];
      for (let y = 0; y < TV.a; y += 4) tc.fillRect(i * 12 + y / 4 + n * 2 % 36, y, 8, 4);
    }
    tc.fillStyle = '#000'; tc.fillRect(0, 44, TV.l, 58);
    alerta.titulo.forEach((t, i) => Sprites.texto(tc, t, TV.l / 2 - t.length * 6, 50 + i * 24, i ? '#ff7fca' : '#f0b040', 2));
  }
  // Botânico: samambaia pendurada à esquerda e hera descendo à direita, atrás do Fox
  function desenharJardim() {
    const P = (x, y, l, a, cor) => { tc.fillStyle = cor; tc.fillRect(Math.round(x), Math.round(y), l, a); };
    const v = Math.sin(n / 30);
    P(41, 0, 1, 34, '#4a3a2a');                                      // corda
    P(35, 34, 13, 8, '#b5472f'); P(34, 33, 15, 2, '#d9683a'); P(36, 41, 11, 2, '#7a2c22');   // vaso de barro
    for (let k = 0; k < 7; k++) {                                    // folhas da samambaia, caindo em arco
      const a = -1.3 + k * 0.43, l = 16 + (k % 3) * 4;
      for (let i = 0; i < l; i++) {
        const t = i / l, x = 41 + Math.sin(a) * i * 0.9 + v * t * 2, y = 36 + Math.abs(Math.cos(a)) * -4 + t * t * 26 + i * 0.3;
        P(x, y, 1, 1, '#2f8f4a');
        if (i % 2 && i > 2) { P(x - 1, y + 1, 1, 1, '#5aa84a'); P(x + 1, y + 1, 1, 1, '#5aa84a'); }
      }
    }
    for (const [x0, l, f] of [[116, 70, 0], [122, 48, 2]]) for (let i = 0; i < l; i += 1) {   // hera
      const x = x0 + Math.sin(i / 9 + f + v) * 2, y = i;
      P(x, y, 1, 1, '#2f6a3a');
      if (i % 7 === 3) { P(x - 3, y, 3, 2, '#4a9a4a'); P(x - 2, y + 2, 1, 1, '#4a9a4a'); }
      if (i % 7 === 0) { P(x + 1, y, 3, 2, '#5aa84a'); P(x + 2, y + 2, 1, 1, '#5aa84a'); }
    }
    for (let k = 0; k < 5; k++) {                                     // sementes de dente-de-leão no ar
      const f = (n / 400 + k / 5) % 1, x = (k * 41 + f * 90 + Math.sin(f * 12 + k) * 6) % TV.l, y = 100 - f * 90 + k * 7;
      P(x, y, 1, 1, '#f0e6c8'); P(x - 1, y - 1, 3, 1, 'rgba(240,230,200,.5)');
    }
  }
  // Escafandro: a chuva alagou tudo. A água sobe até cobrir o capacete e desce, num ciclo de 3 minutos.
  let alagaIni = -1;
  function desenharAgua() {
    if (!pose.roupa.includes('e')) { alagaIni = -1; return; }
    if (alagaIni < 0) alagaIni = n - (comDebug ? seg(+qs.get('alaga') || 0) : 0);   // teste: ?debug&alaga=90
    const t = (n - alagaIni) / QPS, chegada = Math.min(1, t / 8);
    const nivel = Math.round(TV.a - (TV.a - 118) * chegada - (118 - 26) * (0.5 - 0.5 * Math.cos(t / 180 * Math.PI * 2)));
    ctx.save(); ctx.translate(CENA.x, CENA.y); ctx.scale(2, 2);
    const P = (x, y, l, a, cor) => { ctx.fillStyle = cor; ctx.fillRect(Math.round(x), Math.round(y), l, a); };
    const fundo = ctx.createLinearGradient(0, nivel, 0, TV.a);
    fundo.addColorStop(0, 'rgba(60,150,190,.34)'); fundo.addColorStop(1, 'rgba(10,40,90,.55)');
    P(0, nivel, TV.l, TV.a - nivel, fundo);
    for (let k = 0; k < 4; k++) P(40 + k * 22 + Math.sin(n / 40 + k) * 4, nivel + 2, 3, TV.a, 'rgba(190,240,255,.05)');   // feixes de luz
    if (nivel < 70) {                                                 // um peixinho passa quando está fundo
      const x = TV.l - (n * 0.6 % (TV.l + 40)), y = 96 + Math.sin(n / 10) * 2;
      P(x, y, 6, 3, '#f08a2a'); P(x + 6, y - 1, 2, 5, '#f0b040'); P(x + 1, y, 1, 1, '#07040c');
    }
    const vx = FOX.x + vista.x + 31, vy = FOX.y + vista.y + 33;      // a válvula do capacete
    if (vista.zoom <= 1 && vy > nivel + 2) for (let k = 0; k < 5; k++) {
      const f = (n / 20 + k / 5) % 1, y = vy - f * (vy - nivel), x = vx + Math.sin(f * 9 + k) * 3, r = 1 + (k % 2);
      if (y <= nivel + 1) continue;
      P(x - r, y, 1, r, 'rgba(220,250,255,.8)'); P(x + r, y, 1, r, 'rgba(220,250,255,.8)'); P(x - r + 1, y - 1, r * 2 - 1, 1, 'rgba(220,250,255,.8)'); P(x - r + 1, y + r, r * 2 - 1, 1, 'rgba(220,250,255,.5)');
    }
    for (let x = 0; x < TV.l; x++) {                                  // a superfície, com marolas
      const y = nivel + Math.round(Math.sin(x / 7 + n / 6) * 1.2);
      P(x, y, 1, 1, 'rgba(210,245,255,.85)'); P(x, y + 1, 1, 1, 'rgba(210,245,255,.25)');
    }
    const bx = (n * 0.25 % (TV.l + 30)) - 15, by = nivel + Math.round(Math.sin(bx / 7 + n / 6) * 1.2);   // barquinho de papel
    P(bx, by - 2, 12, 2, '#f0ece0'); P(bx + 2, by, 8, 1, '#c8c4b8'); P(bx + 5, by - 7, 2, 5, '#f0ece0'); P(bx + 3, by - 5, 6, 3, '#e0dccc');
    ctx.restore();
  }
  const comNeon = () => !!foco || acao() === 'susto' || acao() === 'festa';
  function desenharTV() {
    tc.clearRect(0, 0, TV.l, TV.a);
    if (comNeon()) desenharNeon(n);
    const respiro = Math.floor(n / 20) % 2;
    if (glitch && glitch.tipo === 'cor' && !comLofi()) {
      pintarFox(fox(pose, '#a0186e'), FOX.x - 4, FOX.y, respiro);
      pintarFox(fox(pose, '#147a8c'), FOX.x + 4, FOX.y, respiro);
    }
    if (fantasma) tc.globalAlpha = 0.4;
    if (pose.roupa.includes('b') && !comNeon()) desenharJardim();
    pintarFox(fantasma ? fox(pose, '#a8d8e8') : fox(pose), FOX.x, FOX.y, respiro);
    if (fantasma) { tc.globalAlpha = 0.45; pintarFox(fox(pose), FOX.x, FOX.y, respiro); tc.globalAlpha = 1; }
    if (visita) desenharVisita();
    if (n < coracoesAte) for (let k = 0; k < 6; k++) {
      const f = ((coracoesAte - n) / 40 + k / 6) % 1, x = Math.round(38 + k * 14 + Math.sin(f * 8) * 3), y = Math.round(f * 110 + 6);
      tc.fillStyle = '#ff5a9a';
      for (const [i, j, l] of [[0, 0, 3], [4, 0, 3], [0, 1, 7], [0, 2, 7], [1, 3, 5], [2, 4, 3], [3, 5, 1]]) tc.fillRect(x + i, y + j, l, 1);
    }
    if (objeto && !(comLofi() && seguraDeLado())) desenharObjeto();
    desenharGesto();
    if (foco && !alerta && !comLofi()) desenharMesa();
    if (acao() === 'festa') for (let k = 0; k < 30; k++) {          // confete
      tc.fillStyle = ['#ff7fca', '#f0d040', '#5ad0ff', '#6fd08a'][k % 4];
      tc.fillRect((k * 37 + Math.sin(n / 9 + k) * 4) % TV.l, (k * 53 + n * (1.5 + k % 3)) % TV.a, 2, 2);
    }
    if (acao() === 'noticia') {                       // microfone
      const x = FOX.x + 60, y = FOX.y + 82;
      tc.fillStyle = '#07040c'; tc.fillRect(x - 1, y - 1, 11, 12);
      tc.fillStyle = '#6f7684'; tc.fillRect(x, y, 9, 9);
      tc.fillStyle = '#b9c0cc'; for (let j = 0; j < 9; j += 2) for (let i = j / 2 % 2; i < 9; i += 2) tc.fillRect(x + i, y + j, 1, 1);
      tc.fillStyle = '#2a2438'; tc.fillRect(x + 2, y + 9, 5, 24);
      tc.fillStyle = paleta.pele; tc.fillRect(x - 2, y + 18, 13, 10);
    }
    if (acao() === 'agua') {                          // copo que vai à boca e volta
      const y = FOX.y + 84 + Math.round(Math.abs(Math.sin(n / 14)) * 12), x = FOX.x + 41;
      tc.fillStyle = '#b9c0cc'; tc.fillRect(x, y, 14, 18);
      tc.fillStyle = '#2f7de0'; tc.fillRect(x + 2, y + 4, 10, 12);
      tc.fillStyle = paleta.pele; tc.fillRect(x - 3, y + 8, 4, 8); tc.fillRect(x + 13, y + 8, 4, 8);
    }
    if (dormindo() || acao() === 'dormir') for (let k = 0; k < 3; k++) {     // Z Z Z
      const f = (n / 60 + k / 3) % 1;
      Sprites.texto(tc, 'Z', 96 + Math.round(f * 18), 62 - Math.round(f * 48), '#7c84a8', k === 1 ? 2 : 1);
    }
    if (n < chiadoAte) {                             // troca de roupa: chuvisco só em cima do Fox
      for (let i = 0; i < npx.length; i++) { const v = Math.random() * 150 | 0; npx[i] = (0xff000000 | v << 16 | v << 8 | v) >>> 0; }
      nc.putImageData(nd, 0, 0);
      tc.globalCompositeOperation = 'source-atop'; tc.drawImage(neon, 0, 0); tc.globalCompositeOperation = 'source-over';
    }
    sc.globalCompositeOperation = 'copy'; sc.drawImage(tv, 0, 0);
    sc.globalCompositeOperation = 'source-in'; sc.fillStyle = '#05040a'; sc.fillRect(0, 0, TV.l, TV.a);
  }
  function desenharJanelinha() {
    popA = menu ? alturaDoMenu() : anuncio || alerta && n - alerta.ini < alerta.vinheta ? TV.a : 0;
    if (!popA) return;
    tc = pc;
    if (menu) desenharMenu(); else if (anuncio) desenharAnuncio(); else desenharVinheta();
    tc = cena;
  }
  function mostrarCena(c) {
    const R = (x, y, l, a, cor) => { ctx.fillStyle = cor; ctx.fillRect(x, y, l, a); };
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    const lofi = comLofi();
    ctx.beginPath(); ctx.rect(-4, -4, LARG + 8, (lofi ? VISOR.y : CENA.fim) + 4); ctx.clip();
    const maos = lofi && maosDoLofi();
    if (lofi) {                                      // a cidade sem ampliar, na janela do quarto
      const x = Math.round(Math.max(0, Math.min(1, vistaX / (JAN.l - LARG / 2))) * (JAN.l - Lofi.JANELA.l));
      Lofi.fundo(ctx, { noite: c.noite, n, cidade: janela, cidadeX: x, ceu: CEUS[c.noite ? 'noite' : CEUS[c.tipo] ? c.tipo : 'nublado'][0],
        caneca: !(objeto && objeto.tipo === 'cafe'), digita: maos.digita, videogame: !!objeto && objeto.tipo === 'videogame' });
    } else if (comNeon() && !jogo) ctx.drawImage(neon, CENA.x, CENA.y, TV.l * 2, TV.a * 2);
    else {
      const base = JAN.y + (JAN.a + JAN.ceu) * 2;
      // A sobra de 2 pixels de cada lado evita uma faixa preta quando a cena anda
      const x = Math.max(0, Math.min(JAN.l - 94, vistaX - 2));
      ctx.drawImage(janela, x, 0, 94, JAN.a + JAN.ceu, -4, JAN.y, 188, (JAN.a + JAN.ceu) * 2);
      R(-4, JAN.y, 188, base - JAN.y, c.noite ? 'rgba(40,50,110,.18)' : 'rgba(6,6,20,.2)');
      for (const [modo, cima, baixo] of pose.estilo ? Estilos[pose.estilo].cidade(c.noite) : []) {   // a cidade no clima do estilo
        const luz = ctx.createLinearGradient(0, JAN.y, 0, base);
        luz.addColorStop(0, cima); luz.addColorStop(1, baixo);
        ctx.globalCompositeOperation = modo; R(-4, JAN.y, 188, base - JAN.y, luz); ctx.globalCompositeOperation = 'source-over';
      }
      // Mureta do terraço de onde o Fox transmite
      R(-4, base, 188, 60, '#12101c'); R(-4, base, 188, 3, '#3a3450'); R(-4, base + 3, 188, 1, '#05040a');
      for (let y = base + 14; y < CENA.fim; y += 12) { R(-4, y, 188, 1, '#0a0912'); for (let k = (y - base) % 24 === 14 ? 2 : 14; k < 184; k += 24) R(k, y - 11, 1, 11, '#0a0912'); }
    }
    if (!lofi) for (let i = 0; i < 7; i++) R(-4, -4, 188, 54 - i * 5, 'rgba(0,0,0,.16)');   // o topo escurece para dar leitura
    if (jogo) { ctx.restore(); return; }             // o jogo desenha o Fox do jeito dele
    // Fatias da cena: uma só, ou várias fora do lugar no glitch. O contorno vai junto.
    const fatias = [];
    for (let y = 0; y < TV.a;) {
      const corta = glitch && glitch.tipo === 'corte';
      const alt = corta ? Math.min(4 + (Math.random() * 22 | 0), TV.a - y) : TV.a;
      fatias.push([y, alt, corta && Math.random() < 0.45 ? Math.round(entre(-7, 7)) * 2 : 0]);
      y += alt;
    }
    const colar = (img, i, j) => { for (const [y, alt, d] of fatias) ctx.drawImage(img, 0, y, TV.l, alt, CENA.x + d + i, CENA.y + y * 2 + j, TV.l * 2, alt * 2); };
    if (lofi) mostrarMesa(c, fatias, maos);
    else {
      for (const [i, j] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) colar(silhueta, i, j);
      colar(tv, 0, 0);
      if (!comNeon()) desenharAgua();
    }
    if (pretoBranco) { ctx.globalCompositeOperation = 'saturation'; R(-4, -4, 188, CENA.fim + 4, '#808080'); ctx.globalCompositeOperation = 'source-over'; }
    ctx.restore();
  }

  // Cena lofi: digitando, um dedo de cada vez; com as mãos ocupadas, elas descansam no teclado
  function maosDoLofi() {
    const ocupado = objeto && objeto.tipo !== 'fone' || pose.bracos || (gesto && gesto.tipo === 'joinha') || (glitch && glitch.tipo === 'trava');
    const digita = !ocupado && lofiOlhar !== 'virado' && !dormindo() && n % seg(15) < seg(10);
    return { digita, k: digita ? Math.floor(n / 2) % 2 : -1 };
  }
  // O Fox de lado, depois o que está na cena de sempre (sem ampliar) e, na frente, a luminária e as luzes
  function mostrarMesa(c, fatias, maos) {
    const ox = Lofi.FOX.x - FOX.x, oy = Lofi.FOX.y - FOX.y, [x, y, respiro] = lofiPos;
    if (fantasma) ctx.globalAlpha = 0.6;
    Lofi.fox(ctx, { paleta, chave: [corMoicano, pose.roupa, corRoupa].join(), roupa: pose.roupa, olhar: lofiOlhar, abertura: pose.abertura,
      boca: pose.boca, antena: pose.antena, k: maos.k, noite: c.noite, x, y, respiro, n, segura: seguraDeLado() ? objeto : null });
    ctx.globalAlpha = 1;
    const colar = (img, i, j) => { for (const [y, alt, d] of fatias) ctx.drawImage(img, 0, y, TV.l, alt, ox + d / 2 + i, oy + y + j, TV.l, alt); };
    for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) colar(silhueta, i, j);
    colar(tv, 0, 0);
    Lofi.frente(ctx, { noite: c.noite, n, digita: maos.digita, k: maos.k });
  }
  // O topo da tela, no visor que o console ganha na cena lofi: humor ou o que falta, a placa e a temperatura
  function desenharVisor(c) {
    const [tom, opaco, borda, luz] = CASCOS[cascoAtual] || CASCOS.roxo;
    const R = (x, y, l, a, cor) => { ctx.fillStyle = cor; ctx.fillRect(x, y, l, a); };
    const y0 = VISOR.y, a = CONS.y - VISOR.y;
    R(-4, y0, 188, a, '#1f7a4a'); R(-4, y0, 188, a, `rgba(${tom},${opaco})`); R(-4, y0, 188, a, 'rgba(5,4,12,.24)');
    R(-4, y0, 188, 1, '#05040a'); R(-4, y0 + 1, 188, 1, borda); R(-4, y0 + 2, 188, 1, `rgba(${luz},.35)`);
    for (const x of [4, 171]) { R(x, y0 + 13, 5, 5, `rgba(${luz},.35)`); R(x + 1, y0 + 14, 3, 3, '#b9c0cc'); R(x + 1, y0 + 15, 3, 1, '#34364a'); }
    R(12, y0 + 6, 156, 24, `rgba(${luz},.4)`); R(13, y0 + 7, 154, 22, '#14121c'); R(14, y0 + 8, 152, 20, '#020504');
    const [placa, ponto, tempo] = situacao(), ty = y0 + 13;
    const temp = c.tipo ? Math.round(c.temp) + '°' : '--°', tx = 163 - temp.length * 6;
    Sprites.texto(ctx, temp, tx, ty, COR_TEMP, 1);
    const px = tx - 8 - placa.length * 6;
    R(px - 6, ty + 5, 3, 3, ponto); Sprites.texto(ctx, placa, px, ty, '#e8e4c8', 1);
    const aviso = n < Math.max(nomeAte, cascoNomeAte);
    const linha = n < cascoNomeAte ? 'CONSOLE: ' + CASCOS[cascoAtual][4] : n < nomeAte ? 'ROUPA: ' + CANAIS[visual.canal].nome : tempo || (Bateria.fome() ? 'FAMINTO' : dormindo() ? 'COM SONO' : NOMES_HUMOR[humor()] || 'TRANQUILO');
    Sprites.texto(ctx, linha.slice(0, Math.max(0, Math.floor((px - 30) / 6))), 19, ty, aviso ? '#6fd08a' : LED, 1);
  }

  // ---------- Relógio de videocassete, no console ----------
  // Segmentos: topo, dir. cima, dir. baixo, base, esq. baixo, esq. cima, meio
  const SEGMENTOS = [[2, 0, 5, 2], [7, 1, 2, 5], [7, 7, 2, 5], [2, 11, 5, 2], [0, 7, 2, 5], [0, 1, 2, 5], [2, 6, 5, 1]];
  const DIGITOS = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'];
  const LED = '#2fae86', LED_APAGADO = '#0a1a16';
  function desenharRelogio() {
    const R = (x, y, l, a, cor) => { ctx.fillStyle = cor; ctx.fillRect(x, y, l, a); };
    const m = Clima.minutos(), h = Math.floor(m / 60);
    const t = String(h).padStart(2, '0') + String(m % 60).padStart(2, '0');
    [16, 27, 44, 55].forEach((x, i) => {
      // os apagados primeiro, para não cobrir os cantos dos acesos
      for (const aceso of ['0', '1']) SEGMENTOS.forEach(([sx, sy, l, a], k) => {
        if (DIGITOS[t[i]][k] === aceso) R(x + sx, 330 + sy, l, a, aceso === '1' ? LED : LED_APAGADO);
      });
    });
    const cor = Math.floor(Date.now() / 1000) % 2 ? LED : LED_APAGADO;
    R(39, 333, 2, 2, cor); R(39, 338, 2, 2, cor);
  }

  // ---------- Proteção da tela: a cena anda até 2 pixels lógicos a cada 3 minutos ----------
  const PASSOS = [[0, 0], [1, -1], [2, 0], [1, 1], [0, 2], [-1, 1], [-2, 0], [-1, -1], [0, -2], [1, -2], [2, 1], [-1, 2], [-2, -1]];
  const passoCena = () => PASSOS[Math.floor(Date.now() / (comDebug ? 4000 : 180000)) % PASSOS.length];

  // ---------- Batidinha na mesa e celular no colo (só o acelerômetro) ----------
  // Sem câmera e sem microfone. O Chrome do Android entrega o movimento sem pedir
  // permissão. "Toc toc" é: silêncio, duas batidas com menos de 0,7 s entre elas e
  // silêncio de novo (digitar na mesa dá batidas demais e não conta). Toques na
  // tela também sacodem o celular, por isso o sensor ignora o que vem logo depois
  // de um dedo. Para calibrar: ?debug mostra a força de pico em "sensor".
  const Mexida = (() => {
    const LIMIAR = comDebug && +qs.get('limiar') > 0 ? +qs.get('limiar') : 0.8;   // m/s²
    let dedo = -1e9, ultimo = -1e9, batidas = [], evento = comDebug && qs.get('mexida') || '';
    let media = null, repouso = null, calmoDesde = 0, pegouEm = -1e9, pancadaEm = -1e9, pico = 0, visto = '';
    const unidade = v => { const m = Math.hypot(...v) || 1; return v.map(x => x / m); };
    const angulo = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 180 / Math.PI;
    function mexeu(e) {
      const g = e.accelerationIncludingGravity;
      if (!g || g.x == null) return;
      const t = performance.now(), gv = [g.x, g.y, g.z];
      media = media ? media.map((x, i) => x * 0.9 + gv[i] * 0.1) : gv;
      const a = e.acceleration;
      const forca = a && a.x != null ? Math.hypot(a.x, a.y, a.z) : Math.hypot(...gv.map((x, i) => x - media[i]));
      pico = Math.max(pico * 0.997, forca);
      // Celular tirado do lugar: a direção da gravidade muda muito
      const dir = unidade(media);
      if (!repouso) repouso = dir;
      calmoDesde = forca < 0.4 ? calmoDesde || t : 0;
      if (calmoDesde && t - calmoDesde > 2000) repouso = unidade(repouso.map((x, i) => x * 0.95 + dir[i] * 0.05));
      else if (angulo(dir, repouso) > 35 && t - pegouEm > 120000) { pegouEm = t; evento = 'pegou'; }
      if (t - dedo < 600 || t - pegouEm < 5000) { batidas = []; return; }
      if (forca > LIMIAR * 5) {                       // pancada forte na mesa
        if (t - pancadaEm > 5000) { pancadaEm = t; evento = 'pancada'; }
        batidas = []; ultimo = t;
        return;
      }
      if (forca > LIMIAR) {
        if (t - ultimo > 120) batidas.push({ t, antes: t - ultimo });   // batida nova (o mesmo baque dura alguns instantes)
        ultimo = t;
      } else if (batidas.length && t - ultimo > 600) {
        const [b1, b2] = batidas;
        if (batidas.length === 2 && b1.antes > 1000 && b2.t - b1.t < 700) evento = 'toctoc';
        batidas = [];
      }
    }
    window.addEventListener('devicemotion', mexeu);
    return {
      dedo() { dedo = performance.now(); },
      pegar() { const e = evento; evento = ''; if (e) visto = e; return e; },
      medida: () => pico.toFixed(2) + (visto ? ' ' + visto : ''),
    };
  })();
  const TOC = ['Toc toc! Quem é?', 'Oi! Estou aqui.', 'Pode entrar, a casa é sua.', 'Ouvi! Estou ligado.', 'Toc toc também!'];
  const PANCADA = ['Opa! Terremoto?', 'Eita! A mesa tremeu.', 'Calma! Minhas antenas entortam.'];
  const COLO = ['Ei! Aonde vamos?', 'Opa, me pegou no colo!', 'Cuidado com o meu cabo!'];
  const sorteio = l => l[Math.random() * l.length | 0];
  function cuidarDaMexida() {
    const ev = Mexida.pegar();
    if (!ev) return;
    acordadoAte = n + seg(30);
    const disse = registrarToque();
    if (alerta || menu || disse || jogo) return;
    if (ev === 'pancada') sustoAte = n + seg(1.2);
    else acenoAte = n + seg(2.5);
    if (foco) return;                                // no foco, ele só acena
    cancelarPasseio();
    falar(sorteio(ev === 'toctoc' ? TOC : ev === 'pancada' ? PANCADA : COLO)); falaEm = n + seg(45);
  }

  // ---------- Tarefas do dia (até três), no menu ----------
  // O que ficou por fazer ontem já aparece no formulário de hoje.
  const formTarefas = document.getElementById('tarefas');
  let tarefas = Clima.ler('tarefas');
  if (!tarefas || !Array.isArray(tarefas.itens)) tarefas = { dia: '', itens: [] };
  function tarefasDeHoje() {
    const hoje = Clima.dia();
    if (tarefas.dia !== hoje) tarefas = { dia: hoje, itens: tarefas.itens.filter(i => !i.feita).map(i => ({ t: i.t, feita: false })) };
    return tarefas;
  }
  function abrirTarefas() {
    const itens = tarefasDeHoje().itens;
    for (let i = 0; i < 3; i++) {
      formTarefas.elements['t' + i].value = itens[i] ? itens[i].t : '';
      formTarefas.elements['f' + i].checked = !!(itens[i] && itens[i].feita);
    }
    formTarefas.hidden = false;
  }
  document.getElementById('fecharTarefas').addEventListener('click', () => { formTarefas.hidden = true; });
  formTarefas.addEventListener('submit', e => {
    e.preventDefault();
    const antes = tarefasDeHoje().itens.filter(i => i.feita).length, itens = [];
    for (let i = 0; i < 3; i++) {
      const t = formTarefas.elements['t' + i].value.replace(/\s+/g, ' ').trim();
      if (t) itens.push({ t, feita: formTarefas.elements['f' + i].checked });
    }
    tarefas = { dia: Clima.dia(), itens };
    Clima.gravar('tarefas', tarefas);
    formTarefas.hidden = true;
    const feitas = itens.filter(i => i.feita).length;
    if (itens.length && feitas === itens.length && feitas > antes) iniciarAlerta('Todas as tarefas de hoje feitas! Dia ganho.', 'festa', ['DIA', 'GANHO']);
    else if (feitas > antes) iniciarAlerta(`Tarefa feita! ${itens.length - feitas === 1 ? 'Falta uma.' : `Faltam ${itens.length - feitas}.`}`, 'festa', ['TAREFA', 'FEITA']);
    else { if (itens.length) { falar('Anotado! Vou te lembrar.'); falaEm = n + seg(45); } return; }
    felizAte = alerta.ate;
  });
  if (comDebug && qs.has('tarefas')) abrirTarefas();
  if (comDebug && Jogos.LISTA.some(([id]) => id === qs.get('jogo'))) comecarJogo(qs.get('jogo'));

  // ---------- Laço: 12 quadros/s, parado quando a aba está oculta ----------
  let timer = 0, custo = 0;
  function quadro() {
    const t0 = performance.now();
    n++;
    const c = Clima.agora();
    cuidarDaMexida(); cuidarDosAlertas(); pintarMoicano(c); vestir(c); desenharLetreiro(c); desenharJanela(c);
    passear(); atuar(); cuidarDasReacoes(); sortearGlitch();
    if (jogo) { if (!alerta && !menu) jogo.passo(); jogo.pose(pose); }
    if (pose.estilo) {                               // só os estilos usam: mãos ocupadas, aviso na tela e visor aberto
      pose.ocupado = objeto || gesto || foco || jogo || briga || ['agua', 'noticia'].includes(acao()) ? 1 : 0;
      pose.brilho = alerta && n % 12 < 6 ? 1 : 0;
      if (pose.boca || pose.susto || pose.bracos || gesto || falando() || acao() === 'agua' || objeto && ['cafe', 'comida', 'chiclete', 'pipoca', 'lanche'].includes(objeto.tipo)) abertoAte = n + seg(1);
      pose.aberto = n < abertoAte ? 1 : 0;
    }
    // "trava": congela o Fox e depois solta
    if (!jogo && !(glitch && glitch.tipo === 'trava' && !alerta)) desenharTV();
    desenharJanelinha(); deslizar();
    const [dx, dy] = passoCena();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, LARG, ALT);
    ctx.translate(dx, dy);
    mostrarCena(c);
    if (comLofi()) desenharVisor(c); else desenharTopo(c);
    if (jogo) { ctx.save(); ctx.beginPath(); ctx.rect(-4, -4, LARG + 8, CENA.fim + 4); ctx.clip(); jogo.desenhar(); ctx.restore(); }
    if (popA) {
      caixa(ctx, JANELINHA.x - 2, JANELINHA.y - 2, TV.l + 4, popA + 4, '#05040a', '#8f1c6b');
      ctx.drawImage(pop, 0, 0, TV.l, popA, JANELINHA.x, JANELINHA.y, TV.l, popA);
    }
    mostrarFala(); mostrarReacoes();
    if (mini) {                                      // passeia em cima do console
      ctx.save();
      const topo = topoDoConsole();
      ctx.beginPath(); ctx.rect(0, topo - 26, LARG, 26); ctx.clip();
      Sprites.mini(ctx, mini.x, mini.y + topo - 132, mini.anda ? Math.floor(n / 3) % 2 : 0, paleta, pose.roupa);
      ctx.restore();
    }
    mostrarConsole();
    // Madrugada: tela bem escura, um pouco menos se algo acontece. Cochilo e "vou sair": meia-luz.
    const escuro = madrugada() ? (dormindo() ? 0.72 : 0.35) : dormindo() && !alerta ? 0.35 : 0;
    if (escuro) {
      ctx.fillStyle = `rgba(0,0,0,${escuro})`;
      ctx.fillRect(-4, -4, LARG + 8, ALT + 8);
    }
    if (comDebug) {
      custo = custo * 0.95 + (performance.now() - t0) * 0.05;
      if (n % 6 === 0) debug.textContent = `${medidas}\nquadro ${custo.toFixed(2)} ms\nglitch ${glitch ? glitch.tipo : '-'}\npasseio ${passeio ? ultimoPasseio : '-'}\ncena ${dx}, ${dy} ${lofiOlhar}\nsensor ${Mexida.medida()}`;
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
  const painel = document.getElementById('painel');
  let toqueEm = 0, segurando = 0, foiLongo = false, inicioToque = null;
  function abrirPainel() {
    foiLongo = true;
    for (const [k, v] of Object.entries(config)) {
      const campo = painel.elements[k];
      if (campo) campo[campo.type === 'checkbox' ? 'checked' : 'value'] = v;
    }
    const lista = document.getElementById('temas');
    lista.textContent = '';
    for (const t of Noticias.temas()) {
      const l = document.createElement('label'), cx = document.createElement('input');
      cx.type = 'checkbox'; cx.value = t; cx.checked = Noticias.escolhidos().includes(t);
      l.append(cx, ' ' + t); lista.append(l);
    }
    document.getElementById('onibusSituacao').textContent = Onibus.situacao();
    painel.hidden = false;
  }
  function noTabuleiro(e) {                        // posição lógica do dedo, se estiver acima do console
    const r = tela.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * LARG, y = (e.clientY - r.top) / r.height * ALT;
    return y < CONS.y ? [x, y] : null;
  }
  palco.addEventListener('pointerdown', e => {
    Mexida.dedo();
    foiLongo = false; inicioToque = [e.clientX, e.clientY];
    const r = tela.getBoundingClientRect();
    esfrega = jogo || menu || alerta || foco || (e.clientY - r.top) / r.height * ALT >= topoDoConsole() ? null : { ponta: e.clientX, lado: 0 };
    clearTimeout(segurando);
    const p = noTabuleiro(e);
    if (!jogo) segurando = setTimeout(abrirPainel, 900);
    else if (p && !alerta) segurando = setTimeout(() => { if (jogo) { foiLongo = true; jogoAte = n + seg(300); jogo.segurar(...p); } }, 350);
  });
  let esfrega = null;                              // afago: o dedo vai e volta pelo menos 30 pixels
  palco.addEventListener('pointermove', e => {
    if (esfrega) {
      const d = e.clientX - esfrega.ponta;
      if (esfrega.lado * d > 0 || !esfrega.lado && Math.abs(d) > 30) { esfrega.lado = Math.sign(d); esfrega.ponta = e.clientX; }
      else if (esfrega.lado && Math.abs(d) > 30) {   // voltou
        esfrega.lado = Math.sign(d); esfrega.ponta = e.clientX; clearTimeout(segurando);
        if (gesto && gesto.dedo) gesto.ate = n + seg(2);
        else { foiLongo = true; acordadoAte = n + seg(30); registrarToque(); reagir('afago', true); }
      }
    }
    if (inicioToque && Math.hypot(e.clientX - inicioToque[0], e.clientY - inicioToque[1]) > 15) clearTimeout(segurando);
  });
  palco.addEventListener('pointerup', e => {
    if (!inicioToque || foiLongo || jogo) return;
    const dx = e.clientX - inicioToque[0], dy = e.clientY - inicioToque[1];
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { foiLongo = true; registrarToque();
      const r = tela.getBoundingClientRect(), noConsole = (inicioToque[1] - r.top) / r.height * ALT >= topoDoConsole();
      (noConsole ? trocarCasco : trocarCanal)(dx < 0 ? 1 : -1);
    }
  });
  for (const ev of ['pointerup', 'pointercancel']) palco.addEventListener(ev, () => { clearTimeout(segurando); Mexida.dedo(); });
  document.getElementById('fechar').addEventListener('click', () => { painel.hidden = true; });
  painel.addEventListener('submit', e => {
    e.preventDefault();
    for (const k of Object.keys(PADRAO)) {
      const campo = painel.elements[k];
      config[k] = campo.type === 'checkbox' ? campo.checked : campo.value;
    }
    Clima.gravar('config', config);
    Noticias.escolher([...document.querySelectorAll('#temas input:checked')].map(x => x.value));
    painel.hidden = true;
  });
  palco.addEventListener('click', e => {
    if (foiLongo) { foiLongo = false; return; }
    if (!painel.hidden || !formTarefas.hidden) return;
    const r = tela.getBoundingClientRect(), y = (e.clientY - r.top) / r.height * ALT, x = (e.clientX - r.left) / r.width * LARG;
    acordadoAte = n + seg(30);
    const disse = registrarToque();
    const fecharAviso = () => {                                    // no lembrete, quer dizer "feito"
      if (alerta.lembrete) pausaFeita(alerta.lembrete);
      else { alerta = null; falaEm = n + seg(3); }
    };
    if (jogo) jogoAte = n + seg(300);
    if (jogo && y >= CONS.y && x >= 122) { if (alerta) fecharAviso(); else sairDoJogo(); }
    else if (jogo && !alerta) {
      if (y < CONS.y) jogo.toque(x, y); else if (x >= 72) { apertadoAte = n + 3; jogo.apertar(); }
    }
    else if (y >= CONS.y && x >= 122) alternarMenu();
    else if (y >= CONS.y && x >= 72) {                             // botão principal
      apertadoAte = n + 3;
      if (menu) menu = null; else if (alerta) fecharAviso(); else if (foco) alternarFoco(); else alternarReacoes();
    }
    else if (menu) escolherNoMenu(x, y);
    else if (alerta) fecharAviso();
    else if (y < CONS.y) {
      const agora = performance.now();
      if (agora - toqueEm < 400) { toqueEm = 0; barra = null; alternarFoco(); }
      else if (reacaoEm(x, y)) { toqueEm = 0; reagir(reacaoEm(x, y)); }
      else {
        toqueEm = agora; barra = null;
        if (!foco && !disse) mostrarResumo();
      }
    }
    manterAcesa();
    Clima.toque();
    // Às vezes o Android diz que está em tela cheia, mas ainda reserva o espaço
    // das barras. Por isso vale também o tamanho real da janela.
    const sobra = screen.height - window.innerHeight > 20;
    if (!document.fullscreenElement && (sobra || !matchMedia('(display-mode: fullscreen)').matches) && palco.requestFullscreen)
      document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  });
  document.addEventListener('contextmenu', e => e.preventDefault());

  Clima.iniciar(); Noticias.iniciar(); Cidade.iniciar(); Onibus.iniciar(() => config); quadro(); ligar(); manterAcesa();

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
