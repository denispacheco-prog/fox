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
    // Boca: sorriso torto com um dente
    linha(m, 40, 84, 50, 86, 'boca', 2); linha(m, 50, 86, 57, 82, 'boca', 2);
    ponto(m, 52, 87, 'olho'); ponto(m, 53, 87, 'olho'); ponto(m, 52, 88, 'olho');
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

  // abertura: 1 = aberto, 0.5 = meio fechado, 0 = fechado
  function olhos(m, abertura, dx, dy) {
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
        if (r <= 0.8 && d <= 25) ponto(m, X, Y, d <= 7 ? 'pupila' : 'iris');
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

  const base = corpo();
  function quadro({ abertura = 1, dx = 0, dy = 0, antena = 0 } = {}) {
    const m = nova();
    antenas(m, antena);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (base[y][x]) m[y][x] = base[y][x];
    olhos(m, abertura, dx, dy);
    return contornar(m);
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
  return { W, H, PALETA, quadro, desenhar };
})();
