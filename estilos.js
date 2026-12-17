'use strict';
// O Fox desenhado por outros artistas. Cada estilo tem o mesmo tamanho do Fox normal
// (96 x 132) e aceita as mesmas poses, então as ações e os jogos funcionam com todos.
//   paleta      pele, peleSombra, peleLuz, jaqueta... (as mãos das ações usam estas cores)
//   moicanos    cores do moicano: rosa, azul (chuva), laranja (calor), roxo (noite)
//   cidade(noite)   [modo, cor de cima, cor de baixo] que tinge São Paulo, uma camada por linha
//   quadro(pose)    matriz de cores: nome da paleta ou cor direta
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
          if (dentro) m[y][x] = c;
        }
      },
      par(pts, c) { f.poli(pts, c); f.poli(pts.map(([x, y]) => [96 - x, y]), c); },      // dos dois lados
      elipse(cx, cy, rx, ry, c) {
        for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
          if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) ponto(x, y, c);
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
      quadro({ abertura = 1, dx = 0, dy = 0, antena = 0, boca: b = 0, susto = 0, bracos: br = 0, costas: c = 0, roupa = '' } = {}) {
        let f;
        if (br) { f = folha(); bracos(f, br); f.por({ m: pronta(c ? 'animeCostas' : 'anime', c ? costas : frente) }); } else f = folha(pronta(c ? 'animeCostas' : 'anime', c ? costas : frente));
        if (!c) {
          olhos(f, { abertura, dx, dy, susto, bracos: br });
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

  return { anime };
})();
if (typeof module !== 'undefined') module.exports = Estilos;
