'use strict';
// O Fox desenhado por outros artistas. Cada estilo tem o mesmo tamanho do Fox normal
// (96 x 132) e aceita as mesmas poses, então as ações e os jogos funcionam com todos.
//   paleta      pele, peleSombra, peleLuz, jaqueta... (as mãos das ações usam estas cores)
//   moicanos    cores do moicano: rosa, azul (chuva), laranja (calor), roxo (noite)
//   cidade(noite)   [modo, cor de cima, cor de baixo] que tinge São Paulo, uma camada por linha
//   quadro(pose)    matriz de cores: nome da paleta ou cor direta. Além das poses de sempre:
//                   ocupado (mãos com outra coisa), brilho (aviso na tela) aberto (falando ou comendo)
//                   e rindo (olhos fechados para cima)
const Estilos = (() => {
  const W = 96, H = 132;
  // Folha de desenho com as formas básicas. s: 1 = lado direito (espelhado)
  function folha(base) {
    const m = base ? base.map(l => l.slice()) : Array.from({ length: H }, () => new Array(W).fill(null));
    const ponto = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H) m[y][x] = c; };
    const f = {
      m, ponto,
      poli(pts, c) {
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
        const x0 = Math.max(0, Math.floor(Math.min(...xs))), x1 = Math.min(W - 1, Math.ceil(Math.max(...xs))), y1 = Math.min(H - 1, Math.ceil(Math.max(...ys)));
        for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= y1; y++) for (let x = x0; x <= x1; x++) {
          let dentro = false;
          for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
            const [a, b] = pts[i], [d, e] = pts[j];
            if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) dentro = !dentro;
          }
          if (dentro) m[y][x] = typeof c === 'function' ? c(x, y) : c;
        }
      },
      par(pts, c) { f.poli(pts, c); f.poli(pts.map(([x, y]) => [96 - x, y]), c); },      // dos dois lados
      elipse(cx, cy, rx, ry, c) {
        for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
          if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) ponto(x, y, typeof c === 'function' ? c(Math.round(x), Math.round(y)) : c);
      },
      linha(x0, y0, x1, y1, c, l = 1, a = 1) {
        const q = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        for (let i = 0; i <= q; i++) for (let k = 0; k < l; k++) for (let j = 0; j < a; j++) ponto(x0 + (x1 - x0) * i / q + k, y0 + (y1 - y0) * i / q + j, c);
      },
      curva([[ax, ay], [bx, by], [cx, cy]], c, g = 1) {
        for (let i = 0; i <= 40; i++) {
          const u = i / 40, p = (1 - u) ** 2, q = 2 * u * (1 - u), r = u * u;
          for (let k = 0; k < g; k++) for (let j = 0; j < g; j++) ponto(p * ax + q * bx + r * cx + k, p * ay + q * by + r * cy + j, c);
        }
      },
      cada(fn) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = fn(x, y, m[y][x]); if (c !== undefined) m[y][x] = c; } },
      contorno(c) {
        const r = m.map(l => l.slice());
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
          if (!r[y][x] && (r[y][x - 1] || r[y][x + 1] || (r[y - 1] && r[y - 1][x]) || (r[y + 1] && r[y + 1][x]))) m[y][x] = c;
      },
      por(outra) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (outra.m[y][x]) m[y][x] = outra.m[y][x]; },   // por cima
      letras(t, x, y, c, e) {                      // usa a fonte do Sprites
        const g = { set fillStyle(v) {}, fillRect(a, b, l, h) { for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) ponto(a + i, b + j, c); } };
        Sprites.texto(g, t, x, y, c, e);
      },
    };
    return f;
  }
  // As partes que não mudam com a pose são desenhadas uma vez só
  const prontas = {};
  const pronta = (nome, fazer) => prontas[nome] || (prontas[nome] = fazer());

  // ---------- Anime: sombra em dois tons, olhos enormes e brilhantes ----------
  const anime = (() => {
    const N = '#1a1030', V = 'pele', VS = 'peleSombra', R = 'moicano', RS = 'moicanoSombra', RL = 'moicanoLuz';
    const MECHAS = [[18, 27, 30], [27, 10, 36], [40, 1, 42], [55, 2, 50], [68, 11, 58], [78, 28, 64]];
    const CABECA = [[34, 42], [62, 42], [71, 49], [74, 60], [72, 73], [64, 84], [52, 95], [48, 97], [44, 95], [32, 84], [24, 73], [22, 60], [25, 49]];
    function cabelo(f) {
      for (const [px, py, bx] of MECHAS) f.poli([[px, py], [bx + 9, 50], [bx - 8, 50]], R);
      f.contorno(N);
      for (const [px, py, bx] of MECHAS) { f.poli([[px, py + 3], [bx + 8, 48], [bx + 2, 48]], RS); f.linha(px, py + 6, bx + 1, 40, N); }
      f.cada((x, y, c) => { const a = 27 + ((x - 48) / 30) ** 2 * 9; return c === R && y > a && y < a + 4 - (x % 5 ? 0 : 3) ? RL : undefined; });   // anel de brilho
    }
    function jaqueta(c) {
      c.poli([[8, 132], [11, 117], [23, 109], [38, 102], [58, 102], [73, 109], [85, 117], [88, 132]], 'jaqueta');
      c.poli([[60, 103], [73, 109], [85, 117], [88, 132], [66, 132]], 'jaquetaSombra');
      c.poli([[11, 117], [23, 109], [30, 106], [17, 118], [14, 132], [8, 132]], '#6a64a8');
    }
    const orelhas = c => { c.par([[24, 62], [8, 50], [13, 68], [26, 76]], V); c.par([[21, 64], [12, 55], [16, 67], [22, 71]], '#f09ab0'); };
    const frente = () => {
      const f = folha(), c = folha();
      cabelo(f);
      c.poli([[42, 88], [54, 88], [57, 108], [39, 108]], VS);
      jaqueta(c);
      c.poli([[40, 102], [56, 102], [50, 130], [46, 130]], 'camiseta'); c.poli([[48, 102], [56, 102], [50, 130], [48, 130]], '#a82048');
      c.par([[38, 99], [29, 105], [34, 119], [44, 132], [46, 132], [40, 113]], 'jaquetaLuz');
      for (const [x, y] of [[18, 118], [24, 114], [21, 125]]) for (const X of [x, 94 - x]) { c.ponto(X, y, '#ffffff'); c.ponto(X + 1, y, '#c8d0f0'); }
      orelhas(c);
      c.poli(CABECA, V);
      c.poli([[66, 45], [71, 49], [74, 60], [72, 73], [64, 84], [52, 95], [48, 97], [46, 96], [58, 84], [66, 72], [68, 58]], VS);
      c.poli([[25, 50], [34, 43], [61, 43], [71, 50], [69, 54], [60, 49], [52, 52], [48, 58], [43, 51], [33, 50], [26, 56]], VS);   // sombra da franja
      c.contorno(N);
      f.por(c);
      return f.m;
    };
    const franja = () => {
      const f = folha();
      for (const p of [[[32, 41], [45, 41], [35, 51]], [[42, 40], [55, 40], [48, 57]], [[52, 41], [65, 41], [61, 51]]]) f.poli(p, R);
      f.poli([[48, 40], [55, 40], [48, 57]], RS);
      f.contorno(N);
      f.cada((x, y, c) => y < 40 ? null : y < 43 && x > 31 && x < 65 ? (x > 49 && x < 55 ? RS : R) : undefined);   // emenda com o cabelo
      return f.m;
    };
    const costas = () => {
      const f = folha(), c = folha();
      c.poli([[40, 86], [56, 86], [58, 108], [38, 108]], VS);
      jaqueta(c); orelhas(c);
      c.poli(CABECA, V);
      c.poli([[66, 45], [71, 49], [74, 60], [72, 73], [64, 84], [52, 95], [48, 97], [58, 82], [65, 70]], VS);
      c.poli([[34, 101], [39, 96], [57, 96], [62, 101], [58, 106], [38, 106]], 'jaquetaLuz');
      c.contorno(N);
      f.por(c);
      const h = folha();
      for (const [px, py, bx] of MECHAS) h.poli([[px, py], [bx + 9, 52], [bx - 8, 52]], R);
      h.poli([[30, 44], [66, 44], [60, 72], [55, 64], [48, 90], [41, 64], [36, 72]], R); h.contorno(N);
      h.cada((x, y, c) => c === R && x > 49 + Math.max(0, 46 - y) * 0.35 ? RS : undefined);
      for (const [px, py, bx] of MECHAS) h.linha(px, py + 6, bx + 1, 44, N);
      f.por(h);
      f.letras('FOX', 31, 108, 'moicanoLuz', 2);
      return f.m;
    };
    function antenas(f, k) {
      const a = folha();
      for (const s of [0, 1]) {
        const X = x => s ? 95 - x : x, q = X(13) + k;
        a.curva([[X(26), 50], [X(10) + k / 2, 40], [q, 20]], VS, 2);
        a.elipse(q, 14, 5, 5, 'bola'); a.elipse(q + 1, 16, 3, 2.5, '#f09a28'); a.elipse(q - 2, 12, 1.3, 1.3, '#ffffff');
      }
      a.contorno(N);
      f.por(a);
    }
    function olhos(f, { abertura, dx, dy, susto, bracos }) {
      for (const s of [0, 1]) {
        const cx = s ? 60 : 35, o = s ? -1 : 1;
        if (!abertura) {                           // fechado: descansando, ou rindo (para cima) na comemoração
          for (let x = -9; x <= 9; x++) { const c = (x / 9) ** 2 * 5; f.linha(cx + x, bracos ? 64 + c : 72 - c, cx + x, bracos ? 64 + c : 72 - c, N, 1, 2); }
          if (!bracos) { f.linha(cx - 9 * o, 68, cx - 12 * o, 70, N); f.linha(cx - 6 * o, 71, cx - 8 * o, 74, N); }
        } else {
          const tampa = abertura < 1 ? 66 : 0, ix = cx - o + dx * 0.8, iy = 67 + dy * 0.8, e = susto ? 0.5 : 1;
          for (let y = 55; y <= 77; y++) for (let x = -10; x <= 10; x++) {
            if ((x / 9.5) ** 2 + ((y - 66) / 11) ** 2 > 1 || y < tampa) continue;
            const X = cx + x, dentro = (rx, ry, ox = 0, oy = 0) => ((X - ix - ox) / (rx * e)) ** 2 + ((y - iy - oy * e) / (ry * e)) ** 2 <= 1;
            f.ponto(X, y, dentro(2.6, 4, 0, -1) ? N : dentro(4.8, 4.2, 0, 5) ? '#ffd84a' : dentro(6, 8.4, 0, 1) ? '#e8861c' : dentro(7, 9.8) ? '#7a2a08' : '#ffffff');
          }
          if (!susto) { if (!tampa) f.elipse(ix - 2.5, iy - 5, 2.6, 3, '#ffffff'); f.elipse(ix + 4, iy + 5, 1.4, 1.4, '#ffffff'); }
          else f.ponto(ix - 1, iy - 2, '#ffffff');
          for (let x = -11; x <= 10; x++) {          // cílios
            const c = (x / 10) ** 2 * 4 + (x < 0 ? -x * 0.15 : 0), y = tampa ? 65 + (x < -6 ? 1 : 0) : 56 + Math.round(c);
            f.linha(cx + x * o, y, cx + x * o, y + (Math.abs(x) < 7 ? 2 : 1), N);
          }
          const yc = tampa ? 66 : 59;
          f.linha(cx - 11 * o, yc, cx - 14 * o, yc - 3, N, 1, 2); f.linha(cx - 10 * o, yc + 3, cx - 13 * o, yc + 2, N);
          f.linha(cx - 5, 78, cx + 5, 78, N);
        }
        const b = susto ? -2 : 0;                    // sobrancelha: sobe e inclina no susto
        f.linha(cx - 8 * o, 50 + (susto ? 2 : 0), cx + 6 * o, 52 + b * 2, RS, 1, 2);
      }
    }
    function boca(f, k, susto) {
      if (k === 0 && susto) { f.linha(43, 87, 46, 85, N); f.linha(46, 85, 49, 87, N); f.linha(49, 87, 52, 85, N); f.linha(52, 85, 54, 87, N); }   // ondinha de nervoso
      else if (k === 0) { f.curva([[41, 84], [49, 90], [57, 82]], N); f.poli([[51, 87], [55, 85], [54, 90]], '#ffffff'); }
      else if (k === 3) { f.elipse(48, 87, 4.6, 4.6, N); f.elipse(48, 87, 3.5, 3.5, '#8a1c3c'); f.elipse(48, 89, 2, 1.2, '#ff8a9a'); }
      else {
        const a = k === 2 ? 91 : 88;
        f.poli([[42, 84], [56, 83], [53, a - 2], [48, a], [44, a - 3]], '#8a1c3c');
        if (k === 2) f.elipse(49, 89, 3, 1.4, '#ff8a9a');
        f.linha(41, 84, 57, 83, N); f.linha(42, 85, 45, a - 2, N); f.linha(45, a - 2, 48, a, N); f.linha(48, a, 53, a - 2, N); f.linha(53, a - 2, 56, 84, N);
        f.poli([[51, 84], [55, 84], [53, 87]], '#ffffff');
      }
    }
    function bracos(f, k) {
      const b = folha();
      for (const s of [0, 1]) {
        const X = x => s ? 95 - x : x, q = k === 1 ? 0 : 3;
        b.poli([[X(7), 130], [X(21), 116], [X(11 + q), 94], [X(1 + q), 96]], s ? 'jaquetaSombra' : 'jaquetaLuz');
        b.elipse(X(6 + q), 89, 5, 5, V);
        for (const [i, j] of [[-5, 80], [-1, 78], [3, 79]]) b.linha(X(6 + q + i), 88, X(6 + q + i), j, V, s ? -1 : 1);
        for (const [i, j] of [[-5, 80], [-1, 78], [3, 79]]) for (const d of [0, 1]) b.linha(X(6 + q + i + d), 88, X(6 + q + i + d), j, V);
        b.linha(X(10 + q), 91, X(13 + q), 87, V, 1, 2);
      }
      b.contorno(N);
      f.por(b);
    }
    // Acessórios que se somam: c cachecol, n/N pisca-pisca, o óculos do foco
    function cachecol(f) {
      const c = folha();
      c.poli([[36, 93], [60, 93], [67, 105], [29, 105]], 'cachecol'); c.poli([[52, 103], [62, 103], [64, 128], [54, 128]], 'cachecol');
      c.cada((x, y, v) => v && (y < 104 ? x % 8 < 3 : y % 8 < 3) ? 'cachecolSombra' : undefined);
      c.contorno(N);
      f.por(c);
    }
    function luzes(f, fase) {
      [[31, 31], [38, 22], [47, 18], [56, 23], [65, 31], [42, 37], [54, 37]].forEach(([x, y], i) => {
        const acesa = (i + fase) % 2 === 0;
        f.poli([[x - 2, y - 1], [x + 3, y - 1], [x + 3, y + 4], [x - 2, y + 4]], N); f.poli([[x - 1, y], [x + 2, y], [x + 2, y + 4], [x - 1, y + 4]], acesa ? 'luz' + i % 3 : 'apagada');
        if (acesa) f.ponto(x, y, '#ffffff');
      });
    }
    function oculos(f) {
      for (const cx of [35, 60]) for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) {
        const d = (x / 12.5) ** 2 + (y / 12.5) ** 2;
        if (d > 0.82 && d <= 1) f.ponto(cx + x, 67 + y, N);
        else if (d <= 0.82 && d > 0.5 && x < 0 && y < 0 && (x + y) % 9 === 0) f.ponto(cx + x, 67 + y, '#d8f4ff');   // reflexo
      }
      f.linha(47, 65, 48, 65, N, 1, 2);
    }
    return {
      paleta: { pele: '#7fdc94', peleSombra: '#48a880', peleLuz: '#b4f4b8', jaqueta: '#34305c', jaquetaLuz: '#5a5494', jaquetaSombra: '#221e42', camiseta: '#e83a5a' },
      moicanos: { rosa: ['#ff4fae', '#c02a90', '#ffb4e0'], azul: ['#3f9cf8', '#2560c0', '#b0e0ff'], laranja: ['#ff9630', '#cc5a18', '#ffdc90'], roxo: ['#a65cf6', '#6a30b8', '#dcb8ff'] },
      cidade: noite => noite ? [['overlay', 'rgba(60,50,220,.55)', 'rgba(230,70,200,.5)']] : [['overlay', 'rgba(20,140,255,.75)', 'rgba(255,190,220,.55)'], ['screen', 'rgba(30,90,170,.35)', 'rgba(90,120,190,.3)']],
      quadro({ abertura = 1, dx = 0, dy = 0, antena = 0, boca: b = 0, susto = 0, bracos: br = 0, costas: c = 0, roupa = '', rindo = 0 } = {}) {
        let f;
        if (br) { f = folha(); bracos(f, br); f.por({ m: pronta(c ? 'animeCostas' : 'anime', c ? costas : frente) }); } else f = folha(pronta(c ? 'animeCostas' : 'anime', c ? costas : frente));
        if (!c) {
          olhos(f, { abertura, dx, dy, susto, bracos: br || rindo });
          for (const x of [32, 58]) for (let i = 0; i < 3; i++) f.linha(x + i * 3, 82, x + i * 3 - 1, 80, '#f07a98');   // rubor
          f.ponto(48, 79, VS); f.ponto(48, 80, N);
          boca(f, b, susto);
          f.por({ m: pronta('animeFranja', franja) });
          if (susto) for (const [g, cor] of [[2, N], [1, '#ffffff'], [0, '#6ac8ff']]) { f.elipse(71, 43, 3.5 + g, 3.5 + g, cor); f.poli([[71, 33 - g * 1.5], [75 + g, 43], [67 - g, 43]], cor); }   // gota de susto
          if (roupa.includes('o')) oculos(f);
        }
        if (roupa.includes('c')) cachecol(f);
        if (/n/i.test(roupa)) luzes(f, roupa.includes('N') ? 1 : 0);
        antenas(f, antena);
        f.contorno(N);
        return f.m;
      },
    };
  })();

  // ---------- Partes comuns aos estilos abaixo ----------
  const MOICANOS = {
    rosa: ['#e0369a', '#8f1c6b', '#ff7fca'], azul: ['#2f7de0', '#1a3f8f', '#7fc0ff'],
    laranja: ['#f0801c', '#9a4410', '#ffc060'], roxo: ['#8a3fe0', '#4f1c8f', '#c08fff'],
  };
  const V = 'pele', VS = 'peleSombra', VL = 'peleLuz', R = 'moicano', RS = 'moicanoSombra', RL = 'moicanoLuz';
  const lado = s => x => s ? 95 - x : x;
  // Olho recortado numa forma: branco, íris e pupila que andam, pálpebra que desce. o: cores e medidas
  function olho(f, forma, cx, cy, o, { abertura, dx, dy, susto, bracos, rindo }) {
    bracos = bracos || rindo;
    const xs = forma.map(p => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), meio = (x0 + x1) / 2, raio = (x1 - x0) / 2;
    const ys = forma.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (!abertura) {                               // fechado: para baixo no sono, para cima na festa
      for (let x = Math.ceil(x0); x <= x1; x++) { const c = ((x - meio) / raio) ** 2 * 3, y = bracos ? y0 + 2 + c : y1 - 2 - c; f.linha(x, y, x, y, o.traco, 1, 2); }
      return;
    }
    const m = folha(), tampa = abertura < 1 ? y0 + (y1 - y0) * 0.5 : -1, ix = cx + dx * 0.8, iy = cy + dy * 0.6, e = susto ? 0.6 : 1;
    m.poli(susto ? forma.map(([x, y]) => [x, y < (y0 + y1) / 2 ? y - 2 : y + 1]) : forma, 1);
    m.cada((x, y, c) => {
      if (!c) return;
      if (y < tampa) f.ponto(x, y, y > tampa - 2 ? o.traco : o.tampa);
      else {
        const d = ((x - ix) / o.rx) ** 2 + ((y - iy) / o.ry) ** 2;
        f.ponto(x, y, d <= 0.28 * e ? o.pupila || o.traco : d <= e ? o.iris : o.branco);
      }
    });
    if (tampa < 0) { f.ponto(ix - 1, iy - 2, '#ffffff'); f.ponto(ix - 2, iy - 1, '#ffffff'); }
  }
  function bocaAberta(f, k, cx, cy, traco, dentro = '#5a1026') {
    const [rx, ry] = [[6, 2.4], [6, 4.2], [3.6, 4]][k - 1];
    f.elipse(cx, cy + ry - 2, rx + 1, ry + 1, traco); f.elipse(cx, cy + ry - 2, rx, ry, dentro);
    if (k > 1) f.elipse(cx, cy + ry * 2 - 4, rx * 0.6, 1.2, '#d8566e');
    if (k < 3) f.poli([[cx + 1, cy - 2], [cx + 5, cy - 2], [cx + 3, cy + 2]], '#fff6e0');
  }
  function bracosDe(f, k, traco) {
    const b = folha();
    for (const s of [0, 1]) {
      const X = lado(s), q = k === 1 ? 0 : 3;
      b.poli([[X(7), 130], [X(21), 116], [X(11 + q), 94], [X(1 + q), 96]], s ? 'jaquetaSombra' : 'jaquetaLuz');
      b.elipse(X(6 + q), 89, 5, 5, V);
      for (const [i, j] of [[-5, 80], [-1, 78], [3, 79]]) for (const d of [0, 1]) b.linha(X(6 + q + i + d), 88, X(6 + q + i + d), j, V);
      b.linha(X(10 + q), 91, X(13 + q), 87, V, 1, 2);
    }
    b.contorno(traco);
    f.por(b);
  }
  function cachecolDe(f, traco) {
    const c = folha();
    c.poli([[36, 94], [60, 94], [67, 106], [29, 106]], 'cachecol'); c.poli([[52, 104], [62, 104], [64, 128], [54, 128]], 'cachecol');
    c.cada((x, y, v) => v && (y < 105 ? x % 8 < 3 : y % 8 < 3) ? 'cachecolSombra' : undefined);
    c.contorno(traco);
    f.por(c);
  }
  function luzesEm(f, pontos, fase, traco) {
    pontos.forEach(([x, y], i) => {
      const acesa = (i + fase) % 2 === 0;
      f.poli([[x - 2, y - 1], [x + 3, y - 1], [x + 3, y + 4], [x - 2, y + 4]], traco); f.poli([[x - 1, y], [x + 2, y], [x + 2, y + 4], [x - 1, y + 4]], acesa ? 'luz' + i % 3 : 'apagada');
      if (acesa) f.ponto(x, y, '#ffffff');
    });
  }
  function aros(f, [ax, bx], cy, r, traco, quadrado) {           // óculos do modo foco
    for (const cx of [ax, bx]) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = quadrado ? Math.max(Math.abs(x), Math.abs(y) * 1.2, (Math.abs(x) + Math.abs(y)) * 0.72) : Math.hypot(x, y);
      if (d > r - 1.2 && d <= r) f.ponto(cx + x, cy + y, traco);
    }
    f.linha(ax + r, cy - 1, bx - r, cy - 1, traco);
  }
  // Monta um estilo a partir das peças: frente, costas, rosto, antenas...
  function montar(nome, d) {
    return {
      paleta: d.paleta, moicanos: { ...MOICANOS, rosa: d.rosa || MOICANOS.rosa }, cidade: d.cidade,
      quadro(pose = {}) {
        const p = { abertura: 1, dx: 0, dy: 0, antena: 0, boca: 0, susto: 0, bracos: 0, costas: 0, roupa: '', ocupado: 0, brilho: 0, aberto: 0, ...pose };
        const corpo = p.costas ? pronta(nome + 'Costas', d.costas) : pronta(nome, d.frente), f = folha(p.bracos ? null : corpo);
        if (p.bracos) { bracosDe(f, p.bracos, d.traco); f.por({ m: corpo }); }
        if (!p.costas) d.rosto(f, p);
        if (p.roupa.includes('c')) cachecolDe(f, d.traco);
        if (/n/i.test(p.roupa)) luzesEm(f, d.luzes, p.roupa.includes('N') ? 1 : 0, d.traco);
        d.antenas(f, p.antena, p);
        if (d.porCima) d.porCima(f, p);
        f.contorno(d.traco);
        return f.m;
      },
    };
  }

  // ---------- Aventura 80: desenho de ação da TV, com um alfinete gigante mágico ----------
  const aventura = (() => {
    const N = '#160f1c', CAPA = '#7a2a3e', CAPAS = '#4e1a30';
    const ME = [[20, 30, 32], [26, 15, 36], [35, 6, 41], [46, 1, 46], [57, 4, 52], [67, 12, 57], [75, 26, 62]];
    const CABECA = [[34, 42], [62, 42], [70, 48], [74, 58], [72, 72], [67, 83], [58, 92], [52, 95], [44, 95], [38, 92], [29, 83], [24, 72], [22, 58], [26, 48]];
    function cabelo(f) {
      for (const [px, py, bx] of ME) f.poli([[px, py], [px + 4, py + 9], [bx + 9, 50], [bx - 9, 50], [px - 2, py + 12]], R);
      f.contorno(N);
      for (const [px, py, bx] of ME) { f.poli([[px + 1, py + 4], [px + 4, py + 10], [bx + 8, 48], [bx + 3, 48]], RS); f.linha(px, py + 7, bx - 3, 40, RL); }
    }
    function capa(c) {
      c.poli([[2, 132], [6, 112], [20, 102], [40, 98], [56, 98], [76, 102], [90, 112], [94, 132]], CAPA);
      c.poli([[58, 98], [76, 102], [90, 112], [94, 132], [70, 132]], CAPAS);
    }
    function orelhas(c) {
      c.par([[24, 60], [9, 49], [14, 68], [25, 75]], V); c.poli([[71, 60], [86, 49], [81, 68], [70, 75]], VS); c.poli([[22, 62], [13, 54], [16, 66], [22, 70]], VS);
      c.elipse(15, 71, 1.6, 2.4, '#e8b838'); c.elipse(80, 71, 1.6, 2.4, '#b8841c');
    }
    const frente = () => {
      const f = folha(), c = folha();
      cabelo(f); capa(c);
      c.poli([[41, 86], [55, 86], [58, 108], [38, 108]], V); c.poli([[48, 90], [56, 86], [58, 108], [48, 108]], VS); c.poli([[41, 90], [55, 90], [52, 97], [44, 97]], VS);
      c.poli([[22, 132], [28, 112], [38, 105], [58, 105], [68, 112], [74, 132]], 'jaqueta'); c.poli([[54, 105], [58, 105], [68, 112], [74, 132], [58, 132]], 'jaquetaSombra');
      c.poli([[40, 104], [56, 104], [48, 119]], V); c.poli([[49, 104], [56, 104], [48, 119]], VS);
      c.linha(48, 119, 48, 132, '#4a2c18'); for (let i = 0; i < 4; i++) c.linha(43 + i * 1.6, 118 + i * 4, 53 - i * 1.2, 118 + i * 4, '#f0dca8');
      c.poli([[12, 108], [27, 102], [36, 108], [30, 118], [14, 119]], 'jaquetaLuz'); c.poli([[84, 108], [69, 102], [60, 108], [66, 118], [82, 119]], '#80582c');
      c.linha(13, 118, 30, 117, 'jaquetaSombra', 1, 2); c.linha(66, 117, 83, 118, '#4e3018', 1, 2);
      for (const [x, y] of [[18, 112], [25, 109], [25, 114], [71, 114], [71, 109], [78, 112]]) { c.ponto(x, y, '#f4e4b0'); c.ponto(x + 1, y, '#c8a860'); }
      c.linha(30, 103, 48, 108, '#d8a838', 1, 2); c.linha(48, 108, 66, 103, '#a87820', 1, 2); c.elipse(48, 109, 4, 4, '#d8a838'); c.elipse(48, 109, 2.6, 2.6, '#3ad0e0'); c.ponto(47, 108, '#ffffff');
      orelhas(c);
      c.poli(CABECA, V);
      c.poli([[62, 42], [70, 48], [74, 58], [72, 72], [67, 83], [58, 92], [52, 95], [48, 95], [58, 87], [63, 76], [61, 64], [66, 54]], VS);
      c.poli([[27, 68], [32, 74], [35, 84], [40, 92], [33, 87], [28, 80]], VS); c.poli([[28, 62], [33, 70], [27, 68]], VL);
      c.contorno(N); f.por(c);
      f.poli([[25, 49], [34, 46], [62, 46], [71, 49], [72, 54], [62, 51], [34, 51], [24, 54]], '#c89434'); f.poli([[58, 46], [62, 46], [71, 49], [72, 54], [62, 51], [58, 51]], '#8a5c1c');   // tiara
      f.linha(25, 55, 34, 52, N); f.linha(34, 52, 62, 52, N); f.linha(62, 52, 72, 55, N); f.linha(25, 48, 34, 45, N); f.linha(62, 45, 71, 48, N);
      const fr = folha();
      fr.poli([[36, 38], [47, 38], [39, 49]], R); fr.poli([[46, 38], [58, 38], [54, 48]], R); fr.poli([[53, 38], [58, 38], [54, 48]], RS); fr.contorno(N);
      fr.cada((x, y) => y < 40 ? null : y < 43 && x > 33 && x < 63 ? (x > 54 ? RS : R) : undefined);
      f.por(fr);
      f.elipse(48, 50, 3.5, 3.8, N); f.elipse(48, 50, 2.5, 2.8, '#3ad0e0'); f.ponto(47, 49, '#ffffff');
      f.linha(49, 68, 51, 76, VS); f.linha(51, 76, 47, 78, N); f.ponto(46, 77, N);
      return f.m;
    };
    const costas = () => {
      const f = folha(), c = folha(), h = folha();
      capa(c); for (const x of [26, 40]) c.linha(x + 4, 106, x - 4, 131, CAPAS);
      orelhas(c);
      c.poli([[41, 86], [55, 86], [58, 102], [38, 102]], VS); c.poli(CABECA, V); c.poli([[62, 42], [70, 48], [74, 58], [72, 72], [67, 83], [58, 92], [50, 95], [60, 80]], VS);
      c.poli([[34, 98], [62, 98], [60, 103], [36, 103]], '#d8a838'); c.contorno(N); f.por(c);
      for (const [px, py, bx] of ME) h.poli([[px, py], [px + 4, py + 9], [bx + 9, 52], [bx - 9, 52], [px - 2, py + 12]], R);
      h.poli([[28, 46], [68, 46], [66, 76], [59, 70], [54, 90], [48, 78], [42, 91], [37, 71], [30, 77]], R); h.contorno(N);
      h.cada((x, y, v) => v === R && x > 52 ? RS : undefined); for (const [px, py, bx] of ME) h.linha(px, py + 8, bx, 60, N);
      f.por(h);
      f.letras('FOX', 31, 106, '#f0c850', 2);
      return f.m;
    };
    return montar('aventura', {
      traco: N, frente, costas, rosa: ['#e23c98', '#9a2470', '#ff86c4'],
      paleta: { pele: '#5cae6e', peleSombra: '#33755a', peleLuz: '#8cd08e', jaqueta: '#a06a38', jaquetaLuz: '#b88a4c', jaquetaSombra: '#6e4424', camiseta: '#7a2a3e' },
      cidade: noite => noite ? [['overlay', 'rgba(90,30,150,.7)', 'rgba(200,60,120,.6)']] : [['color', 'rgba(96,50,150,.7)', 'rgba(240,140,80,.75)'], ['screen', 'rgba(70,36,120,.6)', 'rgba(210,110,60,.5)']],
      luzes: [[30, 30], [38, 19], [47, 14], [57, 18], [66, 30], [43, 33], [55, 34]],
      rosto(f, p) {
        const FORMA = [[26, 62], [34, 59], [43, 66], [40, 72], [31, 71]], sobe = p.susto ? -3 : 0, leve = p.susto || p.bracos || p.rindo;   // sobrancelha de bravo só em repouso
        for (const s of [0, 1]) {
          const X = lado(s);
          olho(f, FORMA.map(([x, y]) => [X(x), y]), s ? 59 : 37, 66, { traco: N, tampa: s ? VS : V, branco: s ? '#e8dcc0' : '#fbf4e0', iris: '#e89a20', rx: 3.6, ry: 4.2 }, p);
          if (p.abertura === 1) { f.linha(X(25), 61 + sobe, X(34), 59 + sobe, N, 1, 2); f.linha(X(34), 59 + sobe, X(44), 66 + sobe, N, 1, 2); f.linha(X(31), 72, X(40), 72, N); }
          f.poli([[26, 56], [35, 54], [45, leve ? 55 : 61], [44, leve ? 57 : 63], [34, 57], [26, 59]].map(([x, y]) => [X(x), y + sobe]), RS);
        }
        if (p.boca) bocaAberta(f, p.boca, 48, 85, N);
        else if (p.susto) { f.linha(41, 86, 55, 86, N, 1, 5); f.linha(42, 87, 54, 87, '#fffbe8', 1, 3); for (let x = 44; x < 54; x += 3) f.linha(x, 87, x, 89, N); }   // dentes cerrados
        else { f.linha(38, 85, 47, 87, N); f.linha(47, 87, 59, 82, N, 1, 2); f.linha(60, 81, 60, 83, N); f.poli([[52, 87], [56, 86], [54, 91]], '#fffbe8'); f.linha(45, 91, 50, 91, VS); }
        if (p.roupa.includes('o')) aros(f, [36, 59], 66, 10, '#e8c050');
      },
      antenas(f, k) {
        const a = folha();
        for (const s of [0, 1]) { const X = lado(s), q = X(13) + k; a.curva([[X(27), 49], [X(11), 42], [q, 20]], s ? VS : V, 2); a.elipse(q, 14, 4.5, 4.5, 'bola'); a.elipse(q + 1.5, 15.5, 2.5, 2.5, '#c88a1c'); a.ponto(q - 2, 12, '#fff6cc'); a.ponto(q - 1, 12, '#fff6cc'); }
        a.contorno(N); f.por(a);
      },
      porCima(f, p) {                                // o alfinete mágico some quando as mãos estão ocupadas
        if (p.ocupado || p.bracos || p.costas) return;
        const g = folha(), m = folha(), aceso = p.brilho;
        g.linha(84, 34, 84, 131, '#dff8ff', 2); g.linha(86, 34, 86, 131, '#86b8d0');
        g.elipse(85, 27, 7, 7, aceso ? '#ffb0e0' : '#ff5ab0'); g.elipse(87, 29, 4.5, 4.5, aceso ? '#ff5ab0' : '#b82880'); g.elipse(82.5, 24, 2, 2, '#ffffff');
        g.contorno(N);
        m.poli([[76, 108], [91, 107], [93, 121], [78, 123]], V); m.poli([[84, 122], [93, 121], [92, 132], [80, 132]], '#8a5a30'); m.poli([[87, 107], [91, 107], [93, 121], [88, 122]], VS);
        for (const y of [111, 115, 119]) m.linha(77, y, 88, y - 0.6, N);
        m.contorno(N); g.por(m); f.por(g);
        if (aceso) for (const [x, y] of [[74, 22], [75, 34], [93, 18], [93, 37]]) { f.linha(x - 1, y, x + 1, y, '#ffd0f0'); f.linha(x, y - 1, x, y + 1, '#ffd0f0'); }
      },
    });
  })();

  // ---------- Art déco: formas geométricas, poucas linhas, luz de um lado só ----------
  const deco = (() => {
    const N = '#0c0814', CABECA = [[32, 43], [64, 43], [71, 49], [74, 59], [72, 73], [66, 85], [57, 94], [51, 97], [45, 97], [39, 94], [30, 85], [24, 73], [22, 59], [25, 49]];
    function cabelo(f) {                             // um arranha-céu em degraus
      for (const [x, y] of [[46, 1], [39, 8], [32, 16], [26, 26]]) { const l = x === 46 ? 3 : 5; f.par([[x, y + 4], [x + l / 2, y], [x + l, y + 4], [x + l, 50], [x + 2, 50]], R); }
      f.poli([[48, 1], [50, 5], [50, 50], [46, 50], [46, 5]], RL);
      f.cada((x, y, c) => c && x > 50 ? RS : undefined);
      for (const x of [38, 45, 50, 57]) f.linha(x, 10 + Math.abs(x - 47.5) * 0.9, x, 48, N);
    }
    function terno(f) {
      f.poli([[4, 132], [7, 116], [18, 107], [38, 100], [58, 100], [78, 107], [89, 116], [92, 132]], 'jaqueta');
      f.poli([[7, 116], [18, 107], [33, 102], [16, 112], [11, 132], [4, 132]], '#5a6cae');
    }
    const orelhas = f => { f.par([[23, 58], [11, 48], [15, 67], [24, 73]], VS); f.poli([[22, 60], [14, 53], [17, 65], [23, 69]], V); };
    const frente = () => {
      const f = folha();
      cabelo(f); terno(f);
      f.poli([[39, 86], [57, 86], [60, 106], [36, 106]], VS); f.poli([[39, 86], [47, 86], [45, 106], [36, 106]], V);
      f.poli([[38, 102], [58, 102], [48, 126]], '#8a2248'); f.poli([[38, 102], [47, 102], [48, 126]], 'camiseta');
      f.poli([[34, 99], [39, 102], [47, 126], [44, 131], [30, 106]], 'jaquetaLuz'); f.poli([[62, 99], [57, 102], [49, 126], [52, 131], [66, 106]], '#30365e');
      orelhas(f);
      f.poli(CABECA, V);
      f.poli([[60, 43], [64, 43], [71, 49], [74, 59], [72, 73], [66, 85], [57, 94], [51, 97], [49, 97], [58, 88], [64, 76], [66, 62]], VS); f.poli([[33, 45], [43, 45], [34, 51], [28, 59], [27, 52]], VL);
      f.poli([[43, 42], [53, 42], [50, 55], [46, 55]], R); f.poli([[48, 42], [53, 42], [50, 55], [48, 55]], RS);
      f.poli([[48, 68], [51, 78], [47, 79]], VS);
      f.contorno(N);
      return f.m;
    };
    const costas = () => {
      const f = folha();
      cabelo(f); terno(f); f.poli([[58, 100], [78, 107], [89, 116], [92, 132], [64, 132]], 'jaquetaSombra');
      orelhas(f); f.poli(CABECA, V); f.poli([[60, 43], [64, 43], [71, 49], [74, 59], [72, 73], [66, 85], [57, 94], [49, 97], [60, 80], [66, 62]], VS);
      f.poli([[42, 42], [54, 42], [52, 74], [48, 90], [44, 74]], R); f.poli([[48, 42], [54, 42], [52, 74], [48, 90]], RS);
      f.poli([[32, 103], [38, 96], [58, 96], [64, 103], [58, 107], [38, 107]], 'jaquetaLuz'); f.contorno(N);
      f.letras('FOX', 31, 108, '#f6d464', 2);
      return f.m;
    };
    return montar('deco', {
      traco: N, frente, costas, rosa: ['#d63a94', '#9a2a74', '#f07ab8'],
      paleta: { pele: '#56a872', peleSombra: '#2c6a58', peleLuz: '#7cc48c', jaqueta: '#1c1a30', jaquetaLuz: '#4a5890', jaquetaSombra: '#12101f', camiseta: '#b83a62' },
      cidade: noite => noite ? [['color', 'rgba(110,16,50,.75)', 'rgba(190,60,40,.7)'], ['overlay', 'rgba(120,10,50,.5)', 'rgba(220,70,40,.5)']] : [['color', 'rgba(140,30,70,.85)', 'rgba(236,120,70,.85)'], ['screen', 'rgba(80,16,44,.6)', 'rgba(210,100,60,.5)']],
      luzes: [[28, 33], [35, 24], [42, 16], [52, 15], [59, 24], [66, 33], [47, 30]],
      rosto(f, p) {
        const sobe = p.susto ? -4 : 0, FORMA = [[26, 64], [35, 60], [43, 65], [40, 72], [31, 72]];
        f.linha(27, 56 + sobe, 42, (p.susto ? 54 : 58) + sobe, N, 1, 2); f.linha(54, (p.susto ? 54 : 58) + sobe, 69, 56 + sobe, N, 1, 2);
        for (const s of [0, 1]) {
          const X = lado(s);
          olho(f, FORMA.map(([x, y]) => [X(x), y]), s ? 59 : 37, 66, { traco: N, tampa: s ? VS : V, branco: '#fff4d8', iris: '#e8a02c', rx: 4.2, ry: 4.6 }, p);
          if (p.abertura === 1) { const y = p.susto ? -2 : 0; f.linha(X(26), 63 + y, X(35), 60 + y, N, 1, 2); f.linha(X(35), 60 + y, X(44), 65 + y, N, 1, 2); f.linha(X(31), 73, X(40), 73, VS); }
        }
        if (p.boca) {                                // bocas em ângulo, sem curva
          const a = [4, 8, 8][p.boca - 1], l = p.boca === 3 ? 4 : 8;
          f.poli([[48 - l, 85], [49 + l, 84], [47 + l * 0.6, 85 + a], [49 - l * 0.6, 86 + a]], N); f.poli([[50 - l, 86], [47 + l, 85.5], [46 + l * 0.6, 84 + a], [50 - l * 0.6, 85 + a]], '#6a1430');
          if (p.boca < 3) f.poli([[50, 86], [54, 85], [52, 89]], '#fff4d8');
        } else if (p.susto) { f.elipse(48, 88, 4, 3, N); f.elipse(48, 88, 3, 2, '#6a1430'); }
        else { f.curva([[38, 85], [49, 91], [60, 83]], N); f.linha(60, 83, 62, 82, N); f.poli([[53, 88], [57, 87], [55, 91]], '#fff4d8'); f.linha(45, 92, 51, 92, VS); }
        if (p.roupa.includes('o')) aros(f, [35, 60], 66, 11, '#f6d464', true);
      },
      antenas(f, k) {
        const a = folha();
        for (const s of [0, 1]) { const X = lado(s), q = X(14) + k; a.curva([[X(27), 49], [X(14), 42], [q, 20]], VS, 2); a.poli([[q + 1, 5], [q + 6, 12], [q + 1, 19], [q - 4, 12]], s ? '#c89030' : 'bola'); }
        a.contorno(N); f.por(a);
      },
    });
  })();

  // ---------- Detetive pulp: capa de revista barata, metade do rosto na sombra ----------
  const detetive = (() => {
    const N = '#0c0a12', CABECA = [[30, 44], [66, 44], [73, 52], [74, 62], [70, 75], [62, 88], [54, 95], [42, 95], [34, 88], [26, 75], [22, 62], [23, 52]];
    const ESCURO = { pele: VS, jaqueta: '#3c2616', jaquetaLuz: '#5a3a20', '#d9a763': '#7a5230', '#d8cdb0': '#7a7060', [R]: RS };
    const limite = y => y < 98 ? 52 + Math.sin(y / 7) * 3 - (y > 80 ? (y - 80) / 2 : 0) : 50;
    const sombrear = f => f.cada((x, y, c) => {       // com hachura na passagem
      if (!c || y < 44) return;
      const l = limite(y);
      return (x > l || x > l - 9 && (x + y) % 4 === 0) && ESCURO[c] ? ESCURO[c] : undefined;
    });
    function chapeu(deCostas) {
      const ch = folha();
      ch.poli([[27, 46], [30, 27], [38, 21], [48, 25], [57, 21], [66, 27], [69, 46]], '#6b4528'); ch.poli([[52, 24], [57, 21], [66, 27], [69, 46], [54, 46]], '#33201a'); ch.poli([[31, 29], [38, 23], [36, 40], [30, 42]], '#94643a');
      ch.poli([[27, 40], [69, 40], [70, 47], [26, 47]], '#c02f84'); ch.poli([[53, 40], [69, 40], [70, 47], [53, 47]], '#5c1346');
      ch.poli([[8, 50], [26, 44], [70, 44], [88, 50], [80, 56], [62, 52], [34, 52], [16, 56]], '#7a5030'); ch.poli([[52, 45], [70, 44], [88, 50], [80, 56], [62, 52], [52, 52]], '#33201a');
      if (deCostas) ch.poli([[14, 53], [26, 47], [70, 47], [82, 53], [62, 58], [34, 58]], '#4a3020');
      for (const [px, py, bx] of [[28, 16, 37], [37, 6, 42], [48, 0, 48], [59, 6, 54], [68, 16, 59]]) { ch.poli([[px, py], [bx + 5, 27], [bx - 5, 27]], x => x < 49 ? R : RS); ch.linha(px, py + 3, bx - 1, 22, px < 50 ? RL : N); }
      ch.contorno(N);
      return ch;
    }
    const sobretudo = f => f.poli([[4, 132], [7, 117], [20, 107], [37, 100], [59, 100], [76, 107], [89, 117], [92, 132]], 'jaqueta');
    const ORELHA = [[13, 58], [25, 64], [25, 74], [16, 69]];
    const frente = () => {
      const f = folha();
      f.poli([[39, 86], [57, 86], [60, 112], [36, 112]], VS); sobretudo(f);
      f.poli([[39, 98], [57, 98], [54, 132], [42, 132]], '#d8cdb0'); f.poli([[45, 106], [51, 106], [53, 132], [43, 132]], '#8f1c6b'); f.poli([[44, 101], [52, 101], [50, 108], [46, 108]], '#c02f84');
      f.par(ORELHA, VS);
      f.poli(CABECA, V);
      f.linha(46, 73, 44, 78, VS); f.linha(44, 78, 48, 79, VS);
      f.par([[34, 98], [20, 88], [14, 108], [30, 126], [41, 131]], 'jaquetaLuz'); f.par([[34, 98], [20, 88], [18, 93], [32, 104]], '#d9a763');   // gola levantada
      sombrear(f);
      f.cada((x, y, c) => y >= 50 && y < 58 && c === V ? VS : undefined);       // sombra da aba
      f.por(chapeu()); f.contorno(N);
      return f.m;
    };
    const costas = () => {
      const f = folha();
      f.poli([[39, 86], [57, 86], [60, 104], [36, 104]], VS); sobretudo(f); f.par(ORELHA, VS); f.poli(CABECA, V);
      f.poli([[40, 50], [56, 50], [52, 80], [48, 92], [44, 80]], R);
      f.poli([[28, 106], [32, 88], [64, 88], [68, 106], [48, 110]], 'jaquetaLuz'); sombrear(f);
      f.por(chapeu(true)); f.contorno(N); f.letras('FOX', 31, 110, '#f2c66a', 2);
      return f.m;
    };
    return montar('detetive', {
      traco: N, frente, costas, rosa: ['#e0369a', '#8f1c6b', '#ff8fd0'],
      paleta: { pele: '#58b070', peleSombra: '#1d4a3c', peleLuz: '#86d98c', jaqueta: '#9a6c3a', jaquetaLuz: '#b98548', jaquetaSombra: '#3c2616', camiseta: '#8f1c6b' },
      cidade: noite => noite ? [['color', 'rgba(40,28,24,.9)', 'rgba(150,96,40,.85)'], ['multiply', 'rgba(60,50,60,.4)', 'rgba(200,160,110,.4)']] : [['color', 'rgba(70,50,34,.92)', 'rgba(190,130,60,.9)'], ['screen', 'rgba(50,34,22,.5)', 'rgba(160,104,44,.45)']],
      luzes: [[31, 42], [39, 42], [47, 42], [55, 42], [63, 42]],
      rosto(f, p) {
        const FORMA = [[26, 64], [33, 63], [45, 68], [43, 72], [31, 73], [27, 69]];
        for (const s of [0, 1]) {
          const X = lado(s), y = p.susto ? -4 : 0, b = p.susto ? 62 : 66;
          olho(f, FORMA.map(([a, c]) => [X(a), c]), s ? 59 : 37, 68, { traco: N, tampa: s ? VS : V, branco: s ? '#e2a94a' : '#f6ead0', iris: '#e8931a', rx: 3.6, ry: 4 }, p);
          f.poli([[X(25), 60 + y], [X(34), 59 + y], [X(46), b + y], [X(46), b + 3 + y], [X(33), 63 + y], [X(25), 64 + y]], N);   // sobrancelha pesada
        }
        if (p.boca) bocaAberta(f, p.boca, 48, 85, N, '#4a1020');
        else if (p.susto) { f.elipse(48, 87, 3.6, 3, N); f.elipse(48, 87, 2.4, 1.8, '#4a1020'); }
        else { f.linha(39, 86, 49, 87, N, 1, 2); f.linha(49, 87, 58, 83, N, 1, 2); f.ponto(51, 89, '#f6ead0'); f.ponto(52, 89, '#f6ead0'); }
        if (p.boca < 2 && !p.susto && !p.ocupado) { f.linha(57, 84, 70, 80, '#e8d9b0'); f.linha(69, 80, 71, 79, '#f2c66a', 1, 2); }   // palito
        if (p.roupa.includes('o')) aros(f, [36, 59], 68, 10, '#d8a848');
      },
      antenas(f, k) {                                // saem de trás do chapéu
        const a = folha();
        for (const s of [0, 1]) { const X = lado(s), q = X(11) + k; a.linha(X(25), 41, X(15) + k / 2, 28, VS, 2); a.linha(X(15) + k / 2, 28, q, 15, VS, 2); a.elipse(q, 11, 4, 4, s ? '#a87c24' : 'bola'); }
        a.contorno(N); f.por(a);
      },
    });
  })();

  // ---------- Armadura: metal polido; o visor sobe quando ele fala, come ou se assusta ----------
  const armadura = (() => {
    const N = '#07040f', ROXO = ['#f0dcff', '#b28cf0', '#7a50c4', '#482a86', '#8a58b0'], OURO = ['#fff6c8', '#f8d860', '#d89a28', '#8a5414', '#c07828'];
    const metal = (cx, cy, r, cs) => (x, y) => { const d = ((x - cx) * -0.6 + (y - cy) * -0.8) / r; return cs[d > 0.62 ? 0 : d > 0.22 ? 1 : d > -0.25 ? 2 : d > -0.6 ? 3 : 4]; };
    const VISOR = [[24, 58], [42, 55], [48, 60], [54, 55], [72, 58], [69, 74], [55, 80], [52, 90], [44, 90], [41, 80], [27, 74]];
    function crista(f) {
      for (const [px, py, bx] of [[31, 14, 38], [39, 6, 42], [48, 0, 48], [57, 6, 54], [65, 14, 58]])
        f.poli([[px, py], [bx + 6, 44], [bx - 6, 44]], (x, y) => { const u = (x - bx) / 6 - (px - bx) * (1 - y / 44) / 6; return u < -0.45 ? '#ffe8f8' : u < 0 ? RL : u < 0.5 ? R : RS; });
    }
    function ombros(f) {
      const o = folha();
      for (const cx of [13, 82]) {
        o.elipse(cx, 114, 20, 19, metal(cx, 114, 20, ROXO));
        o.cada((x, y, c) => c && Math.abs(Math.hypot((x - cx) / 20, (y - 114) / 19) - 0.72) < 0.035 ? '#2a1650' : undefined);
        o.elipse(cx, 122, 4, 4, metal(cx, 122, 4, OURO));
      }
      o.contorno(N); f.por(o);
    }
    function casco() {
      const c = folha();
      c.elipse(47.5, 66, 30, 32, metal(47.5, 66, 32, ROXO)); c.poli([[34, 90], [62, 90], [57, 103], [39, 103]], x => x < 44 ? ROXO[1] : x < 54 ? ROXO[2] : ROXO[3]);
      for (const cx of [19, 76]) { c.elipse(cx, 68, 6, 9, metal(cx, 68, 8, OURO)); c.elipse(cx, 68, 3, 5, '#3a2410'); c.linha(cx - 1, 65, cx - 1, 71, '#4fe0d8'); }
      return c;
    }
    const tronco = f => f.poli([[24, 132], [28, 104], [68, 104], [72, 132]], x => x < 36 ? ROXO[1] : x < 54 ? ROXO[2] : ROXO[3]);
    const frente = () => {
      const f = folha();
      crista(f); tronco(f);
      f.poli([[34, 106], [62, 106], [56, 124], [40, 124]], (x, y) => y < 109 ? OURO[0] : x < 46 ? OURO[1] : x < 56 ? OURO[2] : OURO[3]);
      f.elipse(48, 115, 5, 5, '#0c3a48'); f.elipse(48, 115, 4, 4, '#4fe0d8'); f.elipse(47, 113, 1.5, 1.5, '#ffffff');
      f.poli([[28, 96], [68, 96], [72, 106], [24, 106]], (x, y) => y < 99 ? '#d8dcec' : y < 103 ? '#8a90a8' : '#4a4e68');
      ombros(f);
      const c = casco();
      c.poli([[43, 34], [53, 34], [51, 52], [45, 52]], x => x < 46 ? RL : x < 50 ? R : RS);
      c.poli(VISOR.map(([x, y]) => [48 + (x - 48) * 1.08, 71 + (y - 71) * 1.13]), N);
      for (const y of [94, 97]) c.linha(43, y, 52, y, N);
      c.contorno(N); f.por(c);
      return f.m;
    };
    const costas = () => {
      const f = folha(), c = casco(), j = folha();
      crista(f); tronco(f); ombros(f);
      c.poli([[43, 34], [53, 34], [51, 88], [45, 88]], x => x < 46 ? RL : x < 50 ? R : RS);
      for (const y of [78, 82, 86]) { c.linha(33, y, 41, y, N); c.linha(54, y, 62, y, N); }
      c.contorno(N); f.por(c);
      for (const x of [35, 60]) { j.elipse(x, 118, 8, 13, metal(x, 118, 12, OURO)); j.elipse(x, 118, 3, 6, '#4fe0d8'); }   // mochila a jato
      j.contorno(N); f.por(j);
      return f.m;
    };
    return montar('armadura', {
      traco: N, frente, costas, rosa: ['#e0369a', '#8f1c6b', '#ff8fd0'],
      paleta: { pele: '#b28cf0', peleSombra: '#7a50c4', peleLuz: '#f0dcff', jaqueta: '#7a50c4', jaquetaLuz: '#b28cf0', jaquetaSombra: '#482a86', camiseta: '#d89a28' },   // mãos de luva
      cidade: noite => noite ? [['color', 'rgba(8,70,90,.8)', 'rgba(20,130,120,.8)'], ['overlay', 'rgba(0,60,90,.4)', 'rgba(20,150,130,.5)']] : [['color', 'rgba(10,90,110,.8)', 'rgba(40,160,140,.8)'], ['screen', 'rgba(6,54,66,.6)', 'rgba(50,150,130,.5)']],
      luzes: [[33, 45], [40, 41], [56, 41], [63, 45]],
      rosto(f, p) {
        const aberto = p.aberto || p.boca || p.susto || p.bracos, c = folha(), mascara = folha();
        mascara.poli(VISOR, 1);
        c.poli(VISOR, aberto ? (x, y) => x > 60 - (y - 55) * 0.15 ? '#2f7a50' : '#56b472' : (x, y) => ['#0e5a64', '#0c4c58', '#0a404c', '#083642', '#062c38'][Math.min(4, Math.floor((y - 55) / 7))]);
        const cores = aberto ? { traco: N, tampa: '#2f7a50', branco: '#f4ecd0', iris: '#e8a020', rx: 4, ry: 4.2 } : { traco: '#8ff0d8', tampa: '#0a404c', branco: '#baf6dc', iris: '#f8c840', pupila: '#07242c', rx: 4, ry: 4 };
        for (const s of [0, 1]) { const X = lado(s); olho(c, [[28, 64], [36, 61], [44, 67], [42, 72], [33, 72]].map(([x, y]) => [X(x), y]), s ? 59 : 37, 67, cores, p); }
        if (p.boca) { const [rx, ry] = [[4, 1.5], [4, 3], [3, 3]][p.boca - 1]; c.elipse(48, 82 + ry / 2, rx, ry, N); c.elipse(48, 82 + ry / 2, rx - 1, ry - 0.6, '#6a1430'); }
        else if (p.susto) c.elipse(48, 83, 2.6, 2.6, N);
        else { const cor = aberto ? N : '#8ff0c0'; c.linha(44, 83, 49, 84, cor); c.linha(49, 84, 52, 82, cor); }
        if (p.roupa.includes('o')) {                   // no foco, a mira do visor
          for (const [x, q] of [[28, 1], [67, -1]]) { c.linha(x, 61, x + 5 * q, 61, '#4fe0d8'); c.linha(x, 61, x, 65, '#4fe0d8'); }
          c.linha(45, 76, 50, 76, '#4fe0d8');
        }
        if (!aberto) { c.poli([[27, 60], [33, 59], [29, 72], [28, 72]], '#4fe0d8'); c.poli([[64, 58], [66, 58], [61, 76], [59, 76]], '#2a98a4'); }
        f.cada((x, y) => mascara.m[y][x] && c.m[y][x] ? c.m[y][x] : undefined);
        if (aberto) {                                  // vidro levantado, na testa
          const v = folha();
          v.poli([[23, 46], [41, 41], [48, 45], [55, 41], [73, 46], [74, 55], [55, 51], [48, 55], [41, 51], [22, 55]], (x, y) => (x + y) % 19 < 3 ? '#8ff0e8' : x < 48 ? '#2a98a4' : '#14606c');
          v.contorno(N); f.por(v);
        }
      },
      antenas(f, k) {
        const a = folha();
        for (const s of [0, 1]) {
          const b = lado(s)(12), q = b + k, raiz = lado(s)(24);
          a.linha(raiz, 50, b, 38, '#8a90a8', 3); a.linha(raiz, 50, b, 38, '#d8dcec'); a.linha(b, 38, q, 22, '#8a90a8', 3); a.linha(b, 38, q, 22, '#d8dcec');
          a.elipse(b + 1, 38, 3, 3, OURO[2]); a.elipse(q + 1, 16, 5, 5, metal(q + 1, 16, 5, ['#ffffff', '#c8fff8', '#4fe0d8', '#1f8a98', '#2fb0b8']));
        }
        a.contorno(N); f.por(a);
      },
    });
  })();

  return { anime, aventura, deco, detetive, armadura };
})();
if (typeof module !== 'undefined') module.exports = Estilos;
