'use strict';
// O Fox na mesa: rotina, roupas, avisos e o desenho de cada quadro.
(() => {
  const $ = i => document.getElementById(i), qs = new URLSearchParams(location.search), DEBUG = qs.has('debug');
  const teste = (k, lista) => DEBUG && lista.includes(qs.get(k)) ? qs.get(k) : null;
  const MIN = 60000;
  // Na janelinha do computador (janela.html) aparece um recorte da cena, que acompanha o formato da janela (enquadrar).
  const MESA = document.body.classList.contains('mesa');
  // desce: quanto os cartões descem para ficar no alto do recorte; pe: 0 com o relógio pequeno sobre a mesa, 1 com o do celular
  const enq = { desce: 0, pe: 1, larg: 0 };
  const quadroEl = $('tela'), c = quadroEl.getContext('2d', { alpha: false });
  if (DEBUG) addEventListener('error', e => { $('debug').hidden = false; $('debug').textContent += `\nERRO ${e.message} ${e.lineno}`; });

  // ---------- Configuração (toque longo) ----------
  const PADRAO = { ini: '22:00', fim: '07:00', noticias: true, metro: true };
  const salvo = Clima.ler('config') || {}, config = {};
  for (const k in PADRAO) config[k] = typeof salvo[k] === typeof PADRAO[k] ? salvo[k] : PADRAO[k];
  for (const k of ['ini', 'fim']) if (!/^\d\d:\d\d$/.test(config[k])) config[k] = PADRAO[k];
  const emMin = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
  function silencio() {
    const m = Clima.minutos(), i = emMin(config.ini), f = emMin(config.fim);
    return i < f ? m >= i && m < f : i > f ? m >= i || m < f : false;
  }

  // ---------- Rotina: o que ele faz quando nada acontece ----------
  const madrugada = () => Clima.minutos() < 360;
  let acordadoAte = 0;
  const POSES = {                                  // peso de cada pose por período
    manha: { pesquisar: 3, concentrar: 2, cafe: 4, livro: 1, janela: 2 },
    tarde: { pesquisar: 4, concentrar: 4, cafe: 1, livro: 1, janela: 2, relaxar: 1 },
    noite: { pesquisar: 2, concentrar: 1, livro: 3, janela: 3, relaxar: 4 },
  };
  const periodo = () => { const m = Clima.minutos(); return m < 360 || m >= 1080 ? 'noite' : m < 720 ? 'manha' : 'tarde'; };
  let pose = 'pesquisar', trocaEm = 0;
  function rotina(agora) {
    if (agora < trocaEm) return;
    const pesos = { ...POSES[periodo()] };
    if (chovendo()) pesos.janela += 3;             // chuva é boa de olhar
    delete pesos[pose];
    let r = Math.random() * Object.values(pesos).reduce((a, b) => a + b, 0);
    for (const k in pesos) if ((r -= pesos[k]) < 0) { pose = k; break; }
    trocaEm = agora + (DEBUG && qs.has('rapido') ? 6000 : (4 + 4 * Math.random()) * MIN);
  }
  function acaoAgora() {
    return teste('acao', Object.keys(ALVOS)) || Jornada.pose() || (Diagnostico.aberta() ? 'pesquisar' : '') || (aviso ? aviso.pose : madrugada() && Date.now() > acordadoAte ? 'dormir' : pose);
  }

  // ---------- Clima, luz e época ----------
  const chovendo = () => ['garoa', 'chuva', 'tempestade'].includes(Clima.agora().tipo);
  // O nascer e o pôr do sol de verdade, encaixados na escala de luz da cena (6h06 e 18h18).
  function horaDaLuz(m, nasce, poe) {
    const A = 366, B = 1098;
    if (m < nasce) return m / nasce * A / 60;
    if (m < poe) return (A + (m - nasce) / (poe - nasce) * (B - A)) / 60;
    return Math.min(23.99, (B + (m - poe) / (1440 - poe) * (1440 - B)) / 60);
  }
  function epoca() {
    const mes = Clima.dia().slice(5, 7);
    return teste('epoca', ['comum', 'junho', 'natal']) || (mes === '06' ? 'junho' : mes === '12' ? 'natal' : 'comum');
  }

  // ---------- Roupa e cabelo ----------
  // A roupa varia pelo dia e pelo período,
  // sempre igual para a mesma data; o tempo lá fora manda mais que o sorteio.
  const sorte = s => { let h = 2166136261; for (const x of s) h = Math.imul(h ^ x.charCodeAt(0), 16777619); return rng(h)(); };
  const sortear = (lista, s) => lista[sorte(s) * lista.length | 0];
  // Cabelo: um por dia, os três com a mesma chance e nunca o mesmo da véspera. Cada dia parte do anterior.
  const PENTEADOS = ['baguncado', 'topete', 'coque'], cabeloDe = { dia: '', nome: '' };
  function cabeloDoDia(dia) {
    if (cabeloDe.dia === dia) return cabeloDe.nome;
    let i = 0;
    for (let d = Date.UTC(2026, 0, 1), fim = Date.parse(dia); d <= fim; d += 1440 * MIN)
      i = (i + (sorte(new Date(d).toISOString().slice(0, 10) + 'cabelo') < .5 ? 1 : 2)) % 3;
    cabeloDe.dia = dia; return cabeloDe.nome = PENTEADOS[i];
  }
  function visual() {
    const w = Clima.agora(), dia = Clima.dia(), id = dia + periodo(), t = w.sens;
    const cabelo = cabeloDoDia(dia);
    const m = Clima.minutos(), mes = dia.slice(5, 7), festa = mes === '12' ? ['natalino', 'natalino'] : mes === '06' ? ['junina', 'junina'] : [];
    const roupa = chovendo() ? 'capa'
      : m >= 1320 || m < 360 ? 'pijama'
      : /-12-2[45]$/.test(dia) ? 'natalino' : /-06-24$/.test(dia) ? 'junina'
      : t >= 30 ? sortear(['uniforme', 'explorador', 'florida', 'florida', ...festa], id)
      : t <= 17 ? sortear(['sueter', 'moletom', 'casaco', 'casaco', ...festa], id)
      : sortear(['sueter', 'sueter', 'cardiga', 'moletom', 'uniforme', 'explorador', 'jeans', 'marinheiro', 'jardineira', 'bomber', ...festa], id);
    return [teste('roupa', Object.keys(ROUPAS)) || roupa, teste('cabelo', Object.keys(CABELOS)) || cabelo];
  }
  let vestido = visual(), anterior = vestido, vestidoEm = 0, trocaDeRoupa = 0;
  vestir(...vestido);
  function conferirRoupa(agora) {                  // no máximo uma troca a cada 20 min, com passagem suave
    const v = visual();
    if (agora - vestidoEm < 20 * MIN && vestidoEm && v[0] !== 'capa') return;   // começou a chover: não espera
    if (v.join() === vestido.join()) return;
    anterior = vestido; vestido = v; vestidoEm = agora; trocaDeRoupa = agora; vestir(...v);
  }

  // ---------- Avisos: só quando algo acontece ----------
  const CORES = { noticia: '#7fe8d0', alerta: '#ffb040', agora: '#ffa8d0' };
  let aviso = null, saindo = null, livreEm = 0, testado = false;
  function mostrar(tipo, titulo, texto, op = {}) {
    saindo = null;
    aviso = { tipo, titulo, texto, fonte: op.fonte || '', pose: op.pose || (tipo === 'agora' ? 'pesquisar' : tipo), ini: Date.now(), ate: Date.now() + (op.dura || 45) * 1000 };
    if (tipo !== 'agora') tituloDaJanela(aviso);
  }
  // Na mesa, o aviso também aparece no título da janela.
  function tituloDaJanela(v) { if (!MESA) return; const t = v ? `● ${v.titulo} · Fox` : 'Fox'; try { document.title = t; if (parent !== window) parent.document.title = t; } catch { /* outra origem */ } }
  function fechar() { tituloDaJanela(null); saindo = aviso; saindo.foi = Date.now(); aviso = null; livreEm = Date.now() + 20000; }
  const foraDoNormal = () => [...Radar.problemas(), ...Cidade.problemas()];   // o risco com chuva forte vem primeiro
  function procurarAvisos() {
    if (Jornada.aberta() || Diagnostico.aberta()) return;   // um cartão por vez
    if (aviso) { if (Date.now() > aviso.ate) fechar(); return; }
    if (DEBUG && qs.has('noticia') && !testado) { const a = Noticias.proximaNoticia(true); if (a) { testado = true; mostrar('noticia', a.titulo, a.texto, a); } return; }
    if (Date.now() < livreEm || madrugada() && !(DEBUG && qs.has('alerta'))) return;
    const r = Radar.proximoAviso();                 // vale também no horário de só avisos do tempo
    if (r) return mostrar('alerta', r.titulo, r.texto, { dura: 120 });
    const w = Clima.proximoAviso();
    if (w) return w.id === 'sol' ? mostrar('agora', 'Pôr do sol', w.texto, { pose: 'janela', dura: 60 }) : mostrar('alerta', 'Tempo', w.texto, { dura: 90 });
    if (silencio()) return;
    const p = Cidade.proximoAviso(config.metro);
    if (p) return mostrar('alerta', p.titulo, p.texto, { dura: 90 });
    if (!config.noticias) return;
    const n = Noticias.proximaOcorrencia() || Noticias.proximaNoticia();
    if (n) mostrar('noticia', n.titulo, n.texto, { fonte: n.fonte, dura: n.forte ? 90 : 45 });
  }
  const CEU = { sol: 'céu limpo', nublado: 'nublado', garoa: 'garoa', chuva: 'chuva', tempestade: 'tempestade' };
  function mostrarResumo() {
    const w = Clima.agora(), p = [], fora = foraDoNormal().map(x => x.curto);
    if (w.temp !== undefined) p.push(`${Math.round(w.temp)}°, sensação de ${Math.round(w.sens)}°, ${CEU[w.tipo]}`);
    if (Cidade.resumoMetro()) p.push(Cidade.resumoMetro());
    for (const f of fora.slice(0, 3)) p.push(f[0].toUpperCase() + f.slice(1));
    if (fora.length > 3) p.push(`E mais ${fora.length - 3}`);
    mostrar('agora', w.velho ? `Às ${w.hora}` : 'Agora', p.join('\n') || 'Ainda sem dados da cidade', { dura: 12, pose: madrugada() ? 'pesquisar' : pose });
  }
  function rodape() {
    const w = Clima.agora(), fora = foraDoNormal(), p = [];
    if (w.temp !== undefined) p.push(`${Math.round(w.temp)}°${w.velho ? ` às ${w.hora}` : ''}`);
    if (fora.length) p.push(fora.length > 1 ? `${fora.length} pontos de atenção` : fora[0].curto);
    else if (chovendo()) p.push(CEU[w.tipo]);
    else if (Cidade.temDados()) p.push('cidade tranquila');
    else if (w.temp !== undefined) p.push(CEU[w.tipo]);
    return p.join('   ·   ') || (w.falhou ? 'sem conexão com a cidade' : 'procurando a cidade');
  }

  // ---------- Bateria: só aparece fora da tomada ----------
  let bateria = null;
  if (DEBUG && qs.has('bateria')) bateria = { level: +qs.get('bateria') / 100, charging: false };
  else if (navigator.getBattery) navigator.getBattery().then(b => { bateria = b; }).catch(() => {});

  // ---------- Telas ----------
  const Y0 = 640, H0 = 1300;                       // faixa em que o Fox se mexe
  let cidade, quarto, aux, aux2, fx, rim, antiga, chaveLuz = '', chaveQuarto = '', P, Pa, Pb;
  // Camada pintada poucas vezes: guarda a versão anterior e passa de uma para a outra aos poucos.
  const camada = () => ({ a: tela(1080, 2340), b: tela(1080, 2340), ini: 0, dura: 0 });
  const quanto = m => m.dura ? sobe((Date.now() - m.ini) / m.dura / 1000) : 1;
  function repintar(m, dura, pintar) {
    const k = quanto(m);
    if (k < 1) { const g = m.a.getContext('2d'); g.globalAlpha = k; g.drawImage(m.b, 0, 0, 1080, 2340); g.globalAlpha = 1; } else [m.a, m.b] = [m.b, m.a];
    const g = m.b.getContext('2d'); g.clearRect(0, 0, 1080, 2340); pintar(g); m.ini = Date.now(); m.dura = dura;
  }
  function estampar(m) { const k = quanto(m); if (k < 1) c.drawImage(m.a, 0, 0, 1080, 2340); c.globalAlpha = k; c.drawImage(m.b, 0, 0, 1080, 2340); c.globalAlpha = 1; }
  function preparar(q) {
    Q = q; chaveLuz = chaveQuarto = '';
    quadroEl.width = Math.round(1080 * Q); quadroEl.height = Math.round(2340 * Q); c.scale(Q, Q);
    cidade = camada(); quarto = camada(); [aux, aux2] = [0, 0].map(() => tela(1080, 2340)); [fx, rim, antiga] = [0, 0, 0].map(() => tela(1080, H0));
  }
  // Escurece o que está dentro do quarto e acende a borda virada para a janela.
  function iluminar(cv, bordas, h, y0, P, ligada, al, forca = 1) {
    const g = cv.getContext('2d'), b = bordas.getContext('2d'), w = 1080, cor = mix(P.luz, '#ffffff', .15);
    const tom = b.createLinearGradient(0, 1340 - y0, 0, 1560 - y0); tom.addColorStop(0, css(cor)); tom.addColorStop(1, css(cor, forca < 1 ? .4 : 1));   // no Fox, a luz enfraquece na barriga
    b.globalCompositeOperation = 'copy'; b.drawImage(cv, 0, 0, w, h);
    b.globalCompositeOperation = 'source-in'; b.fillStyle = tom; b.fillRect(0, 0, w, h);
    b.globalCompositeOperation = 'destination-out'; b.globalAlpha = .62; b.drawImage(cv, -3, 4, w, h); b.globalAlpha = 1; b.drawImage(cv, -7, 10, w, h);
    g.globalCompositeOperation = 'source-atop';
    const f = forca * (.1 + .42 * P.noite + .05 * P.encoberto), s = g.createLinearGradient(0, 700 - y0, 0, 1920 - y0);
    s.addColorStop(0, `rgba(12,10,34,${f * .75})`); s.addColorStop(1, `rgba(12,10,34,${f + .22})`); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = css(P.luz, .1); g.fillRect(0, 0, w, h);
    if (ligada > .02) brilho(g, 780, 1450 - y0, 560, mix('#58e0d8', '#ffa030', al), (.1 + .32 * P.noite) * ligada);
    g.globalAlpha = .8; g.drawImage(bordas, 0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  // Parado: só é repintado quando a luz, o tempo ou a ação mudam, e sempre com passagem suave.
  function cenario(acao) {
    const w = Clima.agora(), m = Clima.minutos();
    const clima = chovendo() ? 'chuva' : w.tipo === 'nublado' ? 'nublado' : 'limpo', gotas = { garoa: 50, tempestade: 200 }[w.tipo] || 120;
    const luz = [m / 3 | 0, w.nasce, w.poe, clima, gotas].join(), sala = [luz, acao === 'dormir', acao === 'alerta', fonte].join();
    let dura = .9;
    if (luz !== chaveLuz) {
      const novo = luzDe(horaDaLuz(m, w.nasce, w.poe), clima, gotas);
      dura = !chaveLuz ? 0 : novo.clima !== Pb.clima || novo.gotas !== Pb.gotas ? 6 : Math.abs(novo.h - Pb.h) > .2 ? 2 : 30;
      Pa = P || novo; Pb = novo; chaveLuz = luz; repintar(cidade, dura, g => pintarCidade(g, Pb));
    }
    if (sala !== chaveQuarto) {
      if (!chaveQuarto) dura = 0;
      chaveQuarto = sala;
      const g = aux.getContext('2d'); g.clearRect(0, 0, 1080, 2340); pintarMoveis(g); iluminar(aux, aux2, 2340, 0, Pb, +(acao !== 'dormir'), +(acao === 'alerta'));
      repintar(quarto, dura, q => { pintarQuarto(q, Pb); q.drawImage(aux, 0, 0, 1080, 2340); });
    }
    const k = quanto(cidade); P = k < 1 ? entreCeus(Pa, Pb, k) : Pb;
  }
  function enfeites(t, ep) {
    if (ep === 'comum') return;
    const curva = u => [40 + 1000 * u, 100 + 44 * Math.sin(Math.PI * (u * 3 % 1))];
    c.strokeStyle = '#2a2438'; c.lineWidth = 4; c.beginPath(); for (let i = 0; i <= 90; i++) c.lineTo(...curva(Math.min(.9999, i / 90))); c.stroke();
    for (let i = 0; i < 18; i++) {
      const [x, y] = curva((i + .5) / 18);
      if (ep === 'natal') { const l = sobe(.75 + .8 * Math.sin(t * 1.7 + i * 1.9)); brilho(c, x, y + 12, 44, NATAL[i % 4], .55 * l); oval(c, x, y + 12, 9, 13, css(mix(NATAL[i % 4], '#181424', .6 * (1 - l)))); }
      else { const b = Math.sin(t * 1.4 + i) * 3; forma(c, `M${x - 20} ${y} H${x + 20} L${x + 20 + b} ${y + 52} L${x + b} ${y + 34} L${x - 20 + b} ${y + 52}Z`, css(mix(['#ff5f5a', '#ffd04a', '#4ab0f0', '#58c878', '#ff80b8'][i % 5], '#141024', P.noite * .3))); }
    }
  }
  function linhas(txt, larg) { const r = ['']; for (const p of txt.split(' ')) { const n = (r[r.length - 1] + ' ' + p).trim(); if (c.measureText(n).width > larg) r.push(p); else r[r.length - 1] = n; } return r; }
  function cartao() {
    if (saindo && Date.now() - saindo.foi > 450) saindo = null;
    const v = aviso || saindo; if (!v) return;
    const k = Math.min(1, (Date.now() - v.ini) / 600), e = (1 - (1 - k) ** 3) * (aviso ? 1 : 1 - sobe((Date.now() - v.foi) / 450)), cor = CORES[v.tipo];
    c.save(); c.globalAlpha = e; c.translate(0, enq.desce - 30 * (1 - e)); c.font = '500 54px Outfit,sans-serif';
    const L = v.texto.split('\n').flatMap(l => linhas(l, 780)), h = 128 + L.length * 66 + (v.fonte ? 52 : 0);
    caixa(c, 96, 136, 888, h, 36, 'rgba(18,14,30,.88)'); oval(c, 152, 192, 11, 11, cor);
    c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = cor; c.font = '500 36px Outfit,sans-serif'; c.fillText(v.titulo, 180, 194, 760);
    c.fillStyle = '#fff'; c.font = '500 54px Outfit,sans-serif'; L.forEach((l, i) => c.fillText(l, 140, 262 + i * 66, 800));
    if (v.fonte) { c.fillStyle = '#b5abc8'; c.font = '400 34px Outfit,sans-serif'; c.fillText(v.fonte, 140, 262 + L.length * 66 - 2, 800); }
    c.restore();
  }
  function relogio() {
    const s = c.createLinearGradient(0, 1800, 0, 1922); s.addColorStop(0, 'rgba(12,10,18,0)'); s.addColorStop(1, '#0c0a12');
    c.fillStyle = s; c.fillRect(0, 1800, 1080, 160); c.fillStyle = '#0c0a12'; c.fillRect(0, 1959, 1080, 381);
    const m = Clima.minutos(), lz = mix(P.luz, '#ffffff', .35), dois = v => String(v).padStart(2, '0');
    if (MESA) {                                    // no pé do recorte: pequeno, crescendo até o do celular nas janelas altas
      const k = enq.pe;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = css(lz); c.font = `200 ${120 + 70 * k}px Outfit,sans-serif`; c.fillText(`${dois(m / 60 | 0)}:${dois(m % 60)}`, 540, 1832 + 236 * k);
      c.font = `400 ${40 + 2 * k}px Outfit,sans-serif`; c.fillStyle = css(lz, .8); c.fillText(rodape(), 540, 1912 + 300 * k, 960);
      return;
    }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = css(lz); c.font = '200 190px Outfit,sans-serif'; c.fillText(`${dois(m / 60 | 0)}:${dois(m % 60)}`, 540, 2068);
    c.font = '400 42px Outfit,sans-serif'; c.fillStyle = css(lz, .75); c.fillText(rodape(), 540, 2212, 960);
    if (bateria && !bateria.charging) { c.font = '400 34px Outfit,sans-serif'; c.fillStyle = bateria.level <= .2 ? '#ffb040' : css(lz, .5); c.fillText(`fora da tomada, ${Math.round(bateria.level * 100)}%`, 540, 2278, 960); }
  }

  // ---------- Trem: de vez em quando, e só no horário em que a CPTM circula ----------
  const TREM_CADA = DEBUG && qs.has('trem') ? 18 : 360;   // em segundos de animação, de uma entrada à outra
  let tremEm = TREM_CADA === 360 ? 60 : 1, tremIda = 1;
  function tremAgora(t) {
    if (t < tremEm) return null;
    const s = t - tremEm, m = Clima.minutos();
    if (s < TREM_DURA && (s > 1 || m >= 240)) return { s, ida: tremIda };
    tremIda = 1 - tremIda; tremEm += TREM_CADA;
    return null;
  }

  // ---------- Quadro ----------
  let tempo = 0, fonte = 0, fala = 0, veu = null;
  function desenhar(t, dt) {
    const A = acaoAgora(), ep = epoca(), agora = Date.now();
    mover(A, dt); cenario(A);
    const lig = Math.min(1, Math.max(0, Est.liga)), al = Math.min(1, Math.max(0, Est.al));
    estampar(cidade);
    c.save(); c.beginPath(); c.rect(JAN.x, JAN.y, JAN.w, JAN.h); c.clip(); vidaDaCidade(c, P, t, tremAgora(t)); c.restore();
    estampar(quarto); enfeites(t, ep); telaDoMonitor(c, t, lig, al);
    brilho(c, 760, 1450, 420, mix('#58e0d8', '#ffa030', al), (.05 + .16 * P.noite) * lig);
    const falando = aviso && aviso.tipo !== 'agora' && Cena.desde > 1 && agora - aviso.ini < 9000 || DEBUG && qs.has('fala');
    fala += (+!!falando - fala) * (1 - Math.exp(-dt * 8));
    const o = { epoca: ep, boca: fala * Math.max(0, .45 + .4 * Math.sin(t * 9) + .3 * Math.sin(t * 5.3) - .25 * Math.sin(t * 2.1)) };
    const vestirFox = cv => { const g = cv.getContext('2d'); g.clearRect(0, 0, 1080, H0); g.save(); g.translate(0, -Y0); fox(g, t, o); g.restore(); iluminar(cv, rim, H0, Y0, P, lig, al, .55); };
    vestirFox(fx); c.drawImage(fx, 0, Y0, 1080, H0);
    const troca = (agora - trocaDeRoupa) / 1400;
    if (troca < 1) {                               // a roupa anterior se mexe junto enquanto some
      vestir(...anterior); vestirFox(antiga); vestir(...vestido);
      c.globalAlpha = 1 - sobe(troca); c.drawImage(antiga, 0, Y0, 1080, H0); c.globalAlpha = 1;
    }
    // as pontas das antenas têm luz própria
    c.save(); naCabeca(c);
    for (const l of K.antenas.keys()) {
      const [x, y] = pontaDaAntena(l, t), cor = mix(K.luz, '#ff7a2a', al), calma = .12 + .1 * Cena.resp + (.28 - .1 * Cena.resp) * lig;
      brilho(c, x, y, 84 + 46 * al, cor, calma + (.5 + .4 * Math.sin(t * 7) - calma) * al);
      if (al > .05) { const r = t * .9 % 1; c.strokeStyle = css(cor, (1 - r) * al); c.lineWidth = 5; c.beginPath(); c.arc(x, y, 26 + 70 * r, 0, TAU); c.stroke(); }
      oval(c, x, y, 25, 25, css(mix(cor, '#2a2440', .45 * (1 - lig)))); oval(c, x + 7, y - 8, 7, 7, 'rgba(255,255,255,.8)');
    }
    c.restore();
    relogio(); Jornada.icone(c, P, sobreIcone === 'onibus'); Diagnostico.icone(c, P, sobreIcone === 'diagnostico'); cartao(); Jornada.cartao(c); Diagnostico.cartao(c);
    const escuro = !madrugada() ? 0 : A === 'dormir' ? .55 : .25; veu = veu === null ? escuro : veu + (escuro - veu) * (1 - Math.exp(-dt * 1.8));
    if (veu > .004) { c.fillStyle = `rgba(0,0,0,${veu})`; c.fillRect(0, 0, 1080, 2340); }   // tela AMOLED no escuro
  }

  // Se o aparelho não acompanhar, a resolução cai um degrau (1080, 810 e 648 pixels de largura).
  const DEGRAUS = [1, .75, .6];
  let degrau = 0, ant = 0, soma = 0, quantos = 0, ms = 0;
  function medir(dif) {
    if (MESA || dif > 400) { soma = quantos = 0; return; }
    soma += dif; if (++quantos < 120) return;
    ms = soma / quantos; soma = quantos = 0;
    if (ms > 52 && degrau < DEGRAUS.length - 1 && acaoAgora() !== 'dormir') preparar(DEGRAUS[++degrau]);
  }
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  function laco(agora) {
    requestAnimationFrame(laco);
    const dif = agora - ant, passo = calmo.matches ? 1000 : mexendo() || saindo || aviso && Date.now() - aviso.ini < 700 ? 14 : acaoAgora() === 'dormir' ? 60 : MESA ? 50 : 30;   // mais quadros só enquanto algo se move
    if (dif < passo) return;
    ant = agora; const dt = Math.min(.12, dif / 1000); if (!calmo.matches) tempo += dt;
    if (passo === 30) medir(dif);
    desenhar(tempo, calmo.matches ? 9 : dt);
    if (DEBUG) { $('debug').hidden = qs.has('limpo'); if (tempo % 1 < dt) $('debug').textContent = `intervalo ${ms.toFixed(0)} ms, resolução ${Q}\n${acaoAgora()}, ${vestido.join(', ')}\n${Clima.agora().tipo}, luz ${P.h.toFixed(2)}\n${Cidade.contagem()}\n${Radar.contagem()}\n${Noticias.contagem()}`; }
  }

  // Contra marcas na tela: tudo se desloca alguns pixels a cada 4 minutos.
  function deslocar() {
    if (MESA) return; const i = Date.now() / (4 * MIN) | 0; quadroEl.style.transform = `translate(${[0, 3, 0, -3][i % 4]}px, ${[-3, 0, 3, 0][i % 4]}px) scale(1.016)`; }
  function cadaSegundo() { if (document.hidden) return; const a = Date.now(); rotina(a); procurarAvisos(); conferirRoupa(a); deslocar(); }

  // ---------- Tela acesa, toques e painel ----------
  let trava = null;
  async function manterAcesa() {
    if (MESA || !('wakeLock' in navigator) || document.hidden || trava && !trava.released) return;
    try { trava = await navigator.wakeLock.request('screen'); } catch { /* tenta de novo no próximo toque */ }
  }
  document.addEventListener('visibilitychange', manterAcesa);
  const palco = $('palco'), painel = $('painel');
  let segurando = 0, foiLongo = false, inicio = null;
  function abrirPainel() {
    foiLongo = true;
    for (const k in config) painel.elements[k][typeof config[k] === 'boolean' ? 'checked' : 'value'] = config[k];
    $('copiar-jornada').hidden = !Jornada.link(); $('copiar-jornada').textContent = 'Copiar minha jornada para outro aparelho';
    dizerLugar(); painel.hidden = false;
  }
  function dizerLugar(t) { $('localizar').textContent = t || (Clima.lugar().meu ? 'Tempo: perto de você. Atualizar o lugar' : 'Tempo: centro de São Paulo. Usar o meu lugar'); }
  palco.addEventListener('pointerdown', e => { foiLongo = false; inicio = [e.clientX, e.clientY]; clearTimeout(segurando); segurando = setTimeout(abrirPainel, 800); });
  palco.addEventListener('pointermove', e => { if (inicio && Math.hypot(e.clientX - inicio[0], e.clientY - inicio[1]) > 15) clearTimeout(segurando); });
  for (const ev of ['pointerup', 'pointercancel']) palco.addEventListener(ev, () => clearTimeout(segurando));
  let sobreIcone = '';
  const noIcone = e => { const r = quadroEl.getBoundingClientRect(); const p = [(e.clientX - r.left) / r.width * 1080, (e.clientY - r.top) / r.height * 2340]; return Jornada.dentro(...p) ? 'onibus' : Diagnostico.dentro(...p) ? 'diagnostico' : ''; };
  palco.addEventListener('pointermove', e => { sobreIcone = e.pointerType === 'mouse' ? noIcone(e) : ''; palco.style.cursor = sobreIcone ? 'pointer' : ''; });
  palco.addEventListener('pointerleave', () => { sobreIcone = ''; });
  palco.addEventListener('click', e => {
    if (foiLongo) { foiLongo = false; return; }
    if (!painel.hidden) return;
    const icone = noIcone(e);
    if (icone) {
      if (aviso) fechar(); saindo = null;
      if (icone === 'onibus') { Diagnostico.fechar(); Jornada.pedir(); }
      else if (Diagnostico.aberta()) Diagnostico.fechar();
      else { Jornada.fechar(); Diagnostico.pedir(); }
      manterAcesa(); return;
    }
    if (Jornada.aberta() || Diagnostico.aberta()) { Jornada.fechar(); Diagnostico.fechar(); return; }
    acordadoAte = Date.now() + 40000;
    if (aviso) fechar(); else mostrarResumo();
    manterAcesa(); Clima.toque();
    // Às vezes o Android diz que está em tela cheia, mas ainda reserva o espaço das barras.
    if (!MESA && !document.fullscreenElement && (screen.height - innerHeight > 20 || !matchMedia('(display-mode: fullscreen)').matches))
      document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
  });
  document.addEventListener('contextmenu', e => e.preventDefault());
  $('copiar-jornada').addEventListener('click', async e => {
    e.preventDefault();
    try { await navigator.clipboard.writeText(Jornada.link()); e.target.textContent = 'Link copiado. Não publique: ele mostra seus pontos.'; } catch { e.target.textContent = 'O navegador não deixou copiar'; }
  });
  $('localizar').addEventListener('click', async e => {
    e.preventDefault(); dizerLugar('Procurando…');
    dizerLugar(await Clima.localizar() ? '' : 'O navegador não informou o lugar. Veja a permissão do site.');
  });
  $('fechar').addEventListener('click', () => { painel.hidden = true; });
  painel.addEventListener('submit', e => {
    e.preventDefault();
    for (const k in config) config[k] = painel.elements[k][typeof PADRAO[k] === 'boolean' ? 'checked' : 'value'];
    Clima.gravar('config', { ...salvo, ...config });
    painel.hidden = true;
  });

  // Para testar as passagens quadro a quadro: Prova.ir('cafe'); Prova.passo(12)
  if (DEBUG) window.Prova = { ir: a => { pose = a; trocaEm = livreEm = Infinity; aviso = null; }, passo: n => { while (n--) desenhar(tempo += 1 / 60, 1 / 60); return quadroEl; } };

  // ---------- Início ----------
  // Na mesa, o desenho tem o dobro exato dos pixels da janela (até o tamanho do celular): reduzido, sai nítido e sem serrilhado.
  const NITIDEZ = 2, resMesa = () => Math.min(1, NITIDEZ * devicePixelRatio * enq.larg / 1080);
  // A cena ocupa a largura toda. Janela baixa corta só céu (as antenas chegam a y 650); janela alta mostra mais céu e, depois,
  // o pé da cena, como no celular. Fora disso (mais larga que alta, ou mais comprida que o celular) sobra faixa escura.
  function enquadrar() {
    const v = Math.min(2340, Math.max(1330, 1080 * innerHeight / innerWidth)), fim = Math.max(1950, v), topo = fim - v;
    const e = Math.min(innerWidth / 1080, innerHeight / v);
    enq.larg = Math.round(1080 * e); enq.desce = Math.max(0, topo - 120); enq.pe = (fim - 1950) / 390;
    Jornada.enquadrar(enq.desce, enq.pe); Diagnostico.enquadrar(enq.desce, enq.pe);
    // em pixels inteiros: meio pixel de deslocamento já embaça
    Object.assign(quadroEl.style, { width: `${enq.larg}px`, height: `${Math.round(2340 * enq.larg / 1080)}px`, left: `${Math.round((innerWidth - enq.larg) / 2)}px`, top: `${Math.round((innerHeight - v * e) / 2 - topo * e)}px` });
  }
  if (MESA) enquadrar();
  preparar(MESA ? resMesa() : DEBUG && +qs.get('resolucao') || 1);
  if (MESA) { let rt = 0; addEventListener('resize', () => { enquadrar(); clearTimeout(rt); rt = setTimeout(() => { if (resMesa() !== Q) preparar(resMesa()); }, 300); }); }
  Clima.iniciar(); Noticias.iniciar(); Cidade.iniciar(); Radar.iniciar();
  document.fonts.load('500 40px Outfit').then(() => { fonte = 1; }).catch(() => {});
  cadaSegundo(); setInterval(cadaSegundo, 1000); comecar(acaoAgora()); requestAnimationFrame(laco); manterAcesa();

  // O aparelho fica ligado o dia todo, então procura versão nova de hora em hora.
  if ('serviceWorker' in navigator && !DEBUG) {
    const tinha = !!navigator.serviceWorker.controller;
    let recarregou = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha && !recarregou) { recarregou = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      const procurar = () => reg.update().catch(() => {});
      setInterval(procurar, 3600000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) procurar(); });
    }).catch(() => {});
  }
})();
