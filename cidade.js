'use strict';
// A cidade ao vivo, das mesmas fontes do Monitor SP: a situação das linhas de metrô
// e trem (Metrô e CPTM) e os helicópteros no céu (ADS-B aberto do adsb.lol). Passa
// pelo mesmo proxy (Apps Script) do Monitor SP, porque esses sites não aceitam
// chamada direta do navegador.
const Cidade = (() => {
  const PROXY = 'https://script.google.com/macros/s/AKfycbyV2j9g8KfbdoUKz5O16n6G7EWsoluJ1H3oFwnngugt_MQ_03Wfa52wV-EnEpUzIzqp/exec';
  const URL_METRO = 'https://www.metro.sp.gov.br/wp-content/themes/metrosp/direto-metro.php';
  const URL_CPTM = 'https://api.cptm.sp.gov.br/AppCPTM/v1/Linhas/ObterStatus';
  const MIN = 60000;
  const { ler, gravar } = Clima;
  const q = new URLSearchParams(location.search);
  const debug = q.has('debug');
  const NOMES = { 1: 'Azul', 2: 'Verde', 3: 'Vermelha', 4: 'Amarela', 5: 'Lilás', 7: 'Rubi', 8: 'Diamante', 9: 'Esmeralda',
    10: 'Turquesa', 11: 'Coral', 12: 'Safira', 13: 'Jade', 15: 'Prata', 17: 'Ouro' };
  const TIPOS_HELI = /^(R22|R44|R66|AS50|AS55|AS65|EC20|EC30|EC35|EC45|EC55|EC75|H125|H130|H135|H145|H155|H160|A109|A119|A139|A169|AW09|B06|B407|B412|B429|B505|S76)$/;

  let linhas = {};            // número -> { nivel, texto, descricao }
  let ceu = { avioes: 0, helis: [], t: 0 };
  // Último incidente avisado por linha, guardado para não repetir o aviso ao recarregar
  let avisados = ler('linhasAvisadas') || {};
  let voltaram = [];          // linhas que voltaram ao normal, para uma fala
  let proximaLinhas = 0, proximoCeu = 0;

  const limpar = s => String(s || '').replace(/[‘’´`]/g, "'").replace(/[“”«»]/g, '"').replace(/[–—−]/g, '-').replace(/…/g, '...').replace(/\s+/g, ' ').trim();
  function encurtar(s, max) {
    if (s.length <= max) return s;
    const c = s.slice(0, max - 3);
    return c.slice(0, Math.max(c.lastIndexOf(' '), max / 2)) + '...';
  }
  function classificar(t) {
    t = (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (!t) return 'sem';
    if (/paralisad|interromp|suspens|inoperante/.test(t)) return 'grave';
    if (/encerrad/.test(t)) return 'encerrada';
    if (/normal/.test(t)) return 'normal';
    return 'atencao';
  }
  async function viaProxy(url) {
    const r = await fetch(`${PROXY}?feed=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error('proxy ' + r.status);
    return r.text();
  }

  // ---------- Linhas: Metrô (1-5, 15, 17) e CPTM (10) ----------
  async function buscarLinhas() {
    const novas = {};
    try {
      const doc = new DOMParser().parseFromString(await viaProxy(URL_METRO), 'text/html');
      for (const li of doc.querySelectorAll('li.linha')) {
        const num = li.querySelector('.linha-numero')?.textContent.trim();
        const sit = (li.querySelector('.linha-situacao')?.getAttribute('title') || '').trim();
        const m = /^\[[^\]]*\]\s*([\s\S]*?)\s*\(atualizado em/.exec(li.querySelector('.linha-info')?.getAttribute('title') || '');
        const desc = m && m[1].toLowerCase() !== sit.toLowerCase() && !/^situa[çc][ãa]o normal$/i.test(m[1]) ? m[1] : '';
        if (num && NOMES[num]) novas[num] = { nivel: classificar(sit), texto: limpar(sit), descricao: limpar(desc) };
      }
    } catch { /* fica com o que tinha */ }
    try {
      for (const l of JSON.parse(await viaProxy(URL_CPTM))) {
        const num = String(l.linhaId);
        if (NOMES[num]) novas[num] = { nivel: classificar(l.status), texto: limpar(l.status), descricao: limpar(l.descricao) };
      }
    } catch { /* idem */ }
    if (!Object.keys(novas).length) return false;
    for (const [num, s] of Object.entries(novas)) {
      const antes = linhas[num];
      if (antes && ['atencao', 'grave'].includes(antes.nivel) && s.nivel === 'normal') voltaram.push(num);
      if (s.nivel === 'normal') delete avisados[num];
    }
    linhas = { ...linhas, ...novas };
    gravar('linhasAvisadas', avisados);
    return true;
  }

  // ---------- Céu: aviões e helicópteros perto de você (ou do centro de SP) ----------
  async function buscarCeu() {
    const local = ler('local') || { lat: -23.55, lon: -46.63 };
    try {
      // 15 milhas náuticas: uns 28 km em volta; o "t" evita a cópia guardada pelo proxy
      const d = JSON.parse(await viaProxy(`https://api.adsb.lol/v2/point/${local.lat}/${local.lon}/15?t=${Date.now()}`));
      const voando = (d.ac || []).filter(a => a.alt_baro !== 'ground' && a.lat != null);
      ceu = {
        t: Date.now(), avioes: voando.length,
        helis: voando.filter(a => a.category === 'A7' || TIPOS_HELI.test(a.t || ''))
          .map(a => ({ nome: limpar(a.r || a.flight || '').toUpperCase(), alt: typeof a.alt_baro === 'number' ? Math.round(a.alt_baro * 0.3048 / 10) * 10 : null, km: a.dst != null ? a.dst * 1.852 : 99 }))
          .sort((x, y) => x.km - y.km),
      };
    } catch { /* tenta na próxima */ }
  }

  function verificar() {
    if (document.hidden) return;
    const agora = Date.now(), madrugada = Clima.minutos() < 360;
    if (agora >= proximaLinhas) { proximaLinhas = agora + 10 * MIN; buscarLinhas(); }
    if (!madrugada && agora >= proximoCeu) { proximoCeu = agora + 5 * MIN; buscarCeu(); }
  }

  // ---------- O que o Fox usa ----------
  const nomeDa = num => `Linha ${num}-${NOMES[num]}`;
  const comProblema = () => Object.entries(linhas).filter(([, s]) => s.nivel === 'atencao' || s.nivel === 'grave');

  // Plantão quando uma linha entra em problema (uma vez por incidente)
  function proximoAviso(forcar) {
    if (forcar) {                                   // teste: &metro=17
      const num = NOMES[q.get('metro')] ? q.get('metro') : '17';
      const s = linhas[num] && linhas[num].nivel !== 'normal' ? linhas[num] : { texto: 'Velocidade reduzida', descricao: 'Teste do aviso do metrô.' };
      return { titulo: ['METRÔ', 'LINHA ' + num], texto: encurtar(`${nomeDa(num)}: ${s.texto}.${s.descricao ? ' ' + s.descricao : ''}`, 120) };
    }
    for (const [num, s] of comProblema()) {
      const assinatura = s.nivel + '|' + s.texto + '|' + s.descricao;
      if (avisados[num] === assinatura) continue;
      avisados[num] = assinatura; gravar('linhasAvisadas', avisados);
      return { titulo: ['METRÔ', 'LINHA ' + num], texto: encurtar(`${nomeDa(num)}: ${s.texto}.${s.descricao ? ' ' + s.descricao : ''}`, 120) };
    }
    return null;
  }

  // Uma fala sobre a cidade agora (ou null se não houver dado novo)
  function fala() {
    if (voltaram.length) return `${nomeDa(voltaram.shift())} voltou ao normal.`;
    const op = [], prob = comProblema(), conhecidas = Object.values(linhas);
    if (prob.length) for (const [num, s] of prob) op.push(`${nomeDa(num)}: ${s.texto.toLowerCase()}.`);
    else if (conhecidas.some(s => s.nivel === 'normal')) op.push('Metrô todo normal agora. Pode ir tranquilo.', 'Monitor SP: linhas do metrô em ordem.');
    if (conhecidas.length && conhecidas.every(s => s.nivel === 'encerrada')) op.push('Metrô fechado. Só amanhã cedo.');
    if (Date.now() - ceu.t < 15 * MIN) {
      if (ceu.helis.length === 1) op.push('Tem um helicóptero voando aqui perto.');
      if (ceu.helis.length > 1) op.push(`Tem ${ceu.helis.length} helicópteros voando aqui perto.`);
      if (ceu.avioes >= 8) op.push(`${ceu.avioes} aviões no céu aqui em volta agora.`);
    }
    return op.length ? op[Math.random() * op.length | 0] : null;
  }

  // Uma linha curta para o resumo do toque
  function resumo() {
    const prob = comProblema();
    if (prob.length === 1) {                        // cabe numa linha do letreiro (20 colunas)
      const t = prob[0][1].texto.toLowerCase();
      const curto = /parcial/.test(t) ? 'parcial' : /reduzid/.test(t) ? 'lenta' : /paralisad|interromp/.test(t) ? 'parada' : 'alerta';
      return `Linha ${prob[0][0]}: ${curto}.`;
    }
    if (prob.length > 1) return `Metrô: ${prob.length} alertas`;
    return Object.values(linhas).some(s => s.nivel === 'normal') ? 'Metrô normal.' : null;
  }

  // Helicóptero de verdade a até 15 km, para o da janela
  function heliPerto() {
    if (debug && q.has('heli')) return { nome: 'PP-FOX', alt: 450, km: 3 };
    return Date.now() - ceu.t < 10 * MIN ? ceu.helis.find(h => h.km <= 15) || null : null;
  }

  return {
    iniciar() {
      verificar();
      setInterval(verificar, MIN);
      document.addEventListener('visibilitychange', verificar);
      window.addEventListener('online', () => { proximaLinhas = proximoCeu = 0; verificar(); });
    },
    proximoAviso, fala, resumo, heliPerto,
    estado: () => ({ linhas, ceu }),
  };
})();
