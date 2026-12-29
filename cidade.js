'use strict';
// A cidade ao vivo, das mesmas fontes do Monitor SP: metrô e trem (Metrô e CPTM),
// falta de luz (Enel) e alagamentos (CGE). Passa pelo mesmo proxy (Apps Script),
// porque esses sites não aceitam chamada direta do navegador.
const Cidade = (() => {
  const PROXY = 'https://script.google.com/macros/s/AKfycbxlQ5Y7PRiJplscDwgXM4KpHpiiDoiTKY9Tf_GmoxtcyAxH6HsSjA64_aYeXXaDmVnLVw/exec';
  const URL_METRO = 'https://www.metro.sp.gov.br/wp-content/themes/metrosp/direto-metro.php';
  const URL_CPTM = 'https://api.cptm.sp.gov.br/AppCPTM/v1/Linhas/ObterStatus';
  const URL_TRIVIA = 'https://www.triviatrens.com.br/helper/', CONCEDIDAS = ['6', '7', '8', '9', '11', '12', '13'];   // como no Monitor
  const URL_ENEL = 'https://www.enel.com.br/pt-saopaulo/Informativos/mapa-falta-de-luz.html';
  const URL_CGE = 'https://www.cgesp.org/v3/alagamentos.jsp';
  const MIN = 60000, SEM_LUZ_MIN = 3000;            // clientes sem luz num distrito para virar aviso
  const { ler, gravar } = Clima;
  const q = new URLSearchParams(location.search), DEBUG = q.has('debug');
  const NOMES = { 1: 'Azul', 2: 'Verde', 3: 'Vermelha', 4: 'Amarela', 5: 'Lilás', 6: 'Laranja', 7: 'Rubi', 8: 'Diamante', 9: 'Esmeralda',
    10: 'Turquesa', 11: 'Coral', 12: 'Safira', 13: 'Jade', 15: 'Prata', 17: 'Ouro' };
  let linhas = {}, luz = [], alagamentos = [], proxima = 0;
  const lidas = { metro: 0, luz: 0, cge: 0 };
  let avisados = ler('avisados') || {};             // o que já foi avisado, para não repetir ao recarregar

  const limpar = s => String(s || '').replace(/\s+/g, ' ').trim();
  function encurtar(s, max) {
    if (s.length <= max) return s;
    const c = s.slice(0, max - 1);
    return c.slice(0, Math.max(c.lastIndexOf(' '), max / 2)) + '…';
  }
  const milhar = n => n.toLocaleString('pt-BR');
  const titulo = t => limpar(t).toLowerCase().split(/(\s+|[/-])/).map((w, i) => i && /^(de|da|do|das|dos|e)$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join('')
    .replace(/^Av\b\.?/, 'Avenida').replace(/^R\b\.?/, 'Rua').replace(/^Pca?\b\.?/, 'Praça').replace(/\bProf\b/, 'Professor').replace(/\bDr\b/, 'Doutor');
  function classificar(t) {
    t = (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (!t) return 'sem';
    if (/paralisad|interromp|suspens|inoperante/.test(t)) return 'grave';
    if (/encerrad/.test(t)) return 'encerrada';
    return /normal|transitoria/.test(t) ? 'normal' : 'atencao';   // "operação transitória" é o dia a dia da Linha 17
  }
  async function viaProxy(url) {
    const r = await fetch(`${PROXY}?feed=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error('proxy ' + r.status);
    return r.text();
  }
  const pagina = async url => new DOMParser().parseFromString(await viaProxy(url), 'text/html');
  const janela = () => Math.floor(Date.now() / 300000);   // a mesma cópia de 5 min que o Monitor usa

  // ---------- Metrô (1-5, 15, 17) e CPTM (10) ----------
  async function buscarMetro() {
    for (const li of (await pagina(URL_METRO)).querySelectorAll('li.linha')) {
      const num = li.querySelector('.linha-numero')?.textContent.trim(), sit = limpar(li.querySelector('.linha-situacao')?.getAttribute('title'));
      const m = /^\[[^\]]*\]\s*([\s\S]*?)\s*\(atualizado em/.exec(li.querySelector('.linha-info')?.getAttribute('title') || '');
      const desc = m && m[1].toLowerCase() !== sit.toLowerCase() && !/^situa[çc][ãa]o normal$/i.test(m[1]) ? m[1] : '';
      if (NOMES[num]) linhas[num] = { nivel: classificar(sit), texto: sit, descricao: limpar(desc) };
    }
    lidas.metro = Date.now();
  }
  async function buscarTrem() {
    for (const l of JSON.parse(await viaProxy(URL_CPTM))) if (NOMES[l.linhaId]) linhas[l.linhaId] = { nivel: classificar(l.status), texto: limpar(l.status), descricao: limpar(l.descricao) };
  }
  // ---------- Linhas concedidas, reunidas no site da Trivia Trens ----------
  async function buscarConcessoes() {
    const r = await Promise.allSettled(['owner-line-statuses', 'line-statuses'].map(async u => JSON.parse(await viaProxy(`${URL_TRIVIA}${u}?t=${janela()}`)))), vistas = new Set();
    for (const { value } of r) for (const g of [value?.data ?? []].flat()) for (const l of g.listItem || []) {
      if (!CONCEDIDAS.includes(l.code) || !l.status) continue;
      const texto = limpar(l.status).replace(/([a-zà-ú])([A-Z])/g, '$1 $2'), desc = limpar(l.description);
      vistas.add(l.code);   // manutenção programada é quase diária: não vira aviso
      linhas[l.code] = { nivel: /programada/i.test(texto) ? 'programada' : classificar(texto), texto, descricao: desc.toLowerCase() === texto.toLowerCase() ? '' : desc, lido: Date.now() };
    }
    for (const n of CONCEDIDAS) if (!vistas.has(n) && Date.now() - (linhas[n]?.lido || 0) > VALE) delete linhas[n];
  }
  // ---------- Falta de luz (Enel) e alagamentos (CGE) ----------
  async function buscarLuz() {
    const d = JSON.parse((await pagina(`${URL_ENEL}?t=${janela()}`)).getElementById('faltaEnergiaTableData').getAttribute('value'));
    luz = d.Regioes.filter(r => r.idMunicipio === '3550308').map(r => ({ nome: limpar(r.nomeRegiao),
      n: ['semLuz1h', 'semLuz3h', 'semLuz6h', 'semLuz12h', 'semLuz24h', 'semLuz48h'].reduce((s, k) => s + (r[k] || 0), 0) })).sort((a, b) => b.n - a.n);
    lidas.luz = Date.now();
  }
  async function buscarAlagamentos() {
    const dia = DEBUG && q.get('alagamentos');      // teste: ?debug&alagamentos=09/12/2026 (conta todos como ativos)
    const doc = await pagina(dia ? `${URL_CGE}?dataBusca=${encodeURIComponent(dia)}&enviaBusca=Buscar` : `${URL_CGE}?t=${janela()}`);
    if (!doc.querySelector('.col-alagamentos')) throw new Error('página do CGE mudou');
    const partes = li => [...(li?.childNodes || [])].filter(n => n.nodeType === 3).map(n => n.textContent.trim()), nova = [];
    for (const tb of doc.querySelectorAll('.tb-pontos-de-alagamentos')) for (const p of tb.querySelectorAll('.ponto-de-alagamento')) {
      const tipo = p.querySelector('li')?.className || '', [horas = '', local] = partes(p.querySelector('.col-local'));
      if (local && (dia || /^ativo/.test(tipo))) nova.push({ id: local + horas.slice(0, 8), local: titulo(local), bairro: titulo(tb.querySelector('.bairro')?.textContent), passa: !/intransitavel/.test(tipo) });
    }
    alagamentos = nova; lidas.cge = Date.now();
  }
  let ultima = 0, emCurso = Promise.resolve();
  async function verificar() {
    if (document.hidden || Date.now() < proxima) return;
    proxima = Date.now() + (Clima.minutos() < 360 ? 30 : 10) * MIN;   // de madrugada, menos buscas
    ultima = Date.now();
    await (emCurso = Promise.allSettled([buscarMetro(), buscarTrem(), buscarConcessoes(), buscarLuz(), buscarAlagamentos()]));
  }

  // ---------- O que o Fox usa ----------
  const VALE = 45 * MIN, nomeDa = num => `Linha ${num}-${NOMES[num]}`;
  // Só dá para dizer que está tudo bem com as três fontes recentes
  const recentes = () => Object.values(lidas).every(l => Date.now() - l < VALE);
  // Tudo o que está fora do normal agora, do mais ao menos urgente
  function problemas() {
    const p = [];
    if (Date.now() - lidas.cge < VALE && alagamentos.length) {
      const pior = alagamentos.find(a => !a.passa) || alagamentos[0], n = alagamentos.length;
      p.push({ id: 'alagamento', marca: alagamentos.map(a => a.id + a.passa).sort().join('|'), titulo: n > 1 ? `${n} alagamentos ativos` : 'Alagamento', texto: `${pior.local}, ${pior.bairro}${pior.passa ? ': dá para passar' : ': intransitável'}`,
        curto: n > 1 ? `${n} alagamentos ativos` : `alagamento em ${pior.bairro}` });
    }
    for (const [num, s] of Object.entries(linhas)) if (Date.now() - (s.lido || lidas.metro) < VALE && (s.nivel === 'grave' || s.nivel === 'atencao'))
      p.push({ id: 'linha' + num, marca: s.nivel + s.texto + s.descricao, titulo: nomeDa(num), texto: encurtar(s.descricao.length > 24 ? s.descricao : s.descricao ? `${s.texto}. ${s.descricao}` : s.texto, 150), curto: `${nomeDa(num)}: ${s.texto.toLowerCase()}` });
    if (Date.now() - lidas.luz < VALE) for (const r of luz.filter(x => x.n >= SEM_LUZ_MIN))
      p.push({ id: 'luz' + r.nome, marca: r.n >= 10000 ? 'muito' : 'sim', titulo: 'Falta de luz', texto: `${milhar(r.n)} clientes sem luz em ${r.nome}`, curto: `falta de luz em ${r.nome}` });
    return p;
  }
  // O próximo problema ainda não avisado. Só volta a avisar se piorar, mudar ou acabar e recomeçar.
  function proximoAviso(metro = true) {
    const lista = problemas(), ids = new Set(lista.map(p => p.id));
    if (recentes()) for (const id in avisados) if (!ids.has(id)) { delete avisados[id]; gravar('avisados', avisados); }
    const p = lista.find(x => avisados[x.id] !== x.marca && (metro || !x.id.startsWith('linha')));
    if (!p) return null;
    const menos = p.id === 'alagamento' && avisados[p.id] && p.marca.split('|').every(m => avisados[p.id].includes(m));   // só escoou: não repete
    avisados[p.id] = p.marca; gravar('avisados', avisados);
    return menos ? null : p;
  }
  function resumoMetro() {
    if (Date.now() - lidas.metro >= VALE) return '';
    const todas = Object.values(linhas);
    if (todas.some(s => s.nivel === 'normal') && !problemas().some(p => p.id.startsWith('linha'))) return 'Metrô normal';
    return todas.length && todas.every(s => s.nivel === 'encerrada') ? 'Metrô fechado' : '';
  }
  return {
    iniciar() {
      if (DEBUG && NOMES[q.get('metro')]) setTimeout(() => { linhas[q.get('metro')] = { nivel: 'atencao', texto: 'Velocidade reduzida', descricao: 'Teste do aviso do metrô' }; lidas.metro = Date.now(); }, 1500);
      verificar(); setInterval(verificar, MIN);
      document.addEventListener('visibilitychange', verificar);
      window.addEventListener('online', () => { proxima = 0; verificar(); });
    },
    problemas, proximoAviso, resumoMetro,
    // para o diagnóstico: cada fonte com o que foi lido há pouco, ou false se não respondeu
    dados: () => { const v = k => Date.now() - lidas[k] < VALE;
      const l = Object.fromEntries(Object.entries(linhas).filter(([, s]) => Date.now() - (s.lido || lidas.metro) < VALE));
      return { linhas: Object.keys(l).length > 0 && l, luz: v('luz') && luz, alagamentos: v('cge') && alagamentos }; },
    atualizar() { if (Date.now() - ultima < MIN) return emCurso; proxima = 0; return verificar(); },   // a pedido, no máximo uma vez por minuto
    linha: n => { const s = linhas[n]; return s && Date.now() - (s.lido || lidas.metro) < VALE ? s : null; },   // situação de uma linha, ou null
    temDados: recentes,
    contagem: () => `${Object.keys(linhas).length} linhas, ${luz.length} regiões da Enel, ${alagamentos.length} alagamentos`,
  };
})();
