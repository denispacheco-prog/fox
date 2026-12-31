'use strict';
// Chuva forte no radar em cima de áreas de risco alto (R3) ou muito alto (R4): o mesmo
// aviso da aba Atenção do Monitor SP (chuvaEmRisco em monitor-sp/mapa.js), com o mesmo
// cadastro (monitor-sp/dados/risco-chuva.json) e a mesma leitura das cores (monitor-sp/mapa-chuva.js).
// Aqui só se olham os três quadros mais recentes e os pontos das áreas, para não pesar.
// Se PONTOS, dbzDaCor ou CHUVA_FORTE mudarem lá, mude aqui.
const Radar = (() => {
  const URL_API = 'https://api.rainviewer.com/public/weather-maps.json';
  const Z = 7, T = 512, N = 2 ** Z, DBZ_MAX = 75, CHUVA_FORTE = 40;
  const MIN = 60000, VALE = 40 * MIN, ACABOU = 60 * MIN;   // radar velho não avisa; 1 h sem chuva forte encerra o episódio
  const FAIXAS = [[40, 'forte'], [47, 'muito forte'], [54, 'extrema']];
  const { ler, gravar } = Clima;
  const q = new URLSearchParams(location.search);
  // teste em dia seco: ?debug&radar=dx,dy usa o radar de outros blocos do mundo, como no Monitor
  const desvio = (q.has('debug') && q.get('radar') || '0,0').split(',').map(Number), teste = desvio.some(Boolean);

  // Cor do RainViewer (esquema 2) -> intensidade da chuva (dBZ)
  const PONTOS = [[15, 0x88ddee], [20, 0x00a3e0], [25, 0x0077aa], [30, 0x005588], [34, 0x004768], [35, 0xffee00], [40, 0xffaa00],
    [44, 0xff8100], [45, 0xff4400], [50, 0xc10000], [54, 0x5d0000], [55, 0xffaaff], [64, 0xff4eff], [65, 0xffffff]];
  const TABELA = [];
  for (let i = 0; i < PONTOS.length - 1; i++) {
    const [d0, c0] = PONTOS[i], [d1, c1] = PONTOS[i + 1];
    for (let d = d0; d < d1; d++) {
      const f = (d - d0) / (d1 - d0), mix = s => ((c0 >> s) & 255) * (1 - f) + ((c1 >> s) & 255) * f;
      TABELA.push([d, mix(16), mix(8), mix(0)]);
    }
  }
  function dbzDaCor(r, g, b, a) {
    if (a < 250) return a < 100 ? 0 : 10 + (a - 150) / 10;
    let melhor = Infinity, v = 0;
    for (const [d, cr, cg, cb] of TABELA) {
      const e = (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2;
      if (e < melhor) { melhor = e; v = d; }
    }
    return v;
  }

  let areas = null, quadros = [], lista = [], proxima = 0, buscando = false;
  let episodio = ler('risco') || { visto: 0, faixa: -1 };   // o que já foi avisado, para não repetir

  const pixel = (lon, lat) => [Math.floor((lon + 180) / 360 * N * T), Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * N * T)];
  const chave = (x, y) => `${Math.floor(x / T)}/${Math.floor(y / T)}`;
  const VIZINHOS = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]];
  async function pegar(url) {
    const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error('radar ' + r.status);
    return r;
  }
  // ---------- Chuva onde a pessoa está ----------
  // A previsão do tempo costuma perder temporais isolados; o radar vê. Olha um quadrado de uns 3 km em volta.
  const AQUI = [];
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) AQUI.push([dx, dy]);
  // Abaixo de 33 dBZ não conta: em dia de céu limpo o radar mostra ecos falsos de 20 a 30 (visto em
  // 31/12/2026). A garoa fica por conta da previsão.
  const TIPOS = [[50, 'tempestade'], [33, 'chuva']];
  let aqui = null;                                  // o pixel do lugar
  function acharLugar() { const l = Clima.lugar(), p = pixel(l.lon, l.lat), mudou = !aqui || p.join() !== aqui.join(); aqui = p; return mudou; }
  function olharAqui() {
    const u = quadros[quadros.length - 1], v = AQUI.map(([dx, dy]) => u.dbz.get(`${aqui[0] + dx},${aqui[1] + dy}`) || 0).sort((a, b) => b - a);
    const dbz = v[2] * DBZ_MAX / 255;               // o terceiro maior: um ou dois pixels soltos não são chuva
    Clima.radar({ t: teste ? Date.now() : u.tempo, dbz, tipo: (TIPOS.find(f => dbz >= f[0]) || [])[1] || null });
  }
  async function prepararAreas() {
    const d = await (await pegar('../monitor-sp/dados/risco-chuva.json')).json();
    areas = d.areas.map(([i, tipo, grau, ...n]) => ({ distrito: d.distritos[i], tipo, grau,
      pontos: n.flatMap((v, k) => k % 2 ? [] : [pixel(v / 1000, n[k + 1] / 1000)]) }));
  }
  // Baixa um quadro e guarda só a intensidade em volta dos pontos: "x,y" -> 0 a 255
  async function baixar(base) {
    const pontos = areas.flatMap(a => a.pontos.flatMap(([x, y]) => VIZINHOS.map(([dx, dy]) => [x + dx, y + dy]))).concat(AQUI.map(([dx, dy]) => [aqui[0] + dx, aqui[1] + dy]));
    const blocos = new Map(), dbz = new Map();
    await Promise.all([...new Set(pontos.map(p => chave(...p)))].map(async k => {
      const [bx, by] = k.split('/').map(Number);
      const img = await createImageBitmap(await (await pegar(`${base}/${T}/${Z}/${bx + desvio[0]}/${by + desvio[1]}/2/0_0.png`)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      const tela = document.createElement('canvas'); tela.width = tela.height = T;
      const g = tela.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0); img.close();
      blocos.set(k, g.getImageData(0, 0, T, T).data);
    }));
    for (const [x, y] of pontos) {
      if (dbz.has(x + ',' + y)) continue;
      const px = blocos.get(chave(x, y)), j = ((y % T) * T + x % T) * 4;
      dbz.set(x + ',' + y, px[j + 3] ? Math.trunc(Math.max(0, Math.min(255, dbzDaCor(px[j], px[j + 1], px[j + 2], px[j + 3]) * 255 / DBZ_MAX))) : 0);
    }
    return dbz;
  }
  // Maior intensidade nos últimos 20 min; um pixel forte sem vizinho parecido é ruído
  const noPonto = ([x, y]) => Math.max(0, ...quadros.map(({ dbz: d }) => {
    const [aqui, ...lados] = VIZINHOS.map(([dx, dy]) => d.get(`${x + dx},${y + dy}`));
    return Math.min(aqui, Math.max(...lados));
  })) * DBZ_MAX / 255;
  function cruzar() {
    const por = new Map();
    for (const a of areas) {
      const dbz = Math.max(...a.pontos.map(noPonto));
      if (dbz < CHUVA_FORTE) continue;
      const d = por.get(a.distrito) || { nome: a.distrito, dbz: 0, n: 0, maximas: 0, tipos: new Set() };
      d.dbz = Math.max(d.dbz, dbz); d.n++; d.maximas += a.grau === 4; d.tipos.add(a.tipo);
      por.set(a.distrito, d);
    }
    lista = [...por.values()].sort((a, b) => b.dbz - a.dbz || b.maximas - a.maximas || b.n - a.n);
  }
  async function verificar() {
    if (buscando || document.hidden) return;
    if (acharLugar()) { quadros = []; proxima = 0; }   // mudou de lugar: os quadros guardados não têm o ponto novo
    if (Date.now() < proxima) return;
    buscando = true;
    try {
      if (!areas) await prepararAreas();
      const d = await (await pegar(URL_API)).json(), nova = [];
      for (const f of (d.radar?.past || []).slice(-3))
        nova.push(quadros.find(x => x.chave === f.path) || { chave: f.path, tempo: f.time * 1000, dbz: await baixar(d.host + f.path) });
      if (nova.length) { quadros = nova; cruzar(); olharAqui(); }
      proxima = Date.now() + 5 * MIN;               // o radar sai a cada 10 min; os quadros já lidos não são baixados de novo
    } catch { proxima = Date.now() + 2 * MIN; }
    buscando = false;
  }

  // ---------- O que o Fox usa ----------
  const atual = () => quadros.length && (teste || Date.now() - quadros[quadros.length - 1].tempo < VALE) ? lista : [];
  const faixa = l => FAIXAS.findLastIndex(f => l[0].dbz >= f[0]);
  function problemas() {
    const l = atual();
    if (!l.length) return [];
    const nomes = l.slice(0, l.length === 3 ? 3 : 2).map(d => d.nome), resto = l.length - nomes.length, tipos = new Set(l.flatMap(d => [...d.tipos]));
    const onde = resto ? `${nomes.join(', ')} e mais ${resto} distritos` : nomes.join(', ').replace(/, ([^,]*)$/, ' e $1');
    return [{ id: 'risco', titulo: `Chuva ${FAIXAS[faixa(l)][1]}`, curto: 'chuva forte em áreas de risco',
      texto: `${onde}: risco de ${[tipos.has('t') && 'deslizamento', tipos.has('a') && 'enchente'].filter(Boolean).join(' e ')}` }];
  }
  // Avisa uma vez por episódio; de novo, só se a chuva passar para uma faixa mais forte.
  function proximoAviso() {
    const l = atual();
    if (!l.length) return null;
    const agora = Date.now(), f = faixa(l), novo = agora - episodio.visto > ACABOU || f > episodio.faixa;
    if (novo || agora - episodio.visto > MIN) {
      episodio = { visto: agora, faixa: novo ? f : episodio.faixa };
      gravar('risco', episodio);
    }
    return novo ? problemas()[0] : null;
  }
  return {
    iniciar() {
      verificar(); setInterval(verificar, MIN);
      document.addEventListener('visibilitychange', verificar);
      window.addEventListener('online', () => { proxima = 0; verificar(); });
    },
    problemas, proximoAviso, atual,
    contagem: () => `radar ${quadros.length} quadros, chuva forte em ${atual().length} distritos de risco`,
  };
})();
