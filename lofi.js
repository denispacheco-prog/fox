'use strict';
// Cena lofi: o Fox de perfil, sentado à mesa perto da janela, num quarto à noite ou de
// dia, digitando num teclado holográfico. Quando fala com você, vira a cabeça (a de
// frente, a de sempre, vem do app). Usa a mesma paleta de nomes do sprites.js.
const Lofi = (() => {
  const nova = (l, a) => Array.from({ length: a }, () => new Array(l).fill(null));
  function ponto(m, x, y, c) { x = Math.round(x); y = Math.round(y); if (y >= 0 && y < m.length && x >= 0 && x < m[0].length) m[y][x] = c; }
  function elipse(m, cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) ponto(m, x, y, c);
  }
  function poligono(m, pts, c) {
    for (let y = 0; y < m.length; y++) for (let x = 0; x < m[0].length; x++) {
      let d = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) d = !d;
      }
      if (d) ponto(m, x, y, c);
    }
  }
  function linha(m, x0, y0, x1, y1, c, g = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let i = 0; i <= n; i++) for (let k = 0; k < g; k++) ponto(m, x0 + (x1 - x0) * i / n + k, y0 + (y1 - y0) * i / n, c);
  }
  function contornar(m) {
    const r = m.map(l => l.slice());
    for (let y = 0; y < m.length; y++) for (let x = 0; x < m[0].length; x++) {
      if (m[y][x]) continue;
      if (m[y][x - 1] || m[y][x + 1] || (m[y - 1] && m[y - 1][x]) || (m[y + 1] && m[y + 1][x])) r[y][x] = 'contorno';
    }
    return r;
  }
  const HAVAIANA = { jaqueta: 'havaiana', jaquetaLuz: 'havaianaLuz', jaquetaSombra: 'havaianaSombra', metal: 'havaianaLuz', metalSombra: 'havaianaLuz' };
  const tachinha = (m, x, y) => { ponto(m, x, y, 'metal'); ponto(m, x + 1, y, 'metal'); ponto(m, x, y + 1, 'metalSombra'); ponto(m, x + 1, y + 1, 'metalSombra'); };
  const CALCA = '#2a2f4a', CALCA_LUZ = '#3c4466';

  // ---------- O Fox de perfil (olhando para a direita) ----------
  function corpo(roupa, segura) {
    const m = nova(150, 186);
    // pernas: a coxa vai para baixo da mesa
    poligono(m, [[24, 150], [70, 150], [104, 156], [106, 170], [40, 174], [24, 168]], CALCA);
    linha(m, 44, 152, 102, 157, CALCA_LUZ, 1);
    // pescoço
    poligono(m, [[46, 86], [60, 90], [63, 112], [45, 112]], 'peleSombra');
    // jaqueta: costas curvadas à esquerda, peito à direita
    poligono(m, [[30, 104], [48, 99], [64, 103], [74, 116], [81, 134], [83, 160], [24, 160], [19, 132], [23, 113]], 'jaqueta');
    poligono(m, [[23, 113], [30, 104], [36, 108], [29, 160], [24, 160], [19, 132]], 'jaquetaSombra');
    poligono(m, [[62, 103], [68, 106], [65, 118]], 'camiseta');
    poligono(m, [[42, 101], [51, 97], [60, 102], [52, 108]], 'jaquetaLuz');            // gola
    linha(m, 68, 107, 82, 152, 'jaquetaLuz', 2);                                        // a frente aberta
    for (const [x, y] of [[33, 108], [39, 105], [45, 103], [24, 122], [23, 130], [23, 138]]) tachinha(m, x, y);
    // braço da frente: ombro, cotovelo, antebraço até o teclado
    poligono(m, [[38, 108], [55, 105], [76, 144], [63, 152]], 'jaqueta');
    linha(m, 51, 108, 73, 145, 'jaquetaLuz', 2);
    for (const [x, y] of [[46, 112], [51, 120], [56, 128]]) tachinha(m, x, y);
    if (!segura) {
      poligono(m, [[62, 145], [75, 141], [107, 131], [109, 141], [72, 155]], 'jaqueta');
      linha(m, 72, 142, 105, 132, 'jaquetaLuz', 2);
      linha(m, 103, 132, 106, 141, 'jaquetaSombra', 2);
    }
    if (roupa.includes('c')) {                       // cachecol do frio, com a ponta caindo na frente
      poligono(m, [[42, 92], [62, 94], [68, 106], [40, 106]], 'cachecol');
      poligono(m, [[60, 104], [68, 104], [70, 126], [62, 126]], 'cachecol');
      for (let y = 92; y < 127; y++) for (let x = 38; x < 72; x++) if (m[y][x] === 'cachecol' && (y < 105 ? x % 8 < 3 : y % 8 < 3)) m[y][x] = 'cachecolSombra';
    }
    if (roupa.includes('h')) for (const l of m) for (let x = 0; x < l.length; x++) if (HAVAIANA[l[x]]) l[x] = HAVAIANA[l[x]];
    return m;
  }
  function maos(m, k) {
    // mãos espalmadas sobre as teclas: costas da mão chata e três dedos compridos apontando
    // para a frente. k: qual mão levanta um dedo (0 a de trás, 1 a da frente); -1: apoiadas.
    const mao = (x, y, c, sombra, sobe) => {
      poligono(m, [[x, y + 1], [x + 6, y - 1], [x + 14, y], [x + 15, y + 9], [x + 2, y + 10]], c);   // costas da mão
      linha(m, x + 3, y + 7, x + 12, y + 7, sombra);
      [0, 3, 6].forEach((dy, i) => {                                                                   // três dedos, com uma fresta entre eles
        const s = sobe === i ? 2 : 0, fim = x + 23 - i * 2;
        linha(m, x + 15, y + dy, fim, y + dy + 1 - s, c); linha(m, x + 15, y + dy + 1, fim, y + dy + 2 - s, c);
        ponto(m, fim + 1, y + dy + 3 - s, c);                                                         // a ponta curvada na tecla
      });
      linha(m, x + 5, y + 10, x + 10, y + 12, c, 2);                                                   // o polegar
    };
    mao(116, 124, 'peleSombra', 'peleSombra', k === 0 ? 1 : -1);      // a de trás, mais à frente
    if (k !== -2) mao(104, 132, 'pele', 'peleSombra', k === 1 ? 2 : -1);   // -2: a da frente está segurando algo
  }

  // ---------- O que ele segura com a mão da frente: café, celular, jornal ----------
  const DE_LADO = ['cafe', 'celular', 'jornal', 'comida', 'livro', 'videogame', 'fone'];
  const naMao = s => s && s.tipo !== 'fone' ? s : null;   // com o fone ele continua digitando
  const CANECA = '#23212e', CELULAR = '#2a2438', PAPEL = '#cfcabb';
  // gira em volta de H: a > 0 inclina o topo para trás, para o rosto
  const girar = (H, a) => ([x, y]) => [H[0] + x * Math.cos(a) + y * Math.sin(a), H[1] - x * Math.sin(a) + y * Math.cos(a)];
  function antebraco(m, H) {                         // do cotovelo, apoiado perto da mesa, até a mão
    const E = [68, 147], d = Math.hypot(H[0] - E[0], H[1] - E[1]), px = -(H[1] - E[1]) / d, py = (H[0] - E[0]) / d;
    poligono(m, [[E[0] + px * 5, E[1] + py * 5], [E[0] - px * 5, E[1] - py * 5], [H[0] - px * 3.5, H[1] - py * 3.5], [H[0] + px * 3.5, H[1] + py * 3.5]], 'jaqueta');
    linha(m, E[0] - px * 3, E[1] - py * 3, H[0] - px * 2, H[1] - py * 2, 'jaquetaLuz');
  }
  function punho(m, x, y) { elipse(m, x, y, 3.5, 4, 'pele'); for (const j of [-2, 0, 2]) ponto(m, x + 2, y + j, 'peleSombra'); }
  // s: o objeto do app (cafe: gole 0..1; celular: selfie; jornal: vira -1..7); p: o polegar mexendo
  function segurar(m, s, p) {
    if (s.tipo === 'cafe') {
      const t = s.gole, H = [96 - 14 * t, 128 - 33 * t], R = girar(H, 0.65 * t);
      antebraco(m, [H[0] - 3, H[1] + 2]);
      poligono(m, [[2, -11], [12, -11], [12, 1], [2, 1]].map(R), CANECA);
      poligono(m, [[4, -7], [10, -7], [10, -2], [4, -2]].map(R), '#4fae6a');                 // a carinha de alien
      for (const q of [[5, -6], [8, -6]]) ponto(m, ...R(q), '#e8e4c8');
      linha(m, ...R([2, -11]), ...R([12, -11]), '#3a3450');
      for (const q of [[0, -9], [-1, -8], [-1, -4], [0, -3]]) ponto(m, ...R(q), CANECA);           // a asa
      punho(m, ...R([-1, -5]));
    } else if (s.tipo === 'celular') {
      const H = s.selfie ? [98, 86] : [90, 118], R = girar(H, s.selfie ? -0.1 : -0.35);
      antebraco(m, [H[0] - 2, H[1] + 3]);
      poligono(m, [[0, -18], [5, -18], [5, 0], [0, 0]].map(R), CELULAR);
      linha(m, ...R([5, -17]), ...R([5, -1]), '#5a5470');                                     // a traseira
      linha(m, ...R([0, -17]), ...R([0, -1]), '#8fd0dc');                                     // a tela, quase de lado
      if (s.selfie) ponto(m, ...R([4, -15]), '#56606e');
      punho(m, ...R([2, -4]));
      if (!s.selfie) ponto(m, ...R([-1, p ? -11 : -8]), 'pele');                               // o polegar digitando
    } else if (s.tipo === 'jornal') {
      // aberto na frente dele, quase de lado: a gente vê a contracapa
      const A = [86, 74], B = [86, 132], C = [106, 124], D = [106, 80], M = [96, 77], Mb = [96, 128];
      poligono(m, [A, B, C, D], PAPEL);
      linha(m, ...M, ...Mb, '#a8a294');
      linha(m, 88, 79, 94, 78, '#23212e'); linha(m, 98, 82, 104, 83, '#23212e');              // títulos
      for (let y = 84; y < 124; y += 3) { linha(m, 88, y, 94, y - 1, '#9a9488'); if (y < 118) linha(m, 98, y + 3, 104, y + 4, '#9a9488'); }
      poligono(m, [[88, 100], [94, 99], [94, 108], [88, 109]], '#8a1c2a');                    // a foto
      if (s.vira >= 0) {                              // a folha passa por cima, de longe para perto
        const f = s.vira / 7, x = 106 - f * 22;
        poligono(m, [M, Mb, [x, 126 - f * 2], [x, 79 + f]], '#bdb8a8');
      }
      antebraco(m, [84, 110]);
      punho(m, 86, 106);
    } else if (s.tipo === 'comida') {
      // coxinha, pastel ou banana de pé na mão; cada mordida come por cima
      const t = s.leva, H = [94 - 12 * t, 126 - 31 * t], R = girar(H, 0.7 * t), resto = s.resto;
      antebraco(m, [H[0] - 3, H[1] + 2]);
      if (s.qual === 'banana') {
        const l = Math.round(17 * resto);
        for (let j = 0; j < l; j++) { const x = 3 + Math.round(((j - 8) / 8) ** 2 * -3); for (const d of [0, 0.5]) linha(m, ...R([x, -j - d]), ...R([x + 3, -j - d]), j % 5 ? '#f0d040' : '#d8b830'); ponto(m, ...R([x + 3, -j]), '#b8901c'); }
        if (resto < 1) linha(m, ...R([1, -l]), ...R([3, -l]), '#f4ecd0'); else ponto(m, ...R([2, -17]), '#6a4a1a');
      } else if (s.qual === 'coxinha') {
        const larg = [2, 4, 6, 8, 10, 10, 10, 8], come = Math.round((1 - resto) * larg.length);
        larg.forEach((l, j) => { if (j < come) return; for (const d of [0, 0.5, 1, 1.5]) linha(m, ...R([5 - l / 2, -16 + j * 2 + d]), ...R([4 + l / 2, -16 + j * 2 + d]), j === come && resto < 1 ? '#f0d090' : j < 3 ? '#e0a040' : '#c8862a'); });
      } else {                                         // pastel: meia-lua de pé
        for (let j = 0; j < 14; j++) {
          if (j < Math.round((1 - resto) * 14)) continue;
          const w = Math.round(Math.sqrt(1 - ((j - 14) / 14.5) ** 2) * 7);
          for (const d of [0, 0.5]) linha(m, ...R([5 - w, -14 + j + d]), ...R([5 + w, -14 + j + d]), j === Math.round((1 - resto) * 14) && resto < 1 ? '#f4e0a0' : j > 10 ? '#d8a850' : '#e8c070');
        }
      }
      punho(m, ...R([2, 1]));
    } else if (s.tipo === 'livro') {
      // aberto na mão, na altura do peito: a capa por fora e as páginas aparecendo por cima
      const A = [84, 100], B = [84, 120], C = [100, 116], D = [100, 98];
      poligono(m, [A, B, C, D], s.capa);
      linha(m, 85, 99, 99, 97, '#e8e4d4'); linha(m, 85, 98, 99, 96, '#d8d4c4');
      linha(m, 92, 99, 92, 118, '#1a1420');
      if (s.vira >= 0) { const f = s.vira / 5, x = 99 - f * 14; poligono(m, [[92, 97], [x, 97 - Math.sin(f * Math.PI) * 8], [x, 99]], '#f0ecdc'); }
      antebraco(m, [84, 114]);
      punho(m, 86, 110);
    } else if (s.tipo === 'videogame') {
      // o controle seguro na frente, quase de lado; o jogo passa na tela do monitor
      const H = [92, 118], R = girar(H, 0.25);
      antebraco(m, [H[0] - 2, H[1] + 3]);
      poligono(m, [[-2, -3], [16, -3], [17, 3], [-2, 3]].map(R), '#4a4858');
      linha(m, ...R([-2, -3]), ...R([16, -3]), '#6a6878');
      [['#c03a3a', 10], ['#f0d040', 12], ['#5ad0ff', 14]].forEach(([cor, x], k) => ponto(m, ...R([x, -4]), k === s.aperta && p ? '#f4f0e0' : cor));
      punho(m, ...R([1, 0]));
      ponto(m, ...R([4, -4]), 'pele');                // o polegar no direcional
    }
  }
  // o fone por cima da orelha, com o arco sumindo no moicano
  function fone(m) {
    linha(m, 36, 57, 47, 40, '#23212e', 2);
    elipse(m, 35, 64, 6, 7, '#23212e'); elipse(m, 36, 64, 4, 5, '#c0283a'); ponto(m, 35, 61, '#e05060'); ponto(m, 36, 61, '#e05060');
  }
  // olhar: tela | voce; abertura 0..1
  function cabeca(m, { olhar = 'tela', abertura = 1, boca = 0, antena: k = 0, roupa = '', fone: comFone = false }) {
    // antenas, atrás do moicano
    linha(m, 56, 42, 63, 24, 'peleSombra', 2); linha(m, 63, 24, 66, 9, 'peleSombra', 2);
    elipse(m, 66, 6, 3, 3, 'bola');
    linha(m, 46, 42, 39, 24, 'peleSombra', 2); linha(m, 39, 24, 33 + k, 9, 'peleSombra', 2);
    elipse(m, 33 + k, 6, 4, 4, 'bola'); ponto(m, 32 + k, 4, 'olho');
    linha(m, 34, 30, 44, 27, 'metal'); linha(m, 58, 30, 67, 28, 'metal');
    // moicano em crista, do alto da testa até a nuca, puxado para trás
    const crista = [[66, 44, 70, 24], [60, 40, 60, 12], [52, 38, 48, 6], [44, 39, 35, 8], [37, 42, 23, 16], [31, 47, 13, 28], [27, 54, 8, 42]];
    for (const [bx, by, tx, ty] of crista) poligono(m, [[tx, ty], [bx - 7, by + 3], [bx + 7, by + 3]], 'moicanoSombra');
    for (const [bx, by, tx, ty] of crista) { poligono(m, [[tx + 1, ty + 2], [bx - 4, by + 3], [bx + 4, by + 3]], 'moicano'); linha(m, tx + 1, ty + 5, bx, by - 2, 'moicanoLuz'); }
    // cabeça: nuca à esquerda, nariz e queixo à direita
    const CAB = [[30, 50], [42, 41], [58, 40], [70, 46], [76, 56], [78, 66], [82, 72], [79, 76], [78, 82], [74, 90], [66, 96], [56, 98], [46, 93], [37, 85], [30, 75], [27, 62]];
    poligono(m, CAB, 'peleSombra');
    poligono(m, CAB.map(([x, y]) => [x * 0.95 + 4, y * 0.96 + 1.6]), 'pele');
    poligono(m, [[56, 44], [68, 47], [62, 51], [52, 52]], 'peleLuz');
    poligono(m, [[27, 62], [30, 50], [36, 48], [34, 64], [31, 78], [30, 75]], 'peleSombra');   // nuca
    poligono(m, [[68, 45], [62, 41], [52, 40], [42, 42], [33, 48], [36, 51], [43, 46], [52, 44], [61, 45], [66, 49]], 'moicano');   // raiz da crista
    // orelha pontuda para trás, com brinco
    poligono(m, [[40, 60], [10, 48], [17, 68], [38, 76]], 'peleSombra');
    poligono(m, [[38, 63], [16, 53], [20, 66], [36, 72]], 'pele');
    linha(m, 18, 69, 18, 75, 'metal');
    // narina, bochecha, pintas
    ponto(m, 79, 73, 'peleSombra');
    for (const [x, y] of [[58, 80], [61, 82], [55, 83]]) ponto(m, x, y, 'peleSombra');
    // olho de perfil
    const [dx, dy] = olhar === 'voce' ? [-3, 0] : olhar === 'baixo' ? [2, 3] : [3, 1];
    const ab = olhar === 'tela' ? Math.min(abertura, 0.75) : olhar === 'baixo' ? Math.min(abertura, 0.6) : abertura;
    const cx = 66, cy = 64;
    for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) {
      const yi = y - x * 0.15, r = (x / 7) ** 2 + (yi / 7.5) ** 2;
      if (r > 1) continue;
      const tampa = -8 + (1 - ab) * 16;
      if (yi < tampa) { ponto(m, cx + x, cy + y, yi > tampa - 1.5 ? 'contorno' : 'peleSombra'); continue; }
      ponto(m, cx + x, cy + y, r > 0.75 ? 'contorno' : 'olho');
      const d = (x - dx) ** 2 + (y - dy) ** 2;
      if (r <= 0.75 && d <= 18) ponto(m, cx + x, cy + y, d <= 5 ? 'pupila' : 'iris');
    }
    if (ab === 1) { ponto(m, cx + dx - 2, cy - 2 + dy, 'olho'); ponto(m, cx + dx - 1, cy - 2 + dy, 'olho'); }
    if (ab === 0) for (let x = -6; x <= 6; x++) ponto(m, cx + x, cy + (x / 7) ** 2 * 4, 'contorno');
    linha(m, 58, olhar === 'voce' ? 53 : 54, 72, olhar === 'voce' ? 52 : 54, 'moicanoSombra', 2);
    // boca
    if (boca === 0) { linha(m, 66, 86, 72, 87, 'boca', 2); linha(m, 72, 87, 77, 84, 'boca', 2); ponto(m, 73, 88, 'olho'); }
    else elipse(m, 73, 86, [3, 3, 2][boca - 1] || 3, [2, 3, 3][boca - 1] || 3, 'boca');
    if (comFone) fone(m);
    if (roupa.includes('o')) {                       // óculos do modo foco, de perfil
      for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) {
        const b = Math.max(Math.abs(x) - 8, Math.abs(y) - 8);
        if (b === 0) ponto(m, cx + x, cy + y, 'contorno'); else if (b === -1) ponto(m, cx + x, cy + y, 'metalSombra');
      }
      linha(m, 57, 61, 40, 61, 'contorno');
    }
    if (/n/i.test(roupa)) {                          // pisca-pisca de dezembro na crista
      const fase = roupa.includes('N') ? 1 : 0;
      [[64, 30], [56, 24], [47, 22], [38, 25], [29, 31], [21, 40]].forEach(([x, y], i) => {
        linha(m, x, y, x - 8, y + 4, 'fio');
        const cor = (i + fase) % 2 ? 'apagada' : 'luz' + i % 3;
        for (let j = 0; j < 3; j++) for (let d = -1; d <= 1; d++) ponto(m, x + d, y + 1 + j, cor);
      });
    }
  }

  // ---------- Camadas guardadas ----------
  const guardados = new Map();
  function pintar(m, paleta) {
    const c = document.createElement('canvas'); c.width = m[0].length; c.height = m.length;
    const g = c.getContext('2d');
    for (let y = 0; y < m.length; y++) for (let x = 0; x < m[0].length;) {
      const cor = m[y][x]; let f = x + 1;
      while (f < m[0].length && m[y][f] === cor) f++;
      if (cor) { g.fillStyle = paleta[cor] || cor; g.fillRect(x, y, f - x, 1); }
      x = f;
    }
    return c;
  }
  function camada(chave, fazer, paleta) {
    let c = guardados.get(chave);
    if (!c) { c = pintar(fazer(), paleta); if (guardados.size > 120) guardados.clear(); guardados.set(chave, c); }
    return c;
  }
  // Corpo com as mãos (k: qual dedo sobe; -1, paradas) e a cabeça de perfil, separados
  const corpoCom = (paleta, chave, roupa, k, s, p) => {
    const st = s ? [s.tipo, Math.round((s.gole || 0) * 7), s.selfie ? 1 : 0, s.vira, p, s.qual, Math.round((s.leva || 0) * 5), s.resto, s.capa, s.aperta].join() : '';
    return camada('c' + chave + k + st, () => { const m = corpo(roupa, s); maos(m, s ? -2 : k); if (s) segurar(m, s, p); return contornar(m); }, paleta);
  };
  const cabecaCom = (paleta, chave, op) => camada('h' + chave + [op.olhar, op.abertura, op.boca, op.antena, op.roupa, op.fone].join(), () => { const m = nova(150, 186); cabeca(m, op); return contornar(m); }, paleta);

  // ---------- O quarto ----------
  // A cena vai do teto (y 0) até o visor do console (y 278). D: quanto o quarto desce.
  const D = 46, N = '#07040c';
  const FOX = { x: 14, y: 76 + D };                // canto da matriz do Fox na cena
  const CABECA_DE_FRENTE = { x: FOX.x + 6, y: FOX.y - 2 };
  const JANELA = { x: 46, y: 50 + D, l: 102, a: 146 };
  let g = null;
  const P = (x, y, l, a, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), l, a); };
  const poli = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
  const halo = (x, y, r, cor) => { const d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, cor); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const traco = (x0, y0, x1, y1, cor) => { g.strokeStyle = cor; g.lineWidth = 1; g.beginPath(); g.moveTo(x0 + 0.5, y0 + 0.5); g.lineTo(x1 + 0.5, y1 + 0.5); g.stroke(); };

  // a lâmina de luz do teclado: o feixe do emissor, o vidro, a borda e a grade das teclas
  function lamina(holo, A, B, C, Dd) {
    const lerp = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
    const tr = (p, q) => traco(Math.round(p[0]), Math.round(p[1]), Math.round(q[0]), Math.round(q[1]), '#8af0ff');
    g.globalAlpha = 0.14 * holo; poli([[128, 228], [136, 228], C, Dd], '#5ad0ff');
    g.globalAlpha = 0.3 * holo; poli([A, B, C, Dd], '#5ad0ff');
    g.globalAlpha = 0.9 * holo; tr(A, B); tr(B, C); tr(C, Dd); tr(Dd, A);
    g.globalAlpha = 0.45 * holo;
    for (let j = 1; j < 4; j++) tr(lerp(A, Dd, j / 4), lerp(B, C, j / 4));
    for (let i = 1; i < 9; i++) tr(lerp(A, B, i / 9), lerp(Dd, C, i / 9));
  }

  // Tudo o que fica atrás do Fox: parede, janela com a cidade, prateleiras, cadeira, mesa.
  // op: { noite, n, cidade (canvas), cidadeX, ceu, caneca, digita }
  function fundo(ctx, op) {
    g = ctx;
    const { noite, n } = op;
    const parede = noite ? '#1c1838' : '#3a3258', paredeSombra = noite ? '#141029' : '#2c2648';
    P(-4, -4, 188, 290, parede);
    for (let x = 0; x < 180; x += 9) P(x, 0, 1, 286, paredeSombra);
    // o teto e o varal de luzinhas (a fala aparece aqui em cima)
    P(-4, -4, 188, 10, noite ? '#0e0b1e' : '#241e3c'); P(-4, 6, 188, 2, noite ? '#2a2450' : '#4a4270');
    for (let x = 0; x < 180; x++) {
      const y = 70 + Math.round(Math.sin(x / 180 * Math.PI * 3) ** 2 * 6);
      P(x, y, 1, 1, '#2a2438');
      if (x % 12 === 5) {
        const k = x / 12 | 0, apagada = noite && (k * 7 + (n >> 4)) % 9 === 0;
        P(x - 1, y + 1, 3, 3, apagada ? '#4a3a2a' : ['#ffd84a', '#ff7fca', '#5ad0ff'][k % 3]);
        if (noite && !apagada) halo(x, y + 2, 6, 'rgba(255,220,160,.25)');
      }
    }
    g.save(); g.translate(0, D);
    // janela com a cidade de verdade e a persiana meio abaixada
    const J = { x: 46, y: 50, l: 102, a: 146 };
    P(J.x, J.y, J.l, J.a, op.ceu);
    const alt = op.cidade.height;
    g.drawImage(op.cidade, op.cidadeX, 0, J.l, alt, J.x, J.y + J.a - alt, J.l, alt);
    P(J.x, J.y, J.l, J.a, noite ? 'rgba(20,16,50,.25)' : 'rgba(30,20,60,.1)');
    for (let y = J.y; y < J.y + 44; y += 4) { P(J.x, y, J.l, 3, noite ? '#3a3462' : '#c8c4dc'); P(J.x, y + 3, J.l, 1, noite ? '#1a1638' : '#8a86a8'); }
    P(J.x, J.y + 44, J.l, 3, noite ? '#4a4478' : '#e0dcf0');
    P(J.x + 88, J.y + 46, 1, 34, '#8a86a8'); P(J.x + 87, J.y + 80, 3, 4, '#e0dcf0');
    P(J.x - 4, J.y - 4, J.l + 8, 4, '#0e0b1e'); P(J.x - 4, J.y, 4, J.a, '#0e0b1e'); P(J.x + J.l, J.y, 4, J.a, '#0e0b1e');
    P(J.x - 6, J.y + J.a, J.l + 12, 5, noite ? '#3a3462' : '#8a84b0'); P(J.x - 6, J.y + J.a + 5, J.l + 12, 2, '#0e0b1e');
    // parede da esquerda: prateleira com brinquedos e o neon de disco voador
    P(-4, 60, 44, 3, '#5a4a7a'); P(-4, 63, 44, 1, N);
    P(4, 48, 9, 12, N); P(5, 49, 7, 11, '#4fae6a'); P(6, 51, 2, 3, '#e8e4c8'); P(9, 51, 2, 3, '#e8e4c8'); P(6, 52, 1, 2, N); P(9, 52, 1, 2, N); P(7, 45, 1, 4, '#4fae6a'); P(6, 43, 3, 2, '#f0d040');
    P(17, 52, 18, 8, N); P(18, 53, 16, 3, '#e0369a'); P(18, 56, 16, 3, '#3aa6b4');
    g.globalAlpha = noite ? 1 : 0.55;
    if (noite) halo(20, 92, 26, 'rgba(255,80,190,.35)');
    for (const [x, y, l, a] of [[8, 88, 24, 2], [12, 84, 16, 2], [16, 80, 8, 2], [6, 90, 2, 2], [32, 90, 2, 2], [10, 92, 20, 2]]) P(x, y, l, a, '#ff5ac0');
    for (const [x, y] of [[10, 98], [16, 102], [22, 106], [28, 100]]) if ((n >> 3) % 4 !== 0 || x !== 16) P(x, y, 2, 2, '#5ad0ff');
    g.globalAlpha = 1;
    P(-4, 128, 44, 3, '#5a4a7a'); P(2, 114, 5, 14, '#ff7fca'); P(7, 116, 4, 12, '#2f5a6a'); P(11, 113, 5, 15, '#e0a21a'); P(17, 118, 4, 10, '#6d1f3d');
    // parede da direita: pôster e bilhetes
    P(152, 48, 30, 50, N); P(153, 49, 29, 48, noite ? '#8f1c6b' : '#d0458a');
    for (let y = -8; y <= 8; y++) { const l = Math.floor(Math.sqrt(64 - y * y)); P(166 - l, 68 + y, l * 2, 1, '#f0a0d8'); }
    P(154, 70, 28, 1, '#ffd6f2'); Sprites.texto(g, 'FOX', 157, 82, '#ffd6f2', 1);
    for (const [x, y, c] of [[154, 104, '#f0d040'], [166, 108, '#ff7fca'], [158, 116, '#8ad0ff']]) { P(x, y, 10, 9, c); P(x + 2, y + 3, 6, 1, 'rgba(0,0,0,.3)'); P(x + 2, y + 5, 4, 1, 'rgba(0,0,0,.3)'); }
    // cadeira
    poli([[4, 152], [30, 146], [40, 150], [42, 250], [8, 252], [2, 240]], N);
    poli([[6, 154], [30, 148], [38, 152], [40, 248], [9, 250], [4, 238]], noite ? '#4a3a6a' : '#6a5490');
    P(10, 160, 3, 80, noite ? '#6a5490' : '#8a74b0');
    // mesa
    poli([[66, 204], [184, 204], [184, 228], [58, 228]], noite ? '#4a3428' : '#7a5a44');
    P(58, 228, 126, 6, noite ? '#2a1a14' : '#4a3028'); P(58, 234, 126, 1, N); P(58, 235, 126, 10, noite ? '#1a1210' : '#2e1e18');
    for (let x = 74; x < 180; x += 19) P(x, 210 + (x % 3) * 4, 10, 1, noite ? '#3e2c22' : '#6a4c3a');
    // na mesa: fitas, caneca, plantinha alien no peitoril
    P(96, 205, 22, 2, 'rgba(0,0,0,.35)');
    P(98, 198, 18, 7, N); P(99, 199, 16, 2, '#3aa6b4'); P(99, 202, 16, 2, '#ff7fca');
    if (op.caneca) {
      const cx = 82, cy = 194;
      P(80, 206, 16, 2, 'rgba(0,0,0,.35)');
      P(cx - 1, cy - 1, 12, 14, N); P(cx, cy, 10, 12, '#23212e'); P(cx + 10, cy + 3, 3, 6, N); P(cx + 10, cy + 4, 2, 4, '#23212e');
      P(cx + 2, cy + 4, 6, 5, '#4fae6a'); P(cx + 3, cy + 5, 2, 2, '#e8e4c8'); P(cx + 5, cy + 5, 2, 2, '#e8e4c8');
      for (let k = 0; k < 3; k++) { const f = (n / 40 + k / 3) % 1; P(cx + 3 + k * 2 + Math.round(Math.sin(f * 6) * 2), cy - 3 - f * 12, 1, 2, 'rgba(240,240,255,.5)'); }
    }
    P(118, 186, 12, 10, N); P(119, 187, 10, 9, '#e0369a');
    for (const [dx, h, c] of [[2, 14, '#f0d040'], [6, 20, '#5ad0ff'], [9, 12, '#ff7fca']]) { P(119 + dx, 187 - h, 1, h, '#4fae6a'); P(118 + dx, 185 - h, 4, 4, N); P(119 + dx, 186 - h, 2, 2, c); }
    // monitor de tubo, de lado, casco de plástico lilás transparente
    poli([[134, 128], [184, 120], [184, 206], [134, 204]], N);
    poli([[151, 124], [184, 120], [184, 204], [151, 203]], noite ? '#7a6aa8' : '#b8a8d8');
    for (let y = 132; y < 196; y += 6) P(158, y, 18, 1, noite ? '#5a4a88' : '#9a8ac0');
    poli([[135, 129], [151, 125], [151, 203], [135, 203]], noite ? '#9a8ac8' : '#d0c4ea');
    poli([[138, 134], [149, 131], [149, 194], [138, 196]], noite ? '#bff4ff' : '#9ae4f4');
    if (op.videogame) {                              // um joguinho de nave no lugar do código
      poli([[138, 134], [149, 131], [149, 194], [138, 196]], '#14102a');
      for (let k = 0; k < 6; k++) P(139 + (k * 5) % 10, 134 + ((k * 13 + n) % 58), 1, 1, '#c8c8f0');
      const nx = 141 + Math.round(Math.sin(n / 5) * 3);
      P(nx, 184, 5, 3, '#5ad0ff'); P(nx + 2, 182, 1, 2, '#5ad0ff');
      for (let k = 0; k < 2; k++) { const y = 140 + ((n * 2 + k * 23) % 40); P(140 + k * 5, y, 3, 2, ['#ff7fca', '#f0d040'][k]); }
      if (n % 6 < 3) P(nx + 2, 172 - (n % 6) * 4, 1, 3, '#f0d040');
    } else for (let y = 138; y < 192; y += 5) P(140, y, (y * 7 + (n >> 2)) % 6 + 2, 1, noite ? '#7ad0e8' : '#6ac0d8');   // as linhas de código mudam
    P(164, 150, 9, 8, '#4fae6a'); P(165, 152, 2, 2, N); P(169, 152, 2, 2, N);
    P(136, 207, 48, 3, 'rgba(0,0,0,.35)'); P(140, 204, 44, 4, N); P(141, 204, 43, 3, noite ? '#7a6aa8' : '#b8a8d8');
    // teclado holográfico na diagonal, embaixo das mãos: só as beiradas aparecem
    const holo = (noite ? 1 : 0.8) * (op.digita ? 1 : 0.6);
    P(124, 232, 16, 2, 'rgba(0,0,0,.35)');
    P(125, 228, 14, 4, N); P(126, 229, 12, 2, '#3a3450'); P(129, 229, 6, 1, '#5ad0ff');   // o emissor
    lamina(holo, [114, 212], [152, 204], [157, 212], [118, 221]);
    g.globalAlpha = 1;
    g.restore();
  }

  // O Fox: corpo e cabeça de perfil, com a luz da tela batendo do lado do rosto.
  // op: { paleta, chave, roupa, olhar, abertura, boca, antena, k, noite, x, y (deslocamento) }
  const [luz, lg] = (() => { const c = document.createElement('canvas'); c.width = 150; c.height = 186; return [c, c.getContext('2d')]; })();
  function fox(ctx, op) {
    lg.clearRect(0, 0, 150, 186);
    lg.globalCompositeOperation = 'source-over';
    const s = naMao(op.segura), n = op.n || 0;
    op.fone = !!op.segura && op.segura.tipo === 'fone';
    lg.drawImage(corpoCom(op.paleta, op.chave, op.roupa, op.k, s, s && n % 8 < 4), 0, 0);
    if (op.olhar !== 'virado') lg.drawImage(cabecaCom(op.paleta, op.chave, op), 0, op.respiro);
    lg.globalCompositeOperation = 'source-atop';
    if (op.olhar !== 'virado') {
      const d = lg.createLinearGradient(40, 0, 100, 0);
      d.addColorStop(0, 'rgba(120,230,255,0)'); d.addColorStop(1, op.noite ? 'rgba(120,230,255,.3)' : 'rgba(120,230,255,.12)');
      lg.fillStyle = d; lg.fillRect(0, 0, 150, 148);
    }
    if (s && s.tipo === 'celular' && !s.selfie) {    // a tela do celular acende o rosto
      const d = lg.createRadialGradient(84, 92, 2, 84, 92, 26);
      d.addColorStop(0, 'rgba(140,220,255,.4)'); d.addColorStop(1, 'rgba(140,220,255,0)');
      lg.fillStyle = d; lg.fillRect(56, 66, 56, 56);
    }
    if (op.noite) {
      const d = lg.createLinearGradient(0, 0, 90, 0);
      d.addColorStop(0, 'rgba(20,10,50,.45)'); d.addColorStop(1, 'rgba(20,10,50,0)');
      lg.fillStyle = d; lg.fillRect(0, 0, 150, 186);
    }
    lg.globalCompositeOperation = 'source-over';
    const X = FOX.x + op.x, Y = FOX.y + op.y;
    ctx.drawImage(luz, X, Y);
    if (s && s.tipo === 'cafe' && s.gole < 0.1) for (let k = 0; k < 3; k++) for (let j = 0; j < 5; j++) {   // fumaça
      ctx.fillStyle = `rgba(220,225,240,${0.55 - j * 0.1})`;
      ctx.fillRect(Math.round(X + 101 + k * 3 + Math.sin(j / 2 + n / 4 + k) * 1.5), Y + 113 - j * 3, 1, 2);
    }
    if (s && s.tipo === 'comida' && n < s.mastiga) for (let k = 0; k < 3; k++) {   // migalhas caindo na mesa
      const f = ((n + k * 5) % 12) / 12;
      ctx.fillStyle = '#d8a850'; ctx.fillRect(X + 76 + k * 3, Math.round(Y + 92 + f * 34), 2, 2);
    }
    if (op.fone) for (let k = 0; k < 3; k++) {         // notas no ar, sem som
      const f = ((n - (op.segura.ini || 0)) / 30 + k / 3) % 1, nx = X + 30 + k * 7 + Math.sin(f * 9) * 3, ny = Y + 50 - f * 50, cor = ['#ff7fca', '#f0d040', '#5ad0ff'][k];
      ctx.globalAlpha = 1 - f; ctx.fillStyle = cor;
      ctx.fillRect(Math.round(nx), Math.round(ny), 4, 3); ctx.fillRect(Math.round(nx) + 3, Math.round(ny) - 7, 1, 8); ctx.fillRect(Math.round(nx) + 3, Math.round(ny) - 7, 4, 2);
      ctx.globalAlpha = 1;
    }
    if (s && s.tipo === 'celular' && n < (s.flash || 0)) {
      ctx.fillStyle = '#f4f0e0'; ctx.fillRect(X + 98, Y + 62, 3, 9); ctx.fillRect(X + 95, Y + 65, 9, 3);
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(-4, -4, 188, 286);
    }
  }

  // Na frente do Fox: teclas acesas, luminária de lava e as luzes da noite.
  function frente(ctx, op) {
    g = ctx;
    const { noite, n } = op;
    g.save(); g.translate(0, D);
    if (op.digita) {
      g.globalCompositeOperation = 'lighter';
      for (const [x, y] of op.k ? [[148, 207], [133, 215]] : [[136, 213], [146, 210]]) { halo(x, y, 5, 'rgba(140,240,255,.5)'); P(x - 2, y - 1, 4, 2, '#d8ffff'); }
      g.globalCompositeOperation = 'source-over';
    }
    // luminária de lava em cima da mesa, com bolhas verdes de alien
    const L = -16;
    P(158, 238 + L, 22, 3, 'rgba(0,0,0,.35)');
    P(160, 236 + L, 18, 6, N); P(161, 236 + L, 16, 5, '#2a2438');
    poli([[160, 236 + L], [178, 236 + L], [174, 222 + L], [164, 222 + L]], N); poli([[162, 235 + L], [176, 235 + L], [173, 223 + L], [165, 223 + L]], '#4a4060');
    poli([[163, 222 + L], [175, 222 + L], [178, 196 + L], [172, 184 + L], [166, 184 + L], [160, 196 + L]], N);
    poli([[164, 221 + L], [174, 221 + L], [176, 196 + L], [171, 186 + L], [167, 186 + L], [162, 196 + L]], noite ? '#8a3fe0' : '#a060e8');
    const t = n / 12;
    for (const [x, y, r] of [[168, 214 - (t * 1.5) % 26, 3], [171, 206 - (t + 9) % 18, 2], [166, 200 - (t * 0.7 + 4) % 12, 2]]) { P(x - r, y - r + 1 + L, r * 2, r * 2 - 2, '#6fd08a'); P(x - r + 1, y - r + L, r * 2 - 2, r * 2, '#6fd08a'); }
    P(166, 182 + L, 6, 3, N); P(167, 182 + L, 4, 2, '#4a4060');
    if (noite) {
      g.globalCompositeOperation = 'lighter';
      halo(142, 166, 56, 'rgba(90,190,230,.25)');
      halo(169, 188, 28, 'rgba(170,80,240,.35)');
      halo(20, 92, 30, 'rgba(255,60,170,.12)');
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
    if (noite) {
      const v = g.createRadialGradient(100, 160 + D, 80, 100, 160 + D, 210);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,10,.5)');
      g.fillStyle = v; g.fillRect(-4, -4, 188, 286);
    }
  }

  return { FOX, CABECA_DE_FRENTE, JANELA, DE_LADO, fundo, fox, frente };
})();
