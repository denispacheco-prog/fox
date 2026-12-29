'use strict';
// O Fox de perfil, em partes que se mexem sozinhas.
// inc: inclinação do corpo; vira: rosto para a janela; sob: sobrancelha; m e f: mãos de perto e de longe
const BASE = { inc: 0, rot: 0, dy: 0, olho: 1, iris: 9, irisY: 0, sob: 0, orelha: 0, ant: 0, vira: 0, mx: 622, my: 1684, fx: 690, fy: 1682 };
const ALVOS = {
  pesquisar: BASE,
  concentrar: { ...BASE, inc: .12, rot: .02, dy: 26, olho: .74, iris: 12, sob: 13, orelha: -.1, ant: -.2, mx: 632, my: 1684, fx: 700, fy: 1682 },
  relaxar: { ...BASE, inc: -.05, rot: -.035, dy: 14, olho: .5, iris: 4, irisY: -6, sob: -4, orelha: -.1, ant: .16, mx: 398, my: 1690, fx: 420, fy: 1740 },
  janela: { ...BASE, inc: .02, rot: -.07, orelha: -.04, ant: .06, vira: 1, mx: 512, my: 1408, fx: 676, fy: 1686 },
  cafe: { ...BASE, inc: -.05, rot: -.06, olho: .84, iris: 8, irisY: -17, sob: -13, orelha: -.06, ant: .05, mx: 560, my: 1440, fx: 664, fy: 1686 },
  livro: { ...BASE, inc: -.07, rot: .09, olho: .72, iris: 9, irisY: 15, sob: -3, orelha: -.1, ant: .1, mx: 520, my: 1628, fx: 590, fy: 1580 },
  noticia: { ...BASE, rot: -.03, dy: -4, iris: 4, orelha: -.05, ant: -.05, mx: 575, my: 1620, fx: 640, fy: 1560 },
  alerta: { ...BASE, inc: .03, rot: -.07, dy: -14, olho: 1.12, iris: 12, sob: -14, orelha: .24, ant: -.14, mx: 610, my: 1450, fx: 680, fy: 1684 },
  dormir: { ...BASE, rot: .2, dy: 30, olho: 0, iris: 0, orelha: -.22, ant: .3, mx: 596, my: 1690, fx: 668, fy: 1690 },
};
const PROPS = { cafe: 'cafe', livro: 'livro', noticia: 'jornal' };   // o que ele segura em cada pose
const BOCAS = { dormir: [606, 1200, 584, 1206, 564, 1200], concentrar: [608, 1200, 590, 1196, 572, 1202], relaxar: [608, 1190, 576, 1224, 540, 1188], livro: [607, 1198, 586, 1208, 562, 1200], cafe: [607, 1199, 588, 1204, 566, 1198] };
for (const a in ALVOS) {
  const A = ALVOS[a] = { ...ALVOS[a] };
  (BOCAS[a] || [607, 1196, 580, 1216, 548, 1196]).forEach((v, i) => { A['b' + i] = v; });
  A.digita = +(a === 'pesquisar' || a === 'concentrar'); A.al = +(a === 'alerta'); A.liga = +(a !== 'dormir');
  // jeito das mãos: T no teclado, A apontando, C no colo; sem nada, segurando
  A.mT = +(A.digita || a === 'dormir'); A.mA = A.al; A.mC = +(a === 'relaxar'); A.fT = +(a !== 'noticia' && a !== 'livro');
}
// Cada parte é uma mola: atraso para começar, rapidez e amortecimento (abaixo de 1, balança antes de parar).
// Os olhos saem primeiro, depois a cabeça, o corpo e as mãos.
const MOLAS = { iris: [0, 15, 1], irisY: [0, 15, 1], olho: [0, 13, 1], sob: [.04, 11, 1], vira: [.1, 6.5, 1], rot: [.14, 6.5, .8], dy: [.2, 6, .85], inc: [.24, 5, .85],
  orelha: [.2, 9, .5], ant: [.24, 8, .45], al: [0, 7, 1], liga: [.3, 4, 1], digita: [.5, 8, 1] };
const MAO = [.16, 7.5, .92], RESTO = [.1, 9, 1];
for (const q in BASE) if (!MOLAS[q]) MOLAS[q] = MAO;
for (const q in ALVOS.pesquisar) if (!MOLAS[q]) MOLAS[q] = RESTO;
const Est = { ...ALVOS.pesquisar }, Alvo = { ...Est }, Vel = {};
const Cena = { acao: 'pesquisar', prop: null, passos: [], noPasso: 0, desde: 9, gesto: null, resp: 0, fase: 0, fundo: 0, tecla: 0, ritmo: 1, pisca: 1, orelha: 0, olhar: 0, gole: 0, pagina: 0 };
const sobe = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const entreDois = (a, b) => a + Math.random() * (b - a);

const QUADRIL = [350, 1930], CANECA = [652, 1514];
const girado = (dx, dy, a) => [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
function noCorpo([x, y]) {
  const [a, b] = girado((x - QUADRIL[0]) * (1 + .007 * Cena.resp), (y - QUADRIL[1]) * (1 + .011 * Cena.resp), Est.inc);
  return [QUADRIL[0] + a, QUADRIL[1] + b];
}
const giroDaCabeca = () => Est.rot - .05 * Cena.gole;
function noRosto([x, y]) {
  const [a, b] = girado(x - 362, y - 1300, giroDaCabeca()), [d, e] = girado(362 + a - QUADRIL[0], 1300 + Est.dy - Cena.resp * 6 + b - QUADRIL[1], Est.inc);
  return [QUADRIL[0] + d, QUADRIL[1] + e];
}
const inclinar = (c, a) => { c.translate(...QUADRIL); c.rotate(a); c.translate(-QUADRIL[0], -QUADRIL[1]); };
const naCabeca = c => { inclinar(c, Est.inc); c.translate(362, 1300 + Est.dy - Cena.resp * 6); c.rotate(giroDaCabeca()); c.translate(-362, -1300); };
// Respira com o peito: cresce a partir do quadril, sem arrastar as mãos.
const noTronco = c => { inclinar(c, Est.inc); c.translate(...QUADRIL); c.scale(1 + .007 * Cena.resp, 1 + .011 * Cena.resp); c.translate(-QUADRIL[0], -QUADRIL[1]); };

// Antenas e cabelo seguem a cabeça com atraso e balançam até parar.
const Solto = { ant: { w: 11, z: .2, lim: 46 }, mecha: { w: 15, z: .3, lim: 20 } };
function seguir(dt) {
  const [tx, ty] = noRosto([410, 850]);
  for (const k in Solto) {
    const f = Solto[k];
    if (f.x === undefined) Object.assign(f, { x: tx, y: ty, vx: 0, vy: 0 });
    f.vx += (f.w * f.w * (tx - f.x) - 2 * f.z * f.w * f.vx) * dt; f.vy += (f.w * f.w * (ty - f.y) - 2 * f.z * f.w * f.vy) * dt;
    f.x += f.vx * dt; f.y += f.vy * dt;
    f.dx = Math.max(-f.lim, Math.min(f.lim, f.x - tx)); f.dy = Math.max(-f.lim, Math.min(f.lim, f.y - ty));
  }
}

// O caminho das mãos: devolver o que está segurando, buscar o próximo objeto e só então fazer a pose.
const NA_MESA = { mx: CANECA[0] - 72, my: CANECA[1] + 58, mT: 0, mA: 0, mC: 0, iris: 13, irisY: 15, vira: 0, rot: .05, inc: .03, olho: .9 };
const EMBAIXO = { mx: 470, my: 1925, fx: 530, fy: 1915, mT: 0, mA: 0, mC: 0, fT: 0 };
function mudarPara(acao) {
  const quer = PROPS[acao] || null, tem = Cena.prop, p = [];
  if (tem && tem !== quer) p.push(tem === 'cafe' ? { alvo: NA_MESA, dur: .85, prop: null } : { alvo: EMBAIXO, dur: .6, prop: null });
  if (quer && tem !== quer) p.push(quer === 'cafe' ? { alvo: NA_MESA, dur: .85, prop: 'cafe' } : { alvo: EMBAIXO, dur: tem && tem !== 'cafe' ? .1 : .6, prop: quer });
  Object.assign(Cena, { acao, passos: p, noPasso: 0, desde: 0, gesto: null });
  if (Vida.gole > 0) Vida.gole = Math.max(Vida.gole, .7);   // se estava bebendo, baixa a caneca
}
function comecar(acao) {
  Object.assign(Cena, { acao, prop: PROPS[acao] || null, passos: [], desde: 9 });
  Object.assign(Est, ALVOS[acao]); Object.assign(Alvo, Est); for (const q in Est) Vel[q] = 0;
}

// Pequenos gestos entre uma pose e outra. Os dois do meio servem para qualquer pose calma.
const GESTOS = [{ dur: 2.4, iris: 7, irisY: -15, rot: -.06, sob: -7 }, { dur: .8, inc: .022, dy: -9, orelha: .06 }, { dur: 2.8, fundo: 1 }, { dur: 2.2, rot: .05, orelha: .1, sob: -7 }];
const Vida = { pisca: 3, piscando: 0, orelha: 6, mexe: 0, gesto: 14, bebe: 5, gole: 0, vira: 7, folha: 0, digita: 3, on: true, olha: 1, mira: 0, linha: 0 };
function viver(dt) {
  const V = Vida, A = Cena.acao, calma = !Cena.passos.length && Cena.desde > 1.5;
  // piscadas em intervalos irregulares, às vezes duas seguidas
  if (V.piscando > 0) { V.piscando -= dt; const k = 1 - V.piscando / .19; Cena.pisca = V.piscando <= 0 ? 1 : k < .35 ? 1 - k / .35 : Math.min(1, (k - .35) / .6); }
  else if ((V.pisca -= dt) < 0) { V.piscando = .19; V.pisca = Math.random() < .16 ? .12 : entreDois(2, A === 'concentrar' ? 8 : 6.5); }
  if (V.mexe > 0) { V.mexe -= dt; Cena.orelha = V.mexe <= 0 ? 0 : .11 * Math.sin(V.mexe * 26) * V.mexe / .5; }
  else if ((V.orelha -= dt) < 0) { V.mexe = .5; V.orelha = entreDois(7, 22); }
  // digita em rajadas, com pausas para ler
  if ((V.digita -= dt) < 0) { V.on = !V.on; V.digita = V.on ? entreDois(1.6, 5) : entreDois(.7, 2.6); }
  Cena.ritmo += (+V.on - Cena.ritmo) * (1 - Math.exp(-dt * 9)); Cena.tecla += dt * (A === 'concentrar' ? 13 : 9.5);
  // olhar: linha a linha no papel, aos pulinhos na tela
  if (A === 'livro' || A === 'noticia') { V.linha = (V.linha + dt / 1.9) % 1; V.mira = -5 + 11 * V.linha; }
  else if ((V.olha -= dt) < 0) { V.mira = entreDois(-5, 5); V.olha = entreDois(.5, 2.6); }
  Cena.olhar += ((A === 'dormir' || A === 'alerta' ? 0 : V.mira) - Cena.olhar) * (1 - Math.exp(-dt * 16));
  // goles e páginas
  if (V.gole > 0) { V.gole += dt / 4.2; if (V.gole >= 1) V.gole = 0; }
  else if (Cena.prop === 'cafe' && A === 'cafe' && calma && (V.bebe -= dt) < 0) { V.gole = .001; V.bebe = entreDois(6, 17); }
  Cena.gole = sobe(V.gole / .28) * (1 - sobe((V.gole - .68) / .3));
  if (V.folha > 0) { V.folha += dt / .9; if (V.folha >= 1) V.folha = 0; }
  else if (A === 'livro' && calma && (V.vira -= dt) < 0) { V.folha = .001; V.vira = entreDois(8, 19); }
  Cena.pagina = sobe(V.folha);
  if (Cena.gesto) { if ((Cena.gesto.resta -= dt) < 0) Cena.gesto = null; }
  else if (calma && !['alerta', 'noticia', 'dormir'].includes(A) && !V.gole && (V.gesto -= dt) < 0) {
    const g = GESTOS[['pesquisar', 'concentrar', 'relaxar'].includes(A) ? Math.random() * 4 | 0 : 1 + Math.random() * 2 | 0];
    Cena.gesto = { g, resta: g.dur }; V.gesto = entreDois(16, 40);
  }
  Cena.fundo += ((Cena.gesto && Cena.gesto.g.fundo || 0) - Cena.fundo) * (1 - Math.exp(-dt * 2.5));
  Cena.fase += dt * TAU / (A === 'dormir' ? 5.5 : A === 'relaxar' ? 5 : 4); Cena.resp = (1 - Math.cos(Cena.fase)) / 2 * (1 + Cena.fundo);
}
function mover(acao, dt) {
  if (acao !== Cena.acao) mudarPara(acao);
  for (let resta = dt; resta > 1e-4;) {
    const h = Math.min(resta, 1 / 60); resta -= h;
    Cena.desde += h; viver(h);
    const passo = Cena.passos[0];
    if (passo && (Cena.noPasso += h) > passo.dur) { Cena.prop = passo.prop; Cena.passos.shift(); Cena.noPasso = 0; }
    const A = ALVOS[acao], P = Cena.passos[0]?.alvo, G = Cena.gesto?.g;
    for (const q in A) {
      const [espera, w, z] = MOLAS[q];
      if (Cena.desde >= espera) Alvo[q] = P?.[q] ?? A[q] + (G?.[q] || 0);
      Vel[q] = (Vel[q] || 0) + (w * w * (Alvo[q] - Est[q]) - 2 * z * w * (Vel[q] || 0)) * h; Est[q] += Vel[q] * h;
    }
    seguir(h);
  }
}
const mexendo = () => Cena.desde < 2.6 || !!Cena.gesto || Vida.gole > 0 || Vida.folha > 0;

// Contorno e preenchimento de uma vez só: nenhuma emenda aparece entre os pedaços.
function membro(c, pts, raios, cor, borda) {
  for (const [ex, f] of [[5, borda], [0, cor]]) {
    if (!f) continue;
    c.fillStyle = f; c.beginPath();
    pts.forEach(([x, y], i) => {
      const r = raios[i] + ex; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU, true);
      if (!i) return;
      const [ax, ay] = pts[i - 1], ra = raios[i - 1] + ex, a = Math.atan2(y - ay, x - ax) + Math.PI / 2, s = Math.sin(a), k = Math.cos(a);
      c.moveTo(ax + k * ra, ay + s * ra); c.lineTo(x + k * r, y + s * r); c.lineTo(x - k * r, y - s * r); c.lineTo(ax - k * ra, ay - s * ra); c.closePath();
    });
    c.fill();
  }
}
const alcance = (s, p) => { const dx = p[0] - s[0], dy = p[1] - s[1], m = Math.min(1, 466 / Math.hypot(dx, dy)); return [s[0] + dx * m, s[1] + dy * m]; };
function cotovelo(s, p, l1, l2) {
  const dx = p[0] - s[0], dy = p[1] - s[1], d = Math.min(l1 + l2 - 1, Math.hypot(dx, dy)), a = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)), b = Math.atan2(dy, dx) + a;
  return [s[0] + Math.cos(b) * l1, s[1] + Math.sin(b) * l1];
}
// Início e fim de cada dedo em cada jeito de mão; no meio da passagem, os jeitos se misturam.
const DEDOS = { T: [[44, -12, 88, 12], [44, -1, 83, 17], [44, 10, 78, 22]], A: [[44, -14, 112, -22], [48, 4, 66, 10], [44, 16, 60, 22]],
  C: [[44, -12, 84, 6], [44, 1, 80, 18], [42, 13, 72, 28]], S: [[42, -14, 74, -14], [42, -1, 74, 0], [42, 12, 74, 14]] };
function mao(c, x, y, rot, j, tecla, cor, borda) {
  c.save(); c.translate(x, y); c.rotate(rot);
  const S = 1 - j.T - j.A - j.C, p = Math.max(0, Math.min(1, 1 - j.T));
  for (let i = 0; i < 3; i++) {
    const [a, b, d, e] = [0, 1, 2, 3].map(k => DEDOS.T[i][k] * j.T + DEDOS.A[i][k] * j.A + DEDOS.C[i][k] * j.C + DEDOS.S[i][k] * S);
    const y2 = e - Math.max(0, Math.sin(Cena.tecla + tecla[1] + i * 2.1)) * 11 * tecla[0];
    membro(c, [[a, b], [(a + d) / 2, (b + y2) / 2 - 5], [d, y2]], [11, 10.5, 9], cor, borda);
  }
  oval(c, 26, 0, 39, 30, borda); oval(c, 26, 0, 34, 25, cor);
  if (p > .05) membro(c, [[18, -16], [18 + 13 * p, -16 - 14 * p], [18 + 26 * p, -16 - 18 * p]], [11, 10.5, 9], cor, borda);
  c.restore();
}
// Mão em volta da caneca: palma na lateral, dedos abraçando a frente. Coordenadas da própria caneca.
function pegada(c) {
  membro(c, [[-76, 62], [-54, 30], [-50, 8]], [25, 27, 27], K.pele, K.borda);
  for (let i = 0; i < 4; i++) membro(c, [[-46, -17 + i * 17], [-20, -20 + i * 17], [8 - Math.abs(i - 1.2) * 5, -15 + i * 17]], [10.5, 10.5, 9.5], K.pele, K.borda);
  membro(c, [[-62, 38], [-54, 14], [-50, 0]], [19, 21, 19], K.pele);
}
function braco(c, ombro, p, j, tecla, longe, naMao) {
  const cot = cotovelo(ombro, p, 236, 236), ang = Math.atan2(p[1] - cot[1], p[0] - cot[0]);
  if (naMao) naMao(); else mao(c, p[0], p[1], ang * (1 - .6 * j.T) + .06 * j.T + .35 * j.A + (.12 - ang * .8) * j.C, j, tecla, longe ? K.pele2 : K.pele, K.borda);
  // o cotovelo é uma curva, não uma quina
  const q = (a, b) => a + (b - a) * .5, A = [q(cot[0], ombro[0]), q(cot[1], ombro[1])], B = [q(cot[0], p[0]), q(cot[1], p[1])], pts = [ombro], raios = [60];
  for (let i = 0; i <= 6; i++) { const u = i / 6; pts.push([0, 1].map(n => (1 - u) ** 2 * A[n] + 2 * u * (1 - u) * cot[n] + u * u * B[n])); raios.push(54 - 9 * u); }
  pts.push(p); raios.push(36);
  membro(c, pts, raios, longe ? K.la2 : K.la, K.linha);
  // punho canelado, na ponta da manga
  c.save(); c.translate(p[0], p[1]); c.rotate(ang); caixa(c, -6, -44, 46, 88, 15, K.linha); caixa(c, -1, -39, 36, 78, 11, longe ? K.la2 : K.la3);
  for (let k = -26; k <= 26; k += 13) forma(c, `M5 ${k} H29`, null, longe ? K.linha : K.la, longe ? 2 : 4);
  c.restore();
  if (longe) return;
  oval(c, ombro[0] - 9, ombro[1] - 12, 62, 60, K.la);   // funde o ombro no corpo
  // luz no ombro
  c.strokeStyle = css(K.la3, .9); c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(ombro[0] + 12, ombro[1] - 36); c.quadraticCurveTo(ombro[0] + 46, ombro[1] - 4, ombro[0] + 40, ombro[1] + 56); c.stroke();
}

const NATAL = ['#ff5f6a', '#ffd35a', '#62c8ff', '#7df0a0'];
function pontaDaAntena(i, t) {
  const a = K.antenas[i], b = Est.ant, s = Math.sin(t * 1.6 + i) * 5, f = Solto.ant, m = a.longe ? .8 : 1;
  return [a.ponta[0] + b * (a.longe ? 150 : 60) + s + (f.dx || 0) * m, a.ponta[1] + b * 210 + (f.dy || 0) * m];
}
function haste(c, i, t) {
  const a = K.antenas[i]; if (!a) return;
  const [x, y] = pontaDaAntena(i, t), d = `M${a.raiz} Q${a.meio} ${x} ${y}`, w = a.fina ? .6 : 1;
  forma(c, d, null, a.longe ? K.pele2 : K.borda, (a.longe ? 15 : 22) * w); if (!a.longe) forma(c, d, null, K.pele, 13 * w);
}

function jornal(c, x, y) {
  c.save(); c.translate(x, y); c.rotate(-.1);
  forma(c, 'M0 0 L-26 -16 V206 L0 226Z', '#d8cfba'); forma(c, 'M0 0 L128 -26 V196 L0 226Z', '#f4efe2', '#c9c0ac', 3); c.transform(1, -.2, 0, 1, 0, 0);
  c.fillStyle = '#2a2632'; c.font = '600 29px Outfit,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('SP HOJE', 10, 38, 108); c.fillRect(10, 48, 108, 4);
  caixa(c, 10, 62, 108, 56, 3, '#7fb0c8'); c.fillStyle = '#8c8494'; for (let i = 0; i < 5; i++) c.fillRect(10, 130 + i * 16, i % 2 ? 90 : 108, 6);
  c.restore();
}
function livroAberto(c, x, y) {
  c.save(); c.translate(x, y); c.rotate(-.16);
  forma(c, 'M-6 6 L-34 -14 V168 L-6 194Z', '#cfc4a8'); forma(c, 'M-4 2 L-20 -8 V176 L-4 190Z', '#f6efdc');
  const k = Cena.pagina; if (k > 0) { const w = 90 * Math.cos(Math.PI * k); forma(c, `M0 0 Q${w * .6} ${-34 * Math.sin(Math.PI * k) - 6} ${w} ${-14 - 26 * Math.sin(Math.PI * k)} L${w} ${150 - 20 * Math.sin(Math.PI * k)} L0 186Z`, '#fffaf0', '#cfc4a8', 3); }
  forma(c, 'M0 0 L126 -24 V166 L0 194Z', '#d8623e', '#8a3418', 4); c.transform(1, -.19, 0, 1, 0, 0);
  c.fillStyle = '#fff3da'; c.fillRect(12, 14, 100, 5); c.fillRect(12, 170, 100, 5); c.font = '600 22px Outfit,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText('HUMANOS', 62, 52, 98);
  oval(c, 62, 106, 27, 31, '#fff3da'); oval(c, 53, 102, 4, 6, '#8a3418'); oval(c, 71, 102, 4, 6, '#8a3418'); liga(c, 'M52 118 Q62 127 72 118', '#8a3418', 4);
  c.restore();
}
function fox(c, t, o) {
  // cadeira: só reclina para trás, junto com ele
  c.save(); inclinar(c, Math.min(0, Est.inc));
  forma(c, 'M128 1470 Q126 1400 186 1398 Q246 1400 250 1470 L262 1960 H146Z', '#3f6f7c'); forma(c, 'M150 1476 Q150 1424 186 1422 Q222 1426 226 1476 L234 1960 H168Z', '#56909c'); c.restore();
  const prop = Cena.prop, gole = Cena.gole, tk = Est.digita * Cena.ritmo;
  if (prop !== 'cafe') caneca(c, ...CANECA, 0, .84);
  const ombro = noCorpo([326, 1506]), longe = noCorpo([436, 1484]), vaga = 5 * tk * Math.sin(Cena.tecla * .23);
  let pm = [Est.mx + vaga, Est.my - Cena.resp * 6 * Est.mC + 7 * Est.mA * Math.sin(t * 5)];
  if (gole > 0 && prop === 'cafe') { const [bx, by] = noRosto([606, 1196]); pm[0] += (bx - 24 - pm[0]) * gole; pm[1] += (by + 104 - pm[1]) * gole; }
  pm = alcance(ombro, pm);
  braco(c, longe, alcance(longe, [Est.fx - vaga, Est.fy]), { T: Est.fT, A: 0, C: 0 }, [tk, 2], true);
  c.save(); noTronco(c);
  forma(c, 'M306 1240 L300 1420 H466 C464 1376 454 1346 458 1290Z', K.pele2);   // pescoço e roupa
  const corpo = forma(c, CORPO, K.la);
  c.save(); c.clip(corpo); forma(c, 'M470 1380 C540 1480 540 1760 520 1930 H600 V1380Z', css(K.la2, .8)); K.estampa(c); c.restore();
  K.gola(c);
  if (o.epoca === 'junho' && !K.semLenco) {
    forma(c, 'M286 1330 C340 1390 430 1396 482 1348 C496 1376 488 1412 462 1426 C400 1450 316 1428 276 1384Z', '#d8433c'); forma(c, 'M424 1416 L484 1408 L498 1590 L440 1600Z', '#b8302f');
    c.fillStyle = '#ffe2b0'; for (let i = 0; i < 3; i++) c.fillRect(434 + i * 3, 1470 + i * 38, 54, 9);
  }
  c.restore();
  c.save(); naCabeca(c); cabeca(c, t, o); c.restore();
  const queda = Math.max(0, pm[1] - 1640) * .7;       // jornal e livro sobem do colo
  if (prop === 'jornal') jornal(c, pm[0] + 61, pm[1] - 180 + queda);
  if (prop === 'livro') livroAberto(c, pm[0] + 62, pm[1] - 168 + queda);
  const x = pm[0] + 72, y = pm[1] - 58, perto = .84 + .16 * sobe(Math.hypot(x - CANECA[0], y - CANECA[1]) / 110), rot = -1.3 * Math.max(0, gole - .75);
  braco(c, ombro, pm, { T: Est.mT, A: Est.mA, C: Est.mC }, [tk, 0], false, prop === 'cafe' && (() => {
    caneca(c, x, y, rot, perto); c.save(); c.translate(x, y); c.rotate(rot); pegada(c); c.restore();
  }));
  if (prop === 'cafe' && gole < .5) for (let i = 0; i < 3; i++) { const q = (t * .35 + i / 3) % 1; oval(c, x + Math.sin(q * 6 + i) * 12, y - 70 - q * 90, 9 + q * 9, 14 + q * 10, `rgba(255,255,255,${.24 * (1 - 2 * gole) * Math.sin(Math.PI * q)})`); }
}
