'use strict';
// As notícias que o Monitor SP mostra: as mesmas fontes, regras e dicionário de
// lugares (monitor-sp/mapa.js e monitor-sp/dados/lugares.json, no mesmo endereço).
// Se a seleção mudar lá (RX_*, padronizar, lugarDaNoticia, agruparOcorrencias), mude aqui.
const Noticias = (() => {
  const MIN = 60000, HORA = 60 * MIN;
  const { ler, gravar } = Clima;
  let lista = [], ocorrencias = [], lugares = null, rxLugares = null, proxima = 0, buscando = false, lidaEm = 0;
  let vistas = ler('vistas');
  if (!Array.isArray(vistas)) vistas = [];

  const limpar = s => String(s || '').replace(/\s+/g, ' ').trim();
  function encurtar(s, max) {
    if (s.length <= max) return s;
    const c = s.slice(0, max - 1);
    return c.slice(0, Math.max(c.lastIndexOf(' '), max / 2)) + '…';
  }
  const semAcento = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  // ---------- Seleção do Monitor SP ----------
  function prepararLugares(l) {
    lugares = new Map(l.map(([nome, , , tipo]) => [nome, { nome, tipo }]));
    l.forEach(([nome, , , , alvo]) => { if (lugares.has(alvo)) lugares.set(nome, lugares.get(alvo)); });
    const nomes = l.map(x => x[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    rxLugares = new RegExp(`(?<![\\p{L}\\p{N}])(?<!(?:Avenida|Av\\.|Rua|R\\.|Rodovia|Estrada|Marginal|marginal|Rio|rio|Córrego|Shopping|shopping|Viaduto|Ponte|Túnel|Colégio|Hospital) )(${nomes})(?![\\p{L}\\p{N}])`, 'gu');
  }
  const ESPECIFICIDADE = { ponto: 0, via: 1, estacao: 2, bairro: 3, distrito: 4, 'via-longa': 5 };
  const RX_LINHA = /Linha\s+(\d{1,2})\s*[-–]\s*(Azul|Verde|Vermelha|Amarela|Lilás|Laranja|Rubi|Diamante|Esmeralda|Turquesa|Coral|Safira|Jade|Prata|Ouro)/i;
  const RX_CONTEXTO_SP = /São Paulo|SPTrans|Metrô|CPTM|capital paulista|paulistan/i;
  const RX_NACIONAIS = /Cotidiano|^Agência Brasil$/;
  const RX_NAO_CAPITAL = /(?:Universidade(?: Federal| Estadual)? de|governo(?: do estado)? de|governador(?:a)? de|estado de|interior(?: do estado)? de|litoral(?: norte| sul)? de|Grande) (?:São Paulo|SP)/giu;
  const RX_CAPITAL = /São Paulo|capital paulista|paulistan|(?<![\p{L}])SP(?![\p{L}])/u;
  const daCapital = txt => RX_CAPITAL.test(txt.replace(RX_NAO_CAPITAL, ''));
  const padronizar = txt => (txt || '')
    .replace(/(?<![\p{L}])(rua|avenida|av\.|[nd]a) (25 de m|23 de m)(arço|aio)(?!\p{L})/giu, (_, a, b, c) => `${a} ${b.slice(0, -1)}M${c}`)
    .replace(/(?<![\p{L}])(?:av\.|avenida) (?=(?:d[aeo]s? )?[\p{Lu}\d])/giu, 'Avenida ')
    .replace(/(?<![\p{L}])(?:rua|praça|largo|ladeira|marginal|estrada|viaduto|ponte|túnel|rodovia|parque) (?=(?:d[aeo]s? )?[\p{Lu}\d])/gu, m => m[0].toUpperCase() + m.slice(1));
  function lugarDaNoticia(i) {
    const achar = txt => [...padronizar(txt).matchAll(rxLugares)].map(m => lugares.get(m[1])).filter(Boolean);
    let a = achar(i.title);
    if (!a.length) a = achar(i.summary);
    return a.sort((x, y) => ESPECIFICIDADE[x.tipo] - ESPECIFICIDADE[y.tipo])[0] || null;
  }
  const RX_OCORRENCIA = /inc[êe]ndi(?:o|a|ou|ado|ada)s?(?!\p{L})|(?:pega|pegam|pegou|pegaram|pegando) fogo|em chamas|fogo (?:atinge|atingiu|destr[óu]i|destruiu|consome)|desab(?:a|am|ou|aram|ar|amento|amentos)(?!\p{L})|soterra|explos(?:ão|ões) (?:em|no|na|de (?:gás|bueiro|botijão))|vazamento de gás|interdi(?:ta|tam|tou|tado|tada|tados|tadas|ção|ções)(?!\p{L})|queda de (?:avião|helicóptero|árvore|muro|marquise)/iu;
  const RX_EXPLICA = /relembre|entenda|histórico|saiba|veja (?:como|o que)|por que|\?/i;
  const palavras = txt => new Set(semAcento(txt).split(/[^a-z0-9]+/).filter(p => p.length > 3));
  function agruparOcorrencias(itens) {
    const grupos = [];
    for (const i of itens.sort((a, b) => b.data - a.data)) {
      const ps = palavras(i.titulo);
      let g = grupos.find(x => i.lugar ? x.lugar === i.lugar
        : !x.lugar && [...ps].filter(p => x.palavras.has(p)).length >= Math.min(ps.size, x.palavras.size) * 0.5);
      if (!g) grupos.push(g = { lugar: i.lugar, palavras: ps, itens: [] });
      g.itens.push(i);
    }
    return grupos.map(g => ({ ...(g.itens.find(i => !RX_EXPLICA.test(i.titulo)) || g.itens[0]), data: g.itens[0].data, titulos: g.itens.map(i => i.titulo),
      grave: g.itens.length >= 5 && new Set(g.itens.map(i => i.fonte)).size >= 2 }));
  }
  function selecionar(itens) {
    const ocs = [], outras = [], agora = Date.now();
    for (const i of itens) {
      if (!i || typeof i.title !== 'string') continue;
      const ehSP = i.category === 'São Paulo' || i.source === 'Câmara Municipal de São Paulo', nacional = RX_NACIONAIS.test(i.source), data = Date.parse(i.date);
      if (!(ehSP || nacional) || !(agora - data < 24 * HORA)) continue;
      const texto = `${i.title} ${i.summary || ''}`;
      if (nacional ? !daCapital(texto) : !/São Paulo|Mural/.test(i.source) && !RX_CONTEXTO_SP.test(texto)) continue;
      const lugar = lugarDaNoticia(i), linha = RX_LINHA.exec(texto);
      const item = { titulo: limpar(i.title), fonte: limpar(i.source), data, lugar: lugar ? lugar.nome : '' };
      if (RX_OCORRENCIA.test(i.title) && i.source !== 'Câmara Municipal de São Paulo' && (lugar || daCapital(texto))) ocs.push(item);
      else if (lugar || linha) outras.push({ ...item, lugar: item.lugar || `Linha ${+linha[1]}-${linha[2]}` });
    }
    ocorrencias = agruparOcorrencias(ocs); lista = outras.sort((a, b) => b.data - a.data);
  }

  async function buscar() {
    if (buscando || document.hidden || Date.now() < proxima) return;
    buscando = true;
    const pegar = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(30000), cache: 'no-cache' }); if (!r.ok) throw new Error(r.status); return r.json(); };
    try {
      if (!lugares) prepararLugares(await pegar('../monitor-sp/dados/lugares.json'));
      selecionar((await pegar('../reader/reader.json')).items || []);
      proxima = Date.now() + 15 * MIN; lidaEm = Date.now();
    } catch { proxima = Date.now() + 5 * MIN; }
    buscando = false;
  }

  // ---------- O que o Fox usa ----------
  function marcar(titulos) { vistas = [...vistas, ...titulos].slice(-200); gravar('vistas', vistas); }
  const pronta = (i, forte) => ({ titulo: i.lugar || 'São Paulo', texto: encurtar(i.titulo, 130), fonte: encurtar(i.fonte, 44), forte });
  // Ocorrência nova (incêndio, desabamento, interdição): avisa assim que aparece.
  function proximaOcorrencia() {
    const o = ocorrencias.find(x => Date.now() - x.data < 6 * HORA && !x.titulos.some(t => vistas.includes(t)));
    if (!o) return null;
    marcar(o.titulos);
    return pronta(o, true);
  }
  // Das outras, uma por hora, de até 6 horas atrás, sem repetir.
  function proximaNoticia(forcar) {
    if (!forcar && Date.now() - (ler('noticia') || 0) < HORA) return null;
    const i = lista.find(x => Date.now() - x.data < 6 * HORA && !vistas.includes(x.titulo)) || (forcar ? lista[0] : null);
    if (!i) return null;
    if (!forcar) { marcar([i.titulo]); gravar('noticia', Date.now()); }
    return pronta(i, false);
  }
  return {
    iniciar() {
      buscar(); setInterval(buscar, MIN);
      document.addEventListener('visibilitychange', buscar);
      window.addEventListener('online', () => { proxima = 0; buscar(); });
    },
    proximaOcorrencia, proximaNoticia,
    lidas: () => Date.now() - lidaEm < 60 * MIN,
    graves: () => ocorrencias.filter(o => o.grave),
    contagem: () => `${ocorrencias.length} ocorrências, ${lista.length} notícias`,
  };
})();
