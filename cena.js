'use strict';
// Luz do dia, cidade e quarto. Espaço de desenho: 1080 x 2340.
const TAU = Math.PI * 2;
const R = h => Array.isArray(h) ? h : [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { a = R(a); b = R(b); return a.map((v, i) => v + (b[i] - v) * t); };
const css = (c, a = 1) => { c = R(c); return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; };
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Telas auxiliares: desenha-se sempre em 1080 x 2340; Q é a resolução real (cai se o aparelho não acompanhar).
let Q = 1;
function tela(w, h) { const e = document.createElement('canvas'); e.width = Math.round(w * Q); e.height = Math.round(h * Q); e.getContext('2d').scale(Q, Q); return e; }
function forma(c, d, cor, traco, w) {
  const p = new Path2D(d);
  if (cor) { c.fillStyle = cor; c.fill(p); }
  if (traco) { c.strokeStyle = traco; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(p); }
  return p;
}
function caixa(c, x, y, w, h, r, cor) { c.fillStyle = cor; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
function oval(c, x, y, rx, ry, cor, rot = 0) { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); }
function brilho(c, x, y, r, cor, a) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, css(cor, a)); g.addColorStop(1, css(cor, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}

const JAN = { x: 46, y: 84, w: 988, h: 1476 };   // a janela
const CEUS = [   // hora, alto, meio, horizonte, luz, quanto é noite
  [0, '#03060f', '#0c1734', '#263a6c', '#8fa8ff', 1], [4.6, '#050918', '#101c40', '#2c3c70', '#93aaff', 1],
  [6, '#2a3769', '#b9748a', '#ffbe8a', '#ffc4a0', .5], [7.5, '#5a9ee0', '#a6cff0', '#f2e6d0', '#fff0dc', .05],
  [12, '#3d8ade', '#82bff0', '#d6ecff', '#ffffff', 0], [16, '#4a88d4', '#9cc4e8', '#fbe4b8', '#ffe8c0', 0],
  [18, '#3a3f7c', '#d9785c', '#ffb466', '#ffae70', .4], [19.5, '#121838', '#3a3470', '#9a5c7a', '#c0a4e8', .85],
  [21, '#050a1c', '#13244c', '#34497c', '#a9bfff', 1], [24, '#03060f', '#0c1734', '#263a6c', '#8fa8ff', 1]];
function luzDe(h, clima, gotas = 120) {
  let i = 0; while (CEUS[i + 1][0] <= h) i++;
  const a = CEUS[i], b = CEUS[i + 1], t = (h - a[0]) / (b[0] - a[0]), s = t * t * (3 - 2 * t);
  const P = { h, clima, gotas, chuva: +(clima === 'chuva'), encoberto: +(clima !== 'limpo'), topo: mix(a[1], b[1], s), meio: mix(a[2], b[2], s), horiz: mix(a[3], b[3], s), luz: mix(a[4], b[4], s), noite: a[5] + (b[5] - a[5]) * s };
  if (clima !== 'limpo') {
    const k = clima === 'chuva' ? .72 : .5, cinza = v => mix(clima === 'chuva' ? '#71808f' : '#a9b8c6', '#10172a', Math.max(0, Math.min(1, P.noite + v)));
    P.topo = mix(P.topo, cinza(.12), k); P.meio = mix(P.meio, cinza(0), k); P.horiz = mix(P.horiz, cinza(-.12), k); P.luz = mix(P.luz, '#b8c8dc', k * .6);
  }
  return P;
}
// Um céu no meio do caminho entre dois
function entreCeus(a, b, k) {
  const p = { ...b };
  for (const q of ['topo', 'meio', 'horiz', 'luz']) p[q] = mix(a[q], b[q], k);
  for (const q of ['noite', 'chuva', 'encoberto', 'gotas']) p[q] = a[q] + (b[q] - a[q]) * k;
  return p;
}
// Grão quase invisível: quebra as faixas do degradê em tela escura
let grao;
function granular(c) {
  if (!grao) {
    grao = document.createElement('canvas'); grao.width = grao.height = 256;
    const g = grao.getContext('2d'), d = g.createImageData(256, 256), r = rng(77);
    for (let i = 0; i < d.data.length; i += 4) { const v = r(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v < .5 ? 0 : 255; d.data[i + 3] = Math.abs(v - .5) * 8; }
    g.putImageData(d, 0, 0);
  }
  c.save(); c.scale(1 / Q, 1 / Q); c.fillStyle = c.createPattern(grao, 'repeat'); c.fillRect(JAN.x * Q, JAN.y * Q, JAN.w * Q, JAN.h * Q); c.restore();
}

// ---------- Cidade ----------
function predio(c, P, x, y, w, cor, nevoa, semente, op = {}) {
  const r = rng(semente), base = JAN.y + JAN.h;
  const corpo = mix(mix(cor, '#070b1c', P.noite * .78), P.horiz, nevoa * (1 - P.noite * .3));
  c.fillStyle = css(corpo); c.fillRect(x, y, w, base - y);
  c.fillStyle = css(mix(corpo, P.luz, .22 * (1 - P.noite * .6))); c.fillRect(x + w * .8, y, w * .2, base - y);
  const px = op.px || 24, py = op.py || 34, n = Math.max(1, Math.floor((w - 14) / px)), sobra = (w - n * px) / 2;
  const acesa = P.noite * (P.h < 5 ? .16 : .42) + (P.clima === 'chuva' ? .08 : 0);
  for (let yy = y + 24; yy < base; yy += py) for (let k = 0; k < n; k++) {
    const s = r(), q = r(), xx = x + sobra + k * px + px * .2;
    c.fillStyle = s < acesa ? css(q < .75 ? '#ffd08a' : q < .92 ? '#fff0d0' : '#9fd8ff', .92 - nevoa * .5) : css(mix(corpo, P.noite > .5 ? '#000000' : '#33506e', .22));
    c.fillRect(xx, yy, px * .6, py * .5);
  }
}
function antena(c, P, x, y, base, w, nevoa) {
  c.strokeStyle = css(mix(mix('#a8505a', '#0d1022', P.noite * .75), P.horiz, nevoa)); c.lineWidth = 4;
  c.beginPath(); c.moveTo(x - w, base); c.lineTo(x, y); c.lineTo(x + w, base);
  for (let i = 1; i < 9; i++) {
    const yy = y + (base - y) * i / 9, l = w * i / 9, m = w * (i + 1) / 9, y2 = y + (base - y) * (i + 1) / 9;
    c.moveTo(x - l, yy); c.lineTo(x + l, yy);
    if (i < 8) { c.moveTo(x - l, yy); c.lineTo(x + m, y2); }
  }
  c.moveTo(x, y); c.lineTo(x, y - 60); c.stroke();
}
const LUZES = [[214, 556], [486, 640], [797, 516]];   // topos que piscam
function pintarCidade(c, P) {
  const { x, y, w, h } = JAN, base = y + h;
  let g = c.createLinearGradient(0, y, 0, 1180);
  g.addColorStop(0, css(P.topo)); g.addColorStop(.55, css(P.meio)); g.addColorStop(1, css(P.horiz)); c.fillStyle = g; c.fillRect(x, y, w, h);
  if (P.noite > .4 && P.clima === 'limpo') {
    const r = rng(4);
    for (let i = 0; i < 110; i++) { const s = r(); oval(c, x + r() * w, y + r() * 640, 1 + s * 1.6, 1 + s * 1.6, `rgba(255,255,255,${(P.noite - .4) * (.3 + s)})`); }
  }
  if (P.clima === 'limpo') {
    const d = (P.h - 5.6) / 13.2;
    if (d > 0 && d < 1) {
      const sx = 150 + 800 * d, sy = 960 - 680 * Math.sin(Math.PI * d), cor = mix('#fff6da', '#ff9a5c', Math.max(0, (sy - 500) / 460));
      brilho(c, sx, sy, 380, cor, .5); oval(c, sx, sy, 56, 56, css(cor));
    } else {
      const n = ((P.h + 24 - 18.8) % 24) / 11, sx = 260 + 620 * n, sy = 620 - 300 * Math.sin(Math.PI * n);
      brilho(c, sx, sy, 330, '#c9d4ff', .28); oval(c, sx, sy, 50, 50, '#f3efe0');
      for (const [a, b, q] of [[-16, -12, 12], [14, 15, 8], [10, -19, 5]]) oval(c, sx + a, sy + b, q, q, 'rgba(196,188,168,.6)');
    }
  }
  // serra da Cantareira e pico do Jaraguá, no fundo
  forma(c, 'M46 1010 C150 960 220 985 330 950 C400 925 440 880 480 868 C530 890 560 950 660 965 C790 985 880 930 1034 975 V1560 H46Z', css(mix(mix('#51708a', '#0a1026', P.noite * .8), P.horiz, .5)));
  const r = rng(21);
  for (let q = x - 10; q < x + w;) { const l = 44 + r() * 50; predio(c, P, q, 900 + r() * 130, l, '#8d9db4', .62, 100 + q | 0, { px: 16, py: 22 }); q += l + 2; }
  antena(c, P, 214, 616, 1050, 40, .38); antena(c, P, 486, 700, 1050, 32, .38);
  for (let q = x - 20, i = 0; q < x + w; i++) {
    const l = 72 + r() * 60;
    predio(c, P, q, (q > 650 && q < 900 ? 1010 : 880) + r() * 170, l, ['#b9a894', '#8b98aa', '#c4b9a8', '#7b8799'][i % 4], .35, 300 + q | 0, { px: 20, py: 28 });
    q += l + 4;
  }
  // Edifício Itália: torre escura e arredondada
  c.save(); c.beginPath(); c.roundRect(590, 730, 112, 900, [30, 30, 0, 0]); c.clip(); predio(c, P, 590, 730, 112, '#6d6660', .16, 7, { px: 16, py: 20 }); c.restore();
  // Banespão, em degraus, com a torre no topo
  for (const [a, b, l] of [[727, 850, 140], [745, 730, 104], [765, 650, 64], [780, 606, 34]]) predio(c, P, a, b, l, '#e6dfd0', .12, b, { px: 17, py: 25 });
  c.fillStyle = css(mix(mix('#e6dfd0', '#070b1c', P.noite * .7), P.horiz, .12)); c.fillRect(794, 516, 6, 92);
  // Copan: a onda de concreto
  const cop = mix(mix('#d9d2c6', '#0a0e20', P.noite * .74), P.horiz, .08);
  forma(c, 'M884 930 C930 900 960 965 1034 925 V1560 H884Z', css(cop));
  for (let i = 0; i < 24; i++) {
    const yy = 952 + i * 25;
    forma(c, `M884 ${yy} C930 ${yy - 30} 960 ${yy + 35} 1034 ${yy - 5}`, null, css(mix(cop, '#000000', .32)), 8);
    if (P.noite > .3) for (let k = 0; k < 4; k++) if (r() < .4) oval(c, 900 + k * 36, yy - 4, 9, 4, `rgba(255,208,138,${P.noite * .9})`);
  }
  // primeira fila, já perto da janela
  for (const [a, b, l, cor, s] of [[36, 1120, 150, '#a86f58', 1], [190, 1210, 130, '#66788e', 2], [324, 1150, 170, '#c2b39c', 3], [500, 1236, 110, '#7f6a78', 4], [960, 1200, 90, '#66788e', 6]])
    predio(c, P, a, b, l, cor, 0, 900 + s, { px: 30, py: 42 });
  // copas de árvores, MASP e avenida
  for (let i = 0; i < 24; i++) oval(c, 560 + i * 21, 1452 + r() * 18, 34, 38, css(mix(mix('#3f7a4c', '#060d16', P.noite * .82), P.luz, .06)));
  const vm = css(mix('#d8372e', '#1c0610', P.noite * .5)), vidro = css(mix('#46607a', '#ffd596', P.noite > .4 ? P.noite * .8 : 0));
  caixa(c, 636, 1290, 216, 26, 2, vm); caixa(c, 648, 1316, 192, 74, 0, vidro); caixa(c, 636, 1390, 216, 22, 2, vm);
  c.fillStyle = vm; c.fillRect(636, 1290, 18, 190); c.fillRect(834, 1290, 18, 190);
  c.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 1; i < 8; i++) c.fillRect(648 + i * 24, 1316, 3, 74);
  c.fillStyle = css(mix(mix('#59616c', '#0a0d18', P.noite * .75), P.luz, .05)); c.fillRect(x, 1476, w, base - 1476);
  c.fillStyle = css(mix(mix('#8a8078', '#0c0e1a', P.noite * .75), P.luz, .05)); c.fillRect(x, 1472, w, 7);   // leito do trem
  g = c.createLinearGradient(0, 860, 0, 1300);
  g.addColorStop(0, css(P.horiz, 0)); g.addColorStop(.5, css(P.horiz, P.clima === 'chuva' ? .36 : .2)); g.addColorStop(1, css(P.horiz, 0));
  c.fillStyle = g; c.fillRect(x, 860, w, 440);
  granular(c);
}
function nuvem(c, x, y, s, cor) {
  c.fillStyle = cor; c.beginPath();
  for (const [a, b, r] of [[-120, 0, 44], [-60, -30, 62], [20, -48, 78], [100, -14, 56], [150, 6, 36]]) { c.moveTo(x + (a + r) * s, y + b * s); c.arc(x + a * s, y + b * s, r * s, 0, TAU); }
  c.roundRect(x - 164 * s, y - 6 * s, 350 * s, 50 * s, 25 * s); c.fill();
}
// Trem de superfície: passa entre as árvores e a avenida, por trás das colunas do MASP. s: segundos desde que entrou; ida: 1 para a direita.
const TREM = { carros: 6, l: 176, v: 135 }, TREM_DURA = (JAN.w + TREM.carros * TREM.l) / TREM.v;
function trem(c, P, s, ida) {
  const { carros, l, v } = TREM, tom = (cor, k = .72) => css(mix(mix(cor, '#0a0e20', P.noite * k), P.horiz, .08));
  const lata = tom('#dfe3e6'), teto = tom('#8f99a3'), faixa = tom('#cf3a34', .5), saia = tom('#4a515c'), porta = tom('#b9c1c8');
  const vidro = css(mix('#3d5268', '#ffdca0', Math.min(1, P.noite * 1.1 + P.chuva * .35)));
  c.save(); c.beginPath(); c.rect(JAN.x, 1380, JAN.w, 110); c.rect(636, 1380, 18, 100); c.rect(834, 1380, 18, 100); c.clip('evenodd');
  // desenhado sempre com a frente para a direita; na volta, espelhado
  if (!ida) { c.translate(2 * JAN.x + JAN.w, 0); c.scale(-1, 1); }
  c.translate(JAN.x + s * v, 0);
  for (let i = 0; i < carros; i++) {
    const x = -(i + 1) * l, w = l - 5, frente = i === 0, fim = i === carros - 1;
    c.fillStyle = saia; c.fillRect(x + 14, 1462, w - 28, 8); for (const k of [22, 40, w - 40, w - 22]) oval(c, x + k, 1468, 5, 5, saia);
    if (!fim) { c.fillStyle = saia; c.fillRect(x - 6, 1430, 8, 30); }
    c.fillStyle = teto; c.fillRect(x + 26, 1417, w - 52, 6);
    c.fillStyle = lata; c.beginPath(); c.roundRect(x, 1421, w, 42, [fim ? 14 : 3, frente ? 14 : 3, frente ? 6 : 2, fim ? 6 : 2]); c.fill();
    c.fillStyle = faixa; c.fillRect(x + (fim ? 2 : 0), 1451, w - (fim ? 2 : 0) - (frente ? 2 : 0), 6);
    for (let k = 0; k < 3; k++) { const p = x + 26 + k * 52; c.fillStyle = porta; c.fillRect(p, 1427, 18, 34); c.fillStyle = vidro; c.fillRect(p + 2, 1430, 6, 14); c.fillRect(p + 10, 1430, 6, 14); if (k < 2) c.fillRect(p + 23, 1430, 24, 14); }
    if (frente) { c.fillStyle = tom('#26303e'); c.beginPath(); c.roundRect(x + w - 13, 1428, 12, 18, [2, 9, 2, 2]); c.fill(); }
    if (i % 3 === 1) { c.strokeStyle = saia; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x + 78, 1417); c.lineTo(x + 90, 1408); c.lineTo(x + 80, 1400); c.moveTo(x + 70, 1400); c.lineTo(x + 92, 1400); c.stroke(); }
  }
  if (P.noite > .3) { brilho(c, -4, 1454, 34, '#fff0c8', .8 * P.noite); brilho(c, -carros * l, 1454, 18, '#ff3a3a', .8 * P.noite); }
  c.restore();
}
function vidaDaCidade(c, P, t, tr) {
  const claro = .6 * (1 - P.noite), cor = mix(mix(P.meio, '#ffffff', claro + (.12 - claro) * P.chuva), P.horiz, P.noite * .35);
  for (let i = 0; i < (P.encoberto > .01 ? 8 : 3); i++) { const s = .7 + (i * 37 % 10) / 12, x = (i * 397 + t * (5 + i % 3 * 2)) % 1500 - 200; nuvem(c, x, 230 + (i * 173 % 300), s, css(cor, i < 3 ? .5 + .12 * P.encoberto : .62 * P.encoberto)); }
  if (P.noite > .3) for (const [i, [x, y]] of LUZES.entries()) { const a = sobe(.5 + .9 * Math.sin(t * 2.6 + i * 2)); brilho(c, x, y, 34, '#ff4848', .8 * a); oval(c, x, y, 5, 5, css('#ff9a8a', a)); }
  const v = t * 34 % 2400 - 200;   // avião chegando em Congonhas
  if (P.chuva < 1 && v < 1300) {
    c.save(); c.globalAlpha = 1 - P.chuva;
    const y = 420 - v * .1;
    forma(c, `M${v} ${y} l46 -5 q12 3 0 8 l-46 5 l-12 -14 h7z M${v + 16} ${y + 1} l-13 16 h8 l19 -16z`, css(mix('#f4f6fa', '#40486a', P.noite)));
    if (t % 1.2 < .3) brilho(c, v + 20, y, 22, '#ffffff', .9);
    c.restore();
  }
  if (tr) trem(c, P, tr.s, tr.ida);
  for (let i = 0; i < 9; i++) {
    const ida = i % 2, x = JAN.x + ((i * 151 + t * (46 + i * 5)) % 1160), xx = ida ? x - 80 : 1110 - x, y = ida ? 1530 : 1500;
    caixa(c, xx, y - 14, 52, 16, 6, css(mix(['#e8e4dc', '#c03c3c', '#333a48', '#8ea0b4'][i % 4], '#080a14', P.noite * .7)));
    caixa(c, xx + 10, y - 24, 30, 14, 6, css(mix('#2b3546', '#080a14', P.noite * .5)));
    if (P.noite > .3) { brilho(c, xx + (ida ? 54 : -2), y - 6, 30, '#ffeec0', .8); brilho(c, xx + (ida ? 0 : 52), y - 6, 18, '#ff3a3a', .8); }
  }
  const sol = (1 - P.noite) * (1 - P.encoberto);     // reflexo do sol no vidro
  if (sol > .02) {
    c.fillStyle = css('#ffffff', .06 * sol);
    for (const [a, l] of [[700, 90], [830, 34]]) { c.beginPath(); c.moveTo(a, JAN.y); c.lineTo(a + l, JAN.y); c.lineTo(a + l - 420, JAN.y + JAN.h); c.lineTo(a - 420, JAN.y + JAN.h); c.fill(); }
  }
  if (P.chuva > .01) {
    c.save(); c.globalAlpha = P.chuva;
    const r = t % 11; if (P.gotas > 150 && (r < .12 || r > .22 && r < .3)) { c.fillStyle = 'rgba(225,235,255,.32)'; c.fillRect(JAN.x, JAN.y, JAN.w, JAN.h); }   // relâmpago
    c.strokeStyle = css(mix('#dcebf8', '#8ba2c8', P.noite), .34); c.lineWidth = 2.5; c.beginPath();
    for (let i = 0; i < P.gotas; i++) { const y = JAN.y + (i * 211 + t * (900 + i % 5 * 90)) % (JAN.h + 80) - 40, x = JAN.x + (i * 83.7 + 1000 - y * .12) % JAN.w; c.moveTo(x, y); c.lineTo(x - 5, y + 40); }
    c.stroke();
    for (let i = 0; i < 26; i++) {
      const x = 70 + i * 137 % 950, y = JAN.y + (i * 263 + (i % 3 ? 0 : t * 24)) % JAN.h, r = 4 + i % 4 * 1.6;
      oval(c, x, y, r, r * 1.25, 'rgba(225,240,255,.3)'); oval(c, x + r * .3, y - r * .4, r * .3, r * .3, 'rgba(255,255,255,.7)');
    }
    c.restore();
  }
}

// ---------- Quarto ----------
function pintarQuarto(c, P) {
  const parede = mix(mix('#54466a', '#0f0c18', .42 + P.noite * .4), P.luz, .05), { x, y, w, h } = JAN;
  c.fillStyle = css(parede); c.beginPath(); c.rect(0, 0, 1080, 2340); c.roundRect(x, y, w, h, 40); c.fill('evenodd');
  c.strokeStyle = css(mix(parede, '#000000', .45)); c.lineWidth = 22; c.beginPath(); c.roundRect(x - 2, y - 2, w + 4, h + 4, 42); c.stroke();
  c.strokeStyle = css(P.luz, .4); c.lineWidth = 3; c.beginPath(); c.roundRect(x + 9, y + 9, w - 18, h - 18, 32); c.stroke();
}
function livro(c, x, y, w, h, cor, titulo) {
  caixa(c, x, y, w, h, 5, cor); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x + 12, y, 5, h); c.fillRect(x + w - 17, y, 5, h);
  if (titulo) { c.fillStyle = 'rgba(255,248,230,.9)'; c.font = `600 ${h * .52}px Outfit,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(titulo, x + w / 2, y + h / 2 + 2, w - 44); }
}
function pintarMoveis(c) {
  // luneta no parapeito
  forma(c, 'M968 1196 L920 1560 M968 1196 L1026 1560 M968 1196 V1560', null, '#5a4638', 11);
  c.save(); c.translate(968, 1186); c.rotate(.55);
  caixa(c, -128, -27, 170, 54, 8, '#c99a4a'); caixa(c, -150, -34, 40, 68, 8, '#e6bd6a'); caixa(c, 40, -19, 62, 38, 6, '#8a6230'); caixa(c, 98, -24, 20, 48, 6, '#3a2c28'); caixa(c, -40, -27, 12, 54, 0, '#8a6230');
  c.restore();
  // parapeito
  caixa(c, 0, 1556, 1080, 26, 0, '#8a7396'); c.fillStyle = '#5c4a6c'; c.fillRect(0, 1582, 1080, 760);
  // pilha de livros e mapas enrolados, atrás da cadeira
  for (const [x, a, cor] of [[28, -.1, '#e8d9b4'], [66, .05, '#d6c59c'], [98, .16, '#efe3c6']]) {
    c.save(); c.translate(x, 1640); c.rotate(a);
    caixa(c, -17, -230, 34, 250, 12, cor); oval(c, 0, -226, 17, 8, '#a8936a'); oval(c, 0, -226, 8, 4, '#6e5c40'); caixa(c, -17, -120, 34, 12, 0, '#c4483e'); c.restore();
  }
  livro(c, -10, 1640, 186, 46, '#c4543e'); livro(c, -20, 1686, 210, 52, '#2f7d78'); livro(c, -6, 1738, 180, 44, '#d9a03a'); livro(c, -20, 1782, 214, 56, '#5a4a9a'); livro(c, -20, 1838, 200, 80, '#96405e');
  // mesa
  forma(c, 'M452 1716 H1080 V1756 H440Z', '#b57a4e'); c.fillStyle = '#8a5636'; c.fillRect(440, 1756, 640, 34); c.fillStyle = '#4a2f2a'; c.fillRect(470, 1790, 610, 400);
  // mapa aberto, caindo pela beirada
  const m = forma(c, 'M636 1738 L980 1738 L996 1762 V1888 Q900 1902 812 1886 Q720 1872 620 1890 V1762Z', '#f0e4c4');
  c.save(); c.clip(m);
  forma(c, 'M600 1790 C700 1760 740 1850 830 1812 S960 1800 1010 1770', null, '#7fb4c8', 18);
  forma(c, 'M640 1870 L730 1800 H870 L980 1870', null, '#d23c3c', 6); forma(c, 'M740 1730 V1810 L790 1900', null, '#2c62b4', 6);
  forma(c, 'M620 1830 H800 L900 1770', null, '#2f8a56', 6); forma(c, 'M900 1900 L860 1800 L930 1740', null, '#e0a020', 6);
  for (const [x, y] of [[740, 1800], [860, 1800], [800, 1830]]) { oval(c, x, y, 9, 9, '#fff'); oval(c, x, y, 5, 5, '#333'); }
  c.fillStyle = 'rgba(90,60,30,.18)'; c.fillRect(600, 1738, 420, 24); c.fillRect(806, 1738, 3, 180); c.restore();
  // guias e disco voador
  livro(c, 926, 1668, 160, 48, '#2f6f9e', 'GUIA SP'); livro(c, 938, 1624, 150, 44, '#d8623e', 'HUMANOS'); livro(c, 930, 1584, 156, 40, '#4d8a5a', 'ATLAS');
  oval(c, 1006, 1562, 30, 28, '#9fe8e0'); oval(c, 1006, 1570, 58, 15, '#b8b4d0'); for (const k of [-34, 0, 34]) oval(c, 1006 + k, 1573, 5, 4, '#ffe08a');
  // monitor quase de lado, virado para o Fox
  caixa(c, 806, 1694, 128, 22, 10, '#3a3650'); forma(c, 'M842 1600 H886 L896 1700 H836Z', '#4a4564');
  forma(c, 'M756 1296 Q756 1282 770 1277 L874 1242 Q900 1236 906 1262 V1650 Q904 1668 884 1664 L770 1636 Q756 1632 756 1618Z', '#5c5678');
  forma(c, 'M756 1296 Q756 1282 770 1277 L858 1247 Q876 1243 876 1262 V1646 Q876 1660 860 1657 L770 1636 Q756 1632 756 1618Z', '#25223a');
  // teclado
  forma(c, 'M596 1704 H770 L780 1722 H584Z', '#dcd6ea'); forma(c, 'M606 1710 H764', null, '#9a92b4', 4);
}
function caneca(c, x, y, rot, s = 1) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  c.strokeStyle = '#e8e0f0'; c.lineWidth = 13; c.beginPath(); c.ellipse(44, 2, 24, 26, 0, -1.7, 1.7); c.stroke();
  caixa(c, -42, -48, 86, 98, [6, 6, 20, 20], '#f4eefa'); oval(c, 1, -48, 43, 9, '#5a3420');
  oval(c, 1, 4, 22, 14, '#4fb87c'); oval(c, -7, 2, 5, 7, '#1a2a24', .4); oval(c, 9, 2, 5, 7, '#1a2a24', -.4); c.restore();
}
const QUAD = new Path2D('M764 1302 Q764 1290 775 1286 L856 1259 Q867 1256 867 1268 V1637 Q867 1647 856 1645 L775 1626 Q764 1623 764 1612Z');
// ligada: 0 apagada, 1 acesa; al: 0 normal, 1 alerta
function telaDoMonitor(c, t, ligada, al) {
  c.save(); c.clip(QUAD);
  const cor = mix('#5fe0d0', '#ffb040', al);
  c.fillStyle = css(mix('#0b0d1a', mix('#0c2436', '#33200c', al), ligada)); c.fillRect(750, 1230, 130, 430);
  if (ligada > .02) {
    c.globalAlpha = Math.min(1, ligada); c.transform(1, -.2, 0, 1, 764, 1300);
    c.strokeStyle = css(cor, .18); c.lineWidth = 2; c.beginPath();
    for (let i = 0; i < 12; i++) { c.moveTo(0, i * 34); c.lineTo(110, i * 34); }
    for (let i = 1; i < 5; i++) { c.moveTo(i * 24, -20); c.lineTo(i * 24, 380); }
    c.stroke();
    forma(c, 'M-5 60 C40 40 50 120 110 92', null, '#3a88b8', 8); forma(c, 'M5 180 L46 130 V60 L100 20', null, css(cor), 4); forma(c, 'M0 110 L60 150 L108 140', null, '#ff7a9a', 4);
    const q = t % 2 / 2; oval(c, 46, 130, 6, 6, '#fff');
    c.strokeStyle = css(cor, 1 - q); c.lineWidth = 3; c.beginPath(); c.ellipse(46, 130, 6 + 30 * q, 6 + 34 * q, 0, 0, TAU); c.stroke();
    for (let i = 0; i < 7; i++) { const u = t * .45 + i * .37, n = u | 0, tam = k => (i * 53 + k * 37) % 60, l = 30 + tam(n) + (tam(n + 1) - tam(n)) * sobe((u - n) * 2.5); caixa(c, 8, 216 + i * 17, l, 7, 3, css(i % 3 ? cor : '#ffffff', .75)); }
  }
  c.restore();
}
