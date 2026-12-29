'use strict';
// Botão de ônibus: ao apertar, consulta a SPTrans uma vez e compara as opções de viagem.
// As linhas, os pontos e os tempos a pé ficam só no aparelho. Chegam por um link #jornada=...,
// a parte do endereço que o navegador não envia ao servidor. Sem eles, o botão nem aparece.
//   { ida, volta: { titulo, coluna, opcoes: [
//       { linha: '0000-10', sentido, de, ate, pe, fim }                     ônibus direto
//       { metro: 4, minutos, primeiro, pe, fim, onibus: [[linha, sentido, de, ate]] } ] } }
// de e ate: códigos das paradas; pe: minutos até o embarque; fim: minutos depois de descer;
// minutos: da entrada de uma estação à saída da outra; primeiro: o metrô vem antes do ônibus.
const Jornada = (() => {
  const PONTE = 'https://script.google.com/macros/s/AKfycbwjnldb3iIMCURVx3Ntcduat6ZVfkJvPiNahIfFovYM5GSYDHSaBC1R73XQ1_4pr9d8/exec';   // a mesma do Monitor
  const DADOS = '../monitor-sp/dados/onibus/', CHAVE_CODIGOS = 'monitor-sp-onibus-codigos';
  const KMH = 17, DURA = 90000;                    // velocidade média quando falta previsão na descida
  const ROSA = '#ffa8d0', VERDE = '#7fe8d0', AMBAR = '#ffb040', CINZA = '#b5abc8', COR_METRO = { 4: '#fcc540' };

  // ---------- Configuração ----------
  const inteiro = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  const trechoOk = ([linha, sentido, de, ate]) => /^[0-9A-Z]{4}-\d{1,2}$/.test(linha) && [1, 2].includes(sentido) && inteiro(de, 1e12) && inteiro(ate, 1e12);
  const opcaoOk = o => inteiro(o.pe, 90) && inteiro(o.fim, 90) && (o.metro ? inteiro(o.metro, 30) && inteiro(o.minutos, 180) && Array.isArray(o.onibus) && o.onibus.length > 0 && o.onibus.length < 6 && o.onibus.every(trechoOk)
    : trechoOk([o.linha, o.sentido, o.de, o.ate]));
  const valida = c => !!c && ['ida', 'volta'].every(k => c[k] && typeof c[k].titulo === 'string' && typeof c[k].coluna === 'string' && Array.isArray(c[k].opcoes) && c[k].opcoes.length > 0 && c[k].opcoes.length < 9 && c[k].opcoes.every(opcaoOk));
  let cfg = Clima.ler('jornada'), estado = null, vez = 0;   // estado: { fase, ini, titulo, coluna, opcoes, notas }
  if (!valida(cfg)) cfg = null;
  function receberLink() {
    const m = /^#jornada=([\w-]+)$/.exec(location.hash);
    if (!m) return;
    history.replaceState(null, '', location.pathname + location.search);
    let nova = null;
    try { nova = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0)))); } catch { /* link cortado */ }
    if (valida(nova)) { cfg = nova; Clima.gravar('jornada', cfg); }
    estado = { fase: 'pronto', ini: Date.now(), titulo: valida(nova) ? 'Jornada salva neste aparelho' : 'O link da jornada veio incompleto', opcoes: [], notas: [valida(nova) ? 'Aperte o ônibus, embaixo, para consultar.' : 'Copie o link inteiro e abra de novo.'] };
  }
  const link = () => cfg && new URL('./', location.href).href + '#jornada=' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(cfg)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  // ---------- SPTrans ----------
  async function consultar(consulta, p) {
    const r = await fetch(`${PONTE}?${new URLSearchParams({ consulta, ...p })}`, { signal: AbortSignal.timeout(20000) });
    const d = await r.json();
    if (!r.ok || d?.erro) throw new Error(d?.erro || 'ponte ' + r.status);
    return d;
  }
  const arquivos = {};
  const dadosDe = l => arquivos[l] ||= fetch(`${DADOS}${l}.json`, { signal: AbortSignal.timeout(20000) }).then(r => { if (!r.ok) throw new Error(l); return r.json(); }).catch(e => { delete arquivos[l]; throw e; });
  async function codigosDe(linha) {
    let c = {}; try { c = JSON.parse(localStorage.getItem(CHAVE_CODIGOS)) || {}; } catch { /* vazio */ }
    if (c[linha]) return c[linha];
    const [letreiro, tipo] = linha.split('-'), achados = {};
    for (const l of await consultar('Linha/Buscar', { termosBusca: letreiro })) if (l.lt === letreiro && String(l.tl) === tipo) achados[l.sl] = l.cl;
    if (!Object.keys(achados).length) throw new Error('linha não encontrada');
    try { localStorage.setItem(CHAVE_CODIGOS, JSON.stringify({ ...c, [linha]: achados })); } catch { /* sem espaço */ }
    return achados;
  }
  const emMin = (hhmm, agora) => { const [h, m] = hhmm.split(':').map(Number), v = h * 60 + m; return v < agora - 720 ? v + 1440 : v; };
  // Hora prevista de cada ônibus na parada: Map(prefixo -> minutos)
  async function previsoes(codigos, parada, agora) {
    const r = new Map();
    for (const d of await Promise.all(codigos.map(cl => consultar('Previsao', { codigoParada: parada, codigoLinha: cl }))))
      for (const l of d.p?.l || []) for (const v of l.vs || []) r.set(String(v.p), emMin(v.t, agora));
    return r;
  }
  // A SPTrans às vezes não dá previsão para ônibus que estão na rua. Aí a hora sai da distância que falta
  // pelo trajeto. Onde ele passa duas vezes perto do mesmo lugar (circular, corredor), vale a passagem claramente mais
  // próxima; se não der para distinguir, o ônibus fica de fora.
  function noTrajeto(s, [x, y], raio) {
    if (!s.pts) { s.pts = []; for (let i = 0, a = 0, b = 0; i < s.t.length; i += 2) { a += s.t[i]; b += s.t[i + 1]; s.pts.push([a / 1e5, b / 1e5]); } }
    const achados = []; let km = 0, perto = null;
    for (let i = 1; i < s.pts.length; i++) {
      const ax = (s.pts[i - 1][0] - x) * 102, ay = (s.pts[i - 1][1] - y) * 110.9, dx = (s.pts[i][0] - x) * 102 - ax, dy = (s.pts[i][1] - y) * 110.9 - ay;
      const n = Math.hypot(dx, dy), f = n ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (n * n))) : 0, fora = Math.hypot(ax + f * dx, ay + f * dy);
      if (fora > raio) perto = null;
      else if (!perto) achados.push(perto = { km: km + f * n, fora });
      else if (fora < perto.fora) { perto.km = km + f * n; perto.fora = fora; }
      km += n;
    }
    return achados;
  }
  function passagem(s, lugar, raio) {
    const [a, b] = noTrajeto(s, lugar, raio).sort((x, y) => x.fora - y.fora);
    return a && (!b || b.fora - a.fora > .015) ? a.km : null;
  }
  async function pelaPosicao(s, codigos, parada, agora) {
    const r = new Map(), ponto = passagem(s, [parada[3], parada[4]], .08);
    if (ponto === null) return r;
    for (const d of await Promise.all(codigos.map(cl => consultar('Posicao/Linha', { codigoLinha: cl })))) for (const v of d.vs || []) {
      const onde = passagem(s, [v.px, v.py], .1), falta = onde > .15 ? ponto - onde : 0,   // no começo do trajeto, está parado no terminal
        idade = (Date.now() - new Date(v.ta)) / 60000;
      if (falta > .05 && idade < 10) { const m = Math.round(falta / KMH * 60 - idade); if (m >= 0 && m <= 45) r.set(String(v.p), agora + m); }
    }
    return r;
  }
  // Tudo o que se sabe de um trecho: horários nas duas paradas, duração estimada e intervalo da tabela
  async function trecho([linha, sentido, de, ate], agora) {
    const [d, c] = await Promise.all([dadosDe(linha), codigosDe(linha)]);
    const s = d.s.find(x => x.sl === sentido) || d.s[0], codigos = d.s.length === 1 ? Object.values(c) : [c[sentido]].filter(Boolean);   // circular: um trajeto, dois códigos
    const i = s.p.findIndex(p => p[0] === de), k = s.p.findIndex((p, n) => n > i && p[0] === ate);
    if (i < 0 || k < 0) throw new Error('parada fora do trajeto');
    let km = 0; for (let n = i + 1; n <= k; n++) km += Math.hypot((s.p[n][3] - s.p[n - 1][3]) * 102, (s.p[n][4] - s.p[n - 1][4]) * 110.9) * 1.1;
    const semana = (new Date(Clima.dia() + 'T12:00').getDay() + 6) % 7, roda = s.dias[semana] === '1';
    const [la, lb] = roda ? await Promise.all([previsoes(codigos, de, agora), previsoes(codigos, ate, agora)]) : [new Map(), new Map()];
    const estimado = roda && !la.size ? await pelaPosicao(s, codigos, s.p[i], agora).catch(() => la) : la;
    return { linha: linha.split('-')[0], roda, incerto: estimado !== la, intervalo: roda ? s.freq[Math.floor(agora / 60) % 24] : 0, dura: Math.max(2, Math.round(km / KMH * 60)), la: estimado, lb };
  }
  // Quem pega o ônibus no ponto a partir de `desde`: [{ sai, chega, aprox }]
  function embarques(t, desde) {
    return [...t.la].filter(([, sai]) => sai >= desde).map(([p, sai]) => { const b = t.lb.get(p), certo = b > sai && !t.incerto; return { sai, incerto: t.incerto, chega: certo ? b : sai + t.dura, aprox: !certo }; });
  }

  // ---------- Conta da viagem ----------
  async function calcular(lado, agora) {
    const opcoes = [], notas = [], diretas = lado.opcoes.filter(o => !o.metro), semPrevisao = [];
    let falhas = 0, rodam = 0, previstos = 0;
    const tentar = async x => { try { const t = await trecho(x, agora); rodam += t.roda; previstos += t.la.size + t.lb.size; return t; } catch { falhas++; return null; } };
    const doDireto = Promise.all(diretas.map(async o => {
      const t = await tentar([o.linha, o.sentido, o.de, o.ate]); if (!t) return;
      const es = embarques(t, agora + o.pe);
      for (const e of es) opcoes.push({ selos: [[t.linha]], sai: e.sai, incerto: e.incerto, saia: e.sai - o.pe, chega: e.chega + o.fim, aprox: e.aprox });
      if (!es.length && t.roda) semPrevisao.push(t);
    }));
    const doMetro = Promise.all(lado.opcoes.filter(o => o.metro).map(async o => {
      const s = Cidade.linha(o.metro), selo = ['Metrô', COR_METRO[o.metro] || '#c9c2d6'];
      if (s && ['grave', 'atencao', 'encerrada'].includes(s.nivel)) { notas.push(`Linha ${o.metro}: ${s.texto.toLowerCase()}. Metrô fora da conta.`); return; }
      const achados = (await Promise.all(o.onibus.map(async x => {
        const t = await tentar(x); if (!t || !t.roda) return [];
        const tabela = t.intervalo ? Math.ceil(t.intervalo / 2) : 0;
        if (o.primeiro) {                          // no terminal a SPTrans não prevê a saída: vale a hora em que o ônibus passa na descida
          const noTerminal = agora + o.pe + o.minutos, cedo = noTerminal + t.dura - 1, b = Math.min(...[...t.lb.values()].filter(v => v >= cedo));
          if (b < Infinity || tabela) return [{ selos: [selo, [t.linha]], saia: agora, chega: (b < Infinity ? Math.min(b, tabela ? cedo + 1 + 2 * tabela : b) : noTerminal + tabela + t.dura) + o.fim, aprox: true }];
          return [];
        }
        const es = embarques(t, agora + o.pe).map(e => ({ selos: [[t.linha], selo], sai: e.sai, incerto: e.incerto, saia: e.sai - o.pe, chega: e.chega + o.minutos + o.fim, aprox: true }));
        return es.length || !tabela ? es : [{ selos: [[t.linha], selo], saia: agora, chega: agora + o.pe + tabela + t.dura + o.minutos + o.fim, aprox: true }];
      }))).flat().sort((a, b) => a.chega - b.chega);
      if (achados.length) opcoes.push(achados[0]);
    }));
    await Promise.all([doDireto, doMetro]);
    opcoes.sort((a, b) => a.chega - b.chega || b.saia - a.saia);
    if (falhas) notas.push(falhas > 1 && !rodam ? 'A SPTrans não respondeu. Tente de novo.' : 'Parte das linhas não respondeu.');
    else if (!rodam) notas.push('Suas linhas não circulam hoje.');
    else if (!previstos) notas.push('Nenhum ônibus com previsão. Hoje é feriado?');
    if (semPrevisao.length && previstos) {
      const t = semPrevisao[0];
      notas.push(semPrevisao.length > 1 || !t.intervalo ? `Sem previsão agora: ${semPrevisao.map(x => x.linha).join(', ')}` : `${t.linha} sem previsão. Na tabela, a cada ${t.intervalo} min.`);
    }
    return { opcoes: opcoes.slice(0, 3), notas };
  }
  async function pedir() {
    if (!cfg || estado?.fase === 'lendo') return;
    const agora = Clima.minutos(), lado = agora < 720 ? cfg.ida : cfg.volta, minha = ++vez;   // de manhã, a ida; depois do meio-dia, a volta
    estado = { fase: 'lendo', ini: Date.now(), titulo: 'Consultando a SPTrans' };
    let r; try { r = await calcular(lado, agora); } catch { r = { opcoes: [], notas: ['Não deu para consultar agora.'] }; }
    if (minha === vez && estado) estado = { fase: 'pronto', ini: Date.now(), titulo: lado.titulo, coluna: lado.coluna, agora, ...r };
  }
  function fechar() { vez++; estado = null; }
  const aberta = () => { if (estado?.fase === 'pronto' && Date.now() - estado.ini > DURA) estado = null; return !!estado; };

  // ---------- Desenho ----------
  const IX = 984; let IY = 2072, SOBE = -330;      // no celular; na mesa, app.js ajusta ao recorte
  function enquadrar(desce, pe) { IY = 1838 + 234 * pe; SOBE = desce - 330; }
  const hora = m => `${Math.floor(m / 60) % 24}:${String(Math.round(m) % 60).padStart(2, '0')}`;
  function letra(c, txt, x, y, tam, cor, peso = 500, lado = 'left', larg) { c.font = `${peso} ${tam}px Outfit,sans-serif`; c.fillStyle = cor; c.textAlign = lado; c.textBaseline = 'middle'; c.fillText(txt, x, y, larg); }
  function selo(c, x, y, txt, cor) {
    c.font = '600 46px Outfit,sans-serif'; const w = Math.max(140, c.measureText(txt).width + 34);
    caixa(c, x, y - 36, w, 72, 18, cor || '#4b4063'); letra(c, txt, x + w / 2, y + 2, 46, cor ? '#1a1420' : '#fff', 600, 'center'); return x + w;
  }
  function quebrar(c, txt, larg) { const r = ['']; for (const p of txt.split(' ')) { const n = (r[r.length - 1] + ' ' + p).trim(); if (c.measureText(n).width > larg) r.push(p); else r[r.length - 1] = n; } return r; }
  function icone(c, P, sobre) {
    if (!cfg) return;
    const forte = sobre || estado, cor = forte ? ROSA : css(mix(P.luz, '#ffffff', .35));
    c.save(); c.translate(IX, IY); c.globalAlpha = forte ? 1 : .5;
    if (forte) oval(c, 0, 0, 52, 52, 'rgba(255,168,208,.18)');
    c.scale(1.3, 1.3); c.strokeStyle = c.fillStyle = cor; c.lineWidth = 5; c.lineJoin = 'round';
    c.beginPath(); c.roundRect(-21, -23, 42, 40, 9); c.moveTo(-21, 1); c.lineTo(21, 1); c.stroke();
    for (const k of [-11, 11]) { oval(c, k, 9, 3.4, 3.4, cor); c.fillRect(k - 4, 18, 8, 8); }
    c.restore();
  }
  function cartao(c) {
    if (!aberta()) return;
    const e = estado, k = Math.min(1, (Date.now() - e.ini) / 400), lendo = e.fase === 'lendo', A = 136;
    c.save(); c.translate(0, SOBE); if (!lendo) c.globalAlpha = .35 + .65 * (1 - (1 - k) ** 3);
    c.font = '400 42px Outfit,sans-serif'; const notas = (e.notas || []).flatMap(n => quebrar(c, n, 850)), n = e.opcoes?.length || 0;
    caixa(c, 60, 474, 960, 116 + n * A + (notas.length ? notas.length * 52 + 20 : 0), 36, 'rgba(18,14,30,.92)');
    oval(c, 114, 532, 12, 12, ROSA); letra(c, e.titulo + (lendo ? '.'.repeat(1 + (Date.now() / 350 | 0) % 3) : ''), 142, 534, 44, ROSA, 500, 'left', 620);
    if (n) letra(c, e.coluna, 966, 534, 40, CINZA, 400, 'right');
    for (let i = 0; i < n; i++) {
      const o = e.opcoes[i], y = 636 + i * A;
      if (!i) caixa(c, 82, y - 62, 916, 124, 26, 'rgba(127,232,208,.13)');
      let f = 104 - 30;
      o.selos.forEach(([txt, cor], j) => {
        if (j) { c.strokeStyle = CINZA; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(f + 11, y - 9); c.lineTo(f + 20, y); c.lineTo(f + 11, y + 9); c.stroke(); }
        f = selo(c, f + 30, y, txt, cor);
      });
      letra(c, o.saia <= e.agora ? 'saia agora' : `saia ${hora(o.saia)}`, f + 24, o.sai ? y - 22 : y + 2, 48, '#fff');
      if (o.sai) letra(c, `passa ${o.incerto ? '~' : ''}${hora(o.sai)}`, f + 24, y + 28, 40, CINZA, 400);
      letra(c, (o.aprox ? '~' : '') + hora(o.chega), 972, y + 2, i ? 60 : 72, i ? '#fff' : VERDE, 500, 'right');
    }
    notas.forEach((l, i) => letra(c, l, 104, 604 + n * A + i * 52, 42, AMBAR, 400));
    c.restore();
  }
  receberLink(); addEventListener('hashchange', receberLink);
  return { pedir, fechar, enquadrar, aberta, icone, cartao, link, dentro: (x, y) => !!cfg && Math.hypot(x - IX, y - IY) < 76,
    pose: () => !aberta() ? '' : estado.fase === 'lendo' ? 'pesquisar' : 'relaxar', resultado: () => estado };
})();
