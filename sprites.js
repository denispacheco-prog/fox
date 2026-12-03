'use strict';
// Fox em matrizes de pixels. Cada célula guarda o nome de uma cor (não a cor em
// si), então trocar o visual é só trocar a paleta, sem redesenhar os quadros.
const Sprites = (() => {
  const W = 96, H = 132;

  const PALETA = {
    contorno: '#07040c',
    pele: '#4fae6a', peleSombra: '#2f7a50', peleLuz: '#86d98c',
    moicano: '#e0369a', moicanoSombra: '#8f1c6b', moicanoLuz: '#ff7fca',
    jaqueta: '#23212e', jaquetaLuz: '#454259', jaquetaSombra: '#15131c',
    camiseta: '#6d1f3d',
    metal: '#b9c0cc', metalSombra: '#6f7684',
    olho: '#e8e4c8', iris: '#e0a21a', pupila: '#120a18',
    boca: '#3a1226', bola: '#f0d040',
    havaiana: '#b5472f', havaianaLuz: '#d9683a', havaianaSombra: '#7a2c22', flor: '#f0d890', folha: '#2f8f6a',
    fio: '#1f5a3c', luz0: '#ffd84a', luz1: '#ff4a4a', luz2: '#5ad0ff', apagada: '#4a3a2a',
    cachecol: '#c79a2c', cachecolSombra: '#2a6a86',
  };

  function nova() { return Array.from({ length: H }, () => new Array(W).fill(null)); }
  function ponto(m, x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && x < W && y >= 0 && y < H) m[y][x] = c;
  }
  function elipse(m, cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) ponto(m, x, y, c);
  }
  function poligono(m, pts, c) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let dentro = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) dentro = !dentro;
      }
      if (dentro) ponto(m, x, y, c);
    }
  }
  function linha(m, x0, y0, x1, y1, c, g = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++)
      for (let k = 0; k < g; k++) ponto(m, x0 + (x1 - x0) * i / n + k, y0 + (y1 - y0) * i / n, c);
  }
  const espelho = pts => pts.map(([x, y]) => [95 - x, y]);

  function corpo() {
    const m = nova();
    // Moicano em leque, atrás da cabeça
    const pontas = [[25, 23, 34], [33, 10, 37], [41, 3, 41], [48, 0, 47], [55, 4, 53], [63, 11, 58], [71, 24, 61]];
    for (const [px, py, bx] of pontas) {
      poligono(m, [[px, py], [bx + 7, 48], [bx - 7, 48]], 'moicanoSombra');
    }
    for (const [px, py, bx] of pontas) {
      poligono(m, [[px, py + 1], [bx + 4, 48], [bx - 4, 48]], 'moicano');
      linha(m, px, py + 5, bx - 1, 36, 'moicanoLuz');
    }
    // Pescoço e jaqueta
    poligono(m, [[39, 86], [57, 86], [59, 112], [37, 112]], 'peleSombra');
    poligono(m, [[6, 132], [8, 118], [18, 109], [36, 102], [60, 102], [78, 109], [88, 118], [90, 132]], 'jaqueta');
    poligono(m, [[37, 102], [59, 102], [54, 132], [42, 132]], 'camiseta');
    poligono(m, [[39, 98], [57, 98], [48, 112]], 'peleSombra');
    for (const f of [p => p, espelho]) {
      poligono(m, f([[37, 97], [30, 104], [31, 118], [42, 131], [45, 131], [38, 110]]), 'jaquetaLuz');
      poligono(m, f([[8, 118], [13, 113], [18, 132], [6, 132]]), 'jaquetaSombra');
    }
    // Tachinhas
    for (const [x, y] of [[14, 114], [20, 110], [26, 107], [33, 107], [34, 113], [37, 119], [22, 120], [22, 126], [28, 123]])
      for (const X of [x, 94 - x]) {
        ponto(m, X, y, 'metal'); ponto(m, X + 1, y, 'metal');
        ponto(m, X, y + 1, 'metalSombra'); ponto(m, X + 1, y + 1, 'metalSombra');
      }
    // Orelhas pontudas
    for (const f of [p => p, espelho]) {
      poligono(m, f([[23, 60], [10, 54], [15, 68], [25, 75]]), 'peleSombra');
      poligono(m, f([[23, 63], [14, 58], [18, 67], [24, 71]]), 'pele');
    }
    linha(m, 15, 69, 15, 74, 'metal'); linha(m, 80, 69, 80, 74, 'metal');
    // Cabeça: larga em cima, queixo fino
    const cabeca = [[33, 42], [63, 42], [71, 49], [74, 60], [71, 73], [63, 86], [54, 94], [42, 94], [33, 86], [25, 73], [22, 60], [25, 49]];
    poligono(m, cabeca, 'peleSombra');
    poligono(m, cabeca.map(([x, y]) => [x * 0.94 + 2, y * 0.96 + 1.5]), 'pele');
    poligono(m, [[34, 45], [45, 44], [38, 50], [29, 56], [29, 50]], 'peleLuz');
    // Raiz do moicano, nariz, pintas
    poligono(m, [[43, 38], [53, 38], [51, 52], [48, 55], [45, 52]], 'moicano');
    ponto(m, 46, 76, 'peleSombra'); ponto(m, 50, 76, 'peleSombra');
    for (const [x, y] of [[30, 79], [33, 82], [66, 78], [63, 81]]) ponto(m, x, y, 'peleSombra');
    return m;
  }

  // Antenas com bolinhas e alfinetes; k (-1, 0, 1) é o balanço da ponta.
  function antenas(m, k) {
    for (const s of [0, 1]) {
      const X = x => s ? 95 - x : x;
      const meio = k / 2;
      linha(m, X(29), 48, X(17) + meio, 34, 'peleSombra', 2);
      linha(m, X(17) + meio, 34, X(13) + k, 18, 'peleSombra', 2);
      elipse(m, X(13) + k, 14, 4, 4, 'bola');
      ponto(m, X(13) + k - 1, 12, 'olho');
      for (const [ax, ay, peso] of [[15, 24, k], [17, 31, meio], [23, 40, 0]]) {
        const giro = k * (ay < 35 ? 1 : 0);      // o alfinete também balança
        linha(m, X(ax - 5) + peso, ay + 2 + giro, X(ax + 5) + peso, ay - 1 - giro, 'metal');
        elipse(m, X(ax - 5) + peso, ay + 2 + giro, 1, 1, 'metalSombra');
      }
    }
  }

  // 0 = sorriso torto com um dente; 1 a 3 = falando
  function boca(m, k) {
    if (k === 0) {
      linha(m, 40, 84, 50, 86, 'boca', 2); linha(m, 50, 86, 57, 82, 'boca', 2);
      ponto(m, 52, 87, 'olho'); ponto(m, 53, 87, 'olho'); ponto(m, 52, 88, 'olho');
    } else {
      const [rx, ry] = [[7, 2], [6, 4], [4, 4]][k - 1];
      elipse(m, 48, 85, rx, ry, 'boca');
      if (k !== 3) for (const x of [45, 46, 50, 51]) ponto(m, x, 86 - ry, 'olho');
    }
  }

  // abertura: 1 = aberto, 0.5 = meio fechado, 0 = fechado
  function olhos(m, abertura, dx, dy, susto) {
    for (const s of [0, 1]) {
      const cx = s ? 60 : 35, dir = s ? -1 : 1;
      for (let y = -8; y <= 8; y++) for (let x = -10; x <= 10; x++) {
        const yi = y - x * dir * 0.25;            // amêndoa inclinada
        const r = (x / 10) ** 2 + (yi / 7.5) ** 2;
        if (r > 1) continue;
        const tampa = -8 + (1 - abertura) * 16;
        const X = cx + x, Y = 65 + y;
        if (yi < tampa) { ponto(m, X, Y, yi > tampa - 1.5 ? 'contorno' : 'peleSombra'); continue; }
        ponto(m, X, Y, r > 0.8 ? 'contorno' : 'olho');
        const d = (x - dx) ** 2 + (y - dy) ** 2;
        if (r <= 0.8 && d <= (susto ? 12 : 25)) ponto(m, X, Y, d <= (susto ? 3 : 7) ? 'pupila' : 'iris');
      }
      if (abertura === 1) { ponto(m, cx + dx - 2, 63 + dy, 'olho'); ponto(m, cx + dx - 1, 63 + dy, 'olho'); ponto(m, cx + dx - 2, 62 + dy, 'olho'); }
      if (abertura === 0) linha(m, cx - 8, 66 - dir * 2, cx + 8, 66 + dir * 2, 'contorno', 1);
      // Sobrancelha
      linha(m, cx - 8, 55 - dir * 2, cx + 8, 55 + dir * 2, 'moicanoSombra', 2);
    }
  }

  function contornar(m) {
    const r = m.map(l => l.slice());
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (m[y][x]) continue;
      if ((m[y][x - 1]) || (m[y][x + 1]) || (m[y - 1] && m[y - 1][x]) || (m[y + 1] && m[y + 1][x])) r[y][x] = 'contorno';
    }
    return r;
  }

  // Braços para cima (k = 1 ou 2, acenando)
  function bracos(m, k) {
    if (!k) return;
    for (const s of [0, 1]) {
      const X = x => s ? 95 - x : x, f = k === 1 ? 0 : 3;
      poligono(m, [[X(7), 128], [X(20), 116], [X(10 + f), 92], [X(1 + f), 94]], 'jaquetaLuz');
      elipse(m, X(5 + f), 88, 5, 5, 'pele');
      for (const p of [-4, 0, 4]) linha(m, X(5 + f + p), 86, X(5 + f + p), 79, 'pele', 2);
    }
  }

  function costas() {
    const m = corpo();
    poligono(m, [[33, 42], [63, 42], [71, 49], [74, 60], [71, 73], [63, 86], [54, 94], [42, 94], [33, 86], [25, 73], [22, 60], [25, 49]], 'peleSombra');
    poligono(m, [[34, 43], [62, 43], [69, 50], [71, 60], [68, 72], [60, 84], [53, 91], [43, 91], [36, 84], [28, 72], [25, 60], [27, 50]], 'pele');
    poligono(m, [[42, 38], [54, 38], [53, 70], [50, 90], [46, 90], [43, 70]], 'moicano');
    poligono(m, [[46, 40], [50, 40], [49, 84], [47, 84]], 'moicanoSombra');
    poligono(m, [[30, 103], [38, 97], [58, 97], [66, 103], [66, 132], [30, 132]], 'jaqueta');
    poligono(m, [[34, 101], [39, 96], [57, 96], [62, 101], [58, 105], [38, 105]], 'jaquetaLuz');
    [...'FOX'].forEach((l, i) => FONTE[l].forEach((b, y) => {
      for (let x = 0; x < 5; x++) if (b >> (4 - x) & 1) for (const e of [0, 1]) for (const g of [0, 1]) ponto(m, 31 + i * 12 + x * 2 + e, 112 + y * 2 + g, 'moicanoLuz');
    }));
    return m;
  }

  // Roupas: h = havaiana, n/N = pisca-pisca (duas fases), c = cachecol, o = óculos (podem se somar)
  const TROCA = { jaqueta: 'havaiana', jaquetaLuz: 'havaianaLuz', jaquetaSombra: 'havaianaSombra' };
  const FLORES = [[14, 121], [24, 114], [27, 127], [38, 123], [57, 123], [68, 127], [71, 114], [81, 121]];
  function vestirHavaiana(m) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = m[y][x];
      if (TROCA[c]) m[y][x] = TROCA[c];
      else if (y > 100 && (c === 'metal' || c === 'metalSombra')) m[y][x] = 'havaianaLuz';
    }
    const pano = (x, y, c) => { if (m[y] && /^havaiana/.test(m[y][x] || '')) m[y][x] = c; };
    for (const [x, y] of FLORES) {
      for (const [i, j] of [[0, -2], [0, 2], [-2, 0], [2, 0], [-1, -1], [1, 1], [-1, 1], [1, -1], [0, -1], [0, 1], [-1, 0], [1, 0]]) pano(x + i, y + j, 'flor');
      pano(x, y, 'bola');
      for (const i of [3, 4]) { pano(x + i, y + i - 1, 'folha'); pano(x + i, y + i, 'folha'); }
    }
  }
  function vestirCachecol(m, deCostas) {
    poligono(m, [[35, 93], [61, 93], [66, 104], [30, 104]], 'cachecol');
    if (!deCostas) poligono(m, [[52, 102], [62, 102], [64, 128], [54, 128]], 'cachecol');
    for (let y = 93; y < 129; y++) for (let x = 28; x < 68; x++)
      if (m[y][x] === 'cachecol' && (y < 103 ? x % 8 < 3 : y % 8 < 3)) m[y][x] = 'cachecolSombra';
    if (!deCostas) for (let x = 54; x < 64; x += 2) linha(m, x, 128, x, 131, 'cachecol');
  }
  function vestirOculos(m) {
    for (const cx of [35, 60]) for (let y = -10; y <= 10; y++) for (let x = -13; x <= 13; x++) {
      const borda = Math.max(Math.abs(x) - 12, Math.abs(y) - 9);      // armação quadrada, cantos cortados
      if (borda > 0 || Math.abs(x) + Math.abs(y) > 19) continue;
      if (borda === 0 || Math.abs(x) + Math.abs(y) >= 18) ponto(m, cx + x, 65 + y, 'contorno');
      else if (Math.abs(x) === 11 || Math.abs(y) === 8) ponto(m, cx + x, 65 + y, 'metalSombra');
    }
    linha(m, 47, 63, 48, 63, 'contorno', 1);
    linha(m, 22, 62, 17, 60, 'contorno', 1); linha(m, 73, 62, 78, 60, 'contorno', 1);
  }
  function vestirLuzes(m, fase) {
    const cabelo = (x, y) => m[y] && /^moicano/.test(m[y][x] || '');
    const lampadas = [];
    for (const [y0, x0, x1] of [[20, 37, 59], [30, 33, 63], [40, 30, 66]])
      for (let x = x0; x <= x1; x++) {
        const y = y0 + Math.round(Math.sin((x - x0) / (x1 - x0) * Math.PI) * 4);
        if (!cabelo(x, y)) continue;
        m[y][x] = 'fio';
        if ((x - x0) % 7 === 3) lampadas.push([x, y + 1]);
      }
    lampadas.forEach(([x, y], k) => {
      const cor = (k + fase) % 2 ? 'apagada' : 'luz' + k % 3;
      for (let j = 0; j < 4; j++) for (let i = -1; i <= 1; i++) ponto(m, x + i, y + j, cor);
    });
  }

  const base = corpo();
  let baseCostas = null;
  function quadro({ abertura = 1, dx = 0, dy = 0, antena = 0, boca: b = 0, susto = 0, bracos: br = 0, costas: c = 0, roupa = '' } = {}) {
    const m = nova();
    antenas(m, antena);
    bracos(m, br);
    const corpoAtual = c ? (baseCostas = baseCostas || costas()) : base;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (corpoAtual[y][x]) m[y][x] = corpoAtual[y][x];
    if (roupa.includes('h')) vestirHavaiana(m);
    if (roupa.includes('c')) vestirCachecol(m, c);
    if (/n/i.test(roupa)) vestirLuzes(m, roupa.includes('N') ? 1 : 0);
    if (!c) { olhos(m, abertura, dx, dy, susto); boca(m, b); if (roupa.includes('o')) vestirOculos(m); }
    return contornar(m);
  }

  // Fox pequeno, de corpo inteiro, que passeia em cima da TV
  const MINI_CORPO = ['......M.M.......', '.B...MMMMM...B..', '..A..MmMmM..A...', '...A.MMMMM.A....', '....PPPPPPP.....', '...PPPPPPPPP....', '.PPPOOPPPOOPPP..', '..PPOKPPPOKPP...', '...PPPPPPPPP....', '....PPbbbPP.....', '.....PPPPP......', '......PPP.......', '....JJCCCJJ.....', '...JJsCCCsJJ....', '...JJJCCCJJJ....', '...JsJJCJJsJ....', '...PJJJJJJJP....', '....JJJJJJJ.....'];
  const MINI_PERNAS = [['.....JJ.JJ......', '.....JJ.JJ......', '.....JJ.JJ......', '....JJJ.JJJ.....'], ['.....JJJJJ......', '....JJ...JJ.....', '....JJ...JJ.....', '...JJJ...JJJ....']];
  const MINI_CORES = { M: 'moicano', m: 'moicanoLuz', B: 'bola', A: 'peleSombra', P: 'pele', O: 'olho', K: 'pupila', b: 'boca', J: 'jaquetaLuz', C: 'camiseta', s: 'metal' };
  function mini(ctx, x, y, passo, cores, roupa) {
    const paleta = roupa.includes('h') ? { ...cores, jaquetaLuz: cores.havaiana } : cores;
    [...MINI_CORPO, ...MINI_PERNAS[passo]].forEach((l, j) => {
      for (let i = 0; i < l.length; i++) if (l[i] !== '.') { ctx.fillStyle = paleta[MINI_CORES[l[i]]]; ctx.fillRect(x + i, y + j, 1, 1); }
    });
if (/n/i.test(roupa)) [[6, 2], [9, 1], [7, 0], [8, 3]].forEach(([i, j], k) => { if ((k + (roupa.includes('N') ? 1 : 0)) % 2) { ctx.fillStyle = cores['luz' + k % 3]; ctx.fillRect(x + i, y + j, 1, 1); } });
    if (roupa.includes('c')) { ctx.fillStyle = cores.cachecol; ctx.fillRect(x + 5, y + 11, 6, 2); }
  }

  // Fonte 5 × 7, só maiúsculas. Cada letra ocupa 6 × 10: 2 linhas de acento em
  // cima, 7 de letra e 1 para a cedilha.
  const FONTE = {};
  for (const l of `A0E11111F111111 B1E11111E11111E C0E11101010110E D1E11111111111E E1F10101E10101F F1F10101E101010 G0E11101711110E H1111111F111111 I0E04040404040E J0702020202120C K11121418141211 L1010101010101F M111B1515111111 N11191513111111 O0E11111111110E P1E11111E101010 Q0E11111115120D R1E11111E141211 S0F10100E01011E T1F040404040404 U1111111111110E V11111111110A04 W11111115151B11 X11110A040A1111 Y11110A04040404 Z1F01020408101F 00E11131519110E 1040C040404040E 20E11010608101F 30E11010601110E 402060A121F0202 51F101E0101110E 60608101E11110E 71F010204080808 80E11110E11110E 90E11110F01020C °0C12120C000000 .00000000000C0C ,000000000C0408 !04040404040004 ?0E110102040004 -0000001F000000 :000C0C000C0C00 %18190204081303 '04040800000000 "0A0A0000000000 /01010204081010 (02040808080402 )08040202020408 $040F140E051E04 +0004041F040400 &0C12140815120D ;000C0C000C0408`.split(' '))
    FONTE[l[0]] = l.slice(1).match(/../g).map(h => parseInt(h, 16));
  const ACENTOS = { '\u0301': [2, 4], '\u0300': [8, 4], '\u0302': [4, 10], '\u0303': [13, 22] };
  function texto(ctx, t, x, y, cor, e) {
    ctx.fillStyle = cor;
    const fila = (bits, px, py) => { for (let k = 0; k < 5; k++) if (bits >> (4 - k) & 1) ctx.fillRect(px + k * e, py, e, e); };
    for (const ch of t.toUpperCase()) {
      const [letra, ac] = ch.normalize('NFD');
      (FONTE[letra] || []).forEach((b, i) => fila(b, x, y + (2 + i) * e));
      if (ac === '\u0327') fila(4, x, y + 9 * e);
      else if (ACENTOS[ac]) ACENTOS[ac].forEach((b, i) => fila(b, x, y + i * e));
      x += 6 * e;
    }
  }

  // Desenha só trechos contínuos da mesma cor, para gastar menos chamadas.
  function desenhar(ctx, m, x0, y0, paleta) {
    for (let y = 0; y < m.length; y++) {
      for (let x = 0; x < W;) {
        const c = m[y][x]; let f = x + 1;
        while (f < W && m[y][f] === c) f++;
        if (c) { ctx.fillStyle = paleta[c]; ctx.fillRect(x0 + x, y0 + y, f - x, 1); }
        x = f;
      }
    }
  }
  return { W, H, PALETA, quadro, texto, mini, desenhar };
})();
