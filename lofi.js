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
  // um pedaço de braço: um retângulo girado entre dois pontos, com a junta arredondada
  function membro(m, a, b, w, c) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
    poligono(m, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], c);
    elipse(m, b[0], b[1], w / 2, w / 2, c);
  }
  // a mão aberta, de palma para você: três dedos e o polegar
  function palma(m, x, y, c, luz) {
    elipse(m, x, y, 5, 5.5, c);
    for (const [dx, h] of [[-4, 6], [-1, 8], [2, 7]]) linha(m, x + dx, y - 4, x + dx, y - 4 - h, c, 2);
    linha(m, x + 5, y + 1, x + 8, y - 3, c, 2);
    if (luz) { ponto(m, x - 1, y - 2, luz); ponto(m, x, y - 2, luz); }
  }
  function P2(m, x, y, l, a, c) { for (let j = 0; j < a; j++) for (let i = 0; i < l; i++) ponto(m, x + i, y + j, c); }
  function linha(m, x0, y0, x1, y1, c, g = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let i = 0; i <= n; i++) for (let k = 0; k < g; k++) ponto(m, x0 + (x1 - x0) * i / n + k, y0 + (y1 - y0) * i / n, c);
  }
  function contornar(m) {
    const r = m.map(l => l.slice());
    for (let y = 0; y < m.length; y++) for (let x = 0; x < m[0].length; x++) {
      if (m[y][x]) continue;
      const viz = m[y][x - 1] || m[y][x + 1] || (m[y - 1] && m[y - 1][x]) || (m[y + 1] && m[y + 1][x]);
      if (viz) r[y][x] = '~' + viz;                    // contorno no tom mais escuro da cor vizinha
    }
    return r;
  }
  const HAVAIANA = { jaqueta: 'havaiana', jaquetaLuz: 'havaianaLuz', jaquetaSombra: 'havaianaSombra', metal: 'havaianaLuz', metalSombra: 'havaianaLuz' };
  const tachinha = (m, x, y) => { ponto(m, x, y, 'metal'); ponto(m, x + 1, y, 'metal'); ponto(m, x, y + 1, 'metalSombra'); ponto(m, x + 1, y + 1, 'metalSombra'); };
  const CALCA = '#2a2f4a', CALCA_LUZ = '#3c4466';

  // A bolha d'água do escafandro (de perfil): água translúcida, borda clara, reflexo e bolhinhas de ar.
  // borda(c): a cor do contorno do rosto dentro d'água (a água ocupa o vazio em volta dele).
  const AGUA = ['rgba(110,215,230,.4)', 'rgba(60,170,200,.48)', 'rgba(25,110,155,.6)'], CAUSTICA = 'rgba(210,250,255,.55)';
  const BOLHA_DE_LADO = { cx: 48, cy: 52, rx: 43, ry: 48 };
  function bolha(m, { cx, cy, rx, ry }, borda) {
    const dentro = (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    const H = m.length, L = m[0].length, cheio = (x, y) => y >= 0 && y < H && x >= 0 && x < L && m[y][x] && !/^rgba/.test(m[y][x]);
    const contorno = [];
    for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
      if (y < 0 || x < 0 || y >= H || x >= L || m[y][x] || dentro(x, y) > 0.9) continue;
      const v = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].find(([i, j]) => cheio(i, j));
      if (v) contorno.push([x, y, borda(m[v[1]][v[0]])]);
    }
    for (const [x, y, c] of contorno) m[y][x] = c;
    for (let y = Math.max(0, cy - ry); y <= cy + ry && y < H; y++) for (let x = Math.max(0, cx - rx); x <= cx + rx && x < L; x++) {
      const d = dentro(x, y);
      if (d > 1) continue;
      const c = m[y][x], ang = Math.atan2(y - cy, x - cx);
      if (d > 0.9) { if (!c || /^rgba/.test(c) || d > 0.95) m[y][x] = ang > -2.6 && ang < -0.9 ? '#c8f6fa' : y > cy + ry * 0.3 ? '#2a7f96' : '#68c4d4'; continue; }
      if (d > 0.62 && d < 0.74 && ang > -2.5 && ang < -1.9) { m[y][x] = '#e8feff'; continue; }   // reflexo
      if (c) continue;
      const t = (y - cy + ry) / (2 * ry);
      m[y][x] = t < 0.45 && y % 4 === 0 && (x + Math.round(Math.sin(y * 0.7) * 3)) % 7 < 2 ? CAUSTICA : AGUA[t < 0.32 ? 0 : t < 0.7 ? 1 : 2];
    }
    for (const [x, y, r] of [[cx - rx * 0.55, cy + ry * 0.25, 2], [cx - rx * 0.62, cy + ry * 0.05, 1], [cx - rx * 0.5, cy - ry * 0.12, 1], [cx + rx * 0.6, cy - ry * 0.45, 1]]) {
      const X = Math.round(x), Y = Math.round(y);
      if (r > 1) { for (const [i, j] of [[-1, -2], [0, -2], [-2, -1], [1, -1], [-2, 0], [1, 0], [-1, 1], [0, 1]]) ponto(m, X + i, Y + j, '#d8fbff'); ponto(m, X - 1, Y - 1, '#ffffff'); }
      else { ponto(m, X, Y, '#d8fbff'); ponto(m, X + 1, Y, '#d8fbff'); }
    }
  }
  // Peixinhos que dão a volta na cabeça, de vez em quando: atrás dela só aparecem na água.
  const MASCARAS = new WeakMap();
  const [aq, ag] = (() => { const c = document.createElement('canvas'); c.width = 150; c.height = 186; return [c, c.getContext('2d')]; })();
  function mascaraDeAgua(img) {
    let c = MASCARAS.get(img);
    if (c) return c;
    c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 3; i < p.length; i += 4) p[i] = p[i] > 0 && p[i] < 250 ? 255 : 0;
    x.putImageData(d, 0, 0); MASCARAS.set(img, c);
    return c;
  }
  const PEIXES = { lado: { cx: 50, rx: 33, ry: 4, alturas: [88, 34] }, frente: { cx: 48, rx: 34, ry: 4, alturas: [84, 30] } };   // um no queixo, outro no moicano
  function peixes(ctx, img, X, Y, n, onde) {
    const t = n % 360, DUR = 110;                  // a cada 30 s, duas voltas em ~9 s
    if (t >= DUR) return;
    const b = PEIXES[onde], tras = [], frente = [];
    for (const [k, cor, rabo] of [[0, '#f08a2a', '#f8c050'], [1, '#5ad0ff', '#c8f0ff']]) {
      const a = -Math.PI / 2 + (t / DUR) * Math.PI * 4 + k * 2.2;
      const x = b.cx + Math.cos(a) * b.rx, y = b.alturas[k] + Math.sin(a) * b.ry;
      (Math.sin(a) > 0 ? frente : tras).push([x, y, -Math.sin(a) >= 0 ? 1 : -1, cor, rabo, Math.cos(a) * Math.cos(a) < 0.15]);
    }
    const peixe = (g2, ox, oy, [x, y, dir, cor, rabo, deFrente]) => {
      const P = (i, j, l, h, c) => { g2.fillStyle = c; g2.fillRect(Math.round(ox + x + (dir > 0 ? i : -i - l)), Math.round(oy + y + j), l, h); };
      if (deFrente) { P(-2, -2, 5, 6, cor); P(-1, -3, 3, 8, cor); P(-1, 5, 3, 1, rabo); P(-2, -1, 1, 1, '#07040c'); P(2, -1, 1, 1, '#07040c'); P(0, 2, 1, 1, '#07040c'); return; }   // de frente: só o focinho
      P(-4, -2, 8, 5, cor); P(-3, -3, 6, 1, cor); P(-3, 3, 6, 1, cor); P(-2, -4, 3, 1, rabo);   // corpo e nadadeira de cima
      P(-1, 1, 3, 1, rabo);                                                                   // a barriga clara
      P(-7, -3, 2, 2, rabo); P(-6, -1, 2, 3, rabo); P(-7, 2, 2, 2, rabo);                   // o rabo
      P(1, -1, 1, 1, '#ffffff'); P(2, -1, 1, 1, '#07040c');
    };
    if (tras.length) {
      ag.clearRect(0, 0, 150, 186); ag.globalCompositeOperation = 'source-over';
      tras.forEach(f => peixe(ag, 0, 0, f));
      ag.globalCompositeOperation = 'destination-in'; ag.drawImage(mascaraDeAgua(img), 0, 0);
      ag.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.65; ctx.drawImage(aq, X, Y); ctx.globalAlpha = 1;
    }
    frente.forEach(f => peixe(ctx, X, Y, f));
  }

  // ---------- O Fox de perfil (olhando para a direita) ----------
  // o esqueleto do braço da frente e a linha das costas (arredondada, de leve corcunda para a tela)
  const OMBRO = [47, 114], COTOVELO = [63, 146], PULSO = [100, 145];
  const COSTAS_PTS = [[96, 48], [99, 42], [102, 37], [106, 33.5], [112, 31.5], [122, 30.5], [140, 30.5], [154, 31], [164, 32]];
  const COSTAS = y => { for (let i = 1; i < COSTAS_PTS.length; i++) { const [y0, x0] = COSTAS_PTS[i - 1], [y1, x1] = COSTAS_PTS[i]; if (y <= y1) return x0 + (x1 - x0) * (y - y0) / (y1 - y0); } return 24; };
  function corpo(roupa, segura, semBracos, gesto) {   // gesto: 'cima0'/'cima1' (braços para cima) ou 'joinha', desenhados de perfil
    const cima = /^cima/.test(gesto || '');
    if (gesto) semBracos = true;   // semBracos: virado para você com os braços de frente (os de perfil somem)
    const m = nova(150, 186);
    // pernas: a coxa vai para baixo da mesa
    const traje = /[aer]/.test(roupa), linho = roupa.includes('b'), noir = roupa.includes('d'), armor = roupa.includes('r'), mago = roupa.includes('w'), otaku = roupa.includes('j');
    poligono(m, [[24, 150], [70, 150], [104, 156], [106, 170], [40, 174], [24, 168]], traje || mago ? 'jaqueta' : linho ? '#5a4a32' : noir ? '#3a2a22' : CALCA);
    linha(m, 44, 152, 102, 157, traje ? 'jaquetaLuz' : CALCA_LUZ, 1);
    // pescoço
    poligono(m, [[44, 84], [61, 88], [64, 108], [43, 108]], 'peleSombra');
    // jaqueta: costas curvadas à esquerda, peito à direita
    poligono(m, [[30, 104], [48, 99], [64, 103], [74, 116], [81, 134], [83, 160], [24, 160], [19, 132], [23, 113]], 'jaqueta');
    poligono(m, [[23, 113], [30, 104], [36, 108], [29, 160], [24, 160], [19, 132]], 'jaquetaSombra');
    poligono(m, [[62, 103], [68, 106], [65, 118]], 'camiseta');
    poligono(m, [[42, 101], [51, 97], [60, 102], [52, 108]], 'jaquetaLuz');            // gola
    if (!linho && !otaku) linha(m, 68, 107, 82, 152, 'jaquetaLuz', 2);                           // a frente aberta
    if (noir) {                                       // detetive: sobretudo com gola levantada, cinto e a aba caindo no colo
      poligono(m, [[22, 148], [72, 150], [80, 167], [26, 171]], 'jaqueta');
      linha(m, 26, 170, 79, 166, 'jaquetaSombra', 2); linha(m, 46, 152, 50, 169, 'jaquetaSombra');
      linha(m, 22, 138, 80, 141, 'jaquetaSombra', 3); P2(m, 72, 138, 5, 5, '#f2c66a'); P2(m, 73, 139, 3, 3, 'jaquetaSombra');
      linha(m, 34, 104, 48, 100, 'jaquetaSombra', 2);
      poligono(m, [[30, 106], [36, 86], [46, 88], [52, 100]], 'jaquetaLuz'); poligono(m, [[36, 88], [44, 89], [48, 98], [38, 98]], '#d9a763');
      poligono(m, [[59, 100], [66, 102], [63, 107]], '#d8cdb0');
    }
    if (linho) {                                      // botânico: bandoleira de frascos nas costas e avental verde na frente
      linha(m, 22, 112, 46, 150, 'couro', 3);
      for (const [x, y, cor] of [[22, 118, 'luz2'], [28, 127, 'rosa'], [34, 136, 'planta']]) {
        for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) ponto(m, x + i, y + j, j < 2 ? 'couro' : i === 0 || i === 4 || j === 7 || j < 4 ? 'frasco' : cor);
        ponto(m, x + 1, y + 4, 'olho');
      }
      poligono(m, [[58, 104], [67, 104], [78, 124], [84, 160], [60, 160], [55, 122]], 'avental');
      linha(m, 58, 104, 56, 160, 'aventalSombra');
      linha(m, 50, 99, 60, 105, 'couro', 2);
      poligono(m, [[66, 134], [79, 133], [81, 146], [68, 147]], 'aventalSombra'); poligono(m, [[67, 135], [78, 134], [80, 145], [69, 146]], 'avental');
      elipse(m, 72, 131, 3, 3, 'latao'); elipse(m, 72, 131, 1.5, 1.5, 'lente'); linha(m, 72, 134, 72, 137, 'couro', 2);
      linha(m, 77, 128, 77, 135, 'ipe');
    }
    if (mago) {                                       // mago: manto de estrelas, cinto de corda, broche de lua
      for (let y = 100; y < 175; y++) for (let x = 0; x < 110; x++) if (/^jaqueta/.test(m[y][x] || '') && ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0) % 47 === 0) ponto(m, x, y, y % 2 ? '#f0d040' : '#f6e8a0');
      linha(m, 21, 140, 82, 143, '#e8c050', 2); linha(m, 21, 142, 82, 145, '#a87a20');
      linha(m, 74, 144, 72, 156, '#e8c050'); linha(m, 77, 144, 77, 154, '#e8c050');
      elipse(m, 63, 109, 3.5, 3.5, '#e8c050'); elipse(m, 64, 108, 2.5, 2.5, 'camiseta'); ponto(m, 61, 109, '#fff8c0');
    }
    if (otaku) {                                      // otaku: capuz de orelhinha nas costas, headset no pescoço, cordão, bolso
      linha(m, 44, 99, 64, 103, 'faixa', 2); elipse(m, 52, 100, 4, 5, 'faixa'); elipse(m, 52, 100, 2, 3, '#4fe0d8'); ponto(m, 51, 98, '#c8fff8');
      linha(m, 66, 105, 68, 121, '#f0f0f0'); P2(m, 67, 122, 2, 2, 'faixa');
      linha(m, 56, 136, 80, 136, 'jaquetaSombra'); linha(m, 80, 136, 82, 148, 'jaquetaSombra');
      linha(m, 22, 148, 82, 150, 'jaquetaSombra', 2);                                // a barra do moletom
    }
    if (!traje && !linho && !noir && !mago && !otaku) for (const [x, y] of [[38, 106], [44, 103], [33, 116], [33, 126], [33, 136], [33, 146]]) tachinha(m, x, y);
    // costas retas e magras: corta tudo o que passa da linha das costas (o tronco era fundo demais e parecia corcunda)
    for (let y = 92; y < 176; y++) { const lim = COSTAS(Math.min(y, 164)); for (let x = 0; x < lim; x++) if (m[y][x] && !/^pele/.test(m[y][x])) m[y][x] = null; }
    for (let y = 100; y < 160; y++) { const x = Math.ceil(COSTAS(y)); if (/^jaqueta/.test(m[y][x] || '')) m[y][x] = 'jaquetaSombra'; }
    if (otaku) {                                      // o capuz caído nas costas, com a orelhinha
      poligono(m, [[28, 120], [29, 104], [36, 96], [48, 96], [44, 106], [36, 116]], 'jaquetaSombra');
      poligono(m, [[33, 99], [31, 89], [39, 96]], 'jaquetaSombra'); poligono(m, [[34, 97], [33, 92], [37, 96]], 'rosa');
      linha(m, 30, 104, 36, 97, 'jaquetaLuz');
    }
    // antebraço de trás: passa por trás do peito (só pinta onde não há corpo) e chega à mão de trás
    if ((!semBracos || /^(joinha|paz)/.test(gesto || '')) && !(segura && segura.tipo === 'guitarra')) {
      const b = m.map(l => l.map(() => null)), antes = m.map(l => l.slice());
      membro(b, [70, 128], [106, 134], 9, 'jaqueta'); membro(b, [70, 128], [70, 128], 9, 'jaqueta');
      linha(b, 70, 132, 106, 138, 'jaquetaSombra', 1);
      for (let y = 0; y < b.length; y++) for (let x = 0; x < b[0].length; x++) {
        if (!b[y][x] || antes[y][x]) continue;
        m[y][x] = antes[y][x - 1] ? 'jaquetaSombra' : b[y][x];   // costura de sombra onde sai de trás do peito
      }
    }
    // braço da frente: ombro, cotovelo, antebraço até o teclado
    if (!semBracos) {                                // ombro redondo e o braço descendo até o cotovelo, com um contorno que o separa do peito
      membro(m, OMBRO, COTOVELO, 17, 'jaquetaSombra'); elipse(m, OMBRO[0], OMBRO[1], 10.5, 10.5, 'jaquetaSombra');
      membro(m, OMBRO, COTOVELO, 14, 'jaqueta'); elipse(m, OMBRO[0], OMBRO[1], 9, 9, 'jaqueta');
      for (let a = -2.4; a < -0.6; a += 0.08) ponto(m, OMBRO[0] + Math.cos(a) * 7, OMBRO[1] + Math.sin(a) * 7, 'jaquetaLuz');   // a luz no alto do ombro
      linha(m, OMBRO[0] + 5, OMBRO[1] + 3, COTOVELO[0] + 5, COTOVELO[1] - 3, 'jaquetaLuz', 2);
    }
    if (linho || noir || otaku || mago) { /* os detalhes da manga vão no antebraço */ }
    else if (!traje) { if (!semBracos) for (const f of [0.25, 0.5, 0.75]) tachinha(m, OMBRO[0] + (COTOVELO[0] - OMBRO[0]) * f + 3, OMBRO[1] + (COTOVELO[1] - OMBRO[1]) * f - 2); }
    else if (armor) {                                // armadura: gola de aço, peitoral dourado com o núcleo, ombreira polida, cinto
      const ROXO = ['#f0dcff', '#b28cf0', '#7a50c4', '#482a86'];
      poligono(m, [[44, 94], [62, 97], [66, 106], [42, 106]], '#8a90a8'); linha(m, 44, 97, 62, 99, '#d8dcec'); linha(m, 43, 102, 64, 103, '#d8dcec');
      poligono(m, [[60, 106], [74, 112], [81, 130], [66, 134], [58, 120]], '#d89a28'); poligono(m, [[60, 106], [74, 112], [76, 118], [61, 113]], '#f8d860'); linha(m, 66, 134, 81, 130, '#8a5414');
      elipse(m, 70, 122, 3.5, 3.5, '#0c3a48'); elipse(m, 70, 122, 2.5, 2.5, '#4fe0d8'); ponto(m, 69, 121, '#ffffff');
      linha(m, 32, 148, 82, 150, '#d89a28', 2);
      for (let y = 96; y < 121; y++) for (let x = 30; x < 59; x++) {
        const r = ((x - 44) / 13) ** 2 + ((y - 108) / 11.5) ** 2;
        if (r > 1) continue;
        const d = ((x - 44) * 0.5 + (y - 108) * -0.8) / 12;
        m[y][x] = Math.abs(Math.sqrt(r) - 0.72) < 0.06 ? '#2a1650' : ROXO[d > 0.5 ? 0 : d > 0.1 ? 1 : d > -0.35 ? 2 : 3];
      }
      elipse(m, 44, 112, 2, 2, '#d89a28');
    }
    else if (roupa.includes('e')) {                  // escafandro: peitoral de latão com rebites por cima do traje de lona
      poligono(m, [[24, 112], [32, 100], [64, 100], [74, 108], [78, 120], [30, 124]], 'latao');
      poligono(m, [[24, 112], [32, 100], [38, 102], [32, 123], [30, 124]], 'lataoSombra');
      linha(m, 34, 100, 64, 100, 'cobreSombra');
      for (let k = 0; k < 7; k++) { const x = 32 + k * 7, y = 118 + Math.round(Math.abs(k - 3) / 2); ponto(m, x, y, 'cobreSombra'); ponto(m, x + 1, y, 'cobreSombra'); }
    } else {                                          // traje: faixa laranja no braço, painel no peito, bandeirinha
      if (!semBracos) { linha(m, 44, 126, 56, 122, 'camiseta', 2); }
      poligono(m, [[70, 118], [78, 120], [80, 132], [72, 131]], 'metalSombra');
      for (const [y, cor] of [[122, 'luz1'], [125, 'luz0'], [128, 'luz2']]) { ponto(m, 74, y, cor); ponto(m, 75, y, cor); }
      poligono(m, [[30, 112], [38, 110], [38, 116], [30, 118]], '#2a4a8a'); ponto(m, 33, 113, '#eef0f4'); ponto(m, 35, 112, '#eef0f4');
    }
    if (!segura && !semBracos) {                     // o antebraço: do cotovelo para a frente, afinando até o punho
      membro(m, COTOVELO, PULSO, 13, 'jaquetaSombra'); membro(m, COTOVELO, PULSO, 11, 'jaqueta'); elipse(m, COTOVELO[0], COTOVELO[1], 7, 7, 'jaqueta');
      linha(m, COTOVELO[0] + 2, COTOVELO[1] - 5, PULSO[0] - 2, PULSO[1] - 4, 'jaquetaLuz', 2);
      linha(m, COTOVELO[0] - 4, COTOVELO[1] + 3, COTOVELO[0] + 2, COTOVELO[1] + 6, 'jaquetaSombra');                 // a dobra do cotovelo
      linha(m, PULSO[0] - 2, PULSO[1] - 5, PULSO[0], PULSO[1] + 4, 'jaquetaSombra', 2);                             // o punho
      if (noir) linha(m, PULSO[0] - 8, PULSO[1] - 5, PULSO[0] - 6, PULSO[1] + 5, 'jaquetaSombra', 2);
      if (otaku) for (const d of [-7, -5, -3]) linha(m, PULSO[0] + d, PULSO[1] - 5, PULSO[0] + d + 1, PULSO[1] + 5, 'jaquetaSombra');   // a barra canelada
      if (armor) { elipse(m, COTOVELO[0], COTOVELO[1], 4, 4, '#d89a28'); elipse(m, COTOVELO[0], COTOVELO[1], 2, 2, '#8a5414'); linha(m, PULSO[0] - 6, PULSO[1] - 5, PULSO[0] - 4, PULSO[1] + 5, '#d89a28', 2); }
      if (linho) { linha(m, PULSO[0] - 12, PULSO[1] - 6, PULSO[0] - 9, PULSO[1] + 5, 'jaquetaLuz', 3); linha(m, PULSO[0] - 13, PULSO[1] - 5, PULSO[0] - 11, PULSO[1] + 5, 'jaquetaSombra'); }   // manga arregaçada
      if (mago) { poligono(m, [[PULSO[0] - 12, PULSO[1] - 5], [PULSO[0] - 1, PULSO[1] - 8], [PULSO[0], PULSO[1] + 9], [PULSO[0] - 12, PULSO[1] + 6]], 'jaquetaLuz'); linha(m, PULSO[0] - 12, PULSO[1] + 6, PULSO[0], PULSO[1] + 9, 'jaquetaSombra'); linha(m, PULSO[0] - 1, PULSO[1] - 8, PULSO[0], PULSO[1] + 9, '#e8c050', 2); }   // manga larga com barra dourada
    }
    if (roupa.includes('c')) {                       // cachecol do frio, com a ponta caindo na frente
      poligono(m, [[42, 92], [62, 94], [68, 106], [40, 106]], 'cachecol');
      poligono(m, [[60, 104], [68, 104], [70, 126], [62, 126]], 'cachecol');
      for (let y = 92; y < 127; y++) for (let x = 38; x < 72; x++) if (m[y][x] === 'cachecol' && (y < 105 ? x % 8 < 3 : y % 8 < 3)) m[y][x] = 'cachecolSombra';
    }
    if (cima) {                                       // os dois braços para cima, presos aos ombros de perfil
      const a = gesto === 'cima1' ? 1 : 0;
      membro(m, [28, 110], [10, 106], 9, 'jaquetaSombra'); membro(m, [10, 106], [8, 80 - (1 - a) * 5], 8, 'jaquetaSombra');
      palma(m, 8, 74 - (1 - a) * 5, 'peleSombra');
      membro(m, [50, 108], [84, 114], 11, 'jaqueta'); membro(m, [84, 114], [102, 88 - a * 5], 9, 'jaqueta');
      linha(m, 56, 106, 82, 110, 'jaquetaLuz', 2); linha(m, 86, 108, 99, 90 - a * 5, 'jaquetaLuz', 2);
      palma(m, 104, 81 - a * 5, 'pele', 'peleLuz');
    } else if (/^(joinha|paz)/.test(gesto)) {         // um braço só sobe, de perfil: polegar para cima ou o V da paz
      const b = +gesto.slice(-1) || 0, C = [79, 128], M = [99, 108 - b];          // cotovelo e punho (b: balancinho)
      membro(m, OMBRO, C, 17, 'jaquetaSombra'); elipse(m, OMBRO[0], OMBRO[1], 10.5, 10.5, 'jaquetaSombra');
      membro(m, C, M, 13, 'jaquetaSombra');
      membro(m, OMBRO, C, 14, 'jaqueta'); elipse(m, OMBRO[0], OMBRO[1], 9, 9, 'jaqueta'); membro(m, C, M, 11, 'jaqueta');
      for (let a = -2.4; a < -0.6; a += 0.08) ponto(m, OMBRO[0] + Math.cos(a) * 7, OMBRO[1] + Math.sin(a) * 7, 'jaquetaLuz');
      linha(m, OMBRO[0] + 4, OMBRO[1] - 4, C[0] - 2, C[1] - 7, 'jaquetaLuz', 2); linha(m, C[0] + 2, C[1] - 6, M[0] - 4, M[1] + 2, 'jaquetaLuz', 2);
      linha(m, M[0] - 6, M[1] + 2, M[0] + 3, M[1] + 5, 'jaquetaSombra', 2);                          // o punho da manga
      const [x, y] = [M[0] + 2, M[1] - 4];
      elipse(m, x, y, 6, 5.5, 'pele');                                                          // a mão fechada
      if (gesto.startsWith('joinha')) {
        for (const d of [-3, 0, 3]) linha(m, x + 2, y + d, x + 5, y + d, 'peleSombra');           // os dedos dobrados
        poligono(m, [[x - 4.5, y - 3], [x - 3.5, y - 13], [x + 0.5, y - 13], [x + 0.5, y - 4]], 'pele'); elipse(m, x - 1.5, y - 13, 2, 2, 'pele');   // o polegar
        ponto(m, x - 3, y - 14, 'peleLuz'); ponto(m, x - 3, y - 13, 'peleLuz'); ponto(m, x - 2, y - 15, 'peleLuz'); linha(m, x, y - 11, x, y - 5, 'peleSombra');
      } else {
        for (const [dx, tx] of [[-2, -6], [2, 5]]) {                                             // o indicador e o médio abertos em V
          linha(m, x + dx, y - 3, x + tx, y - 16, 'pele', 3); elipse(m, x + tx + 0.5, y - 16, 1.5, 1.5, 'pele');
          ponto(m, x + tx, y - 15, 'peleLuz');
        }
        linha(m, x - 1, y - 4, x - 1, y - 9, 'peleSombra');
        for (const d of [1, 4]) linha(m, x + 3, y + d - 1, x + 6, y + d - 1, 'peleSombra');      // anelar e mindinho dobrados
        linha(m, x - 5, y + 1, x - 1, y + 2, 'peleSombra');                                       // o polegar por cima
      }
      ponto(m, x - 2, y - 2, 'peleLuz'); ponto(m, x - 1, y - 2, 'peleLuz');
    }
    if (roupa.includes('h')) for (const l of m) for (let x = 0; x < l.length; x++) if (HAVAIANA[l[x]]) l[x] = HAVAIANA[l[x]];
    return m;
  }
  function maos(m, k) {
    // mãos espalmadas sobre as teclas: costas da mão chata e três dedos compridos apontando
    // para a frente. k: qual mão levanta um dedo (0 a de trás, 1 a da frente); -1: apoiadas.
    const mao = (x, y, c, sombra, sobe) => {
      poligono(m, [[x + 2, y + 1], [x + 7, y - 1], [x + 14, y], [x + 15, y + 8], [x + 4, y + 9]], c);   // costas da mão
      linha(m, x + 5, y + 6, x + 12, y + 6, sombra);
      [0, 3, 6].forEach((dy, i) => {                                                                   // três dedos curtos, dobrados na tecla
        const s = sobe === i ? 2 : 0, fim = x + 19 - i;
        linha(m, x + 14, y + dy, fim, y + dy + 1 - s, c); linha(m, x + 14, y + dy + 1, fim, y + dy + 2 - s, c);
        ponto(m, fim + 1, y + dy + 2 - s, c); ponto(m, fim + 1, y + dy + 3 - s, c);                   // a ponta descendo na tecla
        if (c === 'pele') ponto(m, x + 14, y + dy, 'peleLuz');                                       // o nó do dedo pega luz
      });
      if (c === 'pele') linha(m, x + 4, y, x + 12, y, 'peleLuz');
      linha(m, x + 6, y + 9, x + 10, y + 10, c, 2);                                                    // o polegar
    };
    mao(106, 132, 'peleSombra', 'peleSombra', k === 0 ? 1 : -1);      // a de trás, no fundo do teclado
    if (k !== -2) mao(101, 140, 'pele', 'peleSombra', k === 1 ? 2 : -1);   // -2: a da frente está segurando algo
  }

  // ---------- O que ele segura com a mão da frente: café, celular, jornal ----------
  const DE_LADO = ['cafe', 'celular', 'jornal', 'comida', 'livro', 'videogame', 'fone', 'guitarra'];
  const naMao = s => s && s.tipo !== 'fone' ? s : null;   // com o fone ele continua digitando
  const CANECA = '#23212e', CELULAR = '#2a2438', PAPEL = '#cfcabb';
  // o astronauta: luvas brancas e a caneca branca de faixa laranja
  const ESMALTE = { [CANECA]: '#e8e4d8', '#4fae6a': '#2a5a8a', '#e8e4c8': '#2a5a8a', '#3a3450': '#2a5a8a' };   // a caneca esmaltada do escafandro
  const LATA = { [CANECA]: '#d8dcec', '#3a3450': '#4fe0d8', '#4fae6a': '#4fe0d8' };   // a lata de energia da armadura
  const XICARA = { [CANECA]: '#e8e0d0', '#3a3450': '#c02f84', '#4fae6a': '#c02f84' };   // a xícara de lanchonete do detetive
  const BARRO = { [CANECA]: '#c8683a', '#3a3450': '#a04a28' };   // a caneca de barro do botânico
  const LUVA = { pele: '#e8ecf2', peleSombra: '#9aa2ae', [CANECA]: '#e8ecf2', '#4fae6a': '#e07a2a', '#e8e4c8': '#e07a2a', '#3a3450': '#b9c0cc' };
  // gira em volta de H: a > 0 inclina o topo para trás, para o rosto
  const girar = (H, a) => ([x, y]) => [H[0] + x * Math.cos(a) + y * Math.sin(a), H[1] - x * Math.sin(a) + y * Math.cos(a)];
  function antebraco(m, H) {                         // do cotovelo, apoiado perto da mesa, até a mão
    const E = COTOVELO, d = Math.hypot(H[0] - E[0], H[1] - E[1]), px = -(H[1] - E[1]) / d, py = (H[0] - E[0]) / d;
    poligono(m, [[E[0] + px * 5, E[1] + py * 5], [E[0] - px * 5, E[1] - py * 5], [H[0] - px * 3.5, H[1] - py * 3.5], [H[0] + px * 3.5, H[1] + py * 3.5]], 'jaqueta');
    linha(m, E[0] - px * 3, E[1] - py * 3, H[0] - px * 2, H[1] - py * 2, 'jaquetaLuz');
  }
  function punho(m, x, y) { elipse(m, x, y, 3.5, 4, 'pele'); for (const j of [-2, 0, 2]) ponto(m, x + 2, y + j, 'peleSombra'); }
  // s: o objeto do app (cafe: gole 0..1; celular: selfie; jornal: vira -1..7); p: o polegar mexendo
  function segurar(m, s, p) {
    if (s.tipo === 'guitarra') {                     // no colo, o braço subindo para a frente; uma mão nas cordas, a outra nas casas
      const VERM = '#d8203c', SOMB = '#8a1024', LUZG = '#ff6a7a';
      membro(m, [92, 134], [107, 120], 7, 'jaquetaSombra');                    // o antebraço de trás, por trás do braço da guitarra
      elipse(m, 80, 140, 13, 10, SOMB); elipse(m, 79, 139, 12, 9, VERM);       // o corpo, de bojo largo embaixo
      elipse(m, 93, 131, 9, 7, SOMB); elipse(m, 92, 130, 8, 6, VERM);
      linha(m, 70, 133, 84, 128, LUZG); linha(m, 86, 125, 96, 124, LUZG);
      poligono(m, [[80, 134], [92, 129], [95, 135], [84, 141]], '#e8e4c8');   // escudo creme
      P2(m, 82, 136, 6, 2, '#23212e'); P2(m, 88, 133, 6, 2, '#23212e');       // captadores
      poligono(m, [[96, 127], [133, 98], [136, 102], [99, 131]], '#4a2c16');   // o braço, com trastes
      linha(m, 97, 128, 134, 99, '#c89058');
      for (let k = 1; k < 7; k++) { const x = 99 + k * 5, y = 128 - k * 4; linha(m, x, y, x + 2, y + 3, '#ffffff'); }
      poligono(m, [[133, 98], [140, 92], [143, 96], [136, 102]], '#3a2a20');   // a cabeça, com as tarraxas
      for (const [x, y] of [[137, 93], [140, 91], [142, 97]]) ponto(m, x, y, '#d8dcec');
      linha(m, 76, 140, 135, 100, '#e8e4c8');                                    // as cordas
      elipse(m, 108, 123, 4, 3.5, 'peleSombra');                                 // a mão de trás, os dedos dobrados por cima das casas
      for (const dx of [-3, 0, 3]) { linha(m, 108 + dx, 115, 108 + dx, 120, 'peleSombra', 2); ponto(m, 109 + dx, 114, 'pele'); }
      const H = [84, p ? 130 : 135];                                             // a mão da frente, batendo nas cordas
      antebraco(m, [H[0] - 2, H[1] + 1]);
      punho(m, ...H); ponto(m, H[0] + 4, H[1] - 1, '#f0d040');                  // a palheta
      return;
    }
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
    for (let y = 44; y < 55; y++) for (let x = 50; x < 74; x++) if (m[y][x] === 'pele' && ((x - 61) / 8.5) ** 2 + ((y - 49) / 3.4) ** 2 < 1) m[y][x] = 'peleLuz';   // brilho da testa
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
    if (boca === 0) { linha(m, 68, 87, 73, 88, 'boca'); linha(m, 73, 88, 76, 86, 'boca'); ponto(m, 77, 85, 'boca'); ponto(m, 67, 86, 'boca'); ponto(m, 74, 89, 'olho'); }
    else elipse(m, 73, 86, [3, 3, 2][boca - 1] || 3, [2, 3, 3][boca - 1] || 3, 'boca');
    // acabamento: a sombra passa para a luz com um pontilhado, e a borda da frente pega a luz da tela
    {
      const a = m.map(l => l.slice());
      for (let y = 44; y < 99; y++) for (let x = 1; x < 90; x++) if (a[y][x] === 'pele' && (a[y][x - 1] === 'peleSombra' || a[y + 1] && a[y + 1][x] === 'peleSombra') && (x + y) % 2) m[y][x] = 'peleSombra';
      for (let y = 50; y < 95; y++) { let x = 95; while (x > 40 && !/^pele/.test(a[y][x] || '')) x--; if (a[y][x] === 'pele') m[y][x] = 'peleLuz'; }
    }
    if (comFone) fone(m);
    if (roupa.includes('b')) {                       // raminho com flor de ipê preso no moicano
      linha(m, 66, 44, 74, 26, 'folha');
      for (const [x, y, l] of [[68, 38, 1], [71, 32, -1], [73, 28, 1]]) { elipse(m, x + l * 3, y, 2, 1, 'planta'); ponto(m, x + l * 4, y - 1, 'folha'); }
      for (const [i, j] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) ponto(m, 75 + i, 23 + j, 'ipe');
      ponto(m, 75, 23, 'contorno');
    }
    if (roupa.includes('w')) {                       // mago: chapéu pontudo de perfil, a ponta caindo para trás, aba larga
      const CH = ['#2a1a60', '#4a2f9a', '#6a4fc8'];
      for (let y = 0; y < 54; y++) for (let x = 0; x < 150; x++) if (/^moicano/.test(m[y][x] || '')) m[y][x] = null;
      const cone = nova(150, 186); poligono(cone, [[30, 44], [80, 44], [70, 30], [60, 18], [50, 10], [38, 6], [26, 8], [18, 14], [24, 15], [34, 14], [40, 22], [36, 32]], 1);
      for (let y = 0; y < 46; y++) for (let x = 0; x < 150; x++) if (cone[y][x] && m[y][x] !== 'bola') m[y][x] = x > 62 - (44 - y) * 0.3 ? CH[1] : x < 44 - (44 - y) * 0.2 ? CH[0] : CH[2];
      const aba = nova(150, 186); elipse(aba, 57, 47, 47, 4, 1);                  // a aba, de perfil: uma elipse achatada
      for (let y = 40; y < 54; y++) for (let x = 0; x < 150; x++) if (aba[y][x] && m[y][x] !== 'bola') m[y][x] = !aba[y - 1][x] ? CH[2] : !aba[y + 1][x] ? CH[0] : y < 47 ? CH[2] : CH[1];
      for (let x = 32; x <= 78; x++) for (let y = 39; y <= 42; y++) if (m[y][x] && m[y][x] !== 'bola') m[y][x] = y === 42 ? '#a87a20' : '#e8c050';   // faixa
      elipse(m, 68, 40, 2.5, 2.5, '#f6e8a0'); ponto(m, 69, 39, '#e8c050'); ponto(m, 70, 40, '#e8c050');   // a lua
      for (const [x, y] of [[52, 30], [62, 34], [44, 20], [30, 10]]) { ponto(m, x, y, '#f0d040'); ponto(m, x - 1, y, '#f0d040'); ponto(m, x + 1, y, '#f0d040'); ponto(m, x, y - 1, '#f0d040'); ponto(m, x, y + 1, '#f0d040'); }
      ponto(m, 19, 13, '#f0d040');
    }
    if (roupa.includes('r')) {                       // armadura: capacete de metal roxo, visor turquesa com o olho aceso, ouvido dourado
      const ROXO = ['#f0dcff', '#b28cf0', '#7a50c4', '#482a86'], VIS = [[55, 54], [84, 56], [87, 70], [81, 80], [58, 79], [53, 66]];
      const cab = nova(150, 186), vis = nova(150, 186);
      poligono(cab, CAB, 1); poligono(cab, [[40, 60], [10, 48], [17, 68], [38, 76]], 1); poligono(vis, VIS, 1);
      const OLHO = { olho: '#baf6dc', iris: '#f8c840', pupila: '#07242c', contorno: '#8ff0d8' };
      for (let y = 0; y < 110; y++) for (let x = 0; x < 100; x++) {
        const c = m[y][x];
        if (vis[y][x]) { m[y][x] = OLHO[c] || ['#0e5a64', '#0c4c58', '#0a404c', '#083642'][Math.min(3, Math.max(0, Math.floor((y - 54) / 7)))]; continue; }
        if (cab[y][x] && (/^pele/.test(c || '') || c === 'boca')) { const d = ((x - 56) * 0.5 + (y - 62) * -0.8) / 30; m[y][x] = ROXO[d > 0.45 ? 0 : d > 0.1 ? 1 : d > -0.3 ? 2 : 3]; }
        else if (!cab[y][x] && c === 'peleSombra') m[y][x] = '#a8aec4';   // antenas de metal
        else if (c === 'bola') m[y][x] = '#4fe0d8';
      }
      for (let i = 0; i < VIS.length; i++) { const [a, b] = VIS[i], [c, d] = VIS[(i + 1) % VIS.length]; linha(m, a, b, c, d, '#07040f'); }
      linha(m, 59, 58, 57, 75, '#4fe0d8'); linha(m, 82, 59, 79, 77, '#2a98a4');
      elipse(m, 30, 64, 5, 7, '#d89a28'); elipse(m, 30, 64, 3, 5, '#3a2410'); linha(m, 29, 61, 29, 67, '#4fe0d8');
      for (const y of [86, 89]) linha(m, 66, y, 76, y - 1, '#482a86');
    }
    if (roupa.includes('d')) {                       // chapéu de detetive: a crista fura a copa, a aba faz sombra no olho
      for (let y = 47; y < 57; y++) for (let x = 44; x < 86; x++) if (m[y][x] === 'pele' || m[y][x] === 'peleLuz') m[y][x] = 'peleSombra';
      linha(m, 57, 54, 74, 55, 'contorno', 2);
      poligono(m, [[31, 45], [33, 28], [41, 21], [52, 25], [62, 21], [70, 28], [71, 45]], '#6b4528');
      poligono(m, [[31, 45], [33, 28], [41, 21], [45, 23], [40, 45]], '#33201a');
      poligono(m, [[56, 24], [62, 21], [70, 28], [66, 31], [58, 27]], '#94643a');
      poligono(m, [[30, 38], [72, 38], [72, 45], [30, 45]], '#c02f84'); poligono(m, [[30, 38], [41, 38], [41, 45], [30, 45]], '#5c1346');
      poligono(m, [[14, 47], [30, 43], [72, 43], [93, 48], [91, 52], [72, 49], [30, 49], [16, 51]], '#4a2e1c');
      linha(m, 15, 47, 30, 44, '#94643a'); linha(m, 72, 44, 92, 48, '#94643a'); linha(m, 16, 51, 91, 52, '#24140c');
      for (let y = 50; y < 56; y++) for (let x = 28; x < 72; x++) if (/^moicano/.test(m[y][x] || '')) m[y][x] = 'peleSombra';
      if (boca === 0) { linha(m, 76, 85, 87, 81, '#e8d9b0'); ponto(m, 88, 80, '#f2c66a'); }   // o palito
    }
    if (roupa.includes('e')) {                       // bolha d'água retrô-futurista: o rosto aparece, e os peixinhos moram nela
      bolha(m, BOLHA_DE_LADO, c => '~' + c);
      poligono(m, [[34, 94], [68, 98], [68, 105], [34, 101]], 'latao');
      linha(m, 34, 94, 68, 98, 'lataoSombra'); linha(m, 34, 101, 68, 105, 'lataoSombra');
      for (let k = 0; k < 5; k++) ponto(m, 38 + k * 7, 98 + k * 0.6, 'cobreSombra');
      for (let i = 0; i <= 20; i++) { const t = i / 20, x = 12 - t * 6, y = 80 + t * 38; elipse(m, x, y, 3, 2, i % 2 ? 'lataoSombra' : '#4e4a3a'); }   // mangueira de ar
      elipse(m, 12, 79, 4, 4, 'lataoSombra'); elipse(m, 12, 79, 3, 3, 'latao'); ponto(m, 11, 78, '#f8e8a0');   // o engate na bolha
    }
    if (roupa.includes('a')) {                       // o aquário de vidro, como o de frente, e o anel no pescoço
      for (let y = 0; y < 104; y++) for (let x = 0; x < 96; x++) {
        const d = ((x - 48) / 43) ** 2 + ((y - 52) / 48) ** 2;
        if (d > 1) continue;
        const c = m[y][x];
        if (d > 0.9) { if (!['bola', 'peleSombra', 'olho'].includes(c)) m[y][x] = 'vidroBorda'; continue; }
        const giro = Math.atan2(y - 52, x - 48);
        if (d > 0.55 && d < 0.75 && giro > -1.2 && giro < -0.5) m[y][x] = 'vidroLuz';
        else if (!c) m[y][x] = 'vidro';
      }
      poligono(m, [[34, 94], [68, 98], [68, 104], [34, 100]], 'metal');
      linha(m, 34, 94, 68, 98, 'metalSombra'); linha(m, 34, 100, 68, 104, 'metalSombra');
    }
    if (roupa.includes('j')) {                       // otaku: óculos redondos de perfil, com reflexo
      for (let y = -11; y <= 11; y++) for (let x = -11; x <= 11; x++) {
        const r = Math.sqrt(x * x + y * y * 1.1);
        if (r > 9 && r <= 11) ponto(m, cx + x, cy + y, '#1a1424');
        else if (r > 6.5 && r < 7.6 && x < -1 && y < -2) ponto(m, cx + x, cy + y, '#e8f8ff');
      }
      linha(m, 55, 62, 40, 61, '#1a1424', 2);
    }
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
  // O tom do contorno: a cor vizinha bem escurecida, puxada para o roxo da noite
  function escuro(hex, paleta) {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return paleta.contorno || '#07040c';
    const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    return '#' + v.map((c, i) => Math.round(c * 0.22 + [10, 6, 22][i] * 0.78).toString(16).padStart(2, '0')).join('');
  }
  function pintar(m, paleta) {
    const c = document.createElement('canvas'); c.width = m[0].length; c.height = m.length;
    const g = c.getContext('2d');
    for (let y = 0; y < m.length; y++) for (let x = 0; x < m[0].length;) {
      const cor = m[y][x]; let f = x + 1;
      while (f < m[0].length && m[y][f] === cor) f++;
      if (cor) { g.fillStyle = cor[0] === '~' ? escuro(paleta[cor.slice(1)] || cor.slice(1), paleta) : paleta[cor] || cor; g.fillRect(x, y, f - x, 1); }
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
  const corpoCom = (paleta, chave, roupa, k, s, p, gesto) => {
    const st = s ? [s.tipo, Math.round((s.gole || 0) * 7), s.selfie ? 1 : 0, s.vira, p, s.qual, Math.round((s.leva || 0) * 5), s.resto, s.capa, s.aperta].join() : '';
    return camada('c' + chave + k + st + (gesto || ''), () => {
      const m = corpo(roupa, s, k === -3, gesto); if (/^(joinha|paz)/.test(gesto || '')) maos(m, -2); else if (k !== -3 && !gesto && !(s && s.tipo === 'guitarra')) maos(m, s ? -2 : k); if (s) segurar(m, s, p);
      const troca = roupa.includes('a') ? LUVA : roupa.includes('e') ? ESMALTE : roupa.includes('b') ? BARRO : roupa.includes('d') ? XICARA : roupa.includes('r') ? LATA : null;
      if (troca) for (const l of m) for (let x = 66; x < l.length; x++) if (troca[l[x]]) l[x] = troca[l[x]];
      return contornar(m);
    }, paleta);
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
  // Formas e linhas pixel a pixel (o preenchimento do navegador borra as diagonais)
  const poli = (pts, c) => {
    g.fillStyle = c;
    const ys = pts.map(p => p[1]), y1 = Math.ceil(Math.max(...ys));
    for (let y = Math.floor(Math.min(...ys)); y < y1; y++) {
      const yc = y + 0.5, xs = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[j];
        if ((ay > yc) !== (by > yc)) xs.push(ax + (yc - ay) * (bx - ax) / (by - ay));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) { const a = Math.round(xs[k]), b = Math.round(xs[k + 1]); if (b > a) g.fillRect(a, y, b - a, 1); }
    }
  };
  const halo = (x, y, r, cor) => { const d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, cor); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const traco = (x0, y0, x1, y1, cor, w = 1) => {   // Bresenham; w: largura do pincel quadrado
    g.fillStyle = cor; x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, o = w >> 1;
    for (let e = dx + dy; ;) {
      g.fillRect(x0 - o, y0 - o, w, w);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  };
  const borda = (pts, w, cor) => pts.forEach((p, i) => { const q = pts[(i || pts.length) - 1]; traco(q[0], q[1], p[0], p[1], cor, w); });

  const disco = (cx, cy, r, cor) => { for (let y = -r; y <= r; y++) { const l = Math.floor(Math.sqrt(r * r - y * y)); P(cx - l, cy + y, l * 2 + 1, 1, cor); } };
  // ---------- A cadeira, de perfil: o encosto inclinado atrás das costas, com espessura e acabamento de cada quarto ----------
  // O lado que se vê é a lateral do encosto; a faixa clara da frente é o estofado que encosta nas costas do Fox.
  const escurecer = (hex, k) => { const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return '#' + v.map((c, i) => Math.round(c * (1 - k) + [16, 8, 24][i] * k).toString(16).padStart(2, '0')).join(''); };
  const TOPOS = {
    redondo: [[6, 158], [8, 148], [14, 142], [26, 139], [35, 142], [39, 150]],
    gotico: [[6, 158], [9, 146], [16, 136], [22, 126], [28, 136], [35, 145], [39, 152]],
    leque: [[5, 162], [2, 148], [5, 134], [14, 125], [27, 122], [38, 128], [43, 140], [40, 156]],
    reto: [[6, 158], [6, 143], [37, 139], [39, 150]],
  };
  const CADEIRAS = {   // cor, luz, sombra, estofado da frente, topo, costura
    couro: { cor: '#5a4888', luz: '#8a74b0', sombra: '#3a2c5c', frente: '#7a64a8', topo: 'redondo', costura: '#b8c0d0' },
    astronauta: { cor: '#d0d4de', luz: '#f4f6fa', sombra: '#8a92a0', frente: '#e8eaf0', topo: 'redondo', costura: '#e07a2a' },
    escafandro: { cor: '#7a4228', luz: '#a8643c', sombra: '#4a2416', frente: '#8a4c2e', topo: 'redondo', costura: '#e8c050' },
    botanico: { cor: '#c8a060', luz: '#e8c888', sombra: '#8a6a38', frente: '#d8b070', topo: 'leque', costura: '#9a7840' },
    mago: { cor: '#5a3420', luz: '#8a5a32', sombra: '#341c10', frente: '#5a2f8a', topo: 'gotico', costura: '#e8c050' },
    otaku: { cor: '#22222c', luz: '#44444f', sombra: '#121218', frente: '#2a2a36', topo: 'reto', costura: '#3ab0c8' },
    detetive: { cor: '#6a2a20', luz: '#9a4a36', sombra: '#3a1410', frente: '#7a3226', topo: 'redondo', costura: '#4a1a14' },
    armadura: { cor: '#482a86', luz: '#7a50c4', sombra: '#2a1650', frente: '#5a3a9a', topo: 'reto', costura: '#4fe0d8' },
  };
  function cadeira(tipo, noite, n) {
    const c = CADEIRAS[tipo], k = noite ? 0.38 : 0, E = h => k ? escurecer(h, k) : h;
    // o encosto na altura do ombro, com a frente seguindo a linha das costas do Fox (um pouco por baixo dele);
    // desce até sair do quadro, então o assento não aparece
    const fx = ty => 17 + COSTAS(Math.min(Math.max(ty - 76, 106), 164));
    const T = TOPOS[c.topo], ft = T[T.length - 1], dx = Math.round(fx(178) - ft[0]), dy = 178 - ft[1];
    const topo = T.map(([x, y]) => [x + dx, y + dy]), frente = [];
    for (let ty = 186; ty < 240; ty += 8) frente.push([Math.round(fx(ty)), ty]);
    const pts = [...topo, ...frente, [Math.round(fx(240)), 240], [topo[0][0] + 3, 240]];
    const ys = pts.map(p => p[1]), y0 = Math.min(...ys);
    // sombra do encosto na parede
    g.globalAlpha = 0.25; poli(pts.map(([x, y]) => [x - 5, y + 3]), '#000'); g.globalAlpha = 1;
    for (let y = Math.floor(y0); y < 240; y++) {   // pinta pixel a pixel pela posição dentro da linha (0 atrás, 1 na frente)
      const yc = y + 0.5, xs = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if ((ay > yc) !== (by > yc)) xs.push(ax + (yc - ay) * (bx - ax) / (by - ay)); }
      xs.sort((a, b) => a - b);
      if (xs.length < 2) continue;
      const a = Math.round(xs[0]), b = Math.round(xs[xs.length - 1]);
      for (let x = a; x < b; x++) {
        const u = (x - a + 0.5) / (b - a), topo = y - y0;
        let cor = u < 0.2 ? c.sombra : u > 0.8 ? c.frente : c.cor;
        if (u > 0.74 && u <= 0.8) cor = c.luz;                                      // a quina entre a lateral e o estofado
        if (topo < 2 && u < 0.8) cor = c.luz;                                       // luz no alto do encosto
        if (Math.abs(u - 0.3) < 0.03 && y % 4 < 2 && topo > 4) cor = c.costura;   // pesponto
        if (u > 0.2 && u < 0.74 && (y === 172 || y === 198) && !['botanico', 'mago'].includes(tipo)) cor = c.sombra;   // as almofadas do encosto
        if (u > 0.2 && u < 0.74 && (y === 173 || y === 199) && !['botanico', 'mago'].includes(tipo)) cor = c.luz;
        if (tipo === 'couro' && u > 0.24 && u < 0.7 && (x + y) % 3 === 0) cor = c.sombra;                  // tela de mesh
        if (tipo === 'astronauta' && u > 0.48 && u < 0.6) cor = c.costura;                                 // faixa laranja
        if (tipo === 'otaku' && (Math.abs(u - 0.58) < 0.05)) cor = '#3ab0c8';                               // faixa do gamer
        if (tipo === 'armadura' && Math.abs(u - 0.5) < 0.06) cor = c.costura;
        if (tipo === 'botanico' && u < 0.8) cor = ((x + (y >> 1)) % 4 < 2) !== (y % 4 < 2) ? c.cor : c.sombra === cor ? c.sombra : c.luz;   // trançado
        if (tipo === 'detetive' && u > 0.22 && u < 0.72 && (y + (x % 12 < 6 ? 0 : 5)) % 10 === 0 && x % 6 === 2) cor = c.sombra;   // capitonê
        P(x, y, 1, 1, E(cor));
      }
    }
    borda(pts, 1, N);
    // detalhes de cada uma (desenhados para o encosto antigo, 8 px mais para trás)
    g.save(); g.translate(8 + dx, dy);
    if (tipo === 'couro') { P(8, 208, 8, 6, N); P(9, 209, 6, 4, E('#b8c0d0')); P(10, 209, 2, 1, '#ffffff'); }                 // regulagem do encosto
    if (tipo === 'escafandro' || tipo === 'mago') for (let y = 152; y < 220; y += 8) P(27 + Math.round(Math.max(0, y - 186) / 8), y, 2, 2, E('#e8c050'));   // tachas
    if (tipo === 'mago') { disco(14, 124, 3, N); disco(14, 124, 2, E('#e8c050')); P(13, 123, 1, 1, '#fff8c0'); }          // a pinha no alto
    if (tipo === 'otaku') {                                                                                                   // almofada de pescoço e o logo
      P(24, 146, 9, 12, N); P(25, 147, 7, 10, E('#ff7fca')); P(26, 148, 2, 4, E('#ffb0e0'));
      poli([[6, 182], [12, 176], [14, 184], [8, 188]], E('#3ab0c8')); P(9, 182, 2, 2, N);
      disco(12, 134, 7, N); disco(12, 134, 6, '#f0e8d8'); poli([[6, 130], [7, 122], [11, 128]], '#f0e8d8'); poli([[18, 130], [17, 122], [13, 128]], '#f0e8d8');   // o gato de pelúcia
      P(9, 133, 1, 1, N); P(15, 133, 1, 1, N); P(11, 136, 3, 1, '#ff7fca');
    }
    if (tipo === 'armadura') for (const y of [172, 204]) { P(-2, y, 32, 3, N); P(-2, y + 1, 31, 1, E('#2a2e40')); P(12, y, 4, 3, E('#d89a28')); }   // cintos de segurança
    if (tipo === 'astronauta') { P(4, 142, 24, 8, N); P(5, 143, 22, 6, E('#f4f6fa')); P(6, 144, 6, 1, '#ffffff'); }        // apoio de cabeça
    if (tipo === 'detetive') { poli([[29, 148], [38, 154], [38, 174], [32, 180]], N); poli([[30, 150], [37, 155], [37, 173], [32, 178]], E(c.luz)); }   // a orelha da poltrona
    g.restore();
  }

  // ---------- O monitor, em 3/4: a tela virada para o Fox, mas larga o bastante para se ver o que passa nela ----------
  // A imagem da tela é pintada numa telinha de 24x64 e depois esticada coluna a coluna no trapézio da perspectiva.
  const TW = 24, TH = 64;
  const [telinha, tg] = (() => { const c = document.createElement('canvas'); c.width = TW; c.height = TH; return [c, c.getContext('2d')]; })();
  const MONITORES = {
    couro: { moldura: '#d0c4ea', luz: '#f0e8ff', sombra: '#9a8ac0', lateral: '#b8a8d8', led: '#7af0a0', brilho: '90,200,255', fundo: '#141032',
      tela: (q, n) => {
        q(0, 0, TW, 4, '#3a2a6a'); for (const [x, c] of [[2, '#ff5a5a'], [5, '#f0d040'], [8, '#7af0a0']]) q(x, 1, 2, 2, c);
        let ult = 0;
        for (let y = 7; y < 60; y += 4) { const l = (y * 7 + (n >> 2)) % 12 + 4, x = 2 + ((y * 3) % 3) * 2; q(x, y, l, 1, ['#5ad0ff', '#ff7fca', '#7af0a0', '#c8c8f0'][(y >> 2) % 4]); ult = y + 4; }
        if ((n >> 2) % 2) q(4, Math.min(ult, 60), 3, 2, '#f0f0ff');
      },
    },
    astronauta: { moldura: '#eef0f4', luz: '#ffffff', sombra: '#a8b0bc', lateral: '#d8dce4', led: '#e07a2a', brilho: '80,220,140', fundo: '#06140c',
      tela: (q, n) => {
        q(0, 0, TW, 4, '#0e3a22'); q(2, 1, 8, 2, '#4fd08a');
        for (let x = 0; x < TW; x++) q(x, 16 + Math.round(Math.sin(x / 3 + n / 4) * 5), 1, 1, '#4fd08a');
        q(0, 16, TW, 1, 'rgba(79,208,138,.25)');
        for (let k = 0; k < 5; k++) { const h = 4 + ((k * 7 + (n >> 3)) % 12); q(2 + k * 4, 50 - h, 3, h, k === 2 ? '#f0d040' : '#2f9a5a'); }
        q(0, 51, TW, 1, '#2f9a5a');
        for (let y = 55; y < 62; y += 3) q(2, y, 6 + (y + (n >> 2)) % 10, 1, '#4fd08a');
        if (n % 12 < 6) q(20, 1, 2, 2, '#ff5a5a');
      },
    },
    escafandro: { moldura: '#e8c050', luz: '#fff0a0', sombra: '#8a6418', lateral: '#b8902c', led: '#4fd08a', brilho: '63,208,138', fundo: '#04140c',
      tela: (q, n) => {
        const cx = 12, cy = 22;
        for (let a = 0; a < 64; a++) { const t = a / 64 * Math.PI * 2; q(Math.round(cx + Math.cos(t) * 10), Math.round(cy + Math.sin(t) * 10), 1, 1, '#1f6a4a'); if (a % 2) q(Math.round(cx + Math.cos(t) * 5), Math.round(cy + Math.sin(t) * 5), 1, 1, '#145a3a'); }
        q(cx, cy - 10, 1, 21, '#145a3a'); q(cx - 10, cy, 21, 1, '#145a3a');
        const t0 = n / 8;
        for (let k = 0; k < 4; k++) for (let r = 1; r < 10; r++) { const t = t0 - k * 0.12; q(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), 1, 1, `rgba(79,240,160,${1 - k * 0.25})`); }
        for (const [bx, by, f] of [[16, 17, 1.1], [7, 27, 3.4], [15, 28, 5.2]]) { const d = ((t0 - f) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); if (d < 2.5) q(bx, by, 2, 2, d < 0.6 ? '#d8ffe8' : '#3fd08a'); }
        q(2, 38, 20, 1, '#1f6a4a');
        for (let y = 42; y < 62; y += 4) q(2, y, 4 + (y * 5 + (n >> 3)) % 14, 2, '#3fd08a');
      },
    },
    botanico: { moldura: '#b08a50', luz: '#d8b070', sombra: '#6a4a2a', lateral: '#8a6a3a', led: '#6fd08a', brilho: '110,210,140', fundo: '#06140a',
      tela: (q, n) => {
        for (let y = 8; y < 56; y += 8) q(0, y, TW, 1, '#0e2a16');
        for (let k = 0; k < 6; k++) { const h = 8 + k * 6 + Math.round(Math.sin(k + n / 20) * 2); q(1 + k * 4, 56 - h, 3, h, k === 5 ? '#ffd84a' : '#4fae6a'); q(1 + k * 4, 56 - h, 3, 1, '#a8f0b8'); }
        q(0, 56, TW, 1, '#4fae6a');
        q(3, 2, 4, 3, '#4fae6a'); q(6, 1, 2, 2, '#6fd08a'); q(4, 5, 1, 2, '#2f7a50');
        for (let y = 59; y < 63; y += 2) q(9, y, 8 + (y + (n >> 3)) % 6, 1, '#6fd08a');
      },
    },
    mago: { moldura: '#c8a030', luz: '#f8e070', sombra: '#8a6418', lateral: '#4a2a18', led: '#c02f84', brilho: '160,110,255', fundo: '#120a28',
      tela: (q, n) => {
        for (let k = 0; k < 40; k++) { const a = n / 24 + k * 0.5, r = 1 + k * 0.6; q(Math.round(12 + Math.cos(a) * r * 0.9), Math.round(30 + Math.sin(a) * r * 1.6), 1, 1, k % 5 ? '#7a5ac8' : '#f0d040'); }
        for (let k = 0; k < 8; k++) if ((n + k * 7) % 30 < 15) q((k * 7) % 22 + 1, (k * 13) % 60 + 2, 1, 1, '#ffffff');
        q(11, 29, 2, 2, '#f8e8ff');
      },
    },
    otaku: { moldura: '#2a2a36', luz: '#4a4a5a', sombra: '#14141c', lateral: '#1a1a22', led: '#ff7fca', brilho: '255,120,220', fundo: '#3a6ad0',
      tela: (q, n) => {
        q(0, 0, TW, 30, '#4a8ae0'); q(0, 30, TW, 20, '#6aa8f0');
        const nu = (n >> 2) % 30; q(20 - nu, 8, 6, 2, '#f8f8ff'); q(21 - nu, 7, 4, 1, '#f8f8ff');
        q(0, 52, TW, 2, '#4fae6a'); q(0, 54, TW, 10, '#8a5a2a'); for (let x = 1; x < TW; x += 4) q(x, 57, 2, 1, '#6a4a20');
        q(13, 40, 8, 2, '#4fae6a'); q(13, 42, 8, 2, '#8a5a2a');
        const pulo = Math.round(Math.abs(Math.sin(n / 5)) * 10);
        q(5, 46 - pulo, 4, 6, '#ff5a5a'); q(5, 45 - pulo, 4, 2, '#f8d0a0'); q(7, 46 - pulo, 1, 1, N);
        if ((n >> 2) % 2) q(16, 34, 2, 3, '#ffd84a'); else q(16, 34, 1, 3, '#ffd84a');
        q(1, 1, 8, 2, '#ffffff'); q(18, 1, 2, 2, '#ff5a5a'); q(21, 1, 2, 2, '#ff5a5a');
      },
    },
    detetive: { moldura: '#7a5030', luz: '#a8784a', sombra: '#4a2a18', lateral: '#5a3420', led: '#f2a040', brilho: '255,170,80', fundo: '#140a04',
      tela: (q, n) => {
        for (let y = 2; y < 40; y += 6) q(0, y, TW, 1, '#2a1608'); for (let x = 2; x < TW; x += 6) q(x, 0, 1, 40, '#2a1608');
        const pts = [[4, 6], [16, 12], [6, 22], [18, 30], [10, 36]];
        for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], m = Math.max(Math.abs(c - a), Math.abs(d - b)); for (let s = 0; s <= m; s++) q(Math.round(a + (c - a) * s / m), Math.round(b + (d - b) * s / m), 1, 1, '#8a5a1a'); }
        pts.forEach(([x, y], i) => q(x - 1, y - 1, 3, 3, i === Math.floor(n / 24) % pts.length ? '#ff5ab8' : '#f2a040'));
        q(0, 42, TW, 1, '#8a5a1a');
        for (let y = 46; y < 62; y += 3) q(2, y, 6 + (y * 7) % 14, 1, '#c88a40');
        if ((n >> 2) % 2) q(2 + (14 % 14), 61, 2, 2, '#f2a040');
      },
    },
    armadura: { moldura: '#7a50c4', luz: '#b28cf0', sombra: '#482a86', lateral: '#482a86', led: '#4fe0d8', brilho: '79,224,216', fundo: '#041418',
      tela: (q, n) => {
        q(9, 4, 6, 6, '#2fb0b8'); q(10, 6, 4, 2, '#041418'); q(8, 11, 8, 14, '#2fb0b8'); q(5, 12, 3, 11, '#2fb0b8'); q(16, 12, 3, 11, '#2fb0b8'); q(9, 25, 3, 12, '#2fb0b8'); q(13, 25, 3, 12, '#2fb0b8');
        q(11, 16, 2, 2, n % 12 < 6 ? '#f8d860' : '#4fe0d8');
        const sc = (n * 2) % 40; q(4, sc, 16, 1, 'rgba(160,255,250,.5)');
        for (let k = 0; k < 4; k++) { const l = 4 + ((k * 3 + (n >> 4)) % 14); q(2, 44 + k * 5, l, 2, k === 3 ? '#f8d860' : '#4fe0d8'); }
      },
    },
  };
  function jogoDeNave(q, n) {                       // o joguinho que aparece quando ele pega o videogame
    q(0, 0, TW, TH, '#14102a');
    for (let k = 0; k < 8; k++) q((k * 7) % TW, (k * 13 + n) % TH, 1, 1, '#c8c8f0');
    const nx = 9 + Math.round(Math.sin(n / 5) * 6);
    q(nx, 56, 6, 3, '#5ad0ff'); q(nx + 2, 53, 2, 3, '#5ad0ff');
    for (let k = 0; k < 2; k++) q(4 + k * 10, 6 + ((n * 2 + k * 23) % 40), 4, 3, ['#ff7fca', '#f0d040'][k]);
    if (n % 6 < 3) q(nx + 2, 48 - (n % 6) * 6, 1, 4, '#f0d040');
  }
  // a imagem da telinha esticada num trapézio: x0..x0+w, com o alto e o pé de cada ponta (perspectiva)
  function mapear(x0, w, t0, b0, t1, b1) {
    for (let i = 0; i < w; i++) {
      const f = w > 1 ? i / (w - 1) : 0, t = Math.round(t0 + (t1 - t0) * f), b = Math.round(b0 + (b1 - b0) * f);
      g.drawImage(telinha, Math.min(TW - 1, Math.floor(i * TW / w)), 0, 1, TH, x0 + i, t, 1, b - t);
    }
  }
  const varredura = (x0, w, y0, y1, noite) => { g.globalAlpha = noite ? 0.14 : 0.08; for (let y = y0; y < y1; y += 2) P(x0, y, w, 1, '#000'); g.globalAlpha = 1; };
  // O aparelho de cada quarto, quase de lado: a tela vira para o Fox (estreita para quem olha) e a lateral aparece.
  function monitor(op, tema) {
    const { noite, n } = op, m = MONITORES[tema], k = noite ? 0.3 : 0, E = h => k ? escurecer(h, k) : h;
    tg.clearRect(0, 0, TW, TH);
    const q = (x, y, l, a, c) => { tg.fillStyle = c; tg.fillRect(Math.round(x), Math.round(y), l, a); };
    q(0, 0, TW, TH, m.fundo);
    if (op.videogame) jogoDeNave(q, n); else m.tela(q, n, op);
    const brilho = (x, y, r) => { if (noite) { g.globalCompositeOperation = 'lighter'; halo(x, y, r, `rgba(${m.brilho},.16)`); halo(x - 6, 206, 18, `rgba(${m.brilho},.12)`); g.globalCompositeOperation = 'source-over'; } };
    const sombraNaMesa = (x, l) => P(x, 206, l, 2, 'rgba(0,0,0,.35)');
    if (tema === 'couro' || tema === 'detetive' || tema === 'botanico') {
      // monitor de tubo: caixa funda que some para a direita, tela curva com cantos arredondados
      const caixa = E(m.lateral), frente = E(m.moldura);
      sombraNaMesa(140, 46);
      P(150, 198, 16, 8, N); P(151, 198, 14, 7, E(m.sombra)); P(144, 204, 28, 3, N); P(145, 204, 26, 2, frente);   // o pé
      poli([[154, 124], [184, 130], [184, 190], [154, 200]], N); poli([[155, 126], [184, 131], [184, 189], [155, 198]], caixa);
      for (let x = 160; x < 182; x += 4) P(x, 134 + Math.round((x - 155) * 0.2), 2, 48 - Math.round((x - 155) * 0.6), E(m.sombra));   // as frestas de ventilação
      if (tema === 'botanico') for (let y = 132; y < 194; y += 6) P(156, y, 28, 1, E(m.sombra));   // as tábuas
      poli([[135, 130], [155, 124], [155, 200], [135, 194]], N); poli([[136, 131], [154, 125], [154, 199], [136, 193]], frente);
      traco(136, 131, 154, 125, E(m.luz)); traco(136, 131, 136, 192, E(m.luz));
      poli([[139, 135], [151, 131], [151, 192], [139, 189]], N);
      mapear(140, 11, 136, 188, 132, 191);
      for (const [x, y] of [[140, 136], [150, 132], [140, 187], [150, 190]]) P(x, y, 1, 1, N);   // cantos redondos
      varredura(140, 11, 132, 191, noite);
      g.globalAlpha = 0.16; poli([[141, 146], [146, 134], [148, 134], [142, 150]], '#ffffff'); g.globalAlpha = 1;   // o vidro curvo
      P(144, 194, 6, 2, E(m.sombra)); P(152, 193, 1, 1, (n >> 3) % 8 ? m.led : E(m.sombra));
      if (tema === 'couro') { P(166, 146, 9, 8, N); P(167, 147, 7, 6, '#4fae6a'); P(168, 149, 2, 1, N); P(171, 149, 2, 1, N); }   // adesivo de alien
      if (tema === 'detetive') { P(141, 196, 10, 2, E('#e8c050')); P(170, 140, 10, 1, E('#c8a060')); }
      if (tema === 'botanico') { P(160, 116, 7, 8, N); P(161, 117, 5, 7, '#c8683a'); P(163, 110, 1, 7, '#2f8f4a'); P(160, 111, 3, 2, '#4fae6a'); P(164, 109, 3, 2, '#6fd08a'); }   // mudinha em cima
      brilho(140, 162, 34);
    } else if (tema === 'otaku' || tema === 'astronauta') {
      // tela fina num braço articulado: moldura estreita, quase toda tela, e o pé redondo
      sombraNaMesa(146, 38);
      P(161, 150, 4, 50, N); P(162, 150, 2, 50, E(m.sombra));                                   // a haste
      poli([[150, 203], [178, 203], [182, 207], [146, 207]], N); poli([[151, 204], [177, 204], [180, 206], [148, 206]], E(m.lateral));
      poli([[154, 122], [160, 124], [160, 198], [154, 200]], N); poli([[155, 124], [159, 125], [159, 197], [155, 198]], E(m.lateral));   // a espessura
      poli([[137, 128], [155, 122], [155, 200], [137, 194]], N); poli([[138, 129], [154, 123], [154, 199], [138, 193]], E(m.moldura));
      mapear(139, 15, 131, 191, 125, 197);
      varredura(139, 15, 125, 197, noite);
      g.globalAlpha = 0.12; poli([[140, 150], [148, 128], [150, 127], [141, 154]], '#ffffff'); g.globalAlpha = 1;
      if (tema === 'otaku') { for (let y = 124; y < 199; y += 2) P(160, y + Math.round((y - 124) * 0.01), 1, 2, arcoIris(y / 2, n)); for (const [x, y, c] of [[165, 132, '#ffd84a'], [167, 170, '#7af0a0']]) { P(x, y, 7, 7, c); P(x + 1, y + 2, 4, 1, 'rgba(0,0,0,.3)'); } }
      else { disco(170, 140, 5, N); disco(170, 140, 4, '#e07a2a'); P(168, 139, 5, 2, '#eef0f4'); P(139, 194, 12, 2, E('#e07a2a')); }
      P(151, 197, 2, 1, (n >> 3) % 8 ? m.led : E(m.sombra));
      brilho(142, 162, 34);
    } else if (tema === 'escafandro') {
      // caixa de latão com a tela redonda de escotilha, rebites e manômetro do lado
      const lat = E(m.lateral), fr = E(m.moldura);
      sombraNaMesa(138, 46);
      P(140, 200, 34, 6, N); P(141, 201, 32, 4, lat);
      poli([[154, 126], [184, 130], [184, 196], [154, 200]], N); poli([[155, 127], [184, 131], [184, 195], [155, 199]], lat);
      for (let y = 134; y < 194; y += 8) for (let x = 160; x < 184; x += 6) P(x, y, 1, 1, E('#ffe890'));
      disco(172, 150, 6, N); disco(172, 150, 5, '#f0ead8'); traco(172, 150, 174 + Math.round(Math.sin(n / 9) * 2), 146, '#c02f84');   // manômetro
      poli([[134, 130], [155, 124], [155, 200], [134, 196]], N); poli([[135, 131], [154, 125], [154, 199], [135, 195]], fr);
      mapear(138, 14, 134, 192, 130, 196);
      const cx = 145, cy = 163;
      for (let x = 136; x < 154; x++) for (let y = 126; y < 199; y++) {            // a escotilha: só o miolo oval mostra a tela
        const d = ((x - cx) / 7.5) ** 2 + ((y - cy) / 30) ** 2;
        if (d > 1 && d <= 1.35) P(x, y, 1, 1, d < 1.18 ? E('#8a6418') : E(m.luz)); else if (d > 1.35 && x > 137 && x < 153 && y > 128 && y < 197) P(x, y, 1, 1, fr);
      }
      for (let a = 0; a < 8; a++) { const t = a / 8 * Math.PI * 2; P(Math.round(cx + Math.cos(t) * 9.5), Math.round(cy + Math.sin(t) * 34), 2, 2, E('#8a6418')); }
      g.globalAlpha = 0.18; poli([[140, 150], [144, 138], [145, 138], [141, 154]], '#ffffff'); g.globalAlpha = 1;
      brilho(144, 162, 30);
    } else if (tema === 'mago') {
      // o espelho oval num pedestal de madeira, moldura dourada com pedras
      sombraNaMesa(140, 40);
      P(146, 194, 4, 10, N); P(158, 194, 4, 10, N); P(147, 194, 2, 10, E('#4a2a18')); P(159, 194, 2, 10, E('#4a2a18'));
      poli([[140, 203], [168, 203], [170, 207], [138, 207]], N); poli([[141, 204], [167, 204], [168, 206], [140, 206]], E('#5a3420'));
      const cx = 152, cy = 160;
      for (let x = 136; x < 170; x++) for (let y = 118; y < 204; y++) {
        const d = ((x - cx) / 11) ** 2 + ((y - cy) / 40) ** 2;
        if (d <= 1 && d > 0.66) P(x, y, 1, 1, d > 0.94 ? N : x < cx - 4 && y < cy ? E(m.luz) : d > 0.8 ? E(m.moldura) : E(m.sombra));
      }
      tg.globalCompositeOperation = 'destination-in';                                            // a imagem só dentro do oval
      tg.beginPath(); tg.ellipse(TW / 2, TH / 2, TW / 2, TH / 2, 0, 0, Math.PI * 2); tg.fill(); tg.globalCompositeOperation = 'source-over';
      mapear(144, 16, 127, 193, 125, 195);
      for (const y of [124, 160, 196]) { disco(cx - 10 + (y === 160 ? -1 : 2), y, 2, N); disco(cx - 10 + (y === 160 ? -1 : 2), y, 1, '#c02f84'); }
      poli([[147, 121], [152, 113], [157, 121]], N); poli([[148, 121], [152, 115], [156, 121]], E(m.moldura)); P(151, 117, 2, 2, '#4fe0d8');
      g.globalAlpha = 0.14; poli([[146, 140], [150, 130], [151, 130], [147, 146]], '#ffffff'); g.globalAlpha = 1;
      brilho(150, 160, 34);
    } else if (tema === 'armadura') {
      // holograma: um projetor na mesa e a tela de luz flutuando, translúcida, sem moldura
      sombraNaMesa(144, 34);
      P(144, 198, 32, 8, N); P(145, 199, 30, 6, E('#2a2e40')); P(145, 199, 30, 1, E('#4a4e64')); P(152, 201, 16, 2, '#4fe0d8');
      const p = 0.7 + Math.sin(n / 5) * 0.08;
      g.globalAlpha = 0.12; poli([[152, 199], [168, 199], [158, 128], [138, 132]], '#4fe0d8'); g.globalAlpha = 1;   // o feixe
      g.globalAlpha = p; mapear(138, 16, 132, 186, 126, 190); g.globalAlpha = 1;
      varredura(138, 16, 126, 190, true);
      g.globalAlpha = 0.9; traco(138, 132, 153, 126, '#8af0ff'); traco(138, 186, 153, 190, '#8af0ff'); traco(138, 132, 138, 186, '#8af0ff'); traco(153, 126, 153, 190, '#8af0ff'); g.globalAlpha = 1;
      if (n % 40 < 2) { g.globalAlpha = 0.5; P(138, 140 + (n % 7) * 6, 16, 2, '#c8fff8'); g.globalAlpha = 1; }   // falha de sinal
      g.globalCompositeOperation = 'lighter'; halo(146, 158, 30, `rgba(${m.brilho},${noite ? 0.2 : 0.1})`); g.globalCompositeOperation = 'source-over';
    }
  }

  // A prateleira do alto, onde a fala aparece: coisas de cada visual (some atrás da caixa de fala)
  function prateleira(tema, noite, n) {
    const Y = 54;
    P(-4, Y + 3, 188, 3, 'rgba(0,0,0,.3)');
    for (const x of [12, 168]) { P(x, Y + 3, 3, 8, N); P(x, Y + 3, 2, 7, { astronauta: '#6f7684', escafandro: '#e8c050', botanico: '#8a6a3a', detetive: '#7a5030', armadura: '#8a90a8', mago: '#8a6418', otaku: '#c8c0d8' }[tema] || '#4a3a6a'); }
    if (tema === 'armadura') {
      disco(10, Y - 6, 7, N); disco(10, Y - 6, 6, '#7a50c4'); P(4, Y - 6, 13, 6, '#7a50c4'); disco(8, Y - 8, 2, '#b28cf0');   // capacete reserva
      P(9, Y - 7, 9, 4, '#0a404c'); P(11, Y - 6, 3, 1, '#4fe0d8'); P(3, Y - 1, 15, 1, N);
      P(22, Y - 11, 10, 11, N); P(23, Y - 10, 8, 10, 'rgba(200,230,255,.25)'); P(22, Y - 12, 10, 2, '#8a90a8');   // pote de parafusos dourados
      for (const [x, y] of [[24, -3], [27, -2], [25, -6], [28, -5], [26, -8]]) P(x, Y + y, 2, 2, '#f8d860');
      for (let k = 0; k < 3; k++) { const x = 36 + k * 6, nv = 3 + ((k * 2 + (n >> 3)) % 6); P(x, Y - 12, 5, 12, N); P(x + 1, Y - 11, 3, 10, '#2a2e40'); P(x + 1, Y - 1 - nv, 3, nv, '#4fe0d8'); P(x + 1, Y - 13, 3, 1, '#8a90a8'); }   // baterias
      P(56, Y - 2, 10, 2, '#8a5414'); P(59, Y - 5, 4, 3, '#d89a28'); poli([[55, Y - 13], [67, Y - 13], [65, Y - 7], [57, Y - 7]], '#f8d860'); P(57, Y - 12, 2, 4, '#fff6c8');   // troféu
      poli([[76, Y - 15], [80, Y - 9], [80, Y - 2], [72, Y - 2], [72, Y - 9]], '#d8dcec'); P(73, Y - 9, 6, 1, '#e0369a'); disco(76, Y - 6, 1, '#4fe0d8'); P(71, Y - 3, 2, 3, '#e0369a'); P(79, Y - 3, 2, 3, '#e0369a');   // foguetinho
      P(86, Y - 3, 16, 2, '#8a90a8'); disco(103, Y - 3, 3, '#8a90a8'); P(102, Y - 4, 3, 2, N);   // chave inglesa deitada
      P(110, Y - 13, 8, 6, '#b28cf0'); P(112, Y - 11, 4, 2, '#4fe0d8'); P(111, Y - 7, 6, 5, '#7a50c4'); P(109, Y - 7, 2, 4, '#7a50c4'); P(117, Y - 7, 2, 4, '#7a50c4'); P(111, Y - 2, 2, 2, '#482a86'); P(115, Y - 2, 2, 2, '#482a86');   // bonequinho de armadura
      disco(132, Y - 6, 6, '#d89a28'); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + n / 40; P(132 + Math.cos(a) * 7 - 1, Y - 6 + Math.sin(a) * 7 - 1, 2, 2, '#d89a28'); } disco(132, Y - 6, 2, N);   // engrenagem girando
      P(144, Y - 10, 16, 10, N); P(145, Y - 9, 14, 8, '#3a3e52'); for (let x = 145; x < 159; x += 4) poli([[x, Y - 9], [x + 2, Y - 9], [x, Y - 7]], '#f8d860');   // caixa de perigo
      poli([[172, Y - 14], [176, Y - 8], [172, Y - 4], [168, Y - 8]], '#4fe0d8'); P(171, Y - 11, 1, 4, '#c8fff8'); P(166, Y - 4, 12, 4, '#3a3e52');   // cristal
      P(-4, Y, 188, 3, '#6a6e84'); P(-4, Y, 188, 1, '#9aa2ae'); P(-4, Y + 3, 188, 1, N);
      return;
    }
    if (tema === 'otaku') {
      for (let i = 0; i < 12; i++) { const c = MANGAS[i % MANGAS.length]; P(2 + i * 4, Y - 14, 3, 14, c); P(2 + i * 4, Y - 12, 3, 1, N); P(3 + i * 4, Y - 4, 1, 2, '#ffffff'); }   // coleção de mangás
      poli([[50, Y], [52, Y - 14], [55, Y - 14], [57, Y]], '#ff7fca'); disco(53, Y - 17, 3, '#f8d0a0'); P(50, Y - 21, 7, 3, '#ffd84a'); P(49, Y - 19, 2, 6, '#ffd84a'); P(56, Y - 19, 2, 6, '#ffd84a'); P(52, Y - 17, 1, 1, N); P(54, Y - 17, 1, 1, N);   // figure de garota mágica
      P(64, Y - 16, 10, 16, '#e8e8f0'); P(66, Y - 14, 6, 3, '#4fe0d8'); P(62, Y - 11, 3, 8, '#c02f84'); P(73, Y - 11, 3, 8, '#c02f84'); P(65, Y - 6, 3, 6, '#3a4a8a'); P(70, Y - 6, 3, 6, '#3a4a8a'); P(68, Y - 19, 2, 3, '#ffd84a');   // robô
      for (const [x, c] of [[82, '#ff5a5a'], [89, '#5ad0ff'], [96, '#7af0a0']]) { disco(x, Y - 4, 3, c); P(x - 3, Y - 4, 7, 1, '#f8f8ff'); }   // cápsulas
      P(104, Y - 9, 20, 9, N); P(105, Y - 8, 18, 7, '#8a8a98'); P(107, Y - 6, 6, 3, '#1a1a22'); P(117, Y - 6, 2, 2, '#c02f84'); P(120, Y - 5, 2, 2, '#c02f84');   // console antigo
      P(130, Y - 9, 12, 9, '#f0e8d8'); poli([[130, Y - 9], [131, Y - 14], [134, Y - 9]], '#f0e8d8'); poli([[142, Y - 9], [141, Y - 14], [138, Y - 9]], '#f0e8d8'); P(133, Y - 6, 1, 1, N); P(138, Y - 6, 1, 1, N); P(135, Y - 4, 2, 1, '#ff7fca');   // gatinho de pelúcia
      for (const [x, y, l] of [[148, -3, 22], [150, -6, 18], [149, -9, 20]]) { P(x, Y + y, l, 3, N); P(x + 1, Y + y + 1, l - 2, 1, ['#2a6ad0', '#c02f84', '#2a9a5a'][(-y / 3 - 1)]); }   // pilha de jogos
      P(172, Y - 12, 8, 12, '#ffd84a'); P(173, Y - 10, 6, 3, '#ff5a5a');                     // salgadinho
      P(-4, Y, 188, 3, '#c8c0d8'); P(-4, Y, 188, 1, '#f0ecf8'); P(-4, Y + 3, 188, 1, N);
      return;
    }
    if (tema === 'mago') {
      for (const [y, l, c] of [[-4, 18, '#7a2a3a'], [-8, 16, '#2a4a6a'], [-12, 17, '#4a2f7a']]) { P(2, Y + y, l, 4, N); P(3, Y + y + 1, l - 2, 2, c); P(3, Y + y + 2, l - 2, 1, '#e8c050'); }   // pilha de grimórios
      const ar = (n >> 2) % 12;                       // ampulheta: a areia cai e recomeça
      P(24, Y - 15, 11, 2, '#8a6418'); P(24, Y - 2, 11, 2, '#8a6418'); P(25, Y - 13, 1, 11, '#8a6418'); P(33, Y - 13, 1, 11, '#8a6418');
      poli([[26, Y - 13], [33, Y - 13], [30, Y - 8], [29, Y - 8]], 'rgba(200,230,255,.3)'); poli([[29, Y - 8], [30, Y - 8], [33, Y - 2], [26, Y - 2]], 'rgba(200,230,255,.3)');
      P(27, Y - 12 + Math.floor(ar / 3), 6 - Math.floor(ar / 3), 2, '#f0c060'); P(29, Y - 8, 1, 4, '#f0c060'); P(27, Y - 3 - Math.floor(ar / 4), 6, 1 + Math.floor(ar / 4), '#f0c060');
      for (const [x, c, h] of [[42, '#c02f84', 10], [50, '#4fae6a', 13], [59, '#3a8ad0', 9]]) {   // poções
        P(x, Y - h, 7, h, N); P(x + 1, Y - h + 3, 5, h - 3, c); P(x + 2, Y - h - 3, 3, 3, N); P(x + 2, Y - h - 4, 3, 1, '#8a6418'); P(x + 1, Y - h + 3, 1, 2, 'rgba(255,255,255,.6)');
        if ((n + x) % 40 < 20) P(x + 3, Y - h + 4 + ((n >> 2) % 3), 1, 1, '#ffffff');
      }
      P(74, Y - 9, 12, 9, '#e8e0c8'); P(75, Y - 7, 3, 3, N); P(81, Y - 7, 3, 3, N); P(79, Y - 4, 1, 2, N); P(76, Y - 1, 8, 1, '#c8c0a8');   // caveira com vela
      P(78, Y - 16, 4, 7, '#f0e6c8'); P(79, Y - 19 - ((n >> 2) % 2), 2, 3, '#ffd060');
      if (noite) halo(80, Y - 18, 10, 'rgba(255,190,100,.3)');
      P(94, Y - 4, 22, 4, '#e8dcb8'); P(94, Y - 4, 3, 4, '#c8b890'); P(113, Y - 4, 3, 4, '#c8b890'); P(100, Y - 3, 9, 1, '#c02f84');   // pergaminho
      P(124, Y - 13, 13, 13, N); P(125, Y - 12, 11, 12, 'rgba(180,220,255,.2)'); P(124, Y - 15, 13, 2, '#8a6418');   // pote de estrelas
      for (let k = 0; k < 5; k++) { const b = (n / 6 + k * 2.3) % 6 < 3; P(126 + (k * 3) % 9, Y - 10 + (k * 5) % 8, 1, 1, b ? '#f0d040' : '#8a7a40'); }
      if (noite) halo(130, Y - 6, 12, 'rgba(240,210,80,.2)');
      poli([[146, Y], [152, Y - 14], [158, Y]], '#4a2f9a'); P(146, Y - 1, 13, 1, '#2a1a60'); P(151, Y - 8, 1, 1, '#f0d040');   // chapeuzinho reserva
      for (const [x, c] of [[164, '#9a6af0'], [172, '#4fe0d8']]) { poli([[x, Y], [x + 3, Y - 8], [x + 6, Y]], c); P(x + 2, Y - 5, 1, 2, '#ffffff'); }   // cristais
      P(-4, Y, 188, 3, '#5a3a22'); P(-4, Y, 188, 1, '#7a5230'); P(-4, Y + 3, 188, 1, N);
      return;
    }
    if (tema === 'detetive') {
      for (const [y, l, c] of [[-3, 18, '#c02f84'], [-6, 16, '#f2c66a'], [-9, 17, '#5a8aa8'], [-12, 15, '#d8cdb0']]) { P(2, Y + y, l, 3, N); P(3, Y + y + 1, l - 2, 1, c); }   // pilha de revistas pulp
      for (const x of [24, 36]) { P(x, Y - 11, 11, 11, N); P(x + 1, Y - 10, 9, 10, '#c8a878'); P(x + 1, Y - 10, 9, 2, '#a88858'); P(x + 3, Y - 6, 5, 3, '#f0e6c8'); }   // caixas de casos
      P(52, Y - 9, 14, 9, N); P(53, Y - 8, 12, 7, '#2a2630'); disco(59, Y - 4, 3, N); disco(59, Y - 4, 2, '#5a8aa8'); P(53, Y - 13, 4, 4, N); P(54, Y - 12, 2, 2, '#f0f0e0');   // câmera com flash
      P(70, Y - 13, 8, 13, N); P(71, Y - 9, 6, 9, '#f0f0e8'); P(72, Y - 12, 4, 3, '#f0f0e8'); P(71, Y - 6, 6, 3, '#5a8aa8');   // garrafinha de leite
      const areia = (n % 240) / 240;                  // ampulheta, a areia caindo
      P(84, Y - 14, 11, 2, '#7a5030'); P(84, Y - 2, 11, 2, '#7a5030');
      for (let j = 0; j < 10; j++) { const l = Math.abs(j - 4.5) + 0.5; P(89.5 - l, Y - 12 + j, l * 2, 1, 'rgba(220,230,240,.35)'); }
      P(87, Y - 11, 5, Math.max(0, Math.round(4 * (1 - areia))), '#f2c66a'); P(86, Y - 3 - Math.round(4 * areia), 7, Math.round(4 * areia), '#f2c66a'); P(89, Y - 7, 1, 4, '#f2c66a');
      P(102, Y - 14, 16, 14, N); P(103, Y - 13, 14, 12, '#3a3a44'); P(104, Y - 12, 12, 10, '#4a4a56'); disco(110, Y - 7, 3, '#f2c66a'); P(110, Y - 9, 1, 2, N); P(115, Y - 9, 1, 4, '#6a6a76');   // cofre
      poli([[125, Y], [136, Y], [135, Y - 5], [133, Y - 12], [127, Y - 13], [124, Y - 9], [128, Y - 8], [126, Y - 4]], N); poli([[126, Y - 1], [135, Y - 1], [134, Y - 5], [132, Y - 11], [128, Y - 12], [126, Y - 9], [129, Y - 7], [127, Y - 4]], '#d8cdb0');   // cavalo de xadrez
      P(142, Y - 15, 20, 15, N); P(143, Y - 14, 18, 13, '#f0e6c8');   // ficha de digitais
      for (const x of [145, 150, 155]) { disco(x + 1, Y - 9, 2, '#4a3a30'); P(x + 1, Y - 9, 1, 1, '#f0e6c8'); }
      P(144, Y - 4, 16, 1, '#c02f84');
      P(166, Y - 12, 12, 12, N); P(167, Y - 11, 10, 10, '#7a5030'); P(168, Y - 10, 8, 7, '#e0a860'); P(170, Y - 8, 4, 4, '#3a2616');   // retrato do mentor
      P(-4, Y, 188, 3, '#5a3622'); P(-4, Y, 188, 1, '#7a5030'); P(-4, Y + 3, 188, 1, N);
      return;
    }
    if (tema === 'botanico') {
      for (const [x, c] of [[4, '#4fae6a'], [12, '#6fd08a']]) {                       // suculentas em vasinhos de barro
        P(x, Y - 7, 7, 7, N); P(x + 1, Y - 6, 5, 6, '#c8683a'); P(x + 1, Y - 6, 5, 1, '#e08850');
        P(x + 1, Y - 10, 5, 3, c); P(x + 2, Y - 12, 3, 2, c); P(x, Y - 9, 1, 2, c); P(x + 6, Y - 9, 1, 2, c);
      }
      P(24, Y - 12, 14, 12, N); P(25, Y - 11, 12, 11, '#3f7a5a'); P(37, Y - 10, 6, 2, '#3f7a5a'); P(42, Y - 12, 2, 3, '#3f7a5a');   // regador
      P(27, Y - 15, 8, 2, N); P(26, Y - 9, 10, 1, '#5aa87a');
      for (const [x, c] of [[48, '#e8c050'], [55, '#8a5a2a'], [62, '#c04a3a']]) { P(x, Y - 11, 6, 11, N); P(x + 1, Y - 10, 4, 10, '#d8e8e0'); P(x + 1, Y - 6, 4, 6, c); P(x, Y - 13, 6, 2, '#8a6a3a'); }   // sementes
      P(70, Y - 2, 22, 2, '#6a4a2a');                                                // terrário
      g.globalAlpha = 0.35; poli([[71, Y - 2], [71, Y - 14], [75, Y - 19], [87, Y - 19], [91, Y - 14], [91, Y - 2]], '#bfe8d0'); g.globalAlpha = 1;
      traco(71, Y - 14, 71, Y - 3, '#e0f8ec'); traco(75, Y - 19, 87, Y - 19, '#e0f8ec');
      P(72, Y - 5, 18, 3, '#3f6a3a'); P(76, Y - 11, 1, 6, '#4fae6a'); P(74, Y - 9, 3, 1, '#6fd08a'); P(77, Y - 10, 3, 1, '#6fd08a'); P(84, Y - 8, 3, 3, '#ff7fca');
      P(97, Y - 4, 22, 4, N); P(98, Y - 3, 20, 3, '#3a5a8a');                          // bonsai
      P(106, Y - 12, 3, 8, '#6a4a2a'); P(104, Y - 14, 2, 3, '#6a4a2a'); traco(108, Y - 11, 113, Y - 15, '#6a4a2a');
      disco(103, Y - 17, 4, '#2f8f4a'); disco(113, Y - 17, 4, '#3fa05a'); disco(108, Y - 20, 4, '#4fae6a');
      for (const [y, c] of [[-4, '#3a5a2a'], [-8, '#8a6418'], [-12, '#2a4a3a']]) { P(124, Y + y, 16, 4, N); P(125, Y + y + 1, 14, 2, c); P(126, Y + y + 1, 2, 2, '#e8c050'); }   // livros de botânica
      P(146, Y - 7, 9, 7, N); P(147, Y - 6, 7, 6, '#c8683a');                          // cacto florido
      P(149, Y - 17, 4, 10, '#2f8f4a'); P(147, Y - 14, 2, 4, '#2f8f4a'); P(153, Y - 13, 2, 3, '#2f8f4a'); P(150, Y - 19, 2, 2, '#ff7fca'); P(149, Y - 20, 1, 1, '#ffb0e0');
      P(160, Y - 16, 18, 16, N); P(161, Y - 15, 16, 14, '#e8dcb8');                    // a lupa sobre um cartão de folhas
      P(164, Y - 12, 5, 7, '#4fae6a'); P(166, Y - 13, 1, 9, '#2f7a50'); disco(172, Y - 8, 3, '#e8c050'); disco(172, Y - 8, 2, '#bfe8f0');
      P(-4, Y, 188, 3, '#8a6a3a'); P(-4, Y, 188, 1, '#a88a5a'); P(-4, Y + 3, 188, 1, N);
      return;
    }
    if (tema === 'escafandro') {
      disco(16, Y - 13, 10, N); disco(16, Y - 13, 9, '#7a4a2a'); disco(16, Y - 13, 7, N); disco(16, Y - 13, 3, '#7a4a2a');   // leme
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; traco(16, Y - 13, Math.round(16 + Math.cos(a) * 12), Math.round(Y - 13 + Math.sin(a) * 12), '#7a4a2a'); }
      P(41, Y - 22, 2, 20, '#2a2e38'); P(37, Y - 20, 10, 2, '#2a2e38'); disco(42, Y - 24, 2, '#2a2e38');   // âncora
      poli([[34, Y - 8], [36, Y - 2], [48, Y - 2], [50, Y - 8], [48, Y - 6], [42, Y - 3], [36, Y - 6]], '#2a2e38');
      g.globalAlpha = 0.45; P(56, Y - 12, 20, 12, '#6ac0a0'); P(73, Y - 9, 6, 5, '#6ac0a0'); g.globalAlpha = 1;   // navio na garrafa
      traco(56, Y - 12, 72, Y - 12, '#bfe8d8'); P(79, Y - 9, 2, 5, '#7a4a2a');
      P(60, Y - 4, 10, 2, '#7a4a2a'); P(64, Y - 11, 1, 7, '#e8e4d8'); poli([[65, Y - 11], [69, Y - 6], [65, Y - 6]], '#e8e4d8');
      P(83, Y - 12, 20, 12, N); P(84, Y - 11, 18, 11, '#7a4a2a'); P(84, Y - 14, 18, 4, '#5a3418'); P(84, Y - 8, 18, 1, '#e8c050'); P(92, Y - 9, 3, 4, '#e8c050');   // baú
      P(86, Y - 15, 14, 1, '#ffe890');
      disco(116, Y - 8, 6, N); disco(116, Y - 8, 5, '#8a4ac0'); P(113, Y - 10, 2, 2, '#e8e4c8'); P(118, Y - 10, 2, 2, '#e8e4c8');   // polvo de pelúcia
      for (let k = 0; k < 4; k++) P(110 + k * 4, Y - 3, 2, 3 + (k + (n >> 4)) % 2, '#8a4ac0');
      for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k / 5 * Math.PI * 2; traco(137, Y - 8, Math.round(137 + Math.cos(a) * 6), Math.round(Y - 8 + Math.sin(a) * 6), '#f08040'); }   // estrela-do-mar
      disco(137, Y - 8, 2, '#f08040');
      disco(164, Y - 11, 10, N); disco(164, Y - 11, 9, '#b8642c'); disco(167, Y - 11, 4, '#e8c050'); disco(167, Y - 11, 3, '#16323e'); P(160, Y - 17, 4, 2, '#f0a05a');   // capacete reserva
      P(155, Y - 2, 19, 2, '#e8c050');
      P(-4, Y, 188, 3, '#6a4a2a'); P(-4, Y, 188, 1, '#8a6a3a'); P(-4, Y + 3, 188, 1, N);
      return;
    }
    if (tema === 'astronauta') {
      disco(15, Y - 12, 8, N); disco(15, Y - 12, 7, '#2a6ac8');                       // globo da Terra
      for (const [x, y, l] of [[11, -16, 4], [10, -15, 6], [17, -12, 4], [16, -11, 5], [12, -8, 3]]) P(x, Y + y, l, 1, '#4fae6a');
      P(14, Y - 4, 2, 3, '#4a5262'); P(10, Y - 1, 11, 1, '#4a5262');
      P(34, Y - 14, 12, 10, N); P(35, Y - 13, 10, 8, '#d8a840'); P(26, Y - 11, 8, 4, '#2a4a8a'); P(46, Y - 11, 8, 4, '#2a4a8a');   // satélite
      P(39, Y - 18, 1, 4, '#b9c0cc'); P(38, Y - 19, 3, 1, '#e8ecf2'); P(39, Y - 4, 2, 4, '#4a5262');
      disco(68, Y - 11, 10, N); disco(68, Y - 11, 9, '#16323e'); P(63, Y - 17, 4, 2, '#bfe8f0'); P(58, Y - 2, 21, 3, '#b9c0cc');   // capacete reserva
      poli([[84, Y - 1], [86, Y - 8], [104, Y - 8], [110, Y - 4], [104, Y - 1]], N); poli([[85, Y - 2], [87, Y - 7], [103, Y - 7], [108, Y - 4], [103, Y - 2]], '#e8ecf2');   // ônibus espacial
      poli([[90, Y - 7], [94, Y - 14], [97, Y - 7]], '#e8ecf2'); P(104, Y - 6, 2, 2, '#2a2e38'); P(86, Y - 3, 18, 1, '#2a2e38');
      P(117, Y - 14, 12, 14, N); g.globalAlpha = 0.4; P(118, Y - 13, 10, 12, '#bfe8f0'); g.globalAlpha = 1;   // pedra da lua no pote
      P(117, Y - 16, 12, 3, '#6f7684'); disco(123, Y - 4, 3, '#8a92a0'); P(121, Y - 5, 1, 1, '#5a6272');
      for (const x of [134, 142]) { P(x, Y - 20, 7, 20, N); P(x + 1, Y - 19, 5, 19, '#c0283a'); P(x + 2, Y - 23, 3, 4, '#b9c0cc'); P(x + 2, Y - 16, 1, 12, '#e05060'); }   // oxigênio
      P(153, Y - 22, 24, 22, N); P(154, Y - 21, 22, 20, '#e8ecf2'); P(156, Y - 19, 18, 16, '#0a0e28');   // foto da Lua
      disco(165, Y - 11, 5, '#c8ccd6'); P(162, Y - 13, 2, 2, '#9aa2ae'); P(166, Y - 9, 2, 1, '#9aa2ae');
      for (const [x, y] of [[158, -17], [171, -16], [159, -6]]) P(x, Y + y, 1, 1, '#e8ecf2');
      P(-4, Y, 188, 3, '#9aa2ae'); P(-4, Y, 188, 1, '#e8ecf2'); P(-4, Y + 3, 188, 1, N);
      return;
    }
    // o Fox base, punk: vinis, sprays, rádio, pelúcia, skate, cacto e a plaquinha
    P(3, Y - 12, 24, 12, N); P(4, Y - 11, 22, 11, '#6a4a2a'); P(4, Y - 7, 22, 1, '#4a3020');
    for (const [x, cor] of [[8, '#ff7fca'], [15, '#5ad0ff'], [22, '#f0d040']]) { disco(x, Y - 15, 5, N); disco(x, Y - 15, 4, '#14121c'); P(x - 1, Y - 16, 2, 2, cor); }
    P(4, Y - 11, 22, 4, '#6a4a2a'); P(4, Y - 7, 22, 1, '#4a3020');
    for (const [x, c] of [[31, '#e0369a'], [37, '#4fae6a']]) { P(x, Y - 13, 5, 13, N); P(x + 1, Y - 12, 3, 12, c); P(x + 1, Y - 15, 3, 3, '#e8e4c8'); P(x + 1, Y - 8, 3, 2, '#e8e4c8'); }
    P(45, Y - 17, 32, 17, N); P(46, Y - 16, 30, 15, '#2a2438'); P(52, Y - 21, 20, 2, N); P(52, Y - 21, 2, 5, N); P(70, Y - 21, 2, 5, N);   // rádio
    for (const x of [53, 69]) { disco(x, Y - 8, 5, N); disco(x, Y - 8, 4, '#6f7684'); disco(x, Y - 8, 1, N); }
    P(58, Y - 14, 6, 5, '#5ad0ff'); P(59, Y - 12, 4, 1, '#2a2438');
    if (noite && n % 16 < 8) P(60, Y - 5, 2, 2, '#ff4a4a');
    disco(87, Y - 6, 6, N); disco(87, Y - 6, 5, '#4fae6a'); P(84, Y - 8, 2, 3, '#e8e4c8'); P(89, Y - 8, 2, 3, '#e8e4c8'); P(84, Y - 7, 1, 2, N); P(89, Y - 7, 1, 2, N);   // alien de pelúcia
    P(87, Y - 16, 1, 5, '#2f7a50'); P(86, Y - 18, 3, 3, '#f0d040'); P(81, Y - 3, 3, 3, '#4fae6a'); P(91, Y - 3, 3, 3, '#4fae6a');
    poli([[100, Y], [104, Y], [128, Y - 26], [124, Y - 28]], N); poli([[101, Y - 1], [103, Y - 1], [126, Y - 26], [124, Y - 27]], '#e0369a');   // skate encostado
    P(108, Y - 7, 3, 3, '#f0d040'); P(118, Y - 18, 3, 3, '#f0d040');
    P(136, Y - 8, 12, 8, N); P(137, Y - 7, 10, 7, '#e0369a');                         // cacto com bolinhas de antena
    P(140, Y - 20, 4, 12, '#2f8f4a'); P(137, Y - 16, 3, 2, '#2f8f4a'); P(137, Y - 19, 2, 3, '#2f8f4a'); P(144, Y - 14, 3, 2, '#2f8f4a'); P(145, Y - 17, 2, 3, '#2f8f4a');
    P(141, Y - 23, 2, 3, '#f0d040'); P(137, Y - 21, 2, 2, '#f0d040'); P(145, Y - 19, 2, 2, '#f0d040');
    P(152, Y - 14, 26, 14, N); P(153, Y - 13, 24, 12, '#14121c');                    // a plaquinha de neon
    Sprites.texto(g, 'PUNK', 154, Y - 13, noite || n % 48 < 40 ? '#ff5ac0' : '#6d1f3d', 1);
    if (noite) halo(165, Y - 7, 14, 'rgba(255,80,190,.25)');
    P(-4, Y, 188, 3, '#5a4a7a'); P(-4, Y, 188, 1, '#7a6a9a'); P(-4, Y + 3, 188, 1, N);
  }

  // O teclado de luz deitado no comprido da mesa, de lado como o Fox: do pé do monitor até a borda.
  // O emissor fica na quina da mesa, logo abaixo da ponta de cá.
  function teclado(op) {
    const holo = (op.noite ? 1 : 0.8) * (op.digita ? 1 : 0.6);
    P(121, 228, 18, 3, N); P(122, 229, 16, 1, '#3a3450'); P(126, 229, 8, 1, '#5ad0ff');
    g.save();                                        // o pé do monitor fica na frente da ponta de lá
    g.beginPath(); g.rect(0, 0, 200, 300); g.rect(139, 203, 50, 7); g.clip('evenodd');
    lamina(holo, [130, 210], [144, 210], [140, 227], [119, 227]);   // mais curto e mais estreito lá no fundo
    g.restore();
  }
  // a lâmina de luz do teclado: o feixe do emissor, o vidro, a borda e a grade das teclas
  function lamina(holo, A, B, C, Dd) {
    const lerp = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
    const tr = (p, q) => traco(Math.round(p[0]), Math.round(p[1]), Math.round(q[0]), Math.round(q[1]), '#8af0ff');
    g.globalAlpha = 0.3 * holo; poli([A, B, C, Dd], '#5ad0ff');
    g.globalAlpha = 0.9 * holo; tr(A, B); tr(B, C); tr(C, Dd); tr(Dd, A);
    g.globalAlpha = 0.45 * holo;
    for (let j = 1; j < 5; j++) tr(lerp(A, Dd, j / 5), lerp(B, C, j / 5));
    for (let i = 1; i < 4; i++) tr(lerp(A, B, i / 4), lerp(Dd, C, i / 4));
  }

  // Tudo o que fica atrás do Fox: parede, janela com a cidade, prateleiras, cadeira, mesa.
  // op: { noite, n, cidade (canvas), cidadeX, ceu, caneca, digita }
  const QUARTOS = { couro: () => [fundoCouro, frenteCouro], astronauta: () => [fundoAstro, frenteAstro], escafandro: () => [fundoMar, frenteMar], botanico: () => [fundoEstufa, frenteEstufa], detetive: () => [fundoNoir, frenteNoir], mago: () => [fundoBiblio, frenteBiblio], otaku: () => [fundoOtaku, frenteOtaku], armadura: () => [fundoForja, frenteForja] };
  const quarto = t => (QUARTOS[t] || QUARTOS.couro)();
  // ---------- Chuva em todas as janelas: riscos caindo e gotas escorrendo, por cima da cidade ----------
  // Pinta numa cópia da cidade, então segue o formato de cada janela. O detetive tem a chuva dele; o escafandro está debaixo d'água.
  const [chuvaTela, cg] = (() => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; })();
  function comChuva(op) {
    const c = op.cidade, n = op.n || 0, tempo = op.tempo || 'chuva', noite = op.noite;
    if (chuvaTela.width !== c.width || chuvaTela.height !== c.height) { chuvaTela.width = c.width; chuvaTela.height = c.height; }
    const W = c.width, H = c.height, x0 = op.cidadeX || 0, l = 104;
    cg.globalAlpha = 1; cg.drawImage(c, 0, 0);
    cg.fillStyle = noite ? 'rgba(10,14,30,.25)' : 'rgba(90,100,120,.22)'; cg.fillRect(0, 0, W, H);   // o céu de chuva apaga a cidade
    const fortes = tempo === 'tempestade' ? 44 : tempo === 'garoa' ? 14 : 28, comp = tempo === 'garoa' ? 4 : 7;
    cg.fillStyle = noite ? '#9ab0d8' : '#e4ecf4';
    for (let i = 0; i < fortes; i++) {
      const x = x0 + (i * 37 + n * 3) % l, y = (i * 53 + n * (tempo === 'garoa' ? 5 : 9)) % (H + comp) - comp;
      cg.globalAlpha = (noite ? 0.4 : 0.45) * (0.6 + (i % 3) * 0.2);
      for (let j = 0; j < comp; j++) cg.fillRect(Math.round(x - j * 0.3), y + j, 1, 1);
    }
    cg.globalAlpha = noite ? 0.5 : 0.6;                // gotas escorrendo no vidro
    for (let i = 0; i < 8; i++) {
      const x = x0 + 6 + i * 12 + (i % 2) * 3, y = ((i * 41 + n * (0.5 + i % 3 * 0.4)) % (H + 20)) - 10;
      cg.fillStyle = noite ? '#b8c8e8' : '#f0f6fc'; cg.fillRect(x, Math.round(y), 2, 3); cg.fillRect(x, Math.round(y) - 4, 1, 4);
    }
    if (tempo === 'tempestade' && (n % 170 < 2 || n % 170 === 4)) { cg.globalAlpha = 0.55; cg.fillStyle = '#ffffff'; cg.fillRect(0, 0, W, H); }   // relâmpago
    cg.globalAlpha = 1;
    return chuvaTela;
  }
  function fundo(ctx, op) {
    g = ctx;
    if (op.chuva && op.cidade && op.tema !== 'detetive' && op.tema !== 'escafandro') op = { ...op, cidade: comChuva(op) };
    quarto(op.tema)[0](op); bichinho(op);
  }
  // ---------- A luz da janela: feixes entrando no quarto, que mudam de cor e de ângulo com o sol ----------
  // op.sol: 0 no nascer, 1 no pôr; op.tempo: o clima lá fora. De noite, só um brilho frio da cidade.
  // Persiana (couro, detetive) corta o feixe em listras. Poeirinha flutua dentro da luz.
  function corDoSol(sol) {
    const P = [[0, [255, 170, 120]], [0.15, [255, 225, 180]], [0.5, [255, 248, 225]], [0.8, [255, 205, 140]], [1, [255, 130, 80]]];
    for (let i = 1; i < P.length; i++) if (sol <= P[i][0]) { const [a, ca] = P[i - 1], [b, cb] = P[i], f = (sol - a) / (b - a); return ca.map((v, j) => Math.round(v + (cb[j] - v) * f)); }
    return P[P.length - 1][1];
  }
  function luzDaJanela(op) {
    const { noite, n, tema } = op, sol = op.sol == null ? 0.5 : op.sol;
    const tempo = op.tempo || 'sol', chove = ['garoa', 'chuva', 'tempestade'].includes(tempo);
    const forca = (noite ? 0.35 : 1) * (chove ? 0.25 : tempo === 'sol' ? 1 : 0.5);
    const rgb = noite ? [150, 175, 255] : corDoSol(sol);
    const baixo = noite ? 0.6 : 1 - Math.sin(sol * Math.PI);          // sol baixo: feixes compridos e inclinados
    const inclina = noite ? -0.15 : (sol - 0.5) * -1.1;                // de manhã pende para um lado, de tarde para o outro
    const fim = 278, alto = 90, comp = 70 + baixo * 118;                // até onde o feixe chega
    const persiana = tema === 'couro' || tema === 'detetive';
    const base = (noite ? 0.07 : 0.17 + baixo * 0.15) * forca;
    if (base < 0.01) return;
    g.save();
    g.globalCompositeOperation = 'lighter';
    const cor = a => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(3)})`;
    const FEIXES = [[50, 22, 1], [82, 12, 0.65], [104, 26, 1], [136, 10, 0.55]];
    // o quarto todo pega a cor do sol baixo (nascer e pôr) e a janela brilha em volta
    if (!noite) {
      g.fillStyle = cor(0.1 * baixo * forca); g.fillRect(-4, -4, 188, 286);
      g.globalAlpha = forca; halo(97, 150, 70, cor(0.16 + baixo * 0.1)); g.globalAlpha = 1;
    }
    for (const [x0, l, k] of FEIXES) {
      for (let y = alto; y < Math.min(fim, alto + comp); y += 2) {      // em degraus de 2 px, sumindo devagar
        const f = (y - alto) / comp, a = base * k * (1 - f) * (1 - f);
        if (persiana && (y >> 1) % 3 === 0) continue;                    // as frestas da persiana
        const x = Math.round(x0 + (y - alto) * inclina);
        g.fillStyle = cor(a); g.fillRect(x, y, l + Math.round(f * 6), 2);
      }
    }
    // a mancha de luz na mesa, onde os feixes batem
    if (comp > 150) {
      const y = 250, dx = Math.round((y - alto) * inclina);
      g.fillStyle = cor(base * 0.9);
      for (const [x0, l] of [[50, 22], [104, 26]]) for (let j = 0; j < 10; j += 2) if (!persiana || (j >> 1) % 2 === 0) g.fillRect(x0 + dx + 4 + j, y + j, l + 8, 2);
    }
    // poeirinha flutuando dentro da luz
    if (!chove) for (let i = 0; i < 14; i++) {
      const t = (n / (90 + i * 7) + i * 0.37) % 1, y = alto + 10 + t * Math.min(comp, 150), xb = [50, 82, 104, 136][i % 4];
      const x = Math.round(xb + 8 + (y - alto) * inclina + Math.sin(n / 20 + i * 2) * 5);
      const a = (noite ? 0.25 : 0.55) * forca * Math.sin(t * Math.PI) * (0.6 + 0.4 * Math.sin(n / 7 + i));
      if (a > 0.03) { g.fillStyle = cor(a); g.fillRect(x, Math.round(y), 1, 1); }
    }
    g.restore();
  }

  // ---------- Os bichinhos: um por quarto, cada um com seu jeito ----------
  // desenha um bicho de texto: cada letra é uma cor do mapa, '.' é vazio; inclina segue o tampo torto do monitor
  function bicho(x, y, linhas, cores, espelho, inclina = 0) {
    const w = Math.max(...linhas.map(l => l.length));
    linhas.forEach((l, j) => {
      for (let i = 0; i < l.length; i++) {
        const c = cores[l[i]]; if (!c) continue;
        const xx = espelho ? x + w - 1 - i : x + i;
        P(xx, y + j + Math.round((xx - x) * inclina), 1, 1, c);
      }
    });
  }
  const deNoite = (cores, noite, k = 0.35) => noite ? Object.fromEntries(Object.entries(cores).map(([c, v]) => [c, /^#/.test(v) && c !== 'e' ? escurecer(v, k) : v])) : cores;
  const tampo = x => 124 + (x - 154) * 0.2;          // o tampo do monitor de tubo desce para a direita

  // couro: o ratinho de estimação do punk anda pelo tampo do monitor, cheira o ar e volta
  function ratinho(noite, n) {
    const t = n % 240, anda = (t >= 60 && t < 90) || (t >= 150 && t < 180);
    const x = t < 60 ? 164 : t < 90 ? 164 - (t - 60) * 0.25 : t < 150 ? 156.5 : t < 180 ? 156.5 + (t - 150) * 0.25 : 164;
    const volta = t >= 150 && t < 180, fareja = !anda && (n >> 1) % 3 === 0, pe = anda && (n >> 1) % 2;
    const C = deNoite({ w: '#ece4ec', s: '#a8a0b4', p: '#f0a0b4', P: '#c87890', k: N }, noite);
    const X = Math.round(x), y0 = Math.round(tampo(X)) - 8;
    bicho(X, y0, [
      '.....pp.........',
      '...wwpPw........',
      '..wwwwwwwww.....',
      '.wkwwwwwwwwww...',
      (fareja ? '.' : 'p') + 'wwwwwwwwwwwwww.',
      '.wwwwwwwwwwwwwws',
      '..sswwwssswwwss.',
      pe ? '..s...s...s...s.' : '...s..s....s..s.',
    ], C, volta, 0.2);
    for (let j = 0; j < 11; j++) {                      // o rabo pelado, balançando
      const tx = volta ? X - 1 - j : X + 16 + j, ty = y0 + 5 + Math.round(j * j / 14 + Math.sin(n / 6 + j / 2) * (j / 4)) + Math.round((tx - X) * 0.2);
      P(tx, ty, 1, 1, C.p);
    }
  }
  // detetive: o gato preto deitado no tampo do monitor, quase sempre de olho fechado, o rabo pendurado
  function gatoPreto(noite, n) {
    const acorda = n % 200 < 40 && n % 50 > 1, orelha = n % 150 < 3;
    const C = { c: '#2a2432', r: noite ? '#5a5068' : '#7a7090', e: noite ? '#f0e060' : '#e8c840', f: '#4e4660', p: '#c87890', k: N };
    bicho(156, 115, [
      orelha ? '..r..r..............' : '.r...r..............',
      '.cp.pc..............',
      'crrrrrc.............',
      'ccccccc..rrrrrrr....',
      'c' + (acorda ? 'e' : 'f') + 'ccccrrcccccccrr...',
      'cccccccccccccccccr..',
      'kccccccccccccccccccr',
      '.cccccccccccccccccc.',
      '.cc.cccccccccccc.cc.',
    ], C, false, 0.2);
    for (let j = 0; j < 16; j++) P(175 + Math.round(Math.sin(n / 10 + j / 5) * Math.min(j, 8) / 4), 129 + j, 2, 1, j < 2 ? C.c : C.c);
  }
  // botânico: borboleta voando pela estufa de dia; de noite, vaga-lumes
  function borboleta(noite, n) {
    if (noite) {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 8; k++) {
        const x = Math.round(30 + (k * 37) % 140 + Math.sin(n / (30 + k * 4) + k) * 12), y = Math.round(50 + (k * 23) % 130 + Math.sin(n / (24 + k * 3) + k * 2) * 8);
        const a = Math.max(0, Math.sin(n / 9 + k * 1.7));
        if (a > 0.1) { halo(x, y, 9, `rgba(210,255,110,${(0.55 * a).toFixed(2)})`); P(x, y, 2, 1, '#f0ffb0'); }
      }
      g.restore(); return;
    }
    const x = Math.round(120 + Math.sin(n / 37) * 20 + Math.sin(n / 11) * 5), y = Math.round(92 + Math.sin(n / 29 + 1) * 18 + Math.sin(n / 5) * 3);
    const F = [
      ['....d.d....', '.OOO.d.OOO.', 'OoyoO.OoyoO', 'OoooOdOoooO', '.OooOdOooO.', '..OOodoOO..', '.OooOdOooO.', '.OyoO.OoyO.', '..OO...OO..'],
      ['....d.d....', '.....d.....', '..OO.d.OO..', '..OyOdOyO..', '..OoOdOoO..', '...OOdOO...', '..OoOdOoO..', '...O.d.O...'],
      ['....d.d....', '.....d.....', '....OdO....', '....OdO....', '...OodoO...', '....OdO....', '....OdO....', '.....d.....'],
    ];
    bicho(x, y, F[[0, 1, 2, 1][(n >> 1) % 4]], { O: '#9a4a14', o: '#f08a30', y: '#ffe070', d: N });
  }
  // astronauta: um alienzinho de estimação flutuando sem gravidade em frente à escotilha, olhando em volta
  function alienzinho(noite, n) {
    const x = Math.round(122 + Math.sin(n / 50) * 9), y = Math.round(70 + Math.sin(n / 23) * 5), pisca = n % 70 < 3;
    if (noite) { g.save(); g.globalCompositeOperation = 'lighter'; halo(x + 6, y + 7, 16, 'rgba(110,230,150,.3)'); g.restore(); }
    const mexe = (n >> 2) % 2;
    const L = [
      '...t.....t...',
      '....t...t....',
      '....ggggg....',
      '..ggLLgggggg.',
      '.gLLgwwwwggs.',
      '.gLgwwwwwwgs.',
      'ggggwwwwwwgss',
      'ggggwwwwwwgss',
      '.gggwwwwwwgs.',
      '.ggggwwwwggs.',
      '..gggggggss..',
      '..sgggggsss..',
      mexe ? '..t.t.t.t.t..' : '.t.t.t.t.t...',
      mexe ? '.t.t.t.t.t...' : '..t.t.t.t.t..',
    ].map(l => pisca ? l.replace(/w/g, 'g') : l);
    bicho(x, y, L, { g: '#6fd08a', L: '#b0f4c0', s: '#3e9a60', w: '#ffffff', t: '#4fb070' });
    if (pisca) P(x + 4, y + 7, 6, 1, N);
    else { const o = Math.round(Math.sin(n / 31) * 1.5), v = Math.round(Math.cos(n / 43)); P(x + 6 + o, y + 6 + v, 2, 2, N); P(x + 6 + o, y + 6 + v, 1, 1, '#ffffff'); }
  }
  // mago: o morceguinho pendurado embaixo da prateleira, que de vez em quando abre as asas
  function morcego(noite, n) {
    const t = n % 300, abre = t < 24, x = 62 + (Math.sin(n / 14) > 0.7 ? 1 : 0), pisca = n % 80 < 3;
    const C = deNoite({ k: '#8a7a6a', b: '#3a2c4a', A: '#5a4870', a: '#6a5888', e: '#f0d040', p: '#f0e8d8' }, noite, 0.15);
    const olhos = pisca ? 'bbbbbbb' : 'bebbbeb';
    bicho(x - (abre ? 5 : 0), 13, abre ? [
      '........k...k........',
      '........b...b........',
      'aa.....bbbbbbb.....aa',
      'aaaa..bbbbbbbbb..aaaa',
      '.aaaaabbbbbbbbbaaaaa.',
      '..aaaabbbbbbbbbaaaa..',
      '...aaa.bbbbbbb.aaa...',
      '....a...bbbbb...a....',
      '.......' + olhos + '.......',
      '........bbpbb........',
      '.......bb...bb.......',
      '.......b.....b.......',
    ] : [
      '...k...k...',
      '...b...b...',
      '..bbbbbbb..',
      '.bAbbbbbAb.',
      'bbAAbbbAAbb',
      'bbAAbbbAAbb',
      'bbAbbbbbAbb',
      '.bbbbbbbbb.',
      '..bbbbbbb..',
      '..' + olhos + '..',
      '...bbpbb...',
      '..bb...bb..',
      '..b.....b..',
    ], C);
  }
  // otaku: o gato laranja gordo dormindo em cima da estante de mangás, o rabo caído na frente dos livros
  function gatoLaranja(noite, n) {
    const respira = Math.sin(n / 10) > 0 ? 0 : 1, orelha = n % 170 < 3;
    const C = deNoite({ o: '#f0903a', l: '#ffc070', s: '#c0602a', w: '#fff0e0', k: N, p: '#f0a0b4' }, noite);
    bicho(3, 78 + respira, [
      orelha ? '..o..o..............' : '.o..o...............',
      '.op.po..............',
      'oooooo.ollllll......',
      'okooooolooooooool...',
      'wwooooooosoooosooo..',
      '.wwooosooooosooooso.',
      '.ooooooooooooooooooo',
    ].slice(0, 7 - respira), C);
    for (let j = 0; j < 12; j++) P(19 + Math.round(Math.sin(n / 12 + j / 4) * Math.min(j, 6) / 3), 85 + j, 2, 1, j % 4 < 2 ? C.o : C.s);
    const z = (n % 60) / 60;                            // o zzz subindo
    if (n % 120 < 60) { g.globalAlpha = 1 - z; const zx = Math.round(9 + z * 6), zy = Math.round(73 - z * 12); P(zx, zy, 3, 1, '#ffffff'); P(zx + 1, zy + 1, 1, 1, '#ffffff'); P(zx, zy + 2, 3, 1, '#ffffff'); g.globalAlpha = 1; }
  }
  // escafandro: uma tartaruga marinha passando lá fora da janela redonda, de vez em quando
  function tartaruga(noite, n) {
    const t = n % 600; if (t > 380) return;
    const x = Math.round(150 - t * 0.38), y = Math.round(108 + Math.sin(t / 20) * 3), nada = (n >> 3) % 2;
    const C = deNoite({ b: '#3e6a2c', B: '#7ab05a', h: '#a8c880', c: '#d8d090', k: N }, noite, 0.45);
    bicho(x, y, [
      '...........bbbbbb........',
      '........bbbBBbbBBbbb.....',
      '.......bBBbBBBBbBBBBb....',
      '.hhh..bBBBBbBBBbBBBBBb...',
      'hhkhhhbbbbbbbbbbbbbbbbb..',
      'hhhhhhccccccccccccccch...',
      ...(nada ? ['.hhh.hhhh.........hhhh.hh', '.....hhh...........hh....']
               : ['.hhh..hhh..........hhh.hh', '.....hhhhh........hhhh...', '......hhh................']),
    ], C);
  }
  // armadura: o passarinho mecânico pousado no tubo do núcleo, com o olho de LED piscando
  function passaroMecanico(noite, n) {
    const t = n % 300, bate = t < 16 && (n >> 1) % 2, inclina = t > 150 && t < 200 ? 1 : 0;
    const C = { m: '#8a90a8', M: '#c8d0e0', s: '#50566a', e: (n >> 3) % 6 ? '#4fe0d8' : '#1f8a98', b: '#f8d860', t: '#b28cf0' };
    const cab = ['....mmmm......', '...mMMMMm.....', '..mMeeMMm.....', 'bbmMeeMmm.....'];
    const corpo = [
      '..mmMMmmmm....',
      '...mmmmmmmmm..',
      bate ? '...mm...mmmmmm' : '...mMMsMMmmmmm',
      bate ? '...mm...mmmmmm' : '...mMsMMsmmmmm',
      '....mmmmmmm..t',
      '.....mmmmm..tt',
      '......s.s.....',
      '.....ss.ss....',
    ];
    bicho(160, 156, corpo, C);
    bicho(160, 152 + inclina, cab, C);
    if (bate) for (const [x, y] of [[164, 151], [165, 150], [166, 149], [167, 150], [168, 151], [169, 152]]) { P(x, y, 1, 1, '#c8d0e0'); P(x, y + 1, 1, 1, '#8a90a8'); }
    if (noite) { g.save(); g.globalCompositeOperation = 'lighter'; halo(165, 155 + inclina, 6, 'rgba(79,224,216,.45)'); g.restore(); }
  }
  const BICHOS = { couro: ratinho, detetive: gatoPreto, botanico: borboleta, astronauta: alienzinho, mago: morcego, otaku: gatoLaranja, armadura: passaroMecanico };
  function bichinho(op) {
    const f = BICHOS[op.tema]; if (!f) return;
    g.save(); g.translate(0, D); f(op.noite, op.n); g.restore();
  }

  function frente(ctx, op) { g = ctx; quarto(op.tema)[1](op); luzDaJanela(op); }
  function fundoCouro(op) {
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
    prateleira('couro', noite, n);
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
    cadeira('couro', noite, n);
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
    monitor(op, 'couro');
    // teclado holográfico na diagonal, embaixo das mãos: só as beiradas aparecem
    teclado(op);
    g.globalAlpha = 1;
    g.restore();
  }

  // O Fox: corpo e cabeça de perfil, com a luz da tela batendo do lado do rosto.
  // op: { paleta, chave, roupa, olhar, abertura, boca, antena, k, noite, x, y (deslocamento) }
  const [luz, lg] = (() => { const c = document.createElement('canvas'); c.width = 150; c.height = 186; return [c, c.getContext('2d')]; })();
  const [sombra, sg] = (() => { const c = document.createElement('canvas'); c.width = 150; c.height = 186; return [c, c.getContext('2d')]; })();
  const LUZ_DO_QUARTO = {                         // [cor, à noite, de dia]
    couro: ['190,80,220', 0.1, 0.04], astronauta: ['150,190,255', 0.08, 0.05], escafandro: ['40,170,190', 0.14, 0.08],
    botanico: ['255,210,140', 0.09, 0.05], detetive: ['255,170,80', 0.15, 0.1], armadura: ['79,224,216', 0.13, 0.07], mago: ['190,140,255', 0.12, 0.06], otaku: ['255,110,210', 0.12, 0.06],
  };
  function fox(ctx, op) {
    lg.clearRect(0, 0, 150, 186);
    lg.globalCompositeOperation = 'source-over';
    const s = naMao(op.segura), n = op.n || 0;
    op.fone = !!op.segura && op.segura.tipo === 'fone';
    lg.drawImage(corpoCom(op.paleta, op.chave, op.roupa, op.semBracos ? -3 : op.k, s, s && n % 8 < 4, op.gesto), 0, 0);
    if (op.olhar !== 'virado') {                     // giro: a cabeça se estreita ao virar (1 = inteira)
      const f = op.giro || 1;
      lg.imageSmoothingEnabled = false;
      const cab = cabecaCom(op.paleta, op.chave, op);
      lg.drawImage(cab, 0, 0, 150, 186, Math.round(54 * (1 - f)), op.respiro, Math.round(150 * f), 186);
      if (f === 1 && op.roupa.includes('e')) peixes(lg, cab, 0, op.respiro, n, 'lado');
    }
    lg.globalCompositeOperation = 'source-atop';
    if (op.olhar !== 'virado') {
      const d = lg.createLinearGradient(40, 0, 100, 0);
      d.addColorStop(0, 'rgba(120,230,255,0)'); d.addColorStop(1, op.noite ? 'rgba(120,230,255,.3)' : 'rgba(120,230,255,.12)');
      lg.fillStyle = d; lg.fillRect(0, 0, 150, 148);
    }
    // a luz do quarto no Fox: um banho leve na cor do ambiente e as costas mais escuras, longe da tela
    const [rgb, an, ad] = LUZ_DO_QUARTO[op.tema] || LUZ_DO_QUARTO.couro;
    lg.fillStyle = `rgba(${rgb},${op.noite ? an : ad})`; lg.fillRect(0, 0, 150, 186);
    const costas = lg.createLinearGradient(10, 0, 70, 0);
    costas.addColorStop(0, `rgba(10,6,22,${op.noite ? 0.32 : 0.2})`); costas.addColorStop(1, 'rgba(10,6,22,0)');
    lg.fillStyle = costas; lg.fillRect(0, 0, 150, 186);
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
    if (op.noite) {                                   // de noite, a luz da tela joga a sombra dele na parede, para trás
      sg.globalCompositeOperation = 'copy'; sg.drawImage(luz, 0, 0);
      sg.globalCompositeOperation = 'source-in'; sg.fillStyle = 'rgb(6,2,16)'; sg.fillRect(0, 0, 150, 186);
      ctx.save(); ctx.globalAlpha = 0.32; ctx.drawImage(sombra, X - 9, Y - 4); ctx.globalAlpha = 0.16; ctx.drawImage(sombra, X - 12, Y - 5); ctx.restore();
    }
    ctx.drawImage(luz, X, Y);
    if (s && s.tipo === 'cafe' && s.gole < 0.1) for (let k = 0; k < 3; k++) for (let j = 0; j < 5; j++) {   // fumaça
      ctx.fillStyle = `rgba(220,225,240,${0.55 - j * 0.1})`;
      ctx.fillRect(Math.round(X + 101 + k * 3 + Math.sin(j / 2 + n / 4 + k) * 1.5), Y + 113 - j * 3, 1, 2);
    }
    if (s && s.tipo === 'comida' && n < s.mastiga) for (let k = 0; k < 3; k++) {   // migalhas caindo na mesa
      const f = ((n + k * 5) % 12) / 12;
      ctx.fillStyle = '#d8a850'; ctx.fillRect(X + 76 + k * 3, Math.round(Y + 92 + f * 34), 2, 2);
    }
    if (op.fone || s && s.tipo === 'guitarra') for (let k = 0; k < 3; k++) {         // notas no ar, sem som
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
  function frenteCouro(op) {
    const { noite, n } = op;
    g.save(); g.translate(0, D);
    if (op.digita) {
      g.globalCompositeOperation = 'lighter';
      for (const [x, y] of op.k ? [[141, 212], [135, 223]] : [[137, 215], [139, 220]]) { halo(x, y, 5, 'rgba(140,240,255,.5)'); P(x - 2, y - 1, 4, 2, '#d8ffff'); }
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

  // ---------- O quarto do astronauta: cabine de nave, escotilha para a cidade ----------
  function fundoAstro(op) {
    const { noite, n } = op;
    const placa = noite ? '#1c2434' : '#b8bec8', junta = noite ? '#121826' : '#8a92a0', rebite = noite ? '#3a4458' : '#e8ecf2';
    P(-4, -4, 188, 290, placa);
    for (let y = 12; y < 286; y += 34) {             // painéis com rebites
      P(-4, y, 188, 1, junta);
      for (let x = 0; x < 184; x += 30) { P(x, y, 1, 34, junta); for (const [i, j] of [[3, 3], [26, 3], [3, 30], [26, 30]]) P(x + i, y + j, 1, 1, rebite); }
    }
    P(-4, -4, 188, 10, noite ? '#0c1018' : '#6a7080'); P(-4, 6, 188, 2, noite ? '#2a3446' : '#9aa2ae');
    // o cano do teto, com luzinhas de status (a fala aparece aqui em cima)
    P(-4, 64, 188, 6, '#6f7684'); P(-4, 64, 188, 1, '#b9c0cc'); P(-4, 69, 188, 1, '#3a4152');
    for (let x = 4; x < 184; x += 30) P(x, 62, 4, 10, '#4a5262');
    for (let x = 10; x < 180; x += 12) {
      const k = x / 12 | 0, aceso = (k * 3 + (n >> 3)) % 5 !== 0, cor = ['#4fd08a', '#ff4a4a', '#5ad0ff'][k % 3];
      P(x, 71, 2, 2, aceso ? cor : '#2a3040');
      if (noite && aceso) halo(x + 1, 72, 5, 'rgba(160,240,220,.2)');
    }
    prateleira('astronauta', noite, n);
    g.save(); g.translate(0, D);
    // escotilha redonda com a cidade de verdade
    const C = [97, 120], R = 50;
    g.save(); g.beginPath(); g.arc(C[0], C[1], R, 0, Math.PI * 2); g.clip();
    const J = { x: 46, y: 50, l: 102, a: 146 };
    P(J.x, J.y, J.l, J.a, op.ceu);
    const alt = op.cidade.height;
    g.drawImage(op.cidade, op.cidadeX, 0, J.l, alt, J.x, J.y + J.a - alt, J.l, alt);
    P(J.x, J.y, J.l, J.a, noite ? 'rgba(10,20,50,.25)' : 'rgba(20,30,60,.08)');
    g.restore();
    for (let y = C[1] - R - 8; y <= C[1] + R + 8; y++) for (let x = C[0] - R - 8; x <= C[0] + R + 8; x++) {
      const d = Math.hypot(x - C[0], y - C[1]);
      if (d < R || d >= R + 8) continue;
      P(x, y, 1, 1, d < R + 1 ? N : d < R + 2 ? '#e8ecf2' : d < R + 6 ? (y < C[1] ? '#9aa2ae' : '#7a8292') : d < R + 7 ? '#4a5262' : N);
    }
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; P(C[0] + Math.cos(a) * (R + 4) - 1, C[1] + Math.sin(a) * (R + 4) - 1, 2, 2, '#e8ecf2'); }
    if (!noite) { g.globalAlpha = 0.25; poli([[C[0] - 30, C[1] - 34], [C[0] - 20, C[1] - 40], [C[0] + 10, C[1] + 30], [C[0], C[1] + 36]], '#ffffff'); g.globalAlpha = 1; }
    // parede da esquerda: foguete e lua na prateleira, neon de Saturno, fichários da missão
    P(-4, 60, 44, 3, '#6f7684'); P(-4, 63, 44, 1, N);
    P(6, 40, 6, 20, N); P(7, 41, 4, 19, '#e8ecf2'); poli([[6, 41], [9, 33], [12, 41]], '#c0283a'); P(4, 52, 3, 8, '#c0283a'); P(11, 52, 3, 8, '#c0283a'); P(8, 46, 2, 2, '#5ad0ff');
    P(25, 56, 2, 4, '#4a5262'); P(21, 59, 10, 1, '#4a5262');
    for (let y = -5; y <= 5; y++) { const l = Math.floor(Math.sqrt(25 - y * y)); P(26 - l, 50 + y, l * 2 + 1, 1, '#c8ccd6'); }
    P(24, 47, 2, 2, '#9aa2ae'); P(28, 51, 2, 2, '#9aa2ae'); P(23, 52, 1, 1, '#9aa2ae');
    g.globalAlpha = noite ? 1 : 0.6;
    if (noite) halo(20, 92, 26, 'rgba(240,160,60,.3)');
    for (let y = -6; y <= 6; y++) { const l = Math.floor(Math.sqrt(36 - y * y)); P(20 - l, 92 + y, l * 2 + 1, 1, '#f0a040'); }
    P(16, 89, 4, 2, '#ffd08a');
    for (let x = -15; x <= 15; x++) { const y = Math.round(Math.sqrt(Math.max(0, 1 - (x / 15) ** 2)) * 3); if (Math.abs(x) > 6 || true) { P(20 + x, 92 + y, 1, 1, '#5ad0ff'); if (Math.abs(x) > 7) P(20 + x, 92 - y, 1, 1, '#5ad0ff'); } }
    for (const [x, y] of [[4, 80], [34, 84], [8, 104], [32, 102]]) if ((n >> 3) % 4 !== (x & 3)) P(x, y, 1, 1, '#e8ecf2');
    g.globalAlpha = 1;
    P(-4, 128, 44, 3, '#6f7684');
    for (const [x, l, c] of [[2, 5, '#e07a2a'], [7, 4, '#2a4a8a'], [11, 5, '#e8ecf2'], [17, 4, '#4fd08a']]) { P(x, 114, l, 14, c); P(x + 1, 117, l - 2, 2, 'rgba(0,0,0,.25)'); }
    // parede da direita: emblema da missão e prancheta de checklist
    for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) {
      const d = Math.hypot(x, y);
      if (d <= 13) P(168 + x, 70 + y, 1, 1, d > 11.5 ? '#e07a2a' : d > 10.5 ? '#e8ecf2' : '#1c2a5a');
    }
    for (const [x, y] of [[162, 62], [173, 64], [166, 78], [175, 75]]) P(x, y, 1, 1, '#e8ecf2');
    Sprites.texto(g, 'FOX', 159, 66, '#e8ecf2', 1);
    P(157, 100, 20, 26, N); P(158, 101, 18, 24, '#8a6a4a'); P(160, 104, 14, 20, '#e8ecf2'); P(163, 99, 8, 4, '#9aa2ae');
    for (let k = 0; k < 4; k++) { P(162, 108 + k * 4, 2, 2, k < 3 ? '#4fd08a' : '#c8ccd6'); P(165, 109 + k * 4, 7, 1, '#9aa2ae'); }
    cadeira('astronauta', noite, n);
    // mesa de metal
    poli([[66, 204], [184, 204], [184, 228], [58, 228]], noite ? '#3a4252' : '#7a8292');
    P(58, 228, 126, 6, noite ? '#22283a' : '#4a5262'); P(58, 234, 126, 1, N); P(58, 235, 126, 10, noite ? '#141824' : '#2a3040');
    for (let x = 70; x < 180; x += 22) P(x, 206, 1, 20, noite ? '#323a4a' : '#6f7684');
    // na mesa: rádio comunicador, caneca e plantinha na redoma
    P(96, 205, 20, 2, 'rgba(0,0,0,.35)');
    P(98, 190, 16, 15, N); P(99, 191, 14, 13, '#2a2e38'); P(108, 180, 1, 11, '#2a2e38'); P(107, 179, 3, 2, '#c0283a');
    for (let y = 194; y < 202; y += 2) P(101, y, 6, 1, '#4a5262');
    P(109, 194, 2, 2, n % 24 < 12 ? '#4fd08a' : '#1a3a2a');
    if (op.caneca) {
      const cx = 82, cy = 194;
      P(80, 206, 16, 2, 'rgba(0,0,0,.35)');
      P(cx - 1, cy - 1, 12, 14, N); P(cx, cy, 10, 12, '#e8ecf2'); P(cx + 10, cy + 3, 3, 6, N); P(cx + 10, cy + 4, 2, 4, '#e8ecf2');
      P(cx, cy + 4, 10, 3, '#e07a2a'); P(cx, cy, 10, 1, '#b9c0cc');
      for (let k = 0; k < 3; k++) { const f = (n / 40 + k / 3) % 1; P(cx + 3 + k * 2 + Math.round(Math.sin(f * 6) * 2), cy - 3 - f * 12, 1, 2, 'rgba(240,240,255,.5)'); }
    }
    P(117, 192, 14, 4, N); P(118, 193, 12, 3, '#9aa2ae');
    g.globalAlpha = 0.35; poli([[119, 192], [119, 180], [122, 176], [126, 176], [129, 180], [129, 192]], '#bfe8f0'); g.globalAlpha = 1;
    traco(119, 180, 119, 191, '#e8f8ff'); traco(122, 176, 126, 176, '#e8f8ff');
    P(124, 182, 1, 10, '#4fae6a'); P(121, 184, 3, 2, '#6fd08a'); P(125, 181, 3, 2, '#6fd08a'); P(123, 179, 2, 2, '#f0d040');
    monitor(op, 'astronauta');
    // o mesmo teclado de luz
    teclado(op);
    g.globalAlpha = 1;
    g.restore();
  }
  // Na frente: teclas acesas, a bola de plasma e as luzes da noite
  function frenteAstro(op) {
    const { noite, n } = op;
    g.save(); g.translate(0, D);
    if (op.digita) {
      g.globalCompositeOperation = 'lighter';
      for (const [x, y] of op.k ? [[141, 212], [135, 223]] : [[137, 215], [139, 220]]) { halo(x, y, 5, 'rgba(140,240,255,.5)'); P(x - 2, y - 1, 4, 2, '#d8ffff'); }
      g.globalCompositeOperation = 'source-over';
    }
    const L = -16, cx = 169, cy = 200 + L;
    P(158, 238 + L, 22, 3, 'rgba(0,0,0,.35)');
    poli([[160, 237 + L], [178, 237 + L], [175, 222 + L], [163, 222 + L]], N); poli([[162, 236 + L], [176, 236 + L], [174, 223 + L], [164, 223 + L]], '#2a2e38');
    P(164, 230 + L, 10, 1, '#5ad0ff');
    for (let y = -12; y <= 12; y++) { const l = Math.floor(Math.sqrt(144 - y * y)); P(cx - l, cy + y, l * 2 + 1, 1, y === -12 || y === 12 ? N : '#1a0e2e'); P(cx - l - 1, cy + y, 1, 1, N); P(cx + l + 1, cy + y, 1, 1, N); }
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 5; k++) {                     // os raios mudam a cada quadro
      const a = (k / 5) * Math.PI * 2 + Math.sin(n / 7 + k * 2) * 0.8;
      let x = cx, y = cy;
      for (let j = 1; j <= 5; j++) {
        const r = j * 2.2, nx = cx + Math.cos(a + Math.sin(n * 1.3 + j + k) * 0.35) * r, ny = cy + Math.sin(a + Math.sin(n * 1.3 + j + k) * 0.35) * r;
        traco(Math.round(x), Math.round(y), Math.round(nx), Math.round(ny), k % 2 ? '#ff7fff' : '#c08aff'); x = nx; y = ny;
      }
      P(Math.round(x) - 1, Math.round(y) - 1, 2, 2, '#ffd0ff');
    }
    halo(cx, cy, 5, 'rgba(255,200,255,.8)');
    g.globalCompositeOperation = 'source-over';
    P(cx - 6, cy - 9, 3, 1, 'rgba(255,255,255,.5)'); P(cx - 8, cy - 7, 1, 3, 'rgba(255,255,255,.5)');
    if (noite) {
      g.globalCompositeOperation = 'lighter';
      halo(142, 166, 56, 'rgba(80,220,150,.18)');
      halo(cx, cy, 30, 'rgba(220,90,255,.35)');
      halo(20, 92, 30, 'rgba(240,150,60,.12)');
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
    if (noite) {
      const v = g.createRadialGradient(100, 160 + D, 80, 100, 160 + D, 210);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,10,.5)');
      g.fillStyle = v; g.fillRect(-4, -4, 188, 286);
    }
  }

  // ---------- O quarto do escafandro: submarino à Júlio Verne, a cidade vista debaixo d'água ----------
  function fundoMar(op) {
    const { noite, n } = op;
    const chapa = noite ? '#10262a' : '#2e5a5a', junta = noite ? '#081618' : '#1e4040', rebite = noite ? '#7a6430' : '#c89a40';
    P(-4, -4, 188, 290, chapa);
    for (let y = 12, r = 0; y < 286; y += 24, r++) {  // chapas rebitadas, desencontradas como tijolos
      P(-4, y, 188, 1, junta);
      for (let x = r % 2 ? -18 : 0; x < 184; x += 36) { P(x, y, 1, 24, junta); for (let i = 3; i < 34; i += 6) P(x + i, y + 2, 1, 1, rebite); }
    }
    P(-4, -4, 188, 10, noite ? '#0a1416' : '#1e3a3a'); P(-4, 6, 188, 2, noite ? '#1e3a3a' : '#3a6a6a');
    prateleira('escafandro', noite, n);
    // cano de cobre no teto, com volante de válvula e lâmpadas penduradas
    P(-4, 64, 188, 6, '#b8642c'); P(-4, 64, 188, 1, '#f0a05a'); P(-4, 69, 188, 1, '#6e3418');
    for (let x = 8; x < 184; x += 40) P(x, 62, 4, 10, '#e8c050');
    disco(118, 67, 5, N); disco(118, 67, 4, '#c0283a'); disco(118, 67, 1, '#e8c050'); traco(114, 67, 122, 67, '#8a1c2a'); traco(118, 63, 118, 71, '#8a1c2a');
    for (const x of [30, 74, 156]) {
      P(x, 70, 1, 6, '#2a2e38'); P(x - 2, 76, 5, 2, '#e8c050');
      P(x - 2, 78, 5, 5, noite ? '#ffd890' : '#f0e0b0'); P(x - 1, 83, 3, 1, '#ffd890');
      traco(x - 3, 78, x - 3, 82, '#8a6418'); traco(x + 3, 78, x + 3, 82, '#8a6418');
      if (noite) halo(x, 80, 14, 'rgba(255,210,140,.35)');
    }
    g.save(); g.translate(0, D);
    // a grande janela redonda, com raios de latão; lá fora, a cidade debaixo d'água
    const C = [97, 120], R = 48;
    g.save(); g.beginPath(); g.arc(C[0], C[1], R, 0, Math.PI * 2); g.clip();
    const J = { x: 46, y: 50, l: 102, a: 146 };
    P(J.x, J.y, J.l, J.a, op.ceu);
    const alt = op.cidade.height;
    g.drawImage(op.cidade, op.cidadeX, 0, J.l, alt, J.x, J.y + J.a - alt, J.l, alt);
    P(J.x, J.y, J.l, J.a, noite ? 'rgba(4,40,60,.5)' : 'rgba(20,130,140,.38)');
    if (!noite) { g.globalAlpha = 0.12; for (const x of [60, 84, 112]) poli([[x, 70], [x + 8, 70], [x + 26, 170], [x + 14, 170]], '#ffffff'); g.globalAlpha = 1; }
    for (let k = 0; k < 7; k++) { const y = 170 - ((n * (0.6 + k % 3 * 0.3) + k * 29) % 110), x = 56 + (k * 23) % 84 + Math.round(Math.sin(n / 9 + k) * 2); P(x, y, 2, 2, 'rgba(200,250,255,.6)'); P(x, y, 1, 1, '#ffffff'); }
    const px = 40 + (n * 0.4) % 130, py = 104 + Math.round(Math.sin(n / 12) * 3);   // um peixinho passando
    P(px, py, 6, 3, '#f08040'); P(px + 6, py - 1, 2, 5, '#f08040'); P(px + 1, py, 1, 1, N);
    tartaruga(noite, n);
    for (let k = 0; k < 4; k++) for (let j = 0; j < 14; j++) P(50 + k * 4 + Math.round(Math.sin(n / 10 + j / 3 + k) * 1.5), 170 - j * 2, 1, 2, '#2f8f4a');   // alga
    g.restore();
    for (let y = C[1] - R - 10; y <= C[1] + R + 10; y++) for (let x = C[0] - R - 10; x <= C[0] + R + 10; x++) {
      const d = Math.hypot(x - C[0], y - C[1]);
      if (d < R || d >= R + 10) continue;
      P(x, y, 1, 1, d < R + 1 ? N : d < R + 2 ? '#ffe890' : d < R + 8 ? (y < C[1] ? '#e8c050' : '#b8902c') : d < R + 9 ? '#6e3418' : N);
    }
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8; disco(Math.round(C[0] + Math.cos(a) * (R + 5)), Math.round(C[1] + Math.sin(a) * (R + 5)), 2, '#6e3418'); }
    for (let k = 0; k < 8; k++) {                     // os raios até o miolo
      const a = k / 8 * Math.PI * 2;
      for (let r = 9; r < R; r++) { const x = Math.round(C[0] + Math.cos(a) * r), y = Math.round(C[1] + Math.sin(a) * r); P(x, y, 2, 2, r === 9 || r === R - 1 ? N : '#c89a40'); }
    }
    disco(C[0], C[1], 9, N); disco(C[0], C[1], 8, '#e8c050'); disco(C[0], C[1], 4, '#b8902c'); P(C[0] - 3, C[1] - 5, 3, 1, '#ffe890');
    // parede da esquerda: farolzinho, água-viva no pote, livros de couro
    P(-4, 60, 44, 3, '#6a4a2a'); P(-4, 63, 44, 1, N);
    P(8, 42, 7, 18, N); for (let y = 43; y < 60; y++) P(9, y, 5, 1, (y >> 2) % 2 ? '#c0283a' : '#e8e4d8'); P(8, 38, 7, 5, '#2a2e38'); P(9, 39, 5, 3, noite || n % 24 < 12 ? '#ffe890' : '#8a8060');
    if (noite && n % 24 < 12) halo(11, 40, 10, 'rgba(255,230,150,.4)');
    P(24, 52, 10, 8, '#e8d8c0'); poli([[24, 52], [29, 46], [34, 52]], '#f0c8a8');
    P(8, 76, 24, 32, N); g.globalAlpha = 0.25; P(9, 77, 22, 30, '#bfe8f0'); g.globalAlpha = 1; P(7, 74, 26, 3, '#e8c050'); P(7, 107, 26, 3, '#e8c050');
    const larg = 7 + Math.round(Math.sin(n / 6));
    g.globalAlpha = noite ? 1 : 0.8;
    if (noite) halo(20, 88, 22, 'rgba(255,120,200,.4)');
    for (let y = -5; y <= 0; y++) { const l = Math.floor(Math.sqrt(1 - (y / 5) ** 2) * larg); P(20 - l, 88 + y, l * 2 + 1, 1, '#ff7fca'); }
    for (let k = 0; k < 5; k++) for (let j = 0; j < 12; j++) P(15 + k * 2.5 + Math.round(Math.sin(n / 5 + j / 2 + k) * 1), 89 + j, 1, 1, k % 2 ? '#ffb0e0' : '#5ad0ff');
    g.globalAlpha = 1;
    P(-4, 128, 44, 3, '#6a4a2a');
    for (const [x, l, c] of [[2, 5, '#6a2a1a'], [7, 4, '#2a4a3a'], [11, 6, '#8a6418'], [18, 4, '#3a2a5a']]) { P(x, 114, l, 14, c); P(x, 117, l, 1, '#e8c050'); P(x, 124, l, 1, '#e8c050'); }
    // parede da direita: medidor de profundidade e carta náutica
    for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) {
      const d = Math.hypot(x, y);
      if (d <= 13) P(167 + x, 70 + y, 1, 1, d > 12 ? N : d > 10 ? '#e8c050' : '#e8dcc0');
    }
    for (let k = 0; k < 8; k++) { const a = Math.PI * (0.75 + k / 7 * 1.5); P(Math.round(167 + Math.cos(a) * 8), Math.round(70 + Math.sin(a) * 8), 1, 1, '#2a2e38'); }
    const ag = Math.PI * (1.2 + Math.sin(n / 40) * 0.15); traco(167, 70, Math.round(167 + Math.cos(ag) * 7), Math.round(70 + Math.sin(ag) * 7), '#c0283a'); P(166, 69, 2, 2, '#2a2e38');
    P(156, 100, 22, 26, N); P(157, 101, 20, 24, '#d8c8a0');
    for (const [x, y] of [[159, 120], [162, 116], [165, 113], [168, 110], [171, 106]]) P(x, y, 2, 1, '#c0283a');
    traco(172, 103, 175, 106, '#c0283a'); traco(175, 103, 172, 106, '#c0283a'); P(159, 103, 6, 4, '#6a9a8a'); P(166, 118, 8, 4, '#6a9a8a');
    cadeira('escafandro', noite, n);
    // mesa de mogno
    poli([[66, 204], [184, 204], [184, 228], [58, 228]], noite ? '#3a1c12' : '#6a3420');
    P(58, 228, 126, 6, noite ? '#22100a' : '#4a2216'); P(58, 234, 126, 1, N); P(58, 235, 126, 10, noite ? '#140a06' : '#2a140c');
    for (let x = 74; x < 180; x += 19) P(x, 210 + (x % 3) * 4, 10, 1, noite ? '#2a140c' : '#5a2a18');
    // na mesa: bússola, caneca esmaltada e um coral no peitoril
    P(96, 205, 18, 2, 'rgba(0,0,0,.35)');
    disco(105, 199, 7, N); disco(105, 199, 6, '#e8c050'); disco(105, 199, 4, '#e8dcc0');
    const ab = n / 30; traco(105, 199, Math.round(105 + Math.cos(ab) * 3), Math.round(199 + Math.sin(ab) * 3), '#c0283a'); P(105, 192, 1, 1, '#ffe890');
    if (op.caneca) {
      const cx = 82, cy = 194;
      P(80, 206, 16, 2, 'rgba(0,0,0,.35)');
      P(cx - 1, cy - 1, 12, 14, N); P(cx, cy, 10, 12, '#e8e4d8'); P(cx + 10, cy + 3, 3, 6, N); P(cx + 10, cy + 4, 2, 4, '#e8e4d8');
      P(cx, cy, 10, 2, '#2a5a8a'); P(cx + 3, cy + 6, 4, 3, '#2a5a8a');
      for (let k = 0; k < 3; k++) { const f = (n / 40 + k / 3) % 1; P(cx + 3 + k * 2 + Math.round(Math.sin(f * 6) * 2), cy - 3 - f * 12, 1, 2, 'rgba(240,240,255,.5)'); }
    }
    P(118, 190, 12, 6, N); P(119, 191, 10, 4, '#e8e4d8');
    for (const [x, h] of [[121, 10], [124, 14], [127, 9]]) { P(x, 190 - h, 2, h, '#ff7f9c'); P(x - 1, 190 - h + 3, 1, 2, '#ff7f9c'); P(x + 2, 190 - h + 5, 1, 2, '#ff7f9c'); }
    monitor(op, 'escafandro');
    // o mesmo teclado de luz
    teclado(op);
    g.globalAlpha = 1;
    g.restore();
  }
  // Na frente: teclas acesas, o aquário redondo com peixe e as luzes da noite
  function frenteMar(op) {
    const { noite, n } = op;
    g.save(); g.translate(0, D);
    if (op.digita) {
      g.globalCompositeOperation = 'lighter';
      for (const [x, y] of op.k ? [[141, 212], [135, 223]] : [[137, 215], [139, 220]]) { halo(x, y, 5, 'rgba(140,240,255,.5)'); P(x - 2, y - 1, 4, 2, '#d8ffff'); }
      g.globalCompositeOperation = 'source-over';
    }
    const L = -16, cx = 169, cy = 206 + L;
    P(156, 238 + L, 26, 3, 'rgba(0,0,0,.35)');
    P(158, 232 + L, 22, 6, N); P(159, 233 + L, 20, 4, '#6a3420');
    for (let y = -13; y <= 13; y++) { const l = Math.floor(Math.sqrt(169 - y * y)); P(cx - l - 1, cy + y, l * 2 + 3, 1, N); }
    for (let y = -12; y <= 12; y++) { const l = Math.floor(Math.sqrt(144 - y * y)); P(cx - l, cy + y, l * 2 + 1, 1, y < -6 ? '#5a8a98' : '#2a8aa0'); }
    P(cx - 6, cy - 13, 12, 2, '#bfe8f0');
    for (let j = 0; j < 8; j++) P(cx - 7 + Math.round(Math.sin(n / 8 + j / 2) * 1), cy + 10 - j, 1, 1, '#2f8f4a');
    for (let j = 0; j < 6; j++) P(cx + 6 + Math.round(Math.sin(n / 7 + j / 2 + 2) * 1), cy + 10 - j, 1, 1, '#4fae6a');
    const fx = cx - 6 + Math.round((Math.sin(n / 20) + 1) * 5), dir = Math.cos(n / 20) > 0 ? 1 : -1;
    P(fx, cy, 5, 3, '#f08040'); P(dir > 0 ? fx - 2 : fx + 5, cy - 1, 2, 5, '#f08040'); P(dir > 0 ? fx + 3 : fx + 1, cy, 1, 1, N);
    for (let k = 0; k < 3; k++) { const y = cy + 8 - ((n + k * 9) % 16); if (y > cy - 6) P(cx + 2 + k, y, 1, 1, '#e8f8ff'); }
    P(cx - 9, cy - 8, 1, 4, 'rgba(255,255,255,.6)'); P(cx - 8, cy - 10, 2, 1, 'rgba(255,255,255,.6)');
    if (noite) {
      g.globalCompositeOperation = 'lighter';
      halo(97, 120, 60, 'rgba(40,160,180,.16)');
      halo(142, 166, 50, 'rgba(60,200,140,.15)');
      halo(cx, cy, 24, 'rgba(60,200,220,.3)');
      halo(20, 92, 26, 'rgba(255,90,190,.14)');
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
    if (noite) {
      const v = g.createRadialGradient(100, 160 + D, 80, 100, 160 + D, 210);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,8,10,.5)');
      g.fillStyle = v; g.fillRect(-4, -4, 188, 286);
    }
  }

  // ---------- O quarto do botânico: estufa com janela em arco, plantas por toda parte ----------
  function fundoEstufa(op) {
    const { noite, n } = op;
    const tabua = noite ? '#1a2a22' : '#5a7a5a', fresta = noite ? '#101c16' : '#46644a';
    P(-4, -4, 188, 290, tabua);
    for (let x = 0; x < 184; x += 10) { P(x, 0, 1, 286, fresta); if (x % 30 === 0) P(x + 4, 40 + (x * 7) % 200, 1, 2, fresta); }
    P(-4, -4, 188, 10, noite ? '#0e1812' : '#3a5a3e'); P(-4, 6, 188, 2, noite ? '#22382a' : '#6a8a6a');
    prateleira('botanico', noite, n);
    // viga de madeira com vasos pendurados, trepadeira caindo e ervas secando entre luzinhas quentes
    P(-4, 64, 188, 6, '#6a4a2a'); P(-4, 64, 188, 1, '#8a6a3a'); P(-4, 69, 188, 1, '#3a2614');
    for (let x = 0; x < 184; x++) {
      const y = 71 + Math.round(Math.sin(x / 11) * 2);
      if (x % 3 === 0) P(x, y, 1, 1, '#2f7a50');
      if (x % 7 === 2) P(x, y + 1, 2, 1, '#4fae6a');
      if (x % 16 === 6) { const acesa = !noite || (x + (n >> 4)) % 5 !== 0; P(x, y + 2, 2, 2, acesa ? '#ffd890' : '#6a5a3a'); if (noite && acesa) halo(x + 1, y + 3, 6, 'rgba(255,210,140,.3)'); }
    }
    for (const x of [24, 158]) {                      // vasos pendurados com trepadeira
      traco(x - 5, 70, x, 62, '#8a6a3a'); traco(x + 5, 70, x, 62, '#8a6a3a');
      P(x - 6, 70, 13, 8, N); P(x - 5, 70, 11, 7, '#c8683a'); P(x - 5, 70, 11, 1, '#e08850');
      for (let k = 0; k < 3; k++) for (let j = 0; j < 14 + k * 5; j++) { const vx = x - 4 + k * 4 + Math.round(Math.sin(j / 3 + k + n / 30) * 1.5); P(vx, 78 + j, 1, 1, '#2f7a50'); if (j % 4 === 1) P(vx + 1, 78 + j, 2, 2, '#4fae6a'); }
    }
    for (const x of [64, 132]) {                      // maços de ervas secando
      P(x, 70, 1, 4, '#6a4a2a'); P(x - 3, 74, 7, 2, '#a88a5a');
      for (let k = -2; k <= 2; k++) { P(x + k * 1.5, 76, 1, 6, '#6a5a2a'); P(x + k * 1.5 - 1, 81, 3, 3, k % 2 ? '#7a8a4a' : '#5a7a3a'); }
    }
    g.save(); g.translate(0, D);
    // janela em arco da estufa, com caixilhos de ferro e trepadeira subindo
    const cx = 97, topo = 92, R = 51, J = { x: 46, y: 41, l: 102, a: 155 };
    const arco = () => { g.beginPath(); g.moveTo(cx - R, 196); g.lineTo(cx - R, topo); g.arc(cx, topo, R, Math.PI, 0); g.lineTo(cx + R, 196); g.closePath(); };
    g.save(); arco(); g.clip();
    P(J.x, J.y, J.l, J.a, op.ceu);
    const alt = op.cidade.height;
    g.drawImage(op.cidade, op.cidadeX, 0, J.l, alt, J.x, 196 - alt, J.l, alt);
    P(J.x, J.y, J.l, J.a, noite ? 'rgba(10,30,20,.25)' : 'rgba(40,80,40,.08)');
    if (!noite) { g.globalAlpha = 0.14; for (const x of [56, 86, 118]) poli([[x, 41], [x + 10, 41], [x + 30, 196], [x + 18, 196]], '#fff8d0'); g.globalAlpha = 1; }
    const ferro = '#1a2a1e';
    for (const x of [63, 80, 97, 114, 131]) P(x, 41, 2, 155, ferro);
    for (const y of [120, 148, 176]) P(46, y, 102, 2, ferro);
    P(46, topo, 102, 2, ferro);
    for (let k = 1; k < 6; k++) { const a = Math.PI + k / 6 * Math.PI; traco(cx, topo, Math.round(cx + Math.cos(a) * R), Math.round(topo + Math.sin(a) * R), ferro); }
    g.restore();
    const contornoArco = [[cx - R, 196], ...Array.from({ length: 33 }, (_, k) => { const a = Math.PI + k / 32 * Math.PI; return [Math.round(cx + Math.cos(a) * R), Math.round(topo + Math.sin(a) * R)]; }), [cx + R, 196]];
    borda(contornoArco, 4, N); borda(contornoArco, 2, '#2a3a2e');
    P(cx - R - 6, 196, R * 2 + 12, 5, noite ? '#4a3a2a' : '#8a6a4a'); P(cx - R - 6, 201, R * 2 + 12, 2, N);
    for (let j = 0; j < 150; j += 3) {                // trepadeira subindo pela moldura
      const t = j / 150, a = Math.PI + Math.min(1, Math.max(0, (t - 0.55) / 0.45)) * Math.PI * 0.55;
      const x = t < 0.55 ? cx - R + Math.round(Math.sin(j / 5) * 2) : Math.round(cx + Math.cos(a) * R), y = t < 0.55 ? 196 - t / 0.55 * 104 : Math.round(topo + Math.sin(a) * R);
      P(x, y, 1, 3, '#2f7a50'); if (j % 9 === 0) { P(x - 2, y, 2, 2, '#4fae6a'); P(x + 1, y + 1, 2, 2, '#6fd08a'); }
    }
    // parede da esquerda: potes de sementes, cogumelos que brilham, livros de herbário
    P(-4, 60, 44, 3, '#8a6a3a'); P(-4, 63, 44, 1, N);
    for (const [x, c] of [[4, '#e8c050'], [12, '#c04a3a'], [20, '#6a4a2a']]) { P(x, 49, 7, 11, N); P(x + 1, 50, 5, 10, '#d8e8e0'); P(x + 1, 54, 5, 6, c); P(x, 47, 7, 2, '#8a6a3a'); }
    P(29, 52, 8, 8, '#e8dcb8'); P(30, 54, 6, 3, '#4fae6a');
    P(8, 76, 24, 32, N); g.globalAlpha = 0.25; P(9, 77, 22, 30, '#bfe8d0'); g.globalAlpha = 1; P(7, 74, 26, 3, '#8a6a3a'); P(9, 102, 22, 5, '#3a2a1a');
    const brilho = 0.75 + Math.sin(n / 10) * 0.25;
    if (noite) halo(20, 96, 22, `rgba(80,255,200,${0.4 * brilho})`);
    for (const [x, h, r] of [[14, 10, 4], [22, 14, 5], [27, 7, 3]]) {
      P(x, 102 - h, 1, h, '#e8f0e0');
      g.globalAlpha = noite ? brilho : 0.85; for (let y = -r; y <= 0; y++) { const l = Math.floor(Math.sqrt(r * r - y * y)); P(x - l, 102 - h + y, l * 2 + 1, 1, '#5af0c0'); } g.globalAlpha = 1;
    }
    P(-4, 128, 44, 3, '#8a6a3a');
    for (const [x, l, c] of [[2, 5, '#3a6a3a'], [7, 4, '#6a4a2a'], [11, 6, '#2a4a3a'], [18, 4, '#8a6418']]) { P(x, 114, l, 14, c); P(x + 1, 118, l - 2, 3, '#e8dcb8'); }
    // parede da direita: ilustração de ipê e cartão de herbário
    P(152, 48, 30, 50, N); P(153, 49, 29, 48, '#e8dcb8');
    traco(166, 92, 166, 60, '#6a4a2a'); traco(166, 74, 160, 66, '#6a4a2a'); traco(166, 70, 173, 62, '#6a4a2a');
    for (const [x, y] of [[160, 64], [158, 67], [173, 60], [176, 63], [166, 57], [169, 59], [163, 58]]) { P(x - 1, y, 3, 1, '#f6d030'); P(x, y - 1, 1, 3, '#f6d030'); }
    P(156, 92, 22, 1, '#8a6a3a');
    P(156, 104, 22, 22, N); P(157, 105, 20, 20, '#f0e6c8');
    poli([[160, 122], [166, 108], [172, 112], [168, 122]], '#6a9a4a'); traco(161, 122, 170, 110, '#3f6a3a');
    P(158, 106, 4, 2, '#c8b890'); P(172, 120, 4, 2, '#c8b890');
    cadeira('botanico', noite, n);
    // mesa de madeira clara
    poli([[66, 204], [184, 204], [184, 228], [58, 228]], noite ? '#4a3420' : '#9a7448');
    P(58, 228, 126, 6, noite ? '#2a1c10' : '#6a4a2a'); P(58, 234, 126, 1, N); P(58, 235, 126, 10, noite ? '#1a120a' : '#3a2814');
    for (let x = 74; x < 180; x += 19) P(x, 210 + (x % 3) * 4, 10, 1, noite ? '#3a2818' : '#86623a');
    // na mesa: pilão, caneca de barro e costela-de-adão no peitoril
    P(96, 205, 18, 2, 'rgba(0,0,0,.35)');
    poli([[97, 197], [113, 197], [110, 205], [100, 205]], N); poli([[98, 198], [112, 198], [109, 204], [101, 204]], '#9a9a90'); P(99, 198, 12, 1, '#5a5a50');
    traco(106, 197, 112, 189, '#6a4a2a'); traco(107, 197, 113, 189, '#8a6a3a');
    if (op.caneca) {
      const x0 = 82, y0 = 194;
      P(80, 206, 16, 2, 'rgba(0,0,0,.35)');
      P(x0 - 1, y0 - 1, 12, 14, N); P(x0, y0, 10, 12, '#c8683a'); P(x0 + 10, y0 + 3, 3, 6, N); P(x0 + 10, y0 + 4, 2, 4, '#c8683a');
      P(x0, y0, 10, 1, '#a04a28'); P(x0 + 3, y0 + 4, 4, 5, '#4fae6a'); P(x0 + 4, y0 + 3, 2, 1, '#4fae6a');
      for (let k = 0; k < 3; k++) { const f = (n / 40 + k / 3) % 1; P(x0 + 3 + k * 2 + Math.round(Math.sin(f * 6) * 2), y0 - 3 - f * 12, 1, 2, 'rgba(240,240,255,.5)'); }
    }
    P(118, 188, 12, 8, N); P(119, 189, 10, 7, '#c8683a'); P(119, 189, 10, 1, '#e08850');
    for (const [x, y, d] of [[116, 178, -1], [126, 174, 1], [121, 170, 0]]) { disco(x + 3, y + 3, 4, '#2f8f4a'); P(x + 3 + d, y + 1, 1, 4, '#1a5a30'); P(x + 3, y + 7, 1, 188 - y - 7, '#2f7a50'); }
    monitor(op, 'botanico');
    teclado(op);
    g.globalAlpha = 1;
    g.restore();
  }
  // Na frente: teclas acesas, a planta carnívora (fecha a boca de vez em quando) e as luzes da noite
  function frenteEstufa(op) {
    const { noite, n } = op;
    g.save(); g.translate(0, D);
    if (op.digita) {
      g.globalCompositeOperation = 'lighter';
      for (const [x, y] of op.k ? [[141, 212], [135, 223]] : [[137, 215], [139, 220]]) { halo(x, y, 5, 'rgba(140,240,255,.5)'); P(x - 2, y - 1, 4, 2, '#d8ffff'); }
      g.globalCompositeOperation = 'source-over';
    }
    const L = -16;
    P(156, 238 + L, 26, 3, 'rgba(0,0,0,.35)');
    poli([[158, 238 + L], [180, 238 + L], [182, 224 + L], [156, 224 + L]], N); poli([[159, 237 + L], [179, 237 + L], [181, 225 + L], [157, 225 + L]], '#c8683a');
    P(156, 222 + L, 26, 3, N); P(157, 222 + L, 24, 2, '#e08850');
    const fecha = n % 72 >= 58 ? Math.min(1, (n % 72 - 58) / 3) : 0;
    for (const [bx, by, a] of [[163, 196, -0.5], [175, 192, 0.4], [169, 184, 0]]) {   // três bocas na ponta dos caules
      const x = bx, y = by + L, ab = 5 * (1 - fecha) + 1;
      traco(169, 222 + L, x, y + 5, '#2f8f4a');
      poli([[x - 6, y], [x + 6, y], [x + 4, y - ab], [x - 4, y - ab]], '#4fae6a');
      poli([[x - 6, y + 1], [x + 6, y + 1], [x + 4, y + ab + 1], [x - 4, y + ab + 1]], '#4fae6a');
      P(x - 4, y - ab + 1, 8, ab - 1 > 0 ? ab - 1 : 0, '#c0283a'); P(x - 4, y + 2, 8, ab - 1 > 0 ? ab - 1 : 0, '#c0283a');
      for (let i = -5; i <= 5; i += 2) { P(x + i, y - ab - 1, 1, 1, '#e8f0c0'); P(x + i, y + ab + 2, 1, 1, '#e8f0c0'); }
    }
    for (const [x, y] of [[160, 214], [178, 210]]) { poli([[x, y + L], [x + 6, y - 4 + L], [x + 8, y + L]], '#2f8f4a'); }
    if (noite) {
      g.globalCompositeOperation = 'lighter';
      halo(142, 166, 50, 'rgba(80,220,120,.14)');
      halo(20, 96, 26, 'rgba(80,255,200,.14)');
      halo(97, 60, 70, 'rgba(255,210,140,.08)');
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
    if (noite) {
      const v = g.createRadialGradient(100, 160 + D, 80, 100, 160 + D, 210);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,6,2,.5)');
      g.fillStyle = v; g.fillRect(-4, -4, 188, 286);
    }
  }

  // ---------- Biblioteca do mago: estantes até o teto, janela gótica, velas flutuando, coruja e espelho mágico ----------
  const LOMBADAS = ['#7a2a3a', '#2a4a6a', '#3a5a2a', '#8a6418', '#4a2f7a', '#6a3a1a', '#2a5a5a', '#9a3a5a'];
  function estante(x0, y0, l, prat, alt, semente) {   // estante de madeira cheia de livros (alguns tortos)
    P(x0, y0, l, prat * alt + 4, N); P(x0 + 1, y0 + 1, l - 2, prat * alt + 2, '#2a1810');
    for (let k = 0; k < prat; k++) {
      const y = y0 + 2 + k * alt;
      let x = x0 + 2, i = semente + k * 5;
      while (x < x0 + l - 4) {
        const w = 2 + (i * 7) % 3, h = alt - 5 - (i * 5) % 4, c = LOMBADAS[(i * 3 + k) % LOMBADAS.length];
        if (x + w > x0 + l - 2) break;
        if (i % 9 === 4) { poli([[x, y + alt - 3], [x + 2, y + alt - 3], [x + h - 2, y + 3], [x + h - 4, y + 2]].map(([a, b]) => [Math.min(a, x0 + l - 3), b]), c); x += 6; i++; continue; }   // um livro tombado
        P(x, y + alt - 3 - h, w, h, c); P(x, y + alt - 3 - h + 2, w, 1, i % 2 ? '#e8c050' : 'rgba(255,255,255,.25)');
        x += w + (i % 4 === 0 ? 1 : 0); i++;
      }
      P(x0 + 1, y + alt - 3, l - 2, 2, '#5a3a22'); P(x0 + 1, y + alt - 3, l - 2, 1, '#7a5230');
    }
  }
  function fundoBiblio(op) {
    const { noite, n } = op;
    const parede = noite ? '#1e1428' : '#4a3450', friso = noite ? '#160e1e' : '#3a2640';
    P(-4, -4, 188, 290, parede);
    for (let x = 0; x < 184; x += 24) P(x, 0, 1, 286, friso);
    for (let y = 30; y < 286; y += 46) P(-4, y, 188, 1, friso);
    P(-4, -4, 188, 10, noite ? '#120a18' : '#2a1a30'); P(-4, 6, 188, 2, noite ? '#3a2a10' : '#8a6418');
    prateleira('mago', noite, n);
    g.save(); g.translate(0, D);
    // janela gótica de vitral, com a cidade lá fora
    const ac = Math.acos(19 / 70), arco = [];
    for (let k = 0; k <= 16; k++) { const a = Math.PI + k / 16 * ac; arco.push([116 + 70 * Math.cos(a), 100 + 70 * Math.sin(a)]); }
    const pts = [[46, 196], ...arco, ...arco.slice(0, -1).reverse().map(([x, y]) => [194 - x, y]), [148, 196]].map(([x, y]) => [Math.round(x), Math.round(y)]);
    g.save(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip();
    P(46, 30, 102, 166, op.ceu);
    const alt = op.cidade.height;
    g.drawImage(op.cidade, op.cidadeX, 0, 102, alt, 46, 196 - alt, 102, alt);
    P(46, 30, 102, 166, noite ? 'rgba(40,20,70,.22)' : 'rgba(120,90,160,.08)');
    const chumbo = '#1a1020';
    for (let d = -200; d < 200; d += 17) { traco(46, 196 + d, 148, 94 + d, chumbo); traco(46, 94 + d - 102 + 102, 148, 196 + d, chumbo); }   // losangos do vitral
    for (const [x, y, c] of [[97, 52, '#c02f84'], [80, 72, '#3a8ad0'], [114, 72, '#e8c050'], [97, 92, '#4fae6a']]) { g.globalAlpha = noite ? 0.55 : 0.4; poli([[x, y - 7], [x + 7, y], [x, y + 7], [x - 7, y]], c); g.globalAlpha = 1; }   // vidros coloridos no alto
    P(96, 30, 2, 166, chumbo); P(46, 130, 102, 2, chumbo);
    g.restore();
    borda(pts, 4, N); borda(pts, 2, '#5a3a22');
    P(40, 196, 114, 5, noite ? '#3a2616' : '#7a5230'); P(40, 201, 114, 2, N);
    // estantes até o teto dos dois lados, e uma escada encostada
    estante(-4, 26, 46, 5, 24, 1);
    estante(150, 26, 36, 4, 23, 4);
    traco(30, 30, 44, 150, '#7a5230', 2); traco(40, 28, 54, 150, '#7a5230', 2);
    for (let y = 40; y < 150; y += 14) traco(31 + (y - 30) * 14 / 120, y, 41 + (y - 28) * 14 / 122, y, '#9a6a3a');
    // a coruja em cima da estante da direita, piscando de vez em quando
    const pisca = n % 60 < 2, ox = 166, oy = 12;
    poli([[ox - 7, oy + 14], [ox - 8, oy + 2], [ox - 5, oy - 4], [ox + 5, oy - 4], [ox + 8, oy + 2], [ox + 7, oy + 14]], N);
    poli([[ox - 6, oy + 13], [ox - 7, oy + 2], [ox - 4, oy - 3], [ox + 4, oy - 3], [ox + 7, oy + 2], [ox + 6, oy + 13]], '#8a6a4a');
    poli([[ox - 4, oy + 12], [ox - 4, oy + 5], [ox + 4, oy + 5], [ox + 4, oy + 12]], '#c8a878');
    for (const s of [-1, 1]) { disco(ox + s * 3, oy + 1, 2, pisca ? '#8a6a4a' : '#f0d040'); if (!pisca) P(ox + s * 3, oy + 1, 1, 1, N); else P(ox + s * 3 - 2, oy + 1, 5, 1, N); P(ox + s * 5, oy - 5, 1, 2, '#6a4a2a'); }
    P(ox, oy + 3, 1, 2, '#e8a030'); P(ox - 3, oy + 14, 2, 1, '#e8a030'); P(ox + 2, oy + 14, 2, 1, '#e8a030');
    cadeira('mago', noite, n);
    // mesa de madeira escura
    poli([[66, 204], [184, 204], [184, 228], [58, 228]], noite ? '#2a1810' : '#5a3a22');
    P(58, 228, 126, 6, noite ? '#1a0e08' : '#3a2414'); P(58, 234, 126, 1, N); P(58, 235, 126, 10, noite ? '#100806' : '#24160c');
    for (let x = 74; x < 180; x += 19) P(x, 210 + (x % 3) * 4, 10, 1, noite ? '#3a2214' : '#6a4a2c');
    // na mesa: grimório aberto com runas acesas, tinteiro com pena
    P(90, 205, 30, 2, 'rgba(0,0,0,.35)');
    poli([[92, 196], [105, 198], [105, 205], [90, 203]], N); poli([[105, 198], [119, 195], [121, 202], [105, 205]], N);
    poli([[93, 197], [104, 199], [104, 204], [91, 202]], '#e8dcb8'); poli([[106, 199], [118, 196], [120, 201], [106, 204]], '#f0e6c8');
    const runa = 0.6 + Math.sin(n / 8) * 0.4;
    g.globalAlpha = runa; for (const [x, y] of [[96, 200], [100, 201], [109, 200], [113, 199]]) P(x, y, 2, 1, '#9a6af0'); g.globalAlpha = 1;
    if (noite) halo(105, 200, 10, `rgba(160,110,255,${0.35 * runa})`);
    P(124, 196, 7, 8, N); P(125, 197, 5, 7, '#1a1a2a'); P(125, 197, 5, 1, '#3a3a5a');
    traco(127, 196, 134, 184, '#f0e6c8'); traco(128, 195, 135, 184, '#d8cdb0'); P(133, 184, 3, 2, '#ffffff');
    if (op.caneca) {                                   // a caneca: cerâmica escura com uma estrela
      const x0 = 78, y0 = 194;
      P(76, 206, 16, 2, 'rgba(0,0,0,.35)');
      P(x0 - 1, y0 - 1, 12, 14, N); P(x0, y0, 10, 12, '#3a2c7a'); P(x0 + 10, y0 + 3, 3, 6, N); P(x0 + 10, y0 + 4, 2, 4, '#3a2c7a');
      P(x0, y0, 10, 1, '#5a48b0'); P(x0 + 4, y0 + 4, 2, 4, '#f0d040'); P(x0 + 3, y0 + 5, 4, 2, '#f0d040');
      for (let k = 0; k < 3; k++) { const f = (n / 40 + k / 3) % 1; P(x0 + 3 + k * 2 + Math.round(Math.sin(f * 6) * 2), y0 - 3 - f * 12, 1, 2, 'rgba(240,240,255,.5)'); }
    }
    monitor(op, 'mago');
    teclado(op);
    g.globalAlpha = 1;
    g.restore();
    // velas flutuando debaixo da prateleira, subindo e descendo devagar
    for (const [x, f] of [[34, 0], [62, 1.7], [128, 3.1], [146, 4.4]]) {
      const y = 76 + Math.round(Math.sin(n / 14 + f) * 2), ch = (n + f * 7 | 0) % 6 < 3;
      P(x, y, 4, 9, '#f0e6c8'); P(x, y, 1, 9, '#c8b890'); P(x + 1, y - 1, 2, 1, '#f0e6c8');
      P(x + 1, y - 4 - (ch ? 1 : 0), 2, 3 + (ch ? 1 : 0), '#ffd060'); P(x + 1, y - 2, 1, 1, '#ffffff');
      if (noite) halo(x + 2, y - 2, 12, 'rgba(255,190,100,.28)');
    }
  }
  // Na frente: teclas acesas, a bola de cristal com névoa girando e faíscas no ar
  function frenteBiblio(op) {
    const { noite, n } = op;
    g.save(); g.translate(0, D);
    if (op.digita) {
      g.globalCompositeOperation = 'lighter';
      for (const [x, y] of op.k ? [[141, 212], [135, 223]] : [[137, 215], [139, 220]]) { halo(x, y, 5, 'rgba(140,240,255,.5)'); P(x - 2, y - 1, 4, 2, '#d8ffff'); }
      g.globalCompositeOperation = 'source-over';
    }
    const L = -16, cx = 169, cy = 204 + L;
    P(156, 238 + L, 26, 3, 'rgba(0,0,0,.35)');
    poli([[158, 238 + L], [180, 238 + L], [176, 230 + L], [162, 230 + L]], N); poli([[159, 237 + L], [179, 237 + L], [175, 231 + L], [163, 231 + L]], '#c8a030');
    for (const x of [161, 176]) poli([[x, 231 + L], [x + 2, 231 + L], [x + (x < 170 ? 4 : -2), 220 + L]], '#8a6418');   // garras do pé
    disco(cx, cy, 13, N); disco(cx, cy, 12, '#2a1a5a');
    for (let k = 0; k < 14; k++) {                    // névoa girando dentro
      const a = n / 10 + k * 0.45, r = 3 + (k % 5) * 1.8;
      P(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.8), 2, 2, k % 2 ? '#9a6af0' : '#c8a8ff');
    }
    disco(cx - 4, cy - 5, 3, 'rgba(255,255,255,.55)'); P(cx - 6, cy - 7, 2, 1, '#ffffff');
    for (let k = 0; k < 5; k++) {                     // faíscas subindo da bola
      const f = (n / 50 + k / 5) % 1, x = cx - 8 + k * 4 + Math.sin(f * 8 + k) * 3, y = cy - 14 - f * 40;
      g.globalAlpha = 1 - f; P(Math.round(x), Math.round(y), 1, 1, k % 2 ? '#f0d040' : '#d8c8ff'); g.globalAlpha = 1;
    }
    if (noite) {
      g.globalCompositeOperation = 'lighter';
      halo(cx, cy, 34, 'rgba(150,100,255,.3)');
      halo(142, 166, 50, 'rgba(170,120,255,.12)');
      halo(97, 70, 70, 'rgba(255,190,110,.08)');
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
    if (noite) {
      const v = g.createRadialGradient(100, 160 + D, 80, 100, 160 + D, 210);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,0,16,.5)');
      g.fillStyle = v; g.fillRect(-4, -4, 188, 286);
    }
  }

  // ---------- Quarto do otaku: mangás, pôsteres, fita de LED, monitor gamer e bagunça na mesa ----------
  const MANGAS = ['#ff7fca', '#5ad0ff', '#f0d040', '#ff5a5a', '#7af0a0', '#f8f0f4', '#b28cf0', '#ff9a40'];
  const arcoIris = (k, n) => `hsl(${(k * 24 + n * 6) % 360},90%,62%)`;
  function fundoOtaku(op) {
    const { noite, n } = op;
    const parede = noite ? '#221a34' : '#6a5a8a', bolinha = noite ? '#2a2040' : '#7a6a9a';
    P(-4, -4, 188, 290, parede);
    for (let y = 4; y < 286; y += 12) for (let x = (y / 12 % 2) * 6; x < 184; x += 12) P(x, y, 2, 2, bolinha);   // papel de parede de bolinhas
    P(-4, -4, 188, 10, noite ? '#16102a' : '#4a3a6a');
    prateleira('otaku', noite, n);
    for (let x = -4; x < 184; x += 3) { const c = arcoIris(x / 3, n); P(x, 64, 2, 2, c); if (noite && x % 12 === 2) halo(x + 1, 66, 8, c.replace('62%)', '62%,.25)').replace('hsl', 'hsla')); }   // fita de LED
    g.save(); g.translate(0, D);
    // janela com cortina meio puxada, um adesivo e o teru teru bozu pendurado
    const J = { x: 50, y: 40, l: 96, a: 112 };
    P(J.x - 4, J.y - 4, J.l + 8, J.a + 8, N); P(J.x - 3, J.y - 3, J.l + 6, J.a + 6, noite ? '#c8c0d8' : '#f0ecf8');
    g.save(); g.beginPath(); g.rect(J.x, J.y, J.l, J.a); g.clip();
    P(J.x, J.y, J.l, J.a, op.ceu);
    const alt = op.cidade.height;
    g.drawImage(op.cidade, op.cidadeX, 0, J.l, alt, J.x, J.y + J.a - alt + 10, J.l, alt);
    P(J.x, J.y, J.l, J.a, noite ? 'rgba(60,20,80,.18)' : 'rgba(255,220,255,.06)');
    g.restore();
    P(J.x + J.l / 2 - 1, J.y, 2, J.a, noite ? '#c8c0d8' : '#f0ecf8'); P(J.x, J.y + 52, J.l, 2, noite ? '#c8c0d8' : '#f0ecf8');
    disco(J.x + 80, J.y + 20, 4, '#ffd84a'); P(J.x + 79, J.y + 19, 1, 1, N); P(J.x + 81, J.y + 19, 1, 1, N); P(J.x + 79, J.y + 22, 3, 1, '#c02f84');   // adesivo de carinha
    for (const [x, l, c] of [[J.x - 6, 22, '#ff7fca'], [J.x + J.l - 14, 20, '#ff7fca']]) {   // cortinas
      P(x, J.y - 8, l, J.a + 18, N); P(x + 1, J.y - 7, l - 2, J.a + 16, noite ? '#a04a7a' : c);
      for (let k = 3; k < l - 2; k += 5) P(x + k, J.y - 7, 1, J.a + 16, noite ? '#7a3a5a' : '#e05a9a');
    }
    P(J.x - 10, J.y - 10, J.l + 20, 3, '#c8c0d8');
    const bz = Math.round(Math.sin(n / 16) * 2);   // teru teru bozu balançando
    P(J.x + 30, J.y - 7, 1, 10 + bz, '#c8c0d8'); disco(J.x + 30 + bz, J.y + 6, 4, '#f8f8ff'); poli([[J.x + 26 + bz, J.y + 9], [J.x + 34 + bz, J.y + 9], [J.x + 36 + bz, J.y + 16], [J.x + 24 + bz, J.y + 16]], '#f8f8ff');
    P(J.x + 28 + bz, J.y + 5, 1, 1, N); P(J.x + 31 + bz, J.y + 5, 1, 1, N);
    // pôsteres: olhos de anime à esquerda, robô gigante à direita, e post-its
    P(2, 34, 36, 48, N); P(3, 35, 34, 46, '#f8e8f0');
    for (const x of [8, 22]) { P(x, 50, 10, 12, N); P(x + 1, 51, 8, 10, '#5ad0ff'); P(x + 2, 53, 5, 7, '#2a4a8a'); P(x + 2, 52, 3, 3, '#ffffff'); P(x + 6, 57, 1, 1, '#ffffff'); }
    P(6, 44, 28, 2, '#c02f84'); P(14, 68, 12, 1, '#c02f84'); P(4, 74, 32, 5, '#c02f84'); P(6, 75, 28, 1, '#ffd84a');
    P(154, 30, 28, 52, N); P(155, 31, 26, 50, '#1a2a4a');
    P(162, 40, 12, 10, '#e8e8f0'); P(164, 43, 8, 3, '#4fe0d8'); P(160, 50, 16, 16, '#c02f84'); P(156, 52, 4, 12, '#e8e8f0'); P(176, 52, 4, 12, '#e8e8f0'); P(162, 66, 4, 12, '#e8e8f0'); P(170, 66, 4, 12, '#e8e8f0'); P(166, 34, 4, 6, '#ffd84a');
    for (const [x, y, c] of [[40, 90, '#ffd84a'], [44, 98, '#7af0a0'], [150, 92, '#ff7fca']]) { P(x, y, 8, 8, c); P(x + 1, y + 2, 5, 1, 'rgba(0,0,0,.3)'); P(x + 1, y + 4, 4, 1, 'rgba(0,0,0,.3)'); }
    // estante de mangás à esquerda, numerados, com caixas de jogos deitadas
    P(-4, 88, 40, 66, N); P(-3, 89, 38, 64, '#3a2a3a');
    for (let k = 0; k < 3; k++) {
      const y = 90 + k * 21;
      if (k === 1) { for (let j = 0; j < 4; j++) { P(-1 + j, y + 16 - j * 4, 30, 4, N); P(0 + j, y + 17 - j * 4, 28, 2, ['#2a6ad0', '#c02f84', '#2a9a5a', '#e8c050'][j]); } }
      else for (let i = 0; i < 9; i++) { const c = MANGAS[(i + k * 3) % MANGAS.length]; P(-2 + i * 4, y + 3, 3, 15, c); P(-2 + i * 4, y + 5, 3, 1, N); P(-1 + i * 4, y + 13, 1, 2, '#ffffff'); }
      P(-3, y + 18, 38, 3, '#6a4a5a');
    }
    cadeira('otaku', noite, n);
    // mesa
    poli([[66, 204], [184, 204], [184, 228], [58, 228]], noite ? '#2a2a3a' : '#5a5a72');
    P(58, 228, 126, 6, noite ? '#1a1a26' : '#3a3a4a'); P(58, 234, 126, 1, N); P(58, 235, 126, 10, noite ? '#121220' : '#2a2a3a');
    // bagunça na mesa: copo de macarrão com hashi, latinhas (uma caída), controle, papel de bala
    P(74, 206, 20, 2, 'rgba(0,0,0,.35)');
    poli([[76, 190], [90, 190], [88, 206], [78, 206]], N); poli([[77, 191], [89, 191], [87, 205], [79, 205]], '#f8f0e0');
    P(78, 196, 10, 4, '#c02f84'); P(80, 197, 6, 2, '#ffd84a');
    traco(84, 191, 92, 180, '#c8a060'); traco(86, 191, 94, 181, '#c8a060');
    for (let k = 0; k < 3; k++) { const f = (n / 30 + k / 3) % 1; P(79 + k * 3 + Math.round(Math.sin(f * 6) * 2), 188 - f * 14, 1, 2, 'rgba(240,240,255,.5)'); }
    for (const [x, c] of [[98, '#4fe0d8'], [106, '#7af0a0']]) { P(x, 192, 7, 13, N); P(x + 1, 193, 5, 11, c); P(x + 1, 196, 5, 3, '#1a1a22'); P(x + 2, 192, 3, 1, '#c0c8d0'); P(x + 1, 193, 1, 11, 'rgba(255,255,255,.4)'); }
    P(114, 202, 12, 6, N); P(115, 203, 10, 4, '#ff5a5a'); P(115, 203, 2, 4, '#c0c8d0');   // latinha caída
    P(120, 212, 18, 7, N); P(121, 213, 16, 5, '#e8e8f0'); P(123, 214, 2, 3, '#1a1a22'); P(122, 215, 4, 1, '#1a1a22'); P(132, 214, 2, 2, '#ff5a5a'); P(135, 215, 2, 2, '#5ad0ff');   // controle
    P(100, 214, 5, 3, '#ffd84a'); P(98, 215, 2, 1, '#ffd84a'); P(105, 215, 2, 1, '#ffd84a');   // papel de bala
    if (op.caneca) { const x0 = 66, y0 = 194; P(x0 - 1, y0 - 1, 10, 13, N); P(x0, y0, 8, 11, '#5ad0ff'); P(x0 + 8, y0 + 3, 3, 5, N); P(x0 + 8, y0 + 4, 2, 3, '#5ad0ff'); P(x0 + 2, y0 + 4, 4, 3, '#ffffff'); P(x0 + 3, y0 + 5, 1, 1, N); }
    monitor(op, 'otaku');
    teclado(op);
    g.globalAlpha = 1;
    g.restore();
  }
  // Na frente: teclas acesas, a máquina de gachapon (de vez em quando cai uma cápsula) e o brilho do LED
  function frenteOtaku(op) {
    const { noite, n } = op;
    g.save(); g.translate(0, D);
    if (op.digita) {
      g.globalCompositeOperation = 'lighter';
      for (const [x, y] of op.k ? [[141, 212], [135, 223]] : [[137, 215], [139, 220]]) { halo(x, y, 5, 'rgba(255,140,240,.5)'); P(x - 2, y - 1, 4, 2, '#ffe0ff'); }
      g.globalCompositeOperation = 'source-over';
    }
    const L = -16, cx = 169;
    P(155, 238 + L, 28, 3, 'rgba(0,0,0,.35)');
    P(157, 214 + L, 24, 24, N); P(158, 215 + L, 22, 22, '#e03a4a'); P(158, 215 + L, 22, 2, '#ff6a7a');
    disco(cx, 226 + L, 4, '#f0f0f0'); P(cx - 4, 225 + L, 9, 2, '#c0c0c8');   // a manivela
    P(173, 231 + L, 6, 5, N); P(174, 232 + L, 4, 3, '#2a1a22');
    disco(cx, 200 + L, 13, N); disco(cx, 200 + L, 12, 'rgba(200,230,255,.35)');
    for (const [x, y, c] of [[-6, 6, '#ff7fca'], [0, 7, '#5ad0ff'], [6, 6, '#ffd84a'], [-3, 1, '#7af0a0'], [4, 0, '#ff5a5a'], [-7, -1, '#b28cf0'], [1, -6, '#ff9a40']]) {
      disco(cx + x, 200 + L + y, 3, c); P(cx + x - 2, 200 + L + y, 5, 1, '#f8f8ff');
    }
    disco(cx - 5, 195 + L, 2, 'rgba(255,255,255,.6)');
    const t = n % 96;                                   // uma cápsula sai e rola
    if (t < 24) { const x = 176 - Math.min(t, 12) * 0.2, y = 233 + L + Math.min(2, t / 6); disco(Math.round(x), Math.round(y), 2, '#ff7fca'); P(Math.round(x) - 1, Math.round(y), 3, 1, '#f8f8ff'); }
    if (noite) {
      g.globalCompositeOperation = 'lighter';
      halo(142, 166, 50, `hsla(${(n * 6) % 360},90%,60%,.14)`);
      halo(cx, 200 + L, 26, 'rgba(255,120,200,.18)');
      halo(97, 96, 70, 'rgba(120,160,255,.06)');
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
    if (noite) {
      const v = g.createRadialGradient(100, 160 + D, 80, 100, 160 + D, 210);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,0,20,.5)');
      g.fillStyle = v; g.fillRect(-4, -4, 188, 286);
    }
  }

  // ---------- Escritório do detetive: persiana, neon do hotel lá fora, chuva no vidro, quadro de pistas ----------
  function fundoNoir(op) {
    const { noite, n } = op;
    const papel = noite ? '#2a1e18' : '#6a5038', listra = noite ? '#241a14' : '#5e4630';
    P(-4, -4, 188, 290, papel);
    for (let x = 2; x < 184; x += 8) P(x, 0, 3, 286, listra);
    P(-4, -4, 188, 10, noite ? '#140e0a' : '#3a2a1c'); P(-4, 6, 188, 2, noite ? '#3a2a20' : '#8a6a4a');
    prateleira('detetive', noite, n);
    // ventilador de teto, as pás girando devagar
    P(96, 62, 2, 8, '#2a1e18'); P(92, 69, 10, 5, N); P(93, 70, 8, 3, '#7a5030'); P(95, 74, 4, 2, '#f2c66a');
    const a = n / 3;
    for (const f of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      const c = Math.cos(a + f), s = Math.sin(a + f), l = Math.round(c * 26);
      if (s < 0) continue;                           // as pás de trás somem atrás do motor
      P(Math.min(97, 97 + l), 71, Math.abs(l), 2, s > 0.7 ? '#4a3020' : '#5a3a26');
    }
    if (noite) halo(97, 76, 10, 'rgba(242,198,106,.25)');
    g.save(); g.translate(0, D);
    // janela com persiana: a cidade em sépia, o letreiro do hotel e a chuva quando chove
    const J = { x: 46, y: 41, l: 102, a: 155 };
    g.save(); g.beginPath(); g.rect(J.x, J.y, J.l, J.a); g.clip();
    P(J.x, J.y, J.l, J.a, op.ceu);
    const alt = op.cidade.height;
    g.drawImage(op.cidade, op.cidadeX, 0, J.l, alt, J.x, 196 - alt, J.l, alt);
    g.globalCompositeOperation = 'color';
    P(J.x, J.y, J.l, J.a, noite ? 'rgba(90,60,40,.85)' : 'rgba(150,100,50,.8)');
    g.globalCompositeOperation = 'source-over';
    P(J.x, J.y, J.l, J.a, noite ? 'rgba(20,10,6,.25)' : 'rgba(255,220,160,.08)');
    const pisca = (n % 90) < 4 || (n % 90 > 9 && n % 90 < 12);   // o letreiro falha de vez em quando
    const neon = noite ? '#ff5ab8' : '#c02f84';
    P(111, 123, 16, 66, N); P(112, 124, 14, 64, '#1a1014');
    'HOTEL'.split('').forEach((l, i) => Sprites.texto(g, l, 116, 127 + i * 12, i === 3 && pisca ? '#4a1a34' : neon, 1));
    if (noite) { g.globalCompositeOperation = 'lighter'; halo(119, 150, 30, 'rgba(255,60,170,.3)'); g.globalCompositeOperation = 'source-over'; }
    if (op.chuva) {
      g.globalAlpha = noite ? 0.45 : 0.35;
      for (let i = 0; i < 26; i++) { const x = J.x + (i * 37 + (n * 3)) % J.l, y = J.y + (i * 53 + n * 9) % J.a; traco(x, y, x - 2, y + 7, '#c8d8e8'); }
      for (let i = 0; i < 9; i++) { const x = J.x + 6 + i * 11, y = J.y + 20 + ((i * 41 + n * (1 + i % 3)) % 140); P(x, y, 2, 3, 'rgba(220,235,255,.6)'); }
      g.globalAlpha = 1;
    }
    // a persiana desce até o meio, com as lâminas meio abertas
    const lam = noite ? '#4a3626' : '#d8c0a0', lamSombra = noite ? '#2a1c12' : '#9a8060';
    for (let y = J.y; y < 122; y += 5) { P(J.x, y, J.l, 2, lam); P(J.x, y + 2, J.l, 1, lamSombra); }
    P(J.x, 122, J.l, 3, N); P(J.x, 122, J.l, 2, noite ? '#5a4030' : '#e8d0b0');
    for (const x of [64, 128]) P(x, J.y, 1, 81, lamSombra);
    g.restore();
    P(J.x - 3, J.y - 3, J.l + 6, 3, N); P(J.x - 3, J.y, 3, J.a, N); P(J.x + J.l, J.y, 3, J.a, N);
    P(J.x - 2, J.y - 2, J.l + 4, 1, '#7a5030'); P(97, J.y, 2, J.a, '#3a2616');
    traco(J.x + 4, 124, J.x + 4, 150, '#d8c0a0'); P(J.x + 3, 150, 3, 4, '#f2c66a');   // cordinha da persiana
    P(J.x - 6, 196, J.l + 12, 5, noite ? '#3a2616' : '#6a4a2a'); P(J.x - 6, 201, J.l + 12, 2, N);
    // a luz da persiana riscando a parede da esquerda
    g.globalAlpha = noite ? 0.12 : 0.16;
    for (let k = 0; k < 6; k++) poli([[0, 40 + k * 9], [44, 52 + k * 9], [44, 56 + k * 9], [0, 44 + k * 9]], noite ? '#ff5ab8' : '#fff0c8');
    g.globalAlpha = 1;
    // parede da esquerda: quadro de cortiça com fotos, alfinetes e fio vermelho; licença emoldurada
    P(2, 48, 38, 42, N); P(3, 49, 36, 40, '#a87a48'); for (let i = 0; i < 30; i++) P(4 + (i * 13) % 34, 50 + (i * 7) % 38, 1, 1, '#8a6038');
    const fotos = [[6, 52], [24, 54], [14, 70], [28, 74]];
    for (const [x, y] of fotos) { P(x, y, 9, 10, '#f0e6c8'); P(x + 1, y + 1, 7, 6, '#4a3a30'); P(x + 3, y + 2, 3, 3, '#7a6a58'); }
    for (let i = 0; i < fotos.length; i++) { const [x, y] = fotos[i], [u, v] = fotos[(i + 1) % fotos.length]; traco(x + 4, y, u + 4, v, '#d0283a'); }
    for (const [x, y] of fotos) P(x + 4, y - 1, 2, 2, '#ff3a5a');
    P(6, 100, 30, 22, N); P(7, 101, 28, 20, '#c89a40'); P(9, 103, 24, 16, '#f0e6c8');
    P(12, 106, 18, 1, '#6a5a48'); P(12, 109, 14, 1, '#6a5a48'); disco(26, 114, 3, '#c02f84');
    // parede da direita: capa de revista pulp e relógio
    P(152, 48, 30, 42, N); P(153, 49, 29, 40, '#f2c66a'); P(153, 49, 29, 10, '#c02f84');
    Sprites.texto(g, 'CASO', 156, 51, '#f2c66a', 1);
    poli([[160, 88], [161, 72], [166, 68], [172, 70], [174, 88]], '#2a1a14'); poli([[158, 70], [176, 70], [173, 67], [161, 67]], '#2a1a14'); P(163, 63, 8, 5, '#2a1a14');   // silhueta de chapéu
    disco(167, 108, 10, N); disco(167, 108, 9, '#7a5030'); disco(167, 108, 7, '#f0e6c8');
    const h = n / 600, mi = n / 50;
    traco(167, 108, Math.round(167 + Math.sin(h) * 4), Math.round(108 - Math.cos(h) * 4), N);
    traco(167, 108, Math.round(167 + Math.sin(mi) * 6), Math.round(108 - Math.cos(mi) * 6), '#c02f84');
    cadeira('detetive', noite, n);
    // mesa de mogno
    poli([[66, 204], [184, 204], [184, 228], [58, 228]], noite ? '#2a1610' : '#5a3020');
    P(58, 228, 126, 6, noite ? '#1a0c08' : '#3a1c12'); P(58, 234, 126, 1, N); P(58, 235, 126, 10, noite ? '#100604' : '#24100a');
    for (let x = 72; x < 180; x += 23) P(x, 211 + (x % 3) * 4, 12, 1, noite ? '#3a2014' : '#6a3a26');
    // na mesa: pastas dos casos, lupa, a xícara de lanchonete e o telefone de disco (que toca de vez em quando)
    P(66, 200, 26, 4, N); P(67, 199, 24, 2, '#d8b878'); P(68, 197, 22, 2, '#c8a868'); P(70, 196, 6, 1, '#d8b878'); P(80, 198, 8, 1, '#c02f84');
    if (op.caneca) {
      const x0 = 96, y0 = 196;
      P(94, 207, 16, 2, 'rgba(0,0,0,.35)'); P(93, 206, 18, 2, N); P(94, 206, 16, 1, '#e8e0d0');
      P(x0 - 1, y0 - 1, 12, 11, N); P(x0, y0, 10, 9, '#e8e0d0'); P(x0 + 10, y0 + 2, 3, 5, N); P(x0 + 10, y0 + 3, 2, 3, '#e8e0d0');
      P(x0, y0 + 3, 10, 2, '#c02f84'); P(x0, y0, 10, 1, '#5a3020');
      for (let k = 0; k < 3; k++) { const f = (n / 40 + k / 3) % 1; P(x0 + 3 + k * 2 + Math.round(Math.sin(f * 6) * 2), y0 - 3 - f * 12, 1, 2, 'rgba(240,240,255,.5)'); }
    }
    const toca = n % 720 < 30, t = toca ? (n % 2 ? 1 : -1) : 0;
    P(114, 205, 20, 2, 'rgba(0,0,0,.35)');
    poli([[115, 205], [133, 205], [130, 194], [118, 194]], N); poli([[116, 204], [132, 204], [129, 195], [119, 195]], '#1a1418');
    disco(124, 199, 4, '#3a3440'); disco(124, 199, 2, '#f0e6c8');
    P(114 + t, 189 - Math.abs(t), 20, 4, N); P(115 + t, 190 - Math.abs(t), 18, 2, '#2a2430'); P(114 + t, 192 - Math.abs(t), 4, 3, N); P(130 + t, 192 - Math.abs(t), 4, 3, N);
    if (toca && n % 6 < 4) { traco(112, 186, 109, 183, '#f2c66a'); traco(136, 186, 139, 183, '#f2c66a'); traco(124, 184, 124, 180, '#f2c66a'); }
    monitor(op, 'detetive');
    teclado(op);
    g.globalAlpha = 1;
    g.restore();
  }
  // Na frente: teclas acesas, a luminária verde de banqueiro e a penumbra
  function frenteNoir(op) {
    const { noite } = op;
    g.save(); g.translate(0, D);
    if (op.digita) {
      g.globalCompositeOperation = 'lighter';
      for (const [x, y] of op.k ? [[141, 212], [135, 223]] : [[137, 215], [139, 220]]) { halo(x, y, 5, 'rgba(140,240,255,.5)'); P(x - 2, y - 1, 4, 2, '#d8ffff'); }
      g.globalCompositeOperation = 'source-over';
    }
    const L = -16;
    if (noite) { g.globalCompositeOperation = 'lighter'; halo(168, 214 + L, 34, 'rgba(255,210,120,.28)'); g.globalCompositeOperation = 'source-over'; }
    P(156, 238 + L, 26, 3, 'rgba(0,0,0,.35)');
    P(160, 233 + L, 18, 5, N); P(161, 234 + L, 16, 3, '#c89a40'); P(161, 234 + L, 16, 1, '#f2c66a');
    P(168, 206 + L, 3, 28, N); P(169, 207 + L, 1, 27, '#f2c66a');
    poli([[152, 210 + L], [184, 210 + L], [180, 198 + L], [156, 198 + L]], N);
    poli([[154, 209 + L], [182, 209 + L], [179, 199 + L], [157, 199 + L]], '#1f6a44');
    P(158, 200 + L, 18, 2, '#3a9a68'); P(154, 209 + L, 28, 1, '#0f3a24');
    P(156, 210 + L, 24, 2, noite ? '#fff0b0' : '#e8d8a0');
    if (noite) {
      g.globalAlpha = 0.14; poli([[156, 212 + L], [180, 212 + L], [190, 240 + L], [146, 240 + L]], '#ffe0a0'); g.globalAlpha = 1;
      g.globalCompositeOperation = 'lighter';
      halo(119, 150, 44, 'rgba(255,60,170,.08)');
      halo(97, 70, 40, 'rgba(242,198,106,.06)');
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
    const v = g.createRadialGradient(100, 160 + D, 70, 100, 160 + D, 200);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, noite ? 'rgba(8,4,2,.6)' : 'rgba(20,10,4,.35)');
    g.fillStyle = v; g.fillRect(-4, -4, 188, 286);
  }

  // ---------- Oficina da armadura: placas de metal, janela de hangar, holograma do capacete, núcleo de energia ----------
  function fundoForja(op) {
    const { noite, n } = op;
    const placa = noite ? '#1a1430' : '#3a3060', junta = noite ? '#0e0a1e' : '#2a2248', luz = noite ? '#2a2248' : '#4a4078';
    P(-4, -4, 188, 290, placa);
    for (let x = 0; x < 184; x += 24) { P(x, 0, 1, 286, junta); P(x + 1, 0, 1, 286, luz); }
    for (const y of [100, 170, 240]) { P(-4, y, 188, 1, junta); P(-4, y + 1, 188, 1, luz); }
    for (let x = 0; x < 184; x += 24) for (const y of [96, 104, 166, 174]) { P(x + 3, y, 2, 2, '#8a90a8'); P(x + 19, y, 2, 2, '#8a90a8'); }
    P(-4, -4, 188, 10, noite ? '#0a0818' : '#2a2248'); P(-4, 6, 188, 2, noite ? '#2a2248' : '#5a5090');
    prateleira('armadura', noite, n);
    // faixa de luz turquesa no teto
    P(-4, 64, 188, 4, '#2a2e40'); P(-4, 65, 188, 2, noite ? '#4fe0d8' : '#8ff0e8');
    if (noite) { g.globalCompositeOperation = 'lighter'; for (let x = 10; x < 184; x += 30) halo(x, 70, 16, 'rgba(79,224,216,.18)'); g.globalCompositeOperation = 'source-over'; }
    g.save(); g.translate(0, D);
    // janela de hangar, de cantos chanfrados, com a cidade em turquesa e um drone passando
    const J = { x: 46, y: 41, l: 102, a: 155 }, c = 10;
    const forma = () => { g.beginPath(); g.moveTo(J.x + c, J.y); g.lineTo(J.x + J.l - c, J.y); g.lineTo(J.x + J.l, J.y + c); g.lineTo(J.x + J.l, J.y + J.a); g.lineTo(J.x, J.y + J.a); g.lineTo(J.x, J.y + c); g.closePath(); };
    g.save(); forma(); g.clip();
    P(J.x, J.y, J.l, J.a, op.ceu);
    const alt = op.cidade.height;
    g.drawImage(op.cidade, op.cidadeX, 0, J.l, alt, J.x, 196 - alt, J.l, alt);
    g.globalCompositeOperation = 'color'; P(J.x, J.y, J.l, J.a, noite ? 'rgba(8,70,90,.8)' : 'rgba(20,120,130,.7)');
    g.globalCompositeOperation = 'source-over'; P(J.x, J.y, J.l, J.a, noite ? 'rgba(0,30,40,.2)' : 'rgba(180,255,250,.06)');
    const dx = J.x + ((n * 0.6) % (J.l + 30)) - 15, dy = J.y + 30 + Math.round(Math.sin(n / 14) * 3);
    P(dx - 3, dy, 7, 2, '#2a2e40'); P(dx - 5, dy - 1, 2, 1, '#8a90a8'); P(dx + 4, dy - 1, 2, 1, '#8a90a8');
    P(dx, dy + 2, 1, 1, n % 12 < 6 ? '#ff5a7a' : '#4fe0d8');
    g.globalAlpha = 0.12; for (const x of [60, 96]) poli([[x, J.y], [x + 8, J.y], [x - 22, J.y + J.a], [x - 30, J.y + J.a]], '#e8ffff'); g.globalAlpha = 1;
    P(97, J.y, 2, J.a, '#2a2e40'); P(J.x, 120, J.l, 2, '#2a2e40');
    g.restore();
    const cantos = [[J.x + c, J.y], [J.x + J.l - c, J.y], [J.x + J.l, J.y + c], [J.x + J.l, J.y + J.a], [J.x, J.y + J.a], [J.x, J.y + c]];
    borda(cantos, 4, N); borda(cantos, 2, noite ? '#482a86' : '#7a50c4');
    for (const [x, y] of [[J.x + 2, J.y + 14], [J.x + J.l - 3, J.y + 14], [J.x + 2, J.y + 150], [J.x + J.l - 3, J.y + 150]]) P(x - 1, y, 2, 2, '#f8d860');
    P(J.x - 6, 196, J.l + 12, 5, noite ? '#3a3e52' : '#6a6e84'); P(J.x - 6, 201, J.l + 12, 2, N);
    for (let x = J.x - 6; x < J.x + J.l + 6; x += 8) poli([[x, 196], [x + 4, 196], [x + 1, 201], [x - 3, 201]], '#d89a28');
    // parede da esquerda: holograma do capacete girando e painel de ferramentas
    P(2, 46, 38, 48, N); P(3, 47, 36, 46, '#0a1a24');
    g.globalAlpha = noite ? 0.9 : 0.75;
    const hx = 21, hy = 68, a = n / 16;
    for (let k = 0; k < 24; k++) { const t = k / 24 * Math.PI * 2; P(hx + Math.cos(t) * 12, hy + Math.sin(t) * 13, 1, 1, '#4fe0d8'); }
    for (let m = 0; m < 3; m++) { const w = Math.cos(a + m * Math.PI / 3) * 12; for (let j = -12; j <= 12; j += 2) { const f = Math.sqrt(1 - (j / 13) ** 2); P(hx + w * f, hy + j, 1, 1, '#2fb0b8'); } }
    const vz = Math.sin(a) > 0 ? Math.cos(a) * 8 : null;
    if (vz !== null) P(hx + vz - 4, hy - 1, 8, 3, '#8ff0e8');
    for (let y = 48; y < 92; y += 3) if ((y + n) % 9 === 0) P(3, y, 36, 1, 'rgba(79,224,216,.35)');
    g.globalAlpha = 1;
    P(3, 86, 36, 6, '#0a1a24'); Sprites.texto(g, 'MK7', 12, 86, '#4fe0d8', 1);
    if (noite) { g.globalCompositeOperation = 'lighter'; halo(21, 70, 26, 'rgba(79,224,216,.2)'); g.globalCompositeOperation = 'source-over'; }
    P(4, 102, 34, 26, N); P(5, 103, 32, 24, '#2a2e40'); for (let y = 105; y < 126; y += 4) for (let x = 7; x < 36; x += 4) P(x, y, 1, 1, '#14161e');
    P(9, 106, 2, 16, '#8a90a8'); P(8, 105, 4, 3, '#8a90a8'); P(15, 106, 2, 12, '#e0369a'); P(15, 118, 2, 5, '#8a90a8'); P(21, 108, 9, 2, '#d89a28'); P(29, 106, 3, 6, '#d89a28'); P(32, 112, 3, 12, '#4fe0d8');
    // parede da direita: medidor de energia e o emblema
    P(156, 46, 22, 54, N); P(157, 47, 20, 52, '#14161e');
    const nivel = 30 + Math.round(Math.sin(n / 20) * 6 + 8);
    for (let y = 0; y < 44; y += 3) P(160, 95 - y, 14, 2, y < nivel ? (y > 36 ? '#f8d860' : '#4fe0d8') : '#1f2a34');
    P(157, 47, 20, 2, '#8a90a8');
    poli([[167, 104], [180, 108], [178, 120], [167, 128], [156, 120], [154, 108]], N); poli([[167, 106], [178, 109], [176, 119], [167, 126], [158, 119], [156, 109]], '#d89a28');
    poli([[167, 109], [175, 111], [174, 118], [167, 123], [160, 118], [159, 111]], '#7a50c4'); disco(167, 115, 2, '#4fe0d8');
    cadeira('armadura', noite, n);
    // bancada de aço com borda de alerta
    poli([[66, 204], [184, 204], [184, 228], [58, 228]], noite ? '#2a2e40' : '#4a4e64');
    for (let x = 70; x < 180; x += 21) P(x, 211 + (x % 3) * 4, 12, 1, noite ? '#3a3e52' : '#6a6e84');
    P(58, 228, 126, 6, '#14161e'); for (let x = 54; x < 184; x += 10) poli([[x, 228], [x + 5, 228], [x + 11, 234], [x + 6, 234]], '#d89a28');
    P(58, 234, 126, 1, N); P(58, 235, 126, 10, noite ? '#0e1018' : '#24283a');
    // na bancada: engrenagem, lata de energia e o robozinho que pisca e entorta a cabeça
    disco(76, 200, 5, N); disco(76, 200, 4, '#d89a28'); disco(76, 200, 1, N); P(66, 202, 10, 2, '#8a90a8');
    if (op.caneca) {
      const x0 = 92, y0 = 194;
      P(90, 207, 14, 2, 'rgba(0,0,0,.35)');
      P(x0 - 1, y0 - 1, 11, 14, N); P(x0, y0, 9, 12, '#d8dcec'); P(x0, y0, 9, 1, '#8a90a8'); P(x0, y0 + 4, 9, 3, '#4fe0d8'); P(x0 + 6, y0 + 1, 2, 10, '#ffffff');
      P(x0 + 3, y0 - 3, 1, 3, '#e0369a');
    }
    const tom = Math.floor(n / 50) % 4 === 1 ? 1 : 0, pisca = n % 50 < 2;
    P(110, 204, 20, 2, 'rgba(0,0,0,.35)');
    P(113, 196, 14, 9, N); P(114, 197, 12, 7, '#7a50c4'); P(114, 197, 12, 2, '#b28cf0'); P(112, 204, 16, 2, '#2a2e40');
    g.save(); g.translate(120 - tom, 194 + tom);   // entorta a cabeça sem sair da grade
    P(-8, -11, 16, 11, N); P(-7, -10, 14, 9, '#b28cf0'); P(-6, -8, 12, 5, '#0a404c');
    if (!pisca) { P(-4, -7, 3, 3, '#4fe0d8'); P(2, -7, 3, 3, '#4fe0d8'); } else { P(-4, -6, 3, 1, '#4fe0d8'); P(2, -6, 3, 1, '#4fe0d8'); }
    P(0, -15, 1, 4, '#8a90a8'); P(-1, -17, 3, 3, n % 24 < 12 ? '#e0369a' : '#ff8fd0');
    g.restore();
    monitor(op, 'armadura');
    teclado(op);
    g.globalAlpha = 1;
    g.restore();
  }
  // Na frente: teclas acesas e o núcleo de energia num tubo de vidro, pulsando
  function frenteForja(op) {
    const { noite, n } = op;
    g.save(); g.translate(0, D);
    if (op.digita) {
      g.globalCompositeOperation = 'lighter';
      for (const [x, y] of op.k ? [[141, 212], [135, 223]] : [[137, 215], [139, 220]]) { halo(x, y, 5, 'rgba(140,240,255,.5)'); P(x - 2, y - 1, 4, 2, '#d8ffff'); }
      g.globalCompositeOperation = 'source-over';
    }
    const L = -16, pulso = 0.7 + Math.sin(n / 6) * 0.3;
    g.globalCompositeOperation = 'lighter'; halo(168, 206 + L, noite ? 36 : 22, `rgba(79,224,216,${(noite ? 0.35 : 0.2) * pulso})`); g.globalCompositeOperation = 'source-over';
    P(156, 238 + L, 26, 3, 'rgba(0,0,0,.35)');
    P(157, 228 + L, 22, 10, N); P(158, 229 + L, 20, 8, '#482a86'); P(158, 229 + L, 20, 2, '#b28cf0'); for (const x of [161, 173]) P(x, 233 + L, 2, 2, '#f8d860');
    P(157, 180 + L, 22, 6, N); P(158, 181 + L, 20, 4, '#482a86'); P(158, 181 + L, 20, 1, '#b28cf0');
    P(159, 186 + L, 18, 42, N); P(160, 186 + L, 16, 42, 'rgba(160,240,255,.18)');
    disco(168, 206 + L, 5, '#1f8a98'); disco(168, 206 + L, 4, '#4fe0d8'); g.globalAlpha = pulso; disco(168, 206 + L, 2, '#ffffff'); g.globalAlpha = 1;
    for (let k = 0; k < 3; k++) { const a = n / 8 + k * 2.1; P(168 + Math.cos(a) * 7, 206 + L + Math.sin(a) * 3, 1, 1, '#c8fff8'); }
    for (let k = 0; k < 5; k++) { const y = 226 - ((n * 0.7 + k * 9) % 40); P(162 + (k * 5) % 12, y + L, 1, 2, 'rgba(200,255,250,.6)'); }
    P(161, 187 + L, 2, 40, 'rgba(255,255,255,.25)');
    if (noite) { g.globalCompositeOperation = 'lighter'; halo(21, 70, 40, 'rgba(79,224,216,.07)'); g.globalCompositeOperation = 'source-over'; }
    g.restore();
    if (noite) {
      const v = g.createRadialGradient(100, 160 + D, 80, 100, 160 + D, 210);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,2,12,.5)');
      g.fillStyle = v; g.fillRect(-4, -4, 188, 286);
    }
  }

  return { FOX, CABECA_DE_FRENTE, JANELA, DE_LADO, fundo, fox, frente, peixes };
})();
