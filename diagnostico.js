'use strict';
// Botão de diagnóstico: junta numa vista só o que o Monitor SP mostra agora.
const Diagnostico = (() => {
  const CORES = { ok: '#7fe8d0', atencao: '#ffb040', grave: '#ff7a7a', sem: '#8d84a4' }, CINZA = '#b5abc8', ROSA = '#ffa8d0', DURA = 60000;
  const CEU = { sol: 'céu limpo', nublado: 'nublado', garoa: 'garoa', chuva: 'chuva', tempestade: 'tempestade' }, SEM = 'sem resposta agora', ESPERA = 'consultando…';
  let est = null, IY = 2072, DESCE = 0;
  const mil = n => n >= 1000 ? `${(n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : String(n);
  function montar(lendo) {
    const sem = lendo ? ESPERA : SEM;
    const L = [], w = Clima.agora(), d = Cidade.dados();
    const chuva = Radar.problemas()[0], fora = Clima.alertas(), temp = w.temp === undefined ? null : `${Math.round(w.temp)}°, ${CEU[w.tipo]}`;
    L.push(['Tempo', chuva ? 'grave' : !temp ? 'sem' : fora.length || ['chuva', 'tempestade'].includes(w.tipo) ? 'atencao' : 'ok', temp || sem, chuva ? `${chuva.titulo}. ${chuva.texto}` : fora.length ? fora.join('. ') : temp ? `sensação de ${Math.round(w.sens)}°${Clima.lugar().meu ? '' : ', no centro de São Paulo'}` : '']);
    if (!d.linhas) L.push(['Metrô e trem', 'sem', sem, '']);
    else {
      const t = Object.entries(d.linhas), ruins = t.filter(([, s]) => s.nivel === 'grave' || s.nivel === 'atencao').sort(([, x], [, y]) => (y.nivel === 'grave') - (x.nivel === 'grave')), ok = t.filter(([, s]) => s.nivel === 'normal').length;
      if (!ruins.length && t.length < 13) L.push(['Metrô e trem', 'sem', sem, `só ${t.length} das 15 linhas responderam`]); else
      L.push(['Metrô e trem', ruins.some(([, s]) => s.nivel === 'grave') ? 'grave' : ruins.length ? 'atencao' : 'ok', ruins.length ? `${ruins.length} ${ruins.length > 1 ? 'linhas' : 'linha'} com problema` : ok ? 'operação normal' : 'fechado agora',
        ruins.length ? ruins.slice(0, 3).map(([n, s]) => `Linha ${n}: ${s.texto.toLowerCase()}`).join('; ') : '']);
    }
    if (!d.luz) L.push(['Luz', 'sem', sem, '']);
    else { const n = d.luz.reduce((s, r) => s + r.n, 0), p = d.luz[0]; L.push(['Luz', p && p.n >= 10000 ? 'grave' : p && p.n >= 3000 ? 'atencao' : 'ok', n ? `${mil(n)} clientes sem luz` : 'sem falhas', p && p.n ? `mais em ${p.nome} (${mil(p.n)})` : '']); }
    if (!d.alagamentos) L.push(['Alagamentos', 'sem', sem, '']);
    else { const a = d.alagamentos, ruim = a.some(x => !x.passa); L.push(['Alagamentos', ruim ? 'grave' : a.length ? 'atencao' : 'ok', a.length ? `${a.length} ${a.length > 1 ? 'ativos' : 'ativo'}` : 'nenhum ativo', a.length ? `${a[0].local}, ${a[0].bairro}` : '']); }
    const o = Noticias.graves().find(x => Date.now() - x.data < 6 * 3600000);
    if (!Noticias.lidas()) L.push(['Ocorrências', 'sem', sem, '']);
    else L.push(['Ocorrências', o ? 'atencao' : 'ok', o ? o.lugar || 'São Paulo' : 'nada grave no noticiário', o ? o.titulo : '']);
    const g = L.filter(l => l[1] === 'grave').length, a = L.filter(l => l[1] === 'atencao').length, faltam = L.filter(l => l[1] === 'sem').length;
    if (lendo && faltam && !g) return { linhas: L, nivel: 'sem', frase: 'Olhando a cidade' };
    return { linhas: L, nivel: g ? 'grave' : a ? 'atencao' : faltam ? 'sem' : 'ok', frase: g ? 'Cidade complicada' : a > 1 ? `${a} temas pedem atenção` : a ? 'Quase tudo tranquilo' : faltam ? 'Faltam dados agora' : 'Cidade tranquila' };
  }
  function icone(c, P, sobre) {
    const forte = sobre || est, cor = forte ? ROSA : css(mix(P.luz, '#ffffff', .35));
    c.save(); c.translate(96, IY); c.globalAlpha = forte ? 1 : .5; if (forte) oval(c, 0, 0, 52, 52, 'rgba(255,168,208,.18)');
    forma(c, 'M-34 4 H-18 L-8 -24 L8 26 L18 4 H34', null, cor, 7); c.restore();
  }
  const caber = (c, s, larg) => { if (c.measureText(s).width <= larg) return s; while (s && c.measureText(s + '…').width > larg) s = s.slice(0, -1); return s.trimEnd() + '…'; };
  // O detalhe ocupa até duas linhas
  function quebrar(c, s, larg) {
    if (!s) return [];
    const p = s.split(' '); let a = '';
    while (p.length && c.measureText(a + ' ' + p[0]).width <= larg) a = (a + ' ' + p.shift()).trim();
    return !a ? [caber(c, s, larg)] : p.length ? [a, caber(c, p.join(' '), larg)] : [a];
  }
  function cartao(c) {
    if (!est) return;
    const agora = Date.now();
    if (agora - est.ini > DURA) { est = null; return; }
    if (est.lendo !== null && agora - est.visto > 500) atualizar();
    const letra = (t, x, y, tam, cor, peso = 400, lado = 'left', larg = 900) => { c.font = `${peso} ${tam}px Outfit,sans-serif`; c.fillStyle = cor; c.textAlign = lado; c.textBaseline = 'middle'; c.fillText(caber(c, t, larg), x, y); };
    c.save(); c.translate(0, DESCE); c.font = '400 38px Outfit,sans-serif';
    const L = est.linhas.map(l => [...l.slice(0, 3), quebrar(c, l[3], 822)]), alt = l => 76 + l[3].length * 42;
    const k = Math.min(1, (agora - est.ini) / 400), h = 164 + L.reduce((s, l) => s + alt(l), 0);
    c.globalAlpha = .35 + .65 * (1 - (1 - k) ** 3); caixa(c, 60, 144, 960, h, 36, 'rgba(18,14,30,.93)');
    letra(est.frase, 104, 208, 56, CORES[est.nivel], 500, 'left', 640); letra(est.lendo ? 'atualizando…' : est.hora, 972, 208, 40, CINZA, 400, 'right');
    let y = 286;
    for (const l of L) {
      oval(c, 116, y + 22, 12, 12, CORES[l[1]]); letra(l[0], 150, y + 22, 40, CINZA); letra(l[2], 972, y + 22, 44, l[1] === 'sem' ? CINZA : '#fff', 500, 'right', 520);
      l[3].forEach((t, i) => letra(t, 150, y + 68 + i * 42, 38, l[1] === 'ok' ? CINZA : '#e8e0f4', 400, 'left', 822)); y += alt(l);
    }
    c.restore();
  }
  function atualizar() { Object.assign(est, montar(est.lendo), { visto: Date.now() }); if (!est.lendo) est.lendo = null; }
  // Abre na hora com o que já se sabe e vai se completando enquanto as fontes respondem
  function pedir() {
    const m = Clima.minutos(), este = est = { ini: Date.now(), lendo: true, hora: `${m / 60 | 0}:${String(m % 60).padStart(2, '0')}` };
    atualizar();
    Promise.resolve(Cidade.atualizar()).catch(() => {}).then(() => { este.lendo = false; });
  }
  return { pedir, fechar() { est = null; }, aberta: () => !!est, icone, cartao, enquadrar(desce, pe) { DESCE = desce; IY = 1838 + 234 * pe; }, dentro: (x, y) => Math.hypot(x - 96, y - IY) < 76 };
})();
