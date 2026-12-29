'use strict';
// Localização e clima (Open-Meteo, sem chave). Guarda o último resultado para
// o Fox funcionar sem internet.
const Clima = (() => {
  const SP = { lat: -23.55, lon: -46.63 };        // centro de São Paulo
  const MIN = 60000;
  const CLIMA_A_CADA = 15 * MIN, TENTAR_DE_NOVO = 2 * MIN, LOCAL_A_CADA = 180 * MIN;
  const q = new URLSearchParams(location.search);
  const simulado = q.has('debug') && q.get('clima');

  // O endereço é dividido com outros projetos, daí o prefixo "fox:".
  function ler(k) { try { return JSON.parse(localStorage.getItem('fox:' + k)); } catch { return null; } }
  function gravar(k, v) { try { localStorage.setItem('fox:' + k, JSON.stringify(v)); } catch { /* sem espaço */ } }

  let local = ler('local');
  if (!local || !isFinite(local.lat) || !isFinite(local.lon)) local = null;
  let dados = ler('clima');
  if (!dados || !isFinite(dados.temp)) dados = null;
  let visto = null;                               // o que o radar vê neste lugar: { t, dbz, tipo }
  const FORCA = ['garoa', 'chuva', 'tempestade'];
  // Vale o mais forte entre a previsão e o radar recente
  function tipoAgora() { const r = visto && Date.now() - visto.t < 30 * MIN ? visto.tipo : null; return FORCA.indexOf(r) > FORCA.indexOf(dados.tipo) ? r : dados.tipo; }
  let ar = null;                                  // qualidade do ar: { t, aqi }
  let proxima = 0, buscando = false, falhou = false, pedindo = false;

  // ---------- Hora de São Paulo ----------
  const relogio = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const horaTeste = q.has('debug') && /^(\d\d):(\d\d)$/.exec(q.get('hora') || '');
  const calendario = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });
  const diaTeste = q.has('debug') && /^\d{4}-\d\d-\d\d$/.test(q.get('data') || '') && q.get('data');
  const dia = () => diaTeste || calendario.format(Date.now());
  function minutos(t = Date.now()) {
    if (horaTeste) return horaTeste[1] * 60 + +horaTeste[2];
    const [h, m] = relogio.format(t).split(':').map(Number); return h * 60 + m; }
  const hora = t => relogio.format(t);
  const minDoIso = s => { const m = /T(\d\d):(\d\d)/.exec(s || ''); return m ? m[1] * 60 + +m[2] : null; };

  // ---------- Localização ----------
  let aoLocalizar = () => {};
  function pedirLocal() {
    if (!navigator.geolocation || simulado || pedindo) return;
    pedindo = true;
    navigator.geolocation.getCurrentPosition(p => {
      pedindo = false;
      const antes = local || SP;
      // 2 casas decimais (cerca de 1 km) bastam para o clima.
      local = { lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2), t: Date.now() };
      gravar('local', local); aoLocalizar(true);
      if (local.lat !== antes.lat || local.lon !== antes.lon) proxima = 0;
      verificar();
    }, e => {
      pedindo = false; aoLocalizar(false);
      if (e.code === 1 && local) {                 // permissão negada
        local = null; try { localStorage.removeItem('fox:local'); } catch { /* ok */ }
        proxima = 0;
      } else if (local) { local.t = Date.now() - LOCAL_A_CADA + 15 * MIN; }
      verificar();
    }, { timeout: 20000, maximumAge: 60 * MIN });
  }
  async function renovarLocal() {
    if (!local || Date.now() - local.t < LOCAL_A_CADA) return;
    try {
      const p = await navigator.permissions.query({ name: 'geolocation' });
      if (p.state === 'granted') pedirLocal();
    } catch { /* sem a API: só no toque */ }
  }
  function toque() { if (!local || Date.now() - local.t >= LOCAL_A_CADA) pedirLocal(); }

  // ---------- Busca ----------
  function tipoDe(cod, nuvens) {
    if (cod >= 95) return 'tempestade';
    if (cod >= 51 && cod <= 57) return 'garoa';
    if (cod >= 58) return 'chuva';
    if (cod >= 3 || nuvens > 60) return 'nublado';
    return 'sol';
  }
  async function buscar() {
    if (buscando || simulado) return;
    buscando = true;
    const l = local || SP;
    try {
      const u = 'https://api.open-meteo.com/v1/forecast?latitude=' + l.lat + '&longitude=' + l.lon +
        '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,cloud_cover,uv_index' +
        '&minutely_15=precipitation&forecast_minutely_15=4&hourly=temperature_2m&forecast_hours=7&daily=sunrise,sunset&forecast_days=1&timezone=America%2FSao_Paulo';
      const r = await fetch(u, { signal: AbortSignal.timeout(15000), cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json(), c = j.current;
      if (!Number.isFinite(c.temperature_2m) || !Number.isFinite(c.weather_code)) throw new Error('resposta incompleta');
      dados = {
        t: Date.now(), temp: c.temperature_2m,
        sens: Number.isFinite(c.apparent_temperature) ? c.apparent_temperature : c.temperature_2m,
        umid: c.relative_humidity_2m, uv: c.uv_index,
        chuva: j.minutely_15 ? j.minutely_15.time.map((h, i) => [minDoIso(h), j.minutely_15.precipitation[i]]) : [],
        horas: j.hourly ? j.hourly.temperature_2m.filter(Number.isFinite) : [],
        tipo: tipoDe(c.weather_code, c.cloud_cover),
        nasce: minDoIso(j.daily && j.daily.sunrise && j.daily.sunrise[0]), poe: minDoIso(j.daily && j.daily.sunset && j.daily.sunset[0]),
      };
      gravar('clima', dados);
      falhou = false;
      buscarAr(l);
      const agora = local || SP;                   // a localização mudou durante a busca?
      proxima = agora.lat === l.lat && agora.lon === l.lon ? Date.now() + CLIMA_A_CADA : 0;
    } catch { falhou = true; proxima = Date.now() + TENTAR_DE_NOVO; }
    buscando = false;
    if (proxima === 0) verificar();
  }
  async function buscarAr(l) {
    try {
      const r = await fetch('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + l.lat + '&longitude=' + l.lon +
        '&current=european_aqi&timezone=America%2FSao_Paulo', { signal: AbortSignal.timeout(15000), cache: 'no-store' });
      const v = r.ok && (await r.json()).current.european_aqi;
      if (Number.isFinite(v)) ar = { t: Date.now(), aqi: v };
    } catch { /* tenta na próxima */ }
  }

  // ---------- Alertas: texto e quantas horas esperar para repetir ----------
  const AVISOS = {
    chuva: ['Pode chover nos próximos 30 minutos', 3],
    queda: ['Vai esfriar: queda de 6 graus ou mais nas próximas horas', 12],
    calor: ['Calor forte: sensação de 32 graus ou mais', 4],
    uv: ['Sol muito forte: índice UV 8 ou mais', 4],
    umidade: ['Ar muito seco: umidade de 30% ou menos', 4],
    ar: ['Qualidade do ar muito ruim agora', 6],
    sol: ['O sol vai se pôr em instantes', 12],
  };
  const jaFoi = ler('avisos') || {};
  function ativos() {
    const m = minutos(), l = [];
    if (dados && Date.now() - dados.t < 30 * MIN) {
      const chovendo = ['garoa', 'chuva', 'tempestade'].includes(tipoAgora());
      if (!chovendo && (dados.chuva || []).some(([h, mm]) => { const f = (h - m + 1440) % 1440; return f > 0 && f <= 30 && mm >= 0.1; })) l.push('chuva');
      if ((dados.horas || []).length && dados.temp - Math.min(...dados.horas) >= 6) l.push('queda');
      if (dados.sens >= 32) l.push('calor');
      if (dados.uv >= 8) l.push('uv');
      if (Number.isFinite(dados.umid) && dados.umid <= 30) l.push('umidade');
    }
    if (ar && Date.now() - ar.t < 120 * MIN && ar.aqi > 80) l.push('ar');
    if (dados && dados.poe != null && Date.now() - dados.t < 1440 * MIN && dados.poe - m > 0 && dados.poe - m <= 15) l.push('sol');
    return l;
  }
  let testou = false;
  function proximoAviso() {
    const teste = q.has('debug') && q.get('alerta');
    if (teste) { if (testou || !AVISOS[teste]) return null; testou = true; return { id: teste, texto: AVISOS[teste][0] }; }
    if (simulado) return null;
    const id = ativos().find(k => !(Date.now() - jaFoi[k] < AVISOS[k][1] * 60 * MIN));
    if (!id) return null;
    jaFoi[id] = Date.now();
    gravar('avisos', jaFoi);
    return { id, texto: AVISOS[id][0] };
  }

  function verificar() {
    if (document.hidden) return;
    if (Date.now() >= proxima) buscar();
    renovarLocal();
  }

  // ---------- O que o resto do app usa ----------
  function agora() {
    const m = minutos();
    if (simulado) {
      const noite = q.has('noite'), temp = q.has('temp') ? +q.get('temp') : 24;
      return { tipo: simulado, noite, temp, sens: temp, nasce: 360, poe: 1110, velho: false, hora: hora() };
    }
    const nasce = dados && dados.nasce != null ? dados.nasce : 360, poe = dados && dados.poe != null ? dados.poe : 1080;
    const noite = m < nasce || m >= poe;
    if (!dados) return { tipo: null, noite, nasce, poe, falhou };
    return { tipo: tipoAgora(), temp: dados.temp, sens: dados.sens, umid: dados.umid, noite, nasce, poe,
      velho: Date.now() - dados.t > 60 * MIN, hora: hora(dados.t), falhou };
  }
  function iniciar() {
    verificar();
    setInterval(verificar, MIN);
    document.addEventListener('visibilitychange', verificar);
    window.addEventListener('online', () => { proxima = 0; verificar(); });
  }
  // para o diagnóstico: o que está fora do comum no tempo agora (o pôr do sol não conta)
  const alertas = () => dados && Date.now() - dados.t < 60 * MIN ? ativos().filter(id => id !== 'sol' && AVISOS[id]).map(id => AVISOS[id][0]) : [];
  return { iniciar, alertas, radar(v) { visto = v; }, lugar: () => ({ ...(local || SP), meu: !!local }),
    localizar() { return new Promise(ok => { aoLocalizar = ok; pedirLocal(); if (!pedindo) ok(false); }); }, agora, toque, minutos, dia, ler, gravar, proximoAviso };
})();
