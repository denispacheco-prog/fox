'use strict';
// Cena lofi: o Fox de três quartos, sentado à mesa perto da janela, trabalhando no
// notebook. Quando fala com você, vira a cabeça (a de frente, a de sempre, vem do app).
// O Fox usa a mesma grade e os mesmos nomes de cor do sprites.js, então a paleta do
// app (moicano do clima, roupa) vale aqui também.
const Lofi = (() => {
  const W = 96, H = 132;
  const nova = (l = W, a = H) => Array.from({ length: a }, () => new Array(l).fill(null));
  function ponto(m, x, y, c) { x = Math.round(x); y = Math.round(y); if (y >= 0 && y < m.length && x >= 0 && x < m[0].length) m[y][x] = c; }
  function elipse(m, cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) ponto(m, x, y, c);
  }
  function poligono(m, pts, c) {
    const ys = pts.map(p => p[1]), y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(m.length - 1, Math.ceil(Math.max(...ys)));
    for (let y = y0; y <= y1; y++) for (let x = 0; x < m[0].length; x++) {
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
  const tachinha = (m, x, y) => { ponto(m, x, y, 'metal'); ponto(m, x + 1, y, 'metal'); ponto(m, x, y + 1, 'metalSombra'); ponto(m, x + 1, y + 1, 'metalSombra'); };
  // Camisa havaiana das sextas: troca só os nomes da jaqueta
  const HAVAIANA = { jaqueta: 'havaiana', jaquetaLuz: 'havaianaLuz', jaquetaSombra: 'havaianaSombra', metal: 'havaianaLuz', metalSombra: 'havaianaLuz' };
  const vestir = (m, roupa) => { if (roupa.includes('h')) for (const l of m) for (let x = 0; x < l.length; x++) if (HAVAIANA[l[x]]) l[x] = HAVAIANA[l[x]]; return m; };

  // Corpo sentado, virado para a direita (o notebook fica à direita dele)
  function corpo(roupa) {
    const m = nova();
    poligono(m, [[44, 84], [58, 84], [61, 108], [41, 108]], 'peleSombra');                     // pescoço
    poligono(m, [[2, 132], [6, 118], [20, 106], [40, 100], [62, 100], [78, 105], [88, 114], [94, 132]], 'jaqueta');
    poligono(m, [[52, 100], [66, 100], [63, 132], [57, 132]], 'camiseta');
    poligono(m, [[50, 97], [62, 97], [56, 110]], 'peleSombra');
    poligono(m, [[50, 96], [40, 103], [42, 120], [52, 131], [55, 131], [48, 110]], 'jaquetaLuz');   // lapela da frente
    poligono(m, [[64, 96], [70, 102], [68, 114], [64, 124], [61, 110]], 'jaquetaLuz');             // lapela do fundo, estreita
    poligono(m, [[2, 132], [6, 118], [16, 110], [20, 132]], 'jaquetaSombra');                     // costas na sombra
    for (const [x, y] of [[14, 114], [20, 110], [26, 107], [33, 105], [36, 111], [24, 119], [30, 116]]) tachinha(m, x, y);
    if (roupa.includes('c')) {                       // cachecol do frio, com a ponta caindo na frente
      poligono(m, [[40, 91], [64, 90], [69, 103], [37, 104]], 'cachecol');
      poligono(m, [[56, 101], [65, 101], [64, 126], [55, 126]], 'cachecol');
      for (let y = 90; y < 127; y++) for (let x = 36; x < 70; x++) if (m[y][x] === 'cachecol' && (y < 103 ? x % 8 < 3 : y % 8 < 3)) m[y][x] = 'cachecolSombra';
      for (let x = 55; x < 65; x += 2) linha(m, x, 126, x, 129, 'cachecol');
    }
    return contornar(vestir(m, roupa));
  }

  // Cabeça de três quartos: o rosto vai para a direita, a nuca fica à esquerda.
  // olhar: tela (o notebook) | voce; abertura: 1 aberto, 0.5 meio, 0 fechado
  const CABECA = [[30, 44], [58, 41], [68, 46], [74, 56], [75, 66], [72, 76], [66, 86], [57, 94], [47, 96], [39, 91], [31, 82], [25, 70], [24, 57]];
  function cabeca({ olhar = 'tela', abertura = 1, boca = 0, antena: k = 0, roupa = '' }) {
    const m = nova();
    const pontas = [[12, 28, 30], [18, 13, 35], [27, 3, 41], [38, 0, 47], [48, 3, 52], [57, 11, 57], [65, 22, 61]];
    for (const [px, py, bx] of pontas) poligono(m, [[px, py], [bx + 7, 50], [bx - 7, 50]], 'moicanoSombra');
    for (const [px, py, bx] of pontas) { poligono(m, [[px, py + 1], [bx + 4, 50], [bx - 4, 50]], 'moicano'); linha(m, px + 1, py + 5, bx - 1, 38, 'moicanoLuz'); }
    // antenas: a de trás, menor
    linha(m, 33, 48, 20 + k / 2, 34, 'peleSombra', 2); linha(m, 20 + k / 2, 34, 13 + k, 19, 'peleSombra', 2);
    elipse(m, 13 + k, 15, 4, 4, 'bola'); ponto(m, 12 + k, 13, 'olho');
    linha(m, 13, 29, 23, 26, 'metal'); linha(m, 18, 38, 27, 35, 'metal');
    linha(m, 62, 46, 70 + k / 2, 34, 'peleSombra', 2); linha(m, 70 + k / 2, 34, 76 + k, 22, 'peleSombra', 1);
    elipse(m, 77 + k, 19, 3, 3, 'bola'); ponto(m, 76 + k, 18, 'olho');
    // orelha do fundo (só a ponta) e a da frente, do lado da nuca, com o brinco
    poligono(m, [[68, 52], [86, 44], [76, 62]], 'peleSombra');
    poligono(m, [[30, 60], [10, 50], [15, 67], [30, 76]], 'peleSombra');
    poligono(m, [[29, 63], [14, 54], [18, 66], [28, 72]], 'pele');
    linha(m, 15, 68, 15, 73, 'metal');
    poligono(m, CABECA, 'peleSombra');
    poligono(m, CABECA.map(([x, y]) => [x * 0.95 + 3, y * 0.96 + 1.5]), 'pele');
    poligono(m, [[42, 45], [56, 44], [48, 50], [38, 56], [37, 50]], 'peleLuz');
    poligono(m, [[50, 38], [60, 38], [60, 51], [57, 55], [54, 51]], 'moicano');
    poligono(m, [[24, 57], [30, 46], [32, 60], [28, 74], [25, 70]], 'peleSombra');                 // nuca na sombra
    ponto(m, 66, 75, 'peleSombra'); ponto(m, 67, 76, 'peleSombra'); ponto(m, 63, 77, 'peleSombra');   // nariz
    for (const [x, y] of [[37, 79], [40, 82], [71, 78]]) ponto(m, x, y, 'peleSombra');
    // olhos: o da frente inteiro, o do fundo achatado
    const [dx, dy] = olhar === 'voce' ? [-3, 0] : [4, 3];
    const ab = olhar === 'tela' ? Math.min(abertura, 0.7) : abertura;
    for (const [cx, rx, ry] of [[47, 9, 7.5], [66, 6, 7]]) {
      const ddx = dx * rx / 9;
      for (let y = -8; y <= 8; y++) for (let x = -10; x <= 10; x++) {
        const yi = y - x * 0.2, r = (x / rx) ** 2 + (yi / ry) ** 2;
        if (r > 1) continue;
        const tampa = -8 + (1 - ab) * 16, X = cx + x, Y = 65 + y;
        if (yi < tampa) { ponto(m, X, Y, yi > tampa - 1.5 ? 'contorno' : 'peleSombra'); continue; }
        ponto(m, X, Y, r > 0.78 ? 'contorno' : 'olho');
        const d = ((x - ddx) / (rx / 9)) ** 2 + (y - dy) ** 2;
        if (r <= 0.78 && d <= 22) ponto(m, X, Y, d <= 6 ? 'pupila' : 'iris');
      }
      if (ab === 1) { ponto(m, cx + ddx - 2, 63 + dy, 'olho'); ponto(m, cx + ddx - 1, 63 + dy, 'olho'); }
      if (ab === 0) for (let x = -rx + 1; x <= rx - 1; x++) ponto(m, cx + x, 64 + (x / rx) ** 2 * 4, 'contorno');
      const ergue = olhar === 'voce' ? -2 : -1;
      linha(m, cx - rx + 1, 55 + ergue, cx + rx - 1, 54 + ergue, 'moicanoSombra', 2);
    }
    if (boca === 0) { linha(m, 54, 85, 60, 86, 'boca', 2); linha(m, 60, 86, 66, 82, 'boca', 2); ponto(m, 61, 87, 'olho'); ponto(m, 62, 87, 'olho'); }
    else elipse(m, 60, 85, [4, 3, 2][boca - 1] || 3, [2, 3, 3][boca - 1] || 3, 'boca');
    if (roupa.includes('o')) {                       // óculos do modo foco
      for (const [cx, rx] of [[47, 9], [66, 6]]) for (let y = -9; y <= 9; y++) for (let x = -rx - 3; x <= rx + 3; x++) {
        const borda = Math.max(Math.abs(x) - rx - 2, Math.abs(y) - 8);
        if (borda === 0 || (borda === -1 && (Math.abs(y) === 8 || Math.abs(x) === rx + 2))) ponto(m, cx + x, 65 + y, borda === 0 ? 'contorno' : 'metalSombra');
      }
      linha(m, 59, 62, 61, 62, 'contorno'); linha(m, 36, 62, 30, 61, 'contorno');
    }
    if (/n/i.test(roupa)) {                          // pisca-pisca de dezembro no moicano
      const fase = roupa.includes('N') ? 1 : 0, lampadas = [];
      for (const [y0, x0, x1] of [[18, 22, 50], [28, 18, 58], [38, 16, 62]])
        for (let x = x0; x <= x1; x++) {
          const y = y0 + Math.round(Math.sin((x - x0) / (x1 - x0) * Math.PI) * 4);
          if (!/^moicano/.test(m[y][x] || '')) continue;
          m[y][x] = 'fio';
          if ((x - x0) % 7 === 3) lampadas.push([x, y + 1]);
        }
      lampadas.forEach(([x, y], i) => { const cor = (i + fase) % 2 ? 'apagada' : 'luz' + i % 3; for (let j = 0; j < 4; j++) for (let d = -1; d <= 1; d++) ponto(m, x + d, y + j, cor); });
    }
    return contornar(m);
  }

  // Braços na mesma jaqueta do corpo. k: qual mão desce na tecla (-1: paradas)
  function bracos(roupa, k) {
    const m = nova(140, 160);
    const braco = (pts, [x0, y0, x1, y1], punho) => {
      poligono(m, pts, 'jaqueta');
      linha(m, x0, y0, x1, y1, 'jaquetaLuz', 2);
      if (punho) linha(m, punho[0], punho[1], punho[2], punho[3], 'jaquetaSombra', 2);
    };
    const mao = (x, y) => {                          // três dedos, de alien
      elipse(m, x, y, 4, 3, 'pele'); linha(m, x - 3, y + 2, x + 3, y + 2, 'peleSombra');
      for (const d of [-3, 0, 3]) linha(m, x + d + 1, y + 2, x + d + 2, y + 5, 'pele');
    };
    braco([[78, 108], [90, 106], [101, 140], [92, 145]], [81, 108, 95, 140], [92, 141, 99, 139]);
    mao(98, 145 - (k === 0 ? 1 : 0));
    braco([[8, 114], [24, 108], [44, 142], [32, 151]], [12, 112, 34, 144]);            // braço da frente: ombro ao cotovelo
    braco([[32, 142], [44, 140], [80, 146], [80, 155], [36, 153]], [38, 141, 78, 146], [78, 146, 77, 154]);
    for (const [x, y] of [[13, 118], [18, 124], [23, 130]]) tachinha(m, x, y);
    mao(84, 151 - (k === 1 ? 1 : 0));
    return contornar(vestir(m, roupa));
  }

  // Cada matriz vira um canvas uma vez só, por combinação de pose e cores.
  const guardados = new Map();
  function camada(chave, fazer, paleta) {
    let c = guardados.get(chave);
    if (!c) {
      const m = fazer();
      c = document.createElement('canvas'); c.width = m[0].length; c.height = m.length;
      const g = c.getContext('2d');
      for (let y = 0; y < m.length; y++) for (let x = 0; x < m[0].length;) {
        const cor = m[y][x]; let f = x + 1;
        while (f < m[0].length && m[y][f] === cor) f++;
        if (cor) { g.fillStyle = paleta[cor] || cor; g.fillRect(x, y, f - x, 1); }
        x = f;
      }
      if (guardados.size > 120) guardados.clear();
      guardados.set(chave, c);
    }
    return c;
  }

  // ---------- O quarto ----------
  // Posição do Fox na cena (cena com 180 de largura, sem ampliar) e a janela.
  const FOX = { x: 16, y: 106 };
  const JANELA = { x: 12, y: 44, l: 156, a: 196 };
  const MESA = 238;

  // Fundo: parede, a cidade (vem pronta do app), moldura, cortina e luminária.
  function fundo(g, { noite, cidade, cidadeX, ceu, t }) {
    const P = (x, y, l, a, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), l, a); };
    const J = JANELA;
    P(-4, -4, 188, 322, noite ? '#1d1830' : '#3b3352');
    P(J.x, J.y, J.l, J.a, ceu);
    const alt = cidade.height;
    g.drawImage(cidade, cidadeX, 0, J.l, alt, J.x, J.y + J.a - alt, J.l, alt);
    P(J.x, J.y, J.l, J.a, noite ? 'rgba(20,16,50,.25)' : 'rgba(30,20,60,.12)');        // o vidro
    P(J.x - 4, J.y - 4, J.l + 8, 4, '#1a1526'); P(J.x - 4, J.y, 4, J.a, '#1a1526'); P(J.x + J.l, J.y, 4, J.a, '#1a1526');
    P(J.x, J.y, J.l, 1, '#4a4060');
    for (let x = -4; x < 18; x++) P(x, 38, 1, 202, (x + 4) % 5 < 2 ? '#7a2c5a' : '#a03c74');    // cortina
    P(-4, 36, 26, 3, '#2a2438');
    // luminária de braço com uma bola de antena acesa
    P(166, 160, 3, 82, '#2a2438'); P(150, 158, 19, 3, '#2a2438');
    if (noite) {
      g.fillStyle = 'rgba(255,220,120,.12)'; g.beginPath(); g.moveTo(144, 168); g.lineTo(156, 168); g.lineTo(184, 262); g.lineTo(118, 262); g.fill();
      halo(g, 150, 164, 22, 'rgba(255,220,120,.35)');
    }
    P(146, 157, 8, 14, '#07040c'); P(144, 159, 12, 10, '#07040c');
    P(147, 158, 6, 12, '#f0d040'); P(145, 160, 10, 8, '#f0d040'); P(147, 160, 3, 2, '#fff6b0'); P(146, 166, 8, 2, '#b8801c');
  }
  function halo(g, x, y, r, cor) {
    const d = g.createRadialGradient(x, y, 0, x, y, r);
    d.addColorStop(0, cor); d.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Luz da tela no lado do rosto (só quando ele olha para o notebook)
  function luzDaTela(g, x, y, noite) {
    const d = g.createLinearGradient(x + 44, 0, x + 80, 0);
    d.addColorStop(0, 'rgba(90,208,255,0)'); d.addColorStop(1, noite ? 'rgba(90,208,255,.35)' : 'rgba(90,208,255,.15)');
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = d; g.fillRect(x, y + 40, 96, 92); g.restore();
  }

  // Frente: a mesa, os objetos (kit punk alienígena) e o notebook com adesivos.
  function mesa(g, { noite, t, caneca = true }) {
    const P = (x, y, l, a, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), l, a); };
    const poli = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
    const bolinha = (x, y, cor) => { P(x + 1, y, 4, 6, '#07040c'); P(x, y + 1, 6, 4, '#07040c'); P(x + 1, y + 1, 4, 4, cor); P(x + 1, y + 1, 1, 1, '#ffffff'); };
    P(-4, MESA, 188, 2, '#8a6448'); P(-4, MESA + 2, 188, 22, '#6b4a3a'); P(-4, MESA + 24, 188, 3, '#4a3028'); P(-4, MESA + 27, 188, 60, '#2a1a18');
    for (let x = 6; x < 180; x += 23) P(x, MESA + 6 + (x % 3) * 5, 12, 1, '#5e4032');
    P(96, 274, 70, 30, '#22140f'); P(97, 275, 68, 28, '#33201a'); P(124, 282, 14, 3, '#8a6448');      // gaveta
    P(20, 280, 9, 8, '#e0369a'); P(22, 282, 5, 4, '#ff7fca');                                          // adesivo
    // zines e o disco voador de brinquedo, com luzinhas
    P(2, 233, 28, 7, '#07040c'); P(3, 234, 26, 2, '#ff7fca'); P(4, 236, 24, 2, '#3aa6b4'); P(3, 238, 26, 1, '#e8e4c8');
    P(6, 229, 20, 4, '#07040c'); P(7, 230, 18, 2, '#e0a21a'); P(15, 230, 4, 1, '#07040c');
    P(15, 222, 2, 7, '#6f7684');
    P(9, 216, 14, 2, '#07040c'); P(12, 211, 8, 5, '#07040c'); P(13, 212, 6, 4, '#5ad0ff'); P(14, 212, 2, 1, '#d8f4ff');
    P(6, 217, 20, 5, '#07040c'); P(7, 218, 18, 3, '#b9c0cc'); P(7, 220, 18, 1, '#6f7684');
    for (let i = 0; i < 4; i++) P(9 + i * 4, 219, 2, 1, (i + (t >> 3)) % 2 ? '#ff4a4a' : '#f0d040');
    // a caneca dele: preta, com tachinhas e um olhão de alien
    if (caneca) {
      const x = 8, y = 247;
      P(x - 1, y - 1, 13, 15, '#07040c'); P(x, y, 11, 13, '#23212e'); P(x, y, 11, 1, '#454259');
      P(x + 11, y + 3, 3, 7, '#07040c'); P(x + 11, y + 4, 2, 5, '#23212e');
      for (const i of [1, 5, 9]) P(x + i, y + 11, 1, 1, '#b9c0cc');
      P(x + 3, y + 4, 6, 5, '#4fae6a'); P(x + 4, y + 5, 2, 3, '#e8e4c8'); P(x + 6, y + 5, 2, 3, '#e8e4c8'); P(x + 5, y + 6, 1, 2, '#07040c'); P(x + 7, y + 6, 1, 2, '#07040c');
      for (let k = 0; k < 3; k++) { const f = (t / 40 + k / 3) % 1; P(x + 3 + Math.round(Math.sin(f * 6 + k) * 2) + k * 2, y - 4 - f * 14, 1, 2, 'rgba(240,240,255,.5)'); }
    }
    // planta alienígena: hastes com bolinhas de antena, que brilham de noite
    const px = 156, py = 239;
    P(px - 1, py - 1, 16, 15, '#07040c'); P(px, py, 14, 13, '#e0369a'); P(px, py, 14, 2, '#ff7fca'); P(px + 2, py + 6, 10, 1, '#8f1c6b');
    for (const [dx, h, cor] of [[3, 22, '#f0d040'], [7, 30, '#5ad0ff'], [11, 18, '#f0d040'], [5, 14, '#ff7fca']]) {
      P(px + dx, py - h, 2, h, '#2f7a50'); P(px + dx, py - h, 1, h, '#4fae6a');
      if (noite) halo(g, px + dx + 1, py - h - 1, 9, 'rgba(255,240,170,.3)');
      bolinha(px + dx - 2, py - h - 4, cor);
    }
    P(px + 1, py - 5, 3, 5, '#3f8f4a'); P(px + 10, py - 6, 3, 6, '#3f8f4a');
    // notebook, visto de trás e de lado, com a tampa cheia de adesivos
    poli([[84, 254], [130, 248], [143, 254], [97, 262]], '#07040c');
    poli([[86, 254], [130, 249], [140, 254], [97, 260]], '#6f7684');
    poli([[106, 256], [133, 251], [141, 210], [116, 212]], '#07040c');
    poli([[108, 255], [132, 250], [139, 212], [118, 214]], '#3a3f4c');
    P(119, 220, 6, 5, '#ff7fca'); P(127, 228, 7, 6, '#4fae6a'); P(128, 229, 2, 2, '#07040c'); P(131, 229, 2, 2, '#07040c');
    P(117, 240, 7, 4, '#f0d040'); P(131, 218, 4, 3, '#5ad0ff');
  }

  return {
    FOX, MESA,
    corpo: (paleta, chave, roupa) => camada('c' + chave, () => corpo(roupa), paleta),
    cabeca: (paleta, chave, op) => camada('h' + chave + [op.olhar, op.abertura, op.boca, op.antena, op.roupa].join(), () => cabeca(op), paleta),
    bracos: (paleta, chave, roupa, k) => camada('b' + chave + k, () => bracos(roupa, k), paleta),
    fundo, mesa, luzDaTela,
  };
})();
