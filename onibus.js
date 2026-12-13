'use strict';
// O ônibus chegando: lê os pontos escolhidos no Monitor SP (mesmo endereço, então o mesmo
// localStorage, se os dois abrem no mesmo navegador) e a previsão da API Olho Vivo da
// SPTrans, pela ponte do Monitor SP. Só consulta nas janelas de ida e de volta.
const Onibus = (() => {
  const PONTE = 'https://script.google.com/macros/s/AKfycbwjnldb3iIMCURVx3Ntcduat6ZVfkJvPiNahIfFovYM5GSYDHSaBC1R73XQ1_4pr9d8/exec';
  const MIN = 60000;
  const q = new URLSearchParams(location.search);
  const teste = q.has('debug') && q.has('onibus');
  let config = () => ({});
  let chegando = [], lidoEm = 0, buscando = false, proxima = 0, ultimoAviso = 0;
  const avisados = new Map();              // prefixo -> quando foi avisado
  const circular = {}, codigos = {};

  function pontos() {
    try { const g = JSON.parse(localStorage.getItem('monitor-sp-onibus')); return Array.isArray(g.pontos) ? g.pontos : []; } catch { return []; }
  }
  const emMin = h => { const [x, y] = String(h).split(':').map(Number); return x * 60 + y; };
  // 'm' (ida), 't' (volta) ou '' fora das janelas e nos fins de semana
  function janela() {
    const c = config();
    if (teste) return 'm';
    const dia = new Date(Clima.dia() + 'T12:00:00Z').getUTCDay(), m = Clima.minutos();
    if (!c.onibus || dia === 0 || dia === 6) return '';
    if (m >= emMin(c.idaIni) && m < emMin(c.idaFim)) return 'm';
    if (m >= emMin(c.voltaIni) && m < emMin(c.voltaFim)) return 't';
    return '';
  }
  const doPeriodo = per => pontos().filter(p => !p.per || p.per === per);

  async function consultar(consulta, params) {
    const r = await fetch(`${PONTE}?${new URLSearchParams({ consulta, ...params })}`, { signal: AbortSignal.timeout(20000) });
    const d = await r.json();
    if (d && d.erro) throw new Error(d.erro);
    return d;
  }
  async function codigosDe(linha, sentido) {
    if (!codigos[linha]) {
      const [letreiro, tipo] = linha.split('-'), achados = {};
      for (const l of await consultar('Linha/Buscar', { termosBusca: letreiro })) if (l.lt === letreiro && String(l.tl) === tipo) achados[l.sl] = l.cl;
      // linha circular tem um sentido só na tabela e dois códigos na API
      circular[linha] = (await (await fetch(`../monitor-sp/dados/onibus/${linha}.json`)).json()).s.length === 1;
      codigos[linha] = achados;
    }
    return circular[linha] ? Object.values(codigos[linha]) : [codigos[linha][sentido]].filter(Boolean);
  }

  async function buscar(per) {
    if (buscando) return;
    buscando = true;
    const novos = [];
    const r = await Promise.allSettled(doPeriodo(per).flatMap(p => p.linhas.map(async ([linha, sentido]) => {
      for (const cl of await codigosDe(linha, sentido)) {
        const d = await consultar('Previsao', { codigoParada: p.cp, codigoLinha: cl });
        for (const l of (d.p && d.p.l) || []) for (const v of l.vs || []) {
          let min = emMin(v.t) - emMin(d.hr);    // pelo relógio da SPTrans, não pelo do aparelho
          if (min < -720) min += 1440;
          if (min >= 0 && !novos.some(x => x.prefixo === v.p)) novos.push({ linha: linha.split('-')[0], prefixo: v.p, quando: Date.now() + min * MIN });
        }
      }
    })));
    buscando = false;
    if (r.length && r.every(x => x.status === 'rejected')) return;   // sem rede: fica com o que tinha
    chegando = novos.sort((a, b) => a.quando - b.quando); lidoEm = Date.now();
  }
  function verificar() {
    const per = janela();
    if (teste) { chegando = [['702U', 6], ['701U', 9], ['7411', 13]].map(([linha, m], i) => ({ linha, prefixo: i, quando: Date.now() + m * MIN })); lidoEm = Date.now(); return; }
    if (!per) { chegando = []; avisados.clear(); return; }
    if (document.hidden || Date.now() < proxima || !doPeriodo(per).length) return;
    proxima = Date.now() + MIN;
    buscar(per);
  }
  // os próximos, com os minutos de agora; leitura com mais de 4 min não vale
  const proximos = () => !janela() || Date.now() - lidoEm > 4 * MIN ? [] : chegando
    .map(c => ({ ...c, min: Math.round((c.quando - Date.now()) / MIN) })).filter(c => c.min >= 0);
  const curto = c => c.min < 1 ? `${c.linha}: agora` : `${c.linha}: ${c.min} min.`;

  // Aviso quando um ônibus novo entra no tempo pedido; os que vêm logo atrás vão junto.
  function proximoAviso() {
    const antes = +config().onibusMin || 10, lista = proximos();
    if (Date.now() - ultimoAviso < 4 * MIN) return null;
    if (!lista.some(c => c.min >= 2 && c.min <= antes && !avisados.has(c.prefixo))) return null;
    const vao = lista.filter(c => c.min >= 2 && c.min <= antes + 6).slice(0, 4);
    for (const c of vao) if (c.min <= antes) avisados.set(c.prefixo, Date.now());
    ultimoAviso = Date.now();
    return { titulo: ['ÔNIBUS', janela() === 'm' ? 'DA IDA' : 'DA VOLTA'], texto: vao.map(curto).join(' ') };
  }
  function fala() {
    const [a, b] = proximos();
    if (!a) return null;
    if (a.min < 2) return `${a.linha} chegando no ponto!`;
    return b ? `${a.linha} em ${a.min} min. Depois, ${b.linha} em ${b.min}.` : `${a.linha} em ${a.min} min.`;
  }
  const resumo = () => { const [a] = proximos(); return a ? curto(a) : null; };
  function situacao() {
    const n = pontos().length;
    return n ? `${n === 1 ? 'Um ponto lido' : n + ' pontos lidos'} do Monitor SP.` : 'Escolha seus pontos na aba Ônibus do Monitor SP, neste aparelho.';
  }

  return {
    iniciar(lerConfig) { config = lerConfig; verificar(); setInterval(verificar, 10000); document.addEventListener('visibilitychange', verificar); },
    proximoAviso, fala, resumo, situacao, janela,
  };
})();
