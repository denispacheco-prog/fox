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
    vidro: '#16323e', vidroLuz: '#bfe8f0', vidroBorda: '#8fb8c8',
    pelo: '#e8d8b0', peloSombra: '#b8a47a', couro: '#4a2c18', lente: '#3fa6c8', lenteLuz: '#d8f4ff', ouro: '#e0b040',
    visor: '#3a0c36', visorOlho: '#f0a0d8', visorLuz: '#ffd6f2',
    cobre: '#b8642c', cobreLuz: '#f0a05a', cobreSombra: '#6e3418', latao: '#e8c050', lataoSombra: '#8a6418',
    avental: '#3f6a3a', aventalSombra: '#26442a', frasco: '#d8f0e8', planta: '#5aa84a', ipe: '#f6d030', rosa: '#ff7fca',
    capacete: '#e0b020', capaceteLuz: '#f8e070', capaceteSombra: '#9a7410', faixa: '#14121c',
  };
  // Cores da jaqueta em cada traje: jaqueta, luz, sombra, camiseta
  const TRAJES = {
    astronauta: ['#c8ccd6', '#eef0f4', '#8a92a0', '#e07a2a'],
    piloto: ['#6a4026', '#8a5a36', '#40261a', '#3a4a2a'],
    mecanico: ['#2f5a6a', '#4a7f90', '#1c3a46', '#2f5a6a'],
    escafandro: ['#7a735c', '#9a9276', '#4e4a3a', '#7a735c'],
    botanico: ['#d8cba4', '#f0e6c8', '#a8996e', '#e8dcb8'],
    mago: ['#3a2c7a', '#5a48b0', '#241a50', '#1c1440'],
    otaku: ['#e05a8a', '#ff8ab0', '#a03060', '#d04a7c'],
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
  function olhos(m, abertura, dx, dy, susto, rindo) {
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
      if (abertura === 0 && rindo) for (let x = -8; x <= 8; x++) for (const j of [0, 1]) ponto(m, cx + x, 62 + (x / 8) ** 2 * 5 + j, 'contorno');
      else if (abertura === 0) linha(m, cx - 8, 66 - dir * 2, cx + 8, 66 + dir * 2, 'contorno', 1);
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

  // As tachinhas da jaqueta somem nos trajes que não são de couro.
  function semTachinhas(m) {
    const tachinha = c => c === 'metal' || c === 'metalSombra';
    for (let y = 101; y < H; y++) for (let x = 0; x < W; x++)
      if (tachinha(m[y][x])) { let i = x - 1; while (i > 0 && tachinha(m[y][i])) i--; m[y][x] = m[y][i] || 'jaqueta'; }   // pinta com o pano ao lado
  }
  // Astronauta: aquário de vidro com o moicano dentro; as antenas atravessam.
  const ANTENA = ['peleSombra', 'bola', 'olho', 'metal', 'metalSombra', 'pele', 'jaquetaLuz'];   // e as mãos, ao acenar
  function vestirAstronauta(m, deCostas) {
    semTachinhas(m);
    for (let y = 0; y < 96; y++) for (let x = 0; x < W; x++) {
      const d = ((x - 48) / 41) ** 2 + ((y - 50) / 49) ** 2;
      if (d > 1) continue;
      const c = m[y][x];
      if (d > 0.9) { if (!ANTENA.includes(c)) m[y][x] = 'vidroBorda'; continue; }
      const giro = Math.atan2(y - 50, x - 48);
      if (d > 0.55 && d < 0.75 && giro > -2.7 && giro < -1.95) m[y][x] = 'vidroLuz';   // reflexo
      else if (!c) m[y][x] = 'vidro';
    }
    for (const [x, y] of [[71, 26], [72, 27], [73, 28]]) ponto(m, x, y, 'vidroLuz');
    for (let x = 26; x <= 70; x++) {                // anel do pescoço
      ponto(m, x, 95, 'metalSombra');
      for (let y = 96; y < 100; y++) ponto(m, x, y, 'metal');
      ponto(m, x, 100, 'metalSombra');
    }
    if (deCostas) {                                 // mochila de oxigênio
      for (let y = 105; y < 131; y++) for (let x = 28; x < 69; x++) ponto(m, x, y, y === 105 || x === 28 ? 'metal' : 'metalSombra');
      for (const x of [37, 59]) { elipse(m, x, 117, 6, 9, 'metal'); elipse(m, x, 117, 4, 7, 'camiseta'); }   // cilindros
      linha(m, 43, 112, 53, 112, 'metal'); linha(m, 43, 122, 53, 122, 'metal');
      return;
    }
    for (let y = 112; y < 124; y++) for (let x = 40; x < 57; x++) ponto(m, x, y, 'metalSombra');   // painel do peito
    for (const [x, cor] of [[43, 'luz1'], [48, 'luz0'], [53, 'luz2']]) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) ponto(m, x + i, 115 + j, cor);
    linha(m, 42, 120, 54, 120, 'metal');
    for (let x = 16; x < 28; x++) ponto(m, x, 117, 'camiseta');       // listras na manga
    for (let x = 68; x < 80; x++) ponto(m, x, 117, 'camiseta');
  }
  // Piloto: jaqueta de aviador com gola de pelo, óculos de voo na testa e brevê.
  function vestirPiloto(m, deCostas) {
    semTachinhas(m);
    const golas = deCostas ? [[[30, 99], [66, 99], [64, 108], [32, 108]]]
      : [[[18, 110], [37, 99], [43, 104], [39, 114], [26, 118]], espelho([[18, 110], [37, 99], [43, 104], [39, 114], [26, 118]])];
    for (const g of golas) poligono(m, g, 'pelo');
    for (let y = 95; y < 120; y++) for (let x = 0; x < W; x++) if (m[y][x] === 'pelo' && (x * 3 + y) % 5 === 0) m[y][x] = 'peloSombra';
    const cabeca = c => /^(pele|moicano)/.test(c || '');
    for (let y = 45; y < 49; y++) for (let x = 18; x < 78; x++) if (cabeca(m[y][x])) m[y][x] = 'couro';   // tira
    if (deCostas) return;
    for (const cx of [38, 58]) {
      elipse(m, cx, 46, 7, 6, 'couro');
      elipse(m, cx, 46, 5, 4, 'lente');
      ponto(m, cx - 2, 44, 'lenteLuz'); ponto(m, cx - 1, 44, 'lenteLuz'); ponto(m, cx - 2, 45, 'lenteLuz');
    }
    linha(m, 62, 120, 78, 120, 'ouro'); linha(m, 64, 121, 76, 121, 'ouro'); linha(m, 67, 122, 73, 122, 'ouro');
    ponto(m, 70, 119, 'ouro'); ponto(m, 70, 123, 'ouro');
  }
  // Visor: faixa de vidro escuro sobre os olhos, com um brilho que passa.
  const PELO_VISOR = { olho: 'visorOlho', pele: 'visor', peleSombra: 'visor', peleLuz: 'visor', moicanoSombra: 'visor' };
  function vestirVisor(m, fase) {
    const s = fase < 0 ? 0 : 74 + fase * 15;       // -1: sem brilho
    for (let x = 19; x <= 76; x++) {
      const k = ((x - 47.5) / 28) ** 2, topo = 55 + Math.round(k * 3), base = 74 - Math.round(k * 2);
      for (let y = topo; y <= base; y++) {
        const c = m[y][x];
        if (y === topo || y === base) { m[y][x] = 'metal'; continue; }
        if (c === 'pupila' || c === 'iris' || c === 'contorno') continue;
        m[y][x] = (x + y - s) >= 0 && (x + y - s) < 3 && c !== 'olho' ? 'visorLuz' : PELO_VISOR[c] || 'visor';
      }
    }
    for (const x of [17, 75]) for (let y = 61; y < 69; y++) for (let i = 0; i < 4; i++) ponto(m, x + i, y, 'metalSombra');
  }
  // Capacete de moto aberto, com um rasgo para o moicano passar.
  const CABECA = [[33, 42], [63, 42], [71, 49], [74, 60], [71, 73], [63, 86], [54, 94], [42, 94], [33, 86], [25, 73], [22, 60], [25, 49]];
  function vestirMoto(m, deCostas) {
    const casco = nova();
    poligono(casco, CABECA.map(([x, y]) => [48 + (x - 48) * 1.2, 60 + (y - 60) * 1.16]), 'capacete');
    for (let y = 0; y < (deCostas ? 88 : 79); y++) for (let x = 0; x < W; x++) {
      if (!casco[y][x]) continue;
      const c = m[y][x];
      if (/^moicano/.test(c || '') && x > 41 && x < 55 && y < 46) continue;   // o rasgo
      const rosto = ((x - 48) / 22) ** 2 + ((y - 75) / 19) ** 2;
      if (!deCostas && rosto < 1) continue;
      const borda = !casco[y][x - 1] || !casco[y][x + 1] || !casco[y - 1][x] || !casco[y + 1][x];
      m[y][x] = borda || (!deCostas && rosto < 1.15) || x > 68 ? 'capaceteSombra'
        : (x === 38 || x === 39 || x === 57 || x === 58) && y < 56 ? 'faixa'
        : x < 34 && y < 62 ? 'capaceteLuz' : 'capacete';
    }
    if (!deCostas) for (let x = 25; x <= 71; x++) {                      // viseira levantada
      const k = Math.round(((x - 48) / 23) ** 2 * 4);
      for (let y = 42 + k; y <= 51 + k; y++)
        m[y][x] = y === 42 + k || y === 51 + k ? 'faixa' : (x + y) % 23 < 2 || (x + y) % 23 === 4 ? 'vidroLuz' : 'visor';
    }
    if (!deCostas) for (const f of [p => p, espelho]) {                   // jugular
      const [[x0, y0], [x1, y1]] = f([[27, 80], [39, 93]]);
      linha(m, x0, y0, x1, y1, 'faixa', 2);
    }
  }
  // Mecânico: macacão com zíper, bolso com chave inglesa, crachá e graxa no rosto.
  function vestirMecanico(m, deCostas) {
    semTachinhas(m);
    if (deCostas) return;
    for (let y = 103; y < H; y++) ponto(m, 48, y, y % 3 ? 'metal' : 'metalSombra');
    for (let y = 114; y < 126; y++) for (let x = 20; x < 33; x++) ponto(m, x, y, y === 114 || x === 20 || x === 32 || y === 125 ? 'jaquetaSombra' : 'jaqueta');
    linha(m, 25, 106, 25, 114, 'metal', 2); elipse(m, 26, 105, 3, 2, 'metal'); ponto(m, 26, 104, 'jaqueta');
    for (let y = 112; y < 118; y++) for (let x = 62; x < 76; x++) ponto(m, x, y, 'olho');
    linha(m, 64, 114, 73, 114, 'boca'); linha(m, 64, 116, 70, 116, 'boca');
    for (const [x, y] of [[64, 79], [66, 80], [65, 81], [67, 78]]) ponto(m, x, y, 'contorno');
  }

  // Escafandro retrô-futurista: bolha d'água com o rosto à mostra (os peixinhos vêm do Lofi),
  // peitoral de latão e mangueira de ar. As antenas atravessam a bolha.
  const AGUA = ['rgba(110,215,230,.4)', 'rgba(60,170,200,.48)', 'rgba(25,110,155,.6)'], CAUSTICA = 'rgba(210,250,255,.55)';
  function vestirEscafandro(m, deCostas) {
    semTachinhas(m);
    const cx = 48, cy = 50, rx = 41, ry = 49, dentro = (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    const cheio = (x, y) => m[y] && m[y][x] && !/^rgba/.test(m[y][x]);
    const borda = [];
    for (let y = 1; y < 100; y++) for (let x = 1; x < W - 1; x++)
      if (!m[y][x] && dentro(x, y) <= 0.9 && (cheio(x - 1, y) || cheio(x + 1, y) || cheio(x, y - 1) || cheio(x, y + 1))) borda.push([x, y]);
    for (const [x, y] of borda) m[y][x] = 'contorno';
    for (let y = 1; y < 100; y++) for (let x = 0; x < W; x++) {
      const d = dentro(x, y);
      if (d > 1) continue;
      const c = m[y][x], ang = Math.atan2(y - cy, x - cx);
      if (d > 0.9) { if (!ANTENA.includes(c)) m[y][x] = ang > -2.6 && ang < -1.6 ? '#c8f6fa' : y > cy + ry * 0.3 ? '#2a7f96' : '#68c4d4'; continue; }
      if (d > 0.62 && d < 0.74 && ang > -2.7 && ang < -2.0) { m[y][x] = '#e8feff'; continue; }   // reflexo
      if (c) continue;
      const t = (y - cy + ry) / (2 * ry);
      m[y][x] = t < 0.45 && y % 4 === 0 && (x + Math.round(Math.sin(y * 0.7) * 3)) % 7 < 2 ? CAUSTICA : AGUA[t < 0.32 ? 0 : t < 0.7 ? 1 : 2];
    }
    for (const [x, y, r] of [[22, 70, 2], [19, 60, 1], [25, 50, 1], [72, 30, 1], [76, 74, 1]]) {
      if (r > 1) { for (const [i, j] of [[-1, -2], [0, -2], [-2, -1], [1, -1], [-2, 0], [1, 0], [-1, 1], [0, 1]]) ponto(m, x + i, y + j, '#d8fbff'); ponto(m, x - 1, y - 1, '#ffffff'); }
      else { ponto(m, x, y, '#d8fbff'); ponto(m, x + 1, y, '#d8fbff'); }
    }
    // Peitoral de latão com rebites
    poligono(m, [[12, 122], [20, 104], [36, 96], [60, 96], [76, 104], [84, 122], [66, 127], [30, 127]], 'latao');
    poligono(m, [[12, 122], [20, 104], [26, 101], [22, 112], [30, 127]], 'lataoSombra');
    poligono(m, espelho([[12, 122], [20, 104], [26, 101], [22, 112], [30, 127]]), 'lataoSombra');
    for (let k = 0; k < 9; k++) { const x = 22 + k * 6.5, y = 117 + Math.round(Math.abs(k - 4) ** 1.4 / 1.6); ponto(m, x, y, 'cobreSombra'); ponto(m, x + 1, y, 'cobreSombra'); }
    for (let x = 26; x <= 70; x++) {                // a gola de latão, onde a bolha rosqueia
      ponto(m, x, 95, 'lataoSombra');
      for (let y = 96; y < 100; y++) ponto(m, x, y, x % 7 === 0 && y === 97 ? 'cobreSombra' : 'latao');
      ponto(m, x, 100, 'lataoSombra');
    }
    // Mangueira de ar, sanfonada, saindo pelo lado direito
    elipse(m, 84, 78, 4, 4, 'lataoSombra'); elipse(m, 84, 78, 3, 3, 'latao'); ponto(m, 83, 77, '#f8e8a0');   // o engate na bolha
    for (let i = 2; i <= 16; i++) {
      const t = i / 16, x = 84 + t * 11, y = 78 + t * t * 34;
      for (let j = -2; j <= 2; j++) ponto(m, x, y + j, i % 3 ? 'faixa' : 'metalSombra');
    }
  }
  // Mago: chapéu pontudo com a ponta caída, aba larga, faixa dourada com lua; manto de estrelas.
  const CHAPEU = ['#2a1a60', '#4a2f9a', '#6a4fc8'];
  const estrela = (m, x, y, c) => { ponto(m, x, y, c); ponto(m, x - 1, y, c); ponto(m, x + 1, y, c); ponto(m, x, y - 1, c); ponto(m, x, y + 1, c); };
  function vestirMago(m, deCostas) {
    semTachinhas(m);
    const fica = c => ANTENA.includes(c) && c !== 'pele' && c !== 'jaquetaLuz';
    const cone = [[25, 42], [71, 42], [64, 28], [60, 16], [62, 8], [70, 4], [78, 6], [74, 1], [64, 0], [54, 4], [47, 14], [36, 28]];
    const tmp = nova(); poligono(tmp, cone, 1);
    for (let y = 0; y < 44; y++) for (let x = 0; x < W; x++) if (/^moicano/.test(m[y][x] || '')) m[y][x] = null;   // o moicano fica dentro do chapéu
    for (let y = 0; y < 44; y++) for (let x = 0; x < W; x++) if (tmp[y][x] && !fica(m[y][x])) {
      const lado = x - (48 + (y < 20 ? (20 - y) * 0.5 : 0));
      m[y][x] = lado < -11 + y * 0.12 ? CHAPEU[0] : lado > 6 ? CHAPEU[1] : CHAPEU[2];
    }
    for (let y = 36; y < 52; y++) for (let x = 6; x < 91; x++) {                 // a aba
      const d = ((x - 48) / 42) ** 2 + ((y - 44) / 6) ** 2;
      if (d > 1 || fica(m[y][x])) continue;
      m[y][x] = y > 45 ? CHAPEU[0] : d > 0.8 ? CHAPEU[1] : CHAPEU[2];
    }
    for (let x = 27; x <= 69; x++) for (let y = 36; y <= 39; y++) if (!fica(m[y][x])) m[y][x] = y === 39 ? '#a87a20' : '#e8c050';   // faixa
    if (!deCostas) {
      elipse(m, 48, 37, 4, 4, '#f6e8a0'); elipse(m, 50, 36, 3, 3, CHAPEU[1]);       // a lua na faixa
      for (const [x, y] of [[44, 24], [56, 30], [52, 12], [36, 34], [62, 6]]) estrela(m, x, y, '#f0d040');
      ponto(m, 75, 3, '#f0d040');
    }
    if (deCostas) return;
    for (let y = 100; y < H; y++) for (let x = 0; x < W; x++)                    // estrelinhas no manto
      if (/^jaqueta/.test(m[y][x]) && ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0) % 47 === 0) ponto(m, x, y, y % 2 ? '#f0d040' : '#f6e8a0');
    linha(m, 26, 124, 70, 124, '#a87a20', 2); linha(m, 26, 123, 70, 123, '#e8c050');   // o cinto de corda
    elipse(m, 48, 106, 4, 4, '#e8c050'); elipse(m, 49, 105, 3, 3, 'camiseta'); ponto(m, 46, 106, '#fff8c0');   // broche de lua
    linha(m, 44, 125, 42, 133, '#e8c050'); linha(m, 52, 125, 54, 133, '#e8c050');    // as pontas do cinto
  }
  // Otaku: moletom com capuz de orelhinhas caído nas costas, headset no pescoço,
  // óculos redondos e um gatinho estampado no peito.
  function vestirOtaku(m, deCostas) {
    semTachinhas(m);
    const capuz = nova(); poligono(capuz, [[18, 104], [24, 92], [36, 88], [60, 88], [72, 92], [78, 104]], 1);
    for (let y = 80; y < 106; y++) for (let x = 0; x < W; x++) if (capuz[y][x] && !m[y][x]) m[y][x] = capuz[y - 1] && !capuz[y - 1][x] ? 'jaquetaLuz' : 'jaquetaSombra';
    if (deCostas) for (const s of [0, 1]) { const X = x => s ? 96 - x : x; poligono(m, [[X(30), 104], [X(26), 92], [X(38), 100]], 'jaquetaSombra'); poligono(m, [[X(30), 102], [X(28), 95], [X(35), 100]], 'rosa'); }   // as orelhinhas do capuz
    if (deCostas) return;
    for (let x = 30; x <= 66; x++) { const y = Math.round(103 - ((x - 48) / 18) ** 2 * 5); for (let j = 0; j < 3; j++) ponto(m, x, y + j, j === 2 ? '#2a2438' : 'faixa'); }   // o headset no pescoço
    for (const x of [28, 68]) { elipse(m, x, 99, 6, 7, 'faixa'); elipse(m, x, 99, 4, 5, '#2a2438'); elipse(m, x, 99, 2, 3, '#4fe0d8'); ponto(m, x - 1, 97, '#c8fff8'); }
    linha(m, 42, 104, 41, 120, '#f0f0f0'); linha(m, 54, 104, 55, 120, '#f0f0f0');      // cordões do capuz
    for (const x of [40, 54]) { ponto(m, x, 121, 'faixa'); ponto(m, x + 1, 121, 'faixa'); ponto(m, x, 122, 'faixa'); ponto(m, x + 1, 122, 'faixa'); }
    const gato = ['.X.....X.', 'XXX...XXX', 'XXXXXXXXX', 'XOXXXXXOX', 'XXXXwXXXX', '.XXXXXXX.'];   // estampa: carinha de gato
    gato.forEach((l, j) => [...l].forEach((c, i) => { if (c !== '.') ponto(m, 44 + i, 112 + j, c === 'O' ? 'faixa' : c === 'w' ? 'rosa' : '#f8f0f4'); }));
    linha(m, 22, 128, 74, 128, 'jaquetaSombra');                                   // o bolso canguru
    for (const cx of [35, 60]) for (let y = -12; y <= 12; y++) for (let x = -12; x <= 12; x++) {   // óculos redondos
      const r = Math.sqrt(x * x + y * y * 1.15);
      if (r > 10 && r <= 12) ponto(m, cx + x, 64 + y, '#1a1424');
      else if (r > 7 && r < 8.2 && x < -2 && y < -3) ponto(m, cx + x, 64 + y, '#e8f8ff');
    }
    linha(m, 46, 61, 49, 61, '#1a1424', 2); linha(m, 24, 62, 18, 59, '#1a1424', 2); linha(m, 71, 62, 77, 59, '#1a1424', 2);
  }
  // Botânico apotecário: camisa de linho, avental verde com bolso (lupa e lápis),
  // bandoleira de frascos e um raminho de ipê no moicano.
  function vestirBotanico(m, deCostas) {
    semTachinhas(m);
    // raminho preso no moicano, do lado direito
    linha(m, 58, 40, 66, 24, 'folha', 1);
    for (const [x, y, l] of [[60, 34, 1], [63, 28, -1], [65, 25, 1]]) { elipse(m, x + l * 3, y, 2, 1, 'planta'); ponto(m, x + l * 4, y - 1, 'folha'); }
    for (const [i, j] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) ponto(m, 67 + i, 22 + j, 'ipe');
    ponto(m, 67, 22, 'contorno');
    if (deCostas) { poligono(m, [[30, 106], [34, 104], [66, 124], [62, 127]], 'couro'); return; }   // a alça da bandoleira
    // Avental
    poligono(m, [[30, 108], [66, 108], [70, 132], [26, 132]], 'avental');
    poligono(m, [[30, 108], [34, 108], [31, 132], [26, 132]], 'aventalSombra');
    linha(m, 33, 108, 39, 99, 'couro', 2); linha(m, 62, 108, 56, 99, 'couro', 2);       // alças
    for (let y = 119; y < 129; y++) for (let x = 52; x < 64; x++) ponto(m, x, y, y === 119 ? 'aventalSombra' : 'avental');   // bolso
    linha(m, 52, 119, 52, 128, 'aventalSombra'); linha(m, 63, 119, 63, 128, 'aventalSombra');
    elipse(m, 56, 114, 4, 4, 'latao'); elipse(m, 56, 114, 2, 2, 'lente'); ponto(m, 55, 113, 'lenteLuz');   // lupa
    linha(m, 57, 118, 57, 121, 'couro', 2);
    linha(m, 61, 113, 61, 121, 'ipe', 1); ponto(m, 61, 112, 'boca');                    // lápis
    // Bandoleira com frascos coloridos, do ombro esquerdo para o quadril direito
    linha(m, 18, 110, 46, 131, 'couro', 3);
    for (const [x, y, cor] of [[21, 107, 'luz2'], [29, 113, 'rosa'], [37, 119, 'planta']]) {
      for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) ponto(m, x + i, y + j, j < 2 ? 'couro' : i === 0 || i === 4 || j === 7 ? 'frasco' : j < 4 ? 'frasco' : cor);
      ponto(m, x + 1, y + 4, 'olho');
    }
    // Mangas dobradas
    for (const x of [10, 79]) for (let y = 124; y < 127; y++) linha(m, x, y, x + 7, y, y === 125 ? 'jaquetaSombra' : 'jaquetaLuz');
  }

  const base = corpo();
  let baseCostas = null;
  // Códigos da roupa (podem se somar): h havaiana, n/N pisca-pisca, c cachecol, o óculos,
  // a astronauta, e escafandro, b botânico, p piloto, v visor (v0-v5: o brilho passando), m capacete de moto, k mecânico.
  function quadro({ abertura = 1, dx = 0, dy = 0, antena = 0, boca: b = 0, susto = 0, bracos: br = 0, costas: c = 0, roupa = '', rindo = 0 } = {}) {
    const m = nova();
    antenas(m, antena);
    bracos(m, br);
    const corpoAtual = c ? (baseCostas = baseCostas || costas()) : base;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (corpoAtual[y][x]) m[y][x] = corpoAtual[y][x];
    if (roupa.includes('h')) vestirHavaiana(m);
    if (roupa.includes('p')) vestirPiloto(m, c);
    if (roupa.includes('k')) vestirMecanico(m, c);
    if (roupa.includes('c')) vestirCachecol(m, c);
    if (/n/i.test(roupa)) vestirLuzes(m, roupa.includes('N') ? 1 : 0);
    if (roupa.includes('m')) vestirMoto(m, c);
    if (!c) {
      olhos(m, abertura, dx, dy, susto, rindo); boca(m, b);
      if (roupa.includes('o')) vestirOculos(m);
      const v = /v(\d?)/.exec(roupa);
      if (v) vestirVisor(m, v[1] ? +v[1] : -1);
    }
    if (roupa.includes('b')) vestirBotanico(m, c);
    if (roupa.includes('a')) vestirAstronauta(m, c);
    if (roupa.includes('e')) vestirEscafandro(m, c);
    if (roupa.includes('w')) vestirMago(m, c);
    if (roupa.includes('j')) vestirOtaku(m, c);
    return contornar(m);
  }

  // Fox pequeno, de corpo inteiro, que passeia em cima da TV
  const MINI_CORPO = ['......M.M.......', '.B...MMMMM...B..', '..A..MmMmM..A...', '...A.MMMMM.A....', '....PPPPPPP.....', '...PPPPPPPPP....', '.PPPOOPPPOOPPP..', '..PPOKPPPOKPP...', '...PPPPPPPPP....', '....PPbbbPP.....', '.....PPPPP......', '......PPP.......', '....JJCCCJJ.....', '...JJsCCCsJJ....', '...JJJCCCJJJ....', '...JsJJCJJsJ....', '...PJJJJJJJP....', '....JJJJJJJ.....'];
  const MINI_PERNAS = [['.....JJ.JJ......', '.....JJ.JJ......', '.....JJ.JJ......', '....JJJ.JJJ.....'], ['.....JJJJJ......', '....JJ...JJ.....', '....JJ...JJ.....', '...JJJ...JJJ....']];
  const MINI_CORES = { M: 'moicano', m: 'moicanoLuz', B: 'bola', A: 'peleSombra', P: 'pele', O: 'olho', K: 'pupila', b: 'boca', J: 'jaquetaLuz', C: 'camiseta', s: 'metal' };
  function mini(ctx, x, y, passo, cores, roupa) {
    const paleta = roupa.includes('h') ? { ...cores, jaquetaLuz: cores.havaiana } : cores;
    const visor = roupa.includes('v'), moto = roupa.includes('m');
    [...MINI_CORPO, ...MINI_PERNAS[passo]].forEach((l, j) => {
      for (let i = 0; i < l.length; i++) {
        let c = MINI_CORES[l[i]];
        if (!c) continue;
        if (visor && (j === 6 || j === 7) && i > 1 && i < 13) c = l[i] === 'O' ? 'visorOlho' : 'visor';
        if (moto && l[i] === 'P' && (j < 6 || (j < 9 && (i < 3 || i > 11)))) c = j === 5 ? 'visor' : 'capacete';
        ctx.fillStyle = paleta[c]; ctx.fillRect(x + i, y + j, 1, 1);
      }
    });
    const P = (i, j, c) => { ctx.fillStyle = cores[c]; ctx.fillRect(x + i, y + j, 1, 1); };
    if (roupa.includes('a')) for (let j = -1; j < 12; j++) for (let i = -1; i < 16; i++) {   // aquário
      const d = Math.hypot(i - 7, j - 5.5);
      if (d > 6.4 && d < 7.4 && (MINI_CORPO[j] || '')[i] !== 'P') P(i, j, 'vidroBorda');
    }
    if (roupa.includes('e')) for (let j = -1; j < 12; j++) for (let i = -1; i < 16; i++) {   // capacete de cobre
      const d = Math.hypot(i - 7, j - 6), c = (MINI_CORPO[j] || '')[i];
      if (d > 6 && d < 7.6 && c !== 'M' && c !== 'm') P(i, j, d < 6.8 ? 'cobre' : 'cobreSombra');
    }
    if (roupa.includes('b')) { P(10, 0, 'ipe'); P(9, 1, 'planta'); for (let i = 5; i < 10; i++) P(i, 15 + (i > 7), 'avental'); }
    if (roupa.includes('j')) for (const [i, j, l, c] of [[4, 12, 8, '#e05a8a'], [4, 13, 8, '#e05a8a'], [3, 14, 10, '#e05a8a'], [6, 11, 4, '#1a1a22'], [5, 7, 1, '#2a2438'], [10, 7, 1, '#2a2438']]) { ctx.fillStyle = c; ctx.fillRect(x + i, y + j, l, 1); }   // moletom e óculos
    if (roupa.includes('w')) for (const [i, j, l, c] of [[3, 3, 10, '#4a2f9a'], [5, 2, 6, '#6a4fc8'], [5, 3, 6, '#e8c050'], [6, 1, 4, '#4a2f9a'], [7, 0, 2, '#4a2f9a'], [9, -1, 2, '#4a2f9a']]) { ctx.fillStyle = c; ctx.fillRect(x + i, y + j, l, 1); }   // chapéu de mago
    if (roupa.includes('p')) { for (let i = 4; i < 11; i++) P(i, 4, 'couro'); P(5, 4, 'lente'); P(9, 4, 'lente'); }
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
        if (c) { ctx.fillStyle = paleta[c] || c; ctx.fillRect(x0 + x, y0 + y, f - x, 1); }
        x = f;
      }
    }
  }
  return { W, H, PALETA, TRAJES, quadro, texto, mini, desenhar };
})();
