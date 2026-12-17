'use strict';
// Xadrez: regras, o jogo do Fox e a análise para as lições. Sem nada de tela.
// Roda na página (regras) e também como Web Worker (pensar), para não travar a animação.
// Tabuleiro 0x88: casa = coluna + 16 * linha (linha 0 = primeira das brancas).
// Peças: 1 peão, 2 cavalo, 3 bispo, 4 torre, 5 dama, 6 rei; negativas são as pretas.
// Lance: de | para << 7 | promoção << 14 | tipo << 17 (1 en passant, 2 roque, 4 peão duas casas).
const Xadrez = (() => {
  const INICIO = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const CAVALO = [33, 31, 18, 14, -33, -31, -18, -14], DIAG = [17, 15, -17, -15], RETAS = [16, -16, 1, -1], TODAS = [...DIAG, ...RETAS];
  const VALOR = [0, 100, 320, 330, 500, 900, 0], MATE = 30000, LETRAS = ' pnbrqk';
  const de = l => l & 127, para = l => l >> 7 & 127, promo = l => l >> 14 & 7, tipo = l => l >> 17;

  function ler(fen) {
    const [casas, lado, roque, ep, meio] = fen.split(' ');
    const p = { b: new Int8Array(128), lado: lado === 'w' ? 1 : -1, roque: 0, ep: -1, meio: +meio || 0, rb: -1, rp: -1 };
    casas.split('/').forEach((linha, i) => {
      let c = 0;
      for (const ch of linha) {
        if (ch >= '1' && ch <= '8') { c += +ch; continue; }
        const t = LETRAS.indexOf(ch.toLowerCase()), s = c++ + 16 * (7 - i);
        p.b[s] = ch === ch.toLowerCase() ? -t : t;
        if (p.b[s] === 6) p.rb = s; else if (p.b[s] === -6) p.rp = s;
      }
    });
    for (const [l, v] of [['K', 1], ['Q', 2], ['k', 4], ['q', 8]]) if (roque.includes(l)) p.roque |= v;
    if (ep && ep !== '-') p.ep = ep.charCodeAt(0) - 97 + 16 * (+ep[1] - 1);
    return p;
  }
  // As quatro primeiras partes do FEN também servem para reconhecer posição repetida
  function chave(p) {
    let s = '';
    for (let l = 7; l >= 0; l--) {
      let vazias = 0;
      for (let c = 0; c < 8; c++) {
        const v = p.b[c + 16 * l];
        if (!v) { vazias++; continue; }
        if (vazias) { s += vazias; vazias = 0; }
        s += v > 0 ? LETRAS[v].toUpperCase() : LETRAS[-v];
      }
      if (vazias) s += vazias;
      if (l) s += '/';
    }
    const r = (p.roque & 1 ? 'K' : '') + (p.roque & 2 ? 'Q' : '') + (p.roque & 4 ? 'k' : '') + (p.roque & 8 ? 'q' : '');
    return s + (p.lado > 0 ? ' w ' : ' b ') + (r || '-') + ' ' + (p.ep >= 0 ? String.fromCharCode(97 + (p.ep & 7)) + ((p.ep >> 4) + 1) : '-');
  }
  const escrever = p => chave(p) + ' ' + p.meio + ' 1';

  function atacada(p, s, por) {                    // a casa s é atacada pelo lado "por"?
    const b = p.b;
    for (const d of [15, 17]) { const o = s - d * por; if (!(o & 0x88) && b[o] === por) return true; }
    for (const d of CAVALO) { const o = s + d; if (!(o & 0x88) && b[o] === 2 * por) return true; }
    for (const d of TODAS) { const o = s + d; if (!(o & 0x88) && b[o] === 6 * por) return true; }
    for (let i = 0; i < 8; i++) {
      const d = TODAS[i], t = i < 4 ? 3 : 4;
      for (let o = s + d; !(o & 0x88); o += d) { const v = b[o]; if (v) { if (v === t * por || v === 5 * por) return true; break; } }
    }
    return false;
  }
  const emXeque = p => atacada(p, p.lado > 0 ? p.rb : p.rp, -p.lado);

  function gerar(p, soCapturas) {                  // lances sem conferir se o rei fica em xeque
    const { b, lado } = p, r = [];
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const v = b[s] * lado;
      if (v <= 0) continue;
      if (v === 1) {
        const f = s + 16 * lado, ultima = (f >> 4) === (lado > 0 ? 7 : 0);
        const por = (a, t) => { if (ultima) for (const q of [5, 2, 4, 3]) r.push(s | a << 7 | q << 14); else r.push(s | a << 7 | t << 17); };
        if (!b[f] && (!soCapturas || ultima)) {
          por(f, 0);
          const g = f + 16 * lado;
          if (!soCapturas && (s >> 4) === (lado > 0 ? 1 : 6) && !b[g]) por(g, 4);
        }
        for (const d of [15, 17]) {
          const a = s + d * lado;
          if (a & 0x88) continue;
          if (b[a] * lado < 0) por(a, 0); else if (a === p.ep) por(a, 1);
        }
        continue;
      }
      const dirs = v === 2 ? CAVALO : v === 3 ? DIAG : v === 4 ? RETAS : TODAS;
      for (const d of dirs) for (let a = s + d; !(a & 0x88); a += d) {
        const x = b[a] * lado;
        if (x > 0) break;
        if (x < 0 || !soCapturas) r.push(s | a << 7);
        if (x < 0 || v === 2 || v === 6) break;
      }
      if (v === 6 && !soCapturas) {
        const dirK = lado > 0 ? 1 : 4, dirQ = lado > 0 ? 2 : 8;
        if (p.roque & (dirK | dirQ) && !atacada(p, s, -lado)) {
          if (p.roque & dirK && !b[s + 1] && !b[s + 2] && !atacada(p, s + 1, -lado)) r.push(s | s + 2 << 7 | 2 << 17);
          if (p.roque & dirQ && !b[s - 1] && !b[s - 2] && !b[s - 3] && !atacada(p, s - 1, -lado)) r.push(s | s - 2 << 7 | 2 << 17);
        }
      }
    }
    return r;
  }
  const PERDE = new Uint8Array(128).fill(15);       // direitos de roque que sobram quando algo sai ou chega na casa
  PERDE[4] = 12; PERDE[0] = 13; PERDE[7] = 14; PERDE[116] = 3; PERDE[112] = 7; PERDE[119] = 11;
  function fazer(p, l) {
    const { b, lado } = p, a = de(l), c = para(l), t = tipo(l), v = b[a];
    const u = { x: b[c], roque: p.roque, ep: p.ep, meio: p.meio, v };
    b[c] = promo(l) ? promo(l) * lado : v; b[a] = 0;
    if (t === 1) { u.x = b[c - 16 * lado]; b[c - 16 * lado] = 0; }
    if (t === 2) { const [x, y] = c > a ? [c + 1, c - 1] : [c - 2, c + 1]; b[y] = b[x]; b[x] = 0; }
    if (v === 6) p.rb = c; else if (v === -6) p.rp = c;
    p.roque &= PERDE[a] & PERDE[c];
    p.ep = t === 4 ? a + 16 * lado : -1;
    p.meio = u.x || v === lado ? 0 : p.meio + 1;
    p.lado = -lado;
    return u;
  }
  function desfazer(p, l, u) {
    const { b } = p, a = de(l), c = para(l), t = tipo(l), lado = p.lado = -p.lado;
    b[a] = u.v;
    if (t === 1) { b[c] = 0; b[c - 16 * lado] = u.x; } else b[c] = u.x;
    if (t === 2) { const [x, y] = c > a ? [c + 1, c - 1] : [c - 2, c + 1]; b[x] = b[y]; b[y] = 0; }
    if (u.v === 6) p.rb = a; else if (u.v === -6) p.rp = a;
    p.roque = u.roque; p.ep = u.ep; p.meio = u.meio;
  }
  const legalDepois = p => !atacada(p, p.lado > 0 ? p.rp : p.rb, p.lado);   // quem acabou de jogar não deixou o rei em xeque
  function lances(p) { return gerar(p).filter(l => { const u = fazer(p, l), ok = legalDepois(p); desfazer(p, l, u); return ok; }); }
  function poucasPecas(p) {                        // só reis, ou rei e uma peça menor
    let menores = 0;
    for (const v of p.b) { const t = Math.abs(v); if (t === 1 || t === 4 || t === 5) return false; if (t === 2 || t === 3) menores++; }
    return menores < 2;
  }
  // '' (segue), 'mate', 'afogado', 'repeticao', '50', 'pecas'. vistas: chaves de todas as posições da partida.
  function fim(p, vistas = []) {
    if (!lances(p).length) return emXeque(p) ? 'mate' : 'afogado';
    if (poucasPecas(p)) return 'pecas';
    if (p.meio >= 100) return '50';
    const k = chave(p);
    return vistas.filter(v => v === k).length >= 3 ? 'repeticao' : '';
  }

  // ---------- Avaliação ----------
  // Bônus por casa, do ponto de vista das brancas, da oitava linha para a primeira
  const T = [null,
    [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20]];
  function avaliar(p) {                            // em centésimos de peão, para quem vai jogar
    const b = p.b;
    let nota = 0, forca = 0, bb = 0, bp = 0, sb = 0, sp = 0;
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const v = b[s];
      if (!v) continue;
      const t = v > 0 ? v : -v, c = s & 7, l = s >> 4;
      if (t > 1 && t < 6) forca += VALOR[t];
      if (v > 0) { if (t === 3) bb++; if (t < 6) { sb += VALOR[t]; nota += VALOR[t] + T[t][(7 - l) * 8 + c]; } }
      else { if (t === 3) bp++; if (t < 6) { sp += VALOR[t]; nota -= VALOR[t] + T[t][l * 8 + c]; } }
      if (t === 1) {                               // peão passado
        let livre = true;
        for (let f = s + (v > 0 ? 16 : -16); livre && !(f & 0x88); f += v > 0 ? 16 : -16)
          for (const d of [-1, 0, 1]) if (!(f + d & 0x88) && b[f + d] === -v) { livre = false; break; }
        if (livre) { const a = v > 0 ? l : 7 - l; nota += v * a * a * (forca < 3000 ? 4 : 2); }
      }
    }
    if (bb > 1) nota += 30;
    if (bp > 1) nota -= 30;
    // Rei: escondido no meio do jogo, no centro no final
    const m = Math.min(1, forca / 5200), centro = s => 24 - 7 * (Math.max(3 - (s & 7), (s & 7) - 4) + Math.max(3 - (s >> 4), (s >> 4) - 4));
    nota += m * (T[6][(7 - (p.rb >> 4)) * 8 + (p.rb & 7)] - T[6][(p.rp >> 4) * 8 + (p.rp & 7)]) + (1 - m) * (centro(p.rb) - centro(p.rp));
    if (forca < 2400 && Math.abs(sb - sp) > 300) { // final ganho: empurra o rei perdedor para o canto
      const g = sb > sp ? 1 : -1, perde = g > 0 ? p.rp : p.rb, dist = Math.max(Math.abs((p.rb & 7) - (p.rp & 7)), Math.abs((p.rb >> 4) - (p.rp >> 4)));
      nota += g * ((24 - centro(perde)) * 2 + (7 - dist) * 8);
    }
    return Math.round(nota) * p.lado + 8;
  }

  // ---------- Busca: alfa-beta, com extensão só de capturas no fim ----------
  let nos = 0, limite = 0, parou = false, matadores = [], historia = new Int32Array(128 * 128);
  const agora = () => (typeof performance !== 'undefined' ? performance : Date).now();
  function ordenar(p, ls, primeiro, alt) {
    const b = p.b, peso = l => l === primeiro ? 1e9 : b[para(l)] ? 1e7 + VALOR[Math.abs(b[para(l)])] * 10 - VALOR[Math.abs(b[de(l)])] / 10 : promo(l) ? 9e6 + promo(l)
      : matadores[alt] && matadores[alt].includes(l) ? 8e6 : historia[de(l) * 128 + para(l)];
    return ls.map(l => [peso(l), l]).sort((x, y) => y[0] - x[0]).map(x => x[1]);
  }
  function calmaria(p, a, b, alt) {
    if ((++nos & 1023) === 0 && agora() > limite) parou = true;
    if (parou) return 0;
    const nota = avaliar(p);
    if (nota >= b || alt > 30) return nota;
    if (nota > a) a = nota;
    for (const l of ordenar(p, gerar(p, true), 0, 99)) {
      if (nota + VALOR[Math.abs(p.b[para(l)])] + (promo(l) ? 800 : 0) + 200 < a && tipo(l) !== 1) continue;
      const u = fazer(p, l);
      if (!legalDepois(p)) { desfazer(p, l, u); continue; }
      const n = -calmaria(p, -b, -a, alt + 1);
      desfazer(p, l, u);
      if (parou) return 0;
      if (n >= b) return n;
      if (n > a) a = n;
    }
    return a;
  }
  function buscar(p, prof, a, b, alt, linha) {     // linha: recebe a sequência esperada
    if (p.meio >= 100) return 0;
    const xeque = emXeque(p);
    if (xeque) prof++;
    if (prof <= 0 || alt > 40) return calmaria(p, a, b, alt);
    if ((++nos & 1023) === 0 && agora() > limite) parou = true;
    if (parou) return 0;
    let feitos = 0;
    for (const l of ordenar(p, gerar(p), linha[0], alt)) {
      const u = fazer(p, l);
      if (!legalDepois(p)) { desfazer(p, l, u); continue; }
      feitos++;
      const sub = [];
      let n;
      if (feitos === 1) n = -buscar(p, prof - 1, -b, -a, alt + 1, sub);
      else {
        n = -buscar(p, prof - 1, -a - 1, -a, alt + 1, sub);
        if (n > a && n < b && !parou) { sub.length = 0; n = -buscar(p, prof - 1, -b, -a, alt + 1, sub); }
      }
      desfazer(p, l, u);
      if (parou) return 0;
      if (n > a) {
        a = n; linha.length = 0; linha.push(l, ...sub);
        if (n >= b) {
          if (!u.x) { matadores[alt] = [l, (matadores[alt] || [])[0]]; historia[de(l) * 128 + para(l)] += prof * prof; }
          return n;
        }
      }
    }
    return feitos ? a : xeque ? alt - MATE : 0;
  }
  function preparar(ms) { nos = 0; parou = false; limite = agora() + ms; matadores = []; historia.fill(0); }
  // Melhor lance: aprofunda até o tempo acabar
  function melhor(p, ms, maxProf = 30) {
    preparar(ms);
    let r = { nota: 0, linha: [], prof: 0 };
    for (let d = 1; d <= maxProf; d++) {
      const linha = [...r.linha], nota = buscar(p, d, -MATE, MATE, 0, linha);
      if (parou) break;
      r = { nota, linha, prof: d };
      if (Math.abs(nota) > MATE - 100 && MATE - Math.abs(nota) <= d) break;
    }
    if (!r.linha.length) r.linha = lances(p).slice(0, 1);
    return r;
  }
  // Nota de cada lance possível, para os níveis em que o Fox pode escolher um lance pior
  function notas(p, ms, maxProf) {
    preparar(ms);
    let r = lances(p).map(l => ({ l, nota: 0 }));
    for (let d = 1; d <= maxProf; d++) {
      const novo = [];
      for (const { l } of r) {
        const u = fazer(p, l), nota = -buscar(p, d - 1, -MATE, MATE, 1, []);
        desfazer(p, l, u);
        if (parou) return r;
        novo.push({ l, nota });
      }
      r = novo.sort((x, y) => y.nota - x.nota);
    }
    return r;
  }

  // ---------- Como o Fox joga ----------
  // Nos níveis mais fáceis ele olha menos lances à frente (deixa de ver um garfo, como gente)
  // e escolhe entre os lances de nota parecida. Nunca larga uma peça de graça de propósito.
  const NIVEIS = {
    tranquilo: { prof: () => Math.random() < 0.4 ? 1 : 2, folga: 55, ms: 600 },
    esperto: { prof: () => Math.random() < 0.15 ? 2 : 3, folga: 22, ms: 900 },
    bravo: { prof: () => 30, folga: 0, ms: 800 },
  };
  function jogar(fen, nivel, vistas = []) {
    const p = ler(fen), n = NIVEIS[nivel] || NIVEIS.esperto;
    const repete = l => { const u = fazer(p, l), k = chave(p); desfazer(p, l, u); return vistas.filter(v => v === k).length >= 2; };
    const abertura = vistas.length < 8;
    if (!n.folga && !abertura) {
      const r = melhor(p, n.ms);
      if (r.nota < 80 || !repete(r.linha[0])) return r.linha[0];   // ganhando, não aceita empate por repetição
    }
    let r = notas(p, n.ms, n.folga ? n.prof() : 4);
    if (r[0].nota > 80) { const sem = r.filter(x => !repete(x.l)); if (sem.length) r = sem; }
    const folga = n.folga || 12;
    if (Math.abs(r[0].nota) > MATE - 100) return r[0].l;
    const op = r.filter(x => r[0].nota - x.nota <= folga * 2.5), pesos = op.map(x => Math.exp((x.nota - r[0].nota) / folga));
    let s = Math.random() * pesos.reduce((x, y) => x + y, 0);
    for (let i = 0; i < op.length; i++) if ((s -= pesos[i]) <= 0) return op[i].l;
    return r[0].l;
  }

  // ---------- Lições ----------
  // Só diz o que dá para conferir no tabuleiro: mate, peça sem defesa, troca ruim, garfo,
  // espeto e cravada. Quando não reconhece o motivo, diz só que havia um lance melhor.
  function alvosDe(p, s) {                          // peças inimigas que a peça em s ataca de um jeito que incomoda
    const v = p.b[s], lado = v > 0 ? 1 : -1, t = Math.abs(v), r = [], linhas = [];
    const ver = a => {
      const x = Math.abs(p.b[a]);
      if (p.b[a] * lado < 0 && (x === 6 || VALOR[x] > VALOR[t] + 50 || x > 1 && !atacada(p, a, -lado))) r.push(a);
    };
    if (t === 1) { for (const d of [15, 17]) { const a = s + d * lado; if (!(a & 0x88)) ver(a); } return { r, linhas }; }
    for (const d of t === 2 ? CAVALO : t === 3 ? DIAG : t === 4 ? RETAS : TODAS) {
      let primeira = -1;
      for (let a = s + d; !(a & 0x88); a += d) {
        if (p.b[a]) {
          if (primeira < 0) { if (p.b[a] * lado > 0) break; ver(a); primeira = a; if (t === 2 || t === 6) break; }
          else { if (p.b[a] * lado < 0) linhas.push([primeira, a]); break; }
        }
        if (t === 2 || t === 6) break;
      }
    }
    return { r, linhas };
  }
  // Por que o lance l (de quem joga em p) é forte? Devolve { tema, casa, peca } ou null
  function motivo(p, l) {
    const alvo = para(l), vitima = tipo(l) === 1 ? 1 : Math.abs(p.b[alvo]), atacante = Math.abs(p.b[de(l)]), lado = p.lado;
    const u = fazer(p, l), defendida = atacada(p, alvo, -lado), seguro = !defendida || vitima >= atacante;
    const { r, linhas } = alvosDe(p, alvo), xeque = emXeque(p), rei = lado > 0 ? p.rp : p.rb;
    let m = null;
    if (vitima > 1 && !defendida) m = { tema: 'solta', casa: alvo, peca: vitima };
    else if (vitima && VALOR[vitima] > VALOR[atacante] + 100) m = { tema: 'troca', casa: alvo, peca: vitima, por: atacante };
    else if (seguro && r.length >= 2) m = { tema: 'garfo', casa: alvo, peca: atacante, alvos: r };
    else if (seguro) for (const [a, b] of linhas) {
      const x = p.b[a], y = p.b[b], vx = Math.abs(x) === 6 ? 2000 : VALOR[Math.abs(x)], vy = Math.abs(y) === 6 ? 2000 : VALOR[Math.abs(y)];
      if (vx > vy && vy > 100 && vx > VALOR[atacante]) m = { tema: 'espeto', casa: a, peca: Math.abs(x), alvos: [a, b] };
      else if (vy === 2000 && vx > 100) m = { tema: 'cravada', casa: a, peca: Math.abs(x), alvos: [a, b] };
      if (m) break;
    }
    if (!m && xeque && rei >= 0 && vitima > 1) m = { tema: 'solta', casa: alvo, peca: vitima };
    desfazer(p, l, u);
    return m;
  }
  const emMate = nota => Math.abs(nota) > MATE - 100 ? Math.ceil((MATE - Math.abs(nota)) / 2) : 0;
  function depoisDe(p, l, ms, prof) {               // nota de um lance para quem o fez, e a resposta esperada
    const u = fazer(p, l), r = lances(p).length ? melhor(p, ms, prof) : { nota: emXeque(p) ? -MATE : 0, linha: [] };
    desfazer(p, l, u);
    const nota = emMate(r.nota) || Math.abs(r.nota) === MATE ? r.nota - Math.sign(r.nota) : r.nota;   // mate fica um lance mais longe
    return { nota: -nota, resposta: r.linha[0] || 0 };
  }
  function analisar(fen, l, ms = 250) {
    const p = ler(fen), r = melhor(p, ms), bom = r.linha[0];
    if (bom === l) return { perda: 0 };
    const prof = Math.max(1, r.prof - 1), feito = depoisDe(p, l, ms * 1.5, prof), certo = depoisDe(p, bom, ms * 1.5, prof);
    const perda = certo.nota - feito.nota, base = { perda, bom, resposta: feito.resposta, nota: feito.nota, notaBoa: certo.nota };
    if (perda < 120) return base;
    // Posição já decidida dos dois jeitos: não ensina nada
    if (!(emMate(feito.nota) && feito.nota < 0 && certo.nota > -600) && (feito.nota > 600 || certo.nota < -600)) return { ...base, perda: 0 };
    if (feito.nota < 0 && emMate(feito.nota) && emMate(feito.nota) <= 3) return { ...base, tema: 'mateSofrido', lances: emMate(feito.nota), casa: p.lado > 0 ? p.rb : p.rp };
    if (certo.nota > 0 && emMate(certo.nota) && emMate(certo.nota) <= 3) return { ...base, tema: 'matePerdido', lances: emMate(certo.nota), casa: p.lado > 0 ? p.rp : p.rb };
    const entregou = feito.nota < avaliar(p) - 110;   // piorou em relação ao tabuleiro parado; senão, só deixou de ganhar algo
    let m = null;
    if (entregou && feito.resposta) {
      const tomou = Math.abs(p.b[para(l)]), moveu = Math.abs(p.b[de(l)]), u = fazer(p, l);
      m = motivo(p, feito.resposta);
      if (m && tomou && m.casa === para(l) && (m.tema === 'solta' || m.tema === 'troca')) m = VALOR[moveu] > VALOR[tomou] + 100 ? { tema: 'troca', casa: para(l), peca: moveu, por: tomou } : null;
      desfazer(p, l, u);
      if (m) return { ...base, ...m, quem: 'fox' };
      return { ...base, tema: 'outro', casa: para(l) };
    }
    m = motivo(p, bom);
    return m ? { ...base, ...m, quem: 'voce' } : { ...base, tema: 'outro', casa: para(l) };
  }
  // Na lição: o lance tentado é bom o bastante?
  function testar(fen, l, bom) {
    if (l === bom) return true;
    const p = ler(fen), a = depoisDe(p, bom, 300, 5), b = depoisDe(p, l, 300, 5);
    return a.nota - b.nota < 60;
  }

  return { INICIO, ler, escrever, chave, lances, gerar, fazer, desfazer, legalDepois, emXeque, fim, poucasPecas, jogar, analisar, testar, melhor, motivo, avaliar, de, para, promo, tipo, VALOR };
})();
if (typeof module !== 'undefined') module.exports = Xadrez;
// Como Web Worker: recebe { id, pedido, args } e devolve { id, r }
if (typeof WorkerGlobalScope !== 'undefined') self.onmessage = e => {
  const { id, pedido, args } = e.data;
  if (['jogar', 'analisar', 'testar'].includes(pedido)) self.postMessage({ id, r: Xadrez[pedido](...args) });
};
