'use strict';
// Manchetes (do Reader, no mesmo endereço) e feriados (BrasilAPI).
const Noticias = (() => {
  const MIN = 60000, HORA = 60 * MIN;
  const { ler, gravar } = Clima;
  const PADRAO = ['Brasil', 'São Paulo'];
  let itens = [], proxima = 0, buscando = false;
  let temas = ler('temas');
  if (!Array.isArray(temas)) temas = PADRAO;
  let vistas = ler('vistas');
  if (!Array.isArray(vistas)) vistas = [];
  const feriados = ler('feriados') || {};

  // Troca sinais que a fonte do letreiro não tem.
  const limpar = s => s.replace(/[‘’´`]/g, "'").replace(/[“”«»]/g, '"').replace(/[–—−]/g, '-').replace(/…/g, '...').replace(/º/g, '°').replace(/ª/g, 'a').replace(/\s+/g, ' ').trim();
  function encurtar(s, max) {
    if (s.length <= max) return s;
    const c = s.slice(0, max - 3);
    return c.slice(0, Math.max(c.lastIndexOf(' '), max / 2)) + '...';
  }

  async function buscarManchetes() {
    if (buscando || Date.now() < proxima) return;
    buscando = true;
    try {
      const r = await fetch('../reader/manchetes.json', { signal: AbortSignal.timeout(15000), cache: 'no-cache' });
      const j = r.ok && await r.json();
      if (!j || !Array.isArray(j.items)) throw new Error('sem manchetes');
      itens = j.items.filter(i => i && typeof i.title === 'string' && typeof i.category === 'string');
      proxima = Date.now() + 30 * MIN;
    } catch { proxima = Date.now() + 5 * MIN; }
    buscando = false;
  }

  // ---------- Feriados: nacionais da BrasilAPI, mais os de São Paulo ----------
  const LOCAIS = { '01-25': 'Aniversário de São Paulo', '07-09': 'Revolução de 1932' };
  const tentou = {};
  async function buscarFeriados(ano) {
    if (feriados[ano] || Date.now() - tentou[ano] < HORA) return;
    tentou[ano] = Date.now();
    try {
      const r = await fetch('https://brasilapi.com.br/api/feriados/v1/' + ano, { signal: AbortSignal.timeout(15000) });
      const j = r.ok && await r.json();
      if (!Array.isArray(j) || !j.length) return;
      feriados[ano] = Object.fromEntries(j.map(f => [f.date, f.name]));
      gravar('feriados', feriados);
    } catch { /* tenta de novo em uma hora */ }
  }
  const amanha = d => new Date(Date.parse(d + 'T12:00:00Z') + 24 * HORA).toISOString().slice(0, 10);
  function feriado(dia) {
    const f = (feriados[dia.slice(0, 4)] || {})[dia] || LOCAIS[dia.slice(5)];
    return f && limpar(f.replace(/Confraternização mundial/i, 'Ano-Novo'));
  }

  function verificar() {
    if (document.hidden) return;
    buscarManchetes();
    const hoje = Clima.dia();
    buscarFeriados(hoje.slice(0, 4));
    if (hoje.slice(5, 7) === '12') buscarFeriados(String(+hoje.slice(0, 4) + 1));
  }

  // Uma manchete por hora, de até 6 horas atrás, sem repetir
  const serve = i => temas.includes(i.category) && Date.now() - Date.parse(i.date) < 6 * HORA && !vistas.includes(i.title);
  function proximaManchete(forcar) {
    const ultima = ler('noticia') || 0;
    if (!forcar && Date.now() - ultima < HORA) return null;
    const i = itens.find(serve);
    if (!i) return null;
    if (!forcar) {
      vistas = [...vistas, i.title].slice(-200);
      gravar('vistas', vistas); gravar('noticia', Date.now());
    }
    const fonte = limpar(String(i.source || '').split(/ [—-] | \(/)[0]);
    return { tema: i.category, texto: encurtar(limpar(i.title), 110) + (fonte ? ' Fonte: ' + encurtar(fonte, 24) : '') };
  }
  // Uma manchete qualquer do dia, para a capa do jornal (não conta como vista)
  function umaManchete() {
    const op = itens.filter(i => temas.includes(i.category) && Date.now() - Date.parse(i.date) < 24 * HORA);
    const i = op[Math.random() * op.length | 0];
    return i ? limpar(i.title) : null;
  }
  return {
    iniciar() {
      verificar();
      setInterval(verificar, MIN);
      document.addEventListener('visibilitychange', verificar);
      window.addEventListener('online', () => { proxima = 0; verificar(); });
    },
    proximaManchete, umaManchete, feriado, amanha,
    temas: () => [...new Set([...itens.map(i => i.category), ...temas])],
    escolhidos: () => temas,
    escolher(l) { temas = l; gravar('temas', l); },
  };
})();
