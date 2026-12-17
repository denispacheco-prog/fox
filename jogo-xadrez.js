'use strict';
// Xadrez contra o Fox: a tela, o relógio e as lições do fim. As regras e o "pensar"
// ficam no xadrez.js, que também roda em segundo plano (Web Worker) para não travar o Fox.
// 2 minutos para cada um, mais 2 segundos por lance, sem voltar atrás; as cores alternam.
const JogoXadrez = (() => {
  const L = 21, BX = 6, BY = 98, TEMPO = 120000, BONUS = 2000;
  // Tabuleiros nas cores do Fox: casa clara, casa escura. Um sorteado por partida, sem repetir o último.
  const TABULEIROS = [['#ffb3dc', '#c9468f'], ['#b4e2b4', '#4a9a68'], ['#cdbcf0', '#8463c4'], ['#aee6e6', '#3a98a4'], ['#f4e0a4', '#c08c3c'], ['#c6c2d6', '#7d789c']];
  const NIVEIS = [['tranquilo', 'TRANQUILO', 'BOM PARA TREINAR', '#6fd08a'], ['esperto', 'ESPERTO', 'JÁ COMPLICA A VIDA', '#f0b040'], ['bravo', 'BRAVO', 'NÃO PERDOA NADA', '#ff7fca']];

  // Peças: meia linha (espelhada, a última coluna é o meio) ou linha inteira de 15. x: detalhe.
  const DESENHOS = [null,
    ['......oo', '.....ooo', '....oooo', '....oooo', '.....ooo', '...ooooo', '.....ooo', '.....ooo', '.....ooo', '....oooo', '..oooooo', '.ooooooo', '.ooooooo'],
    ['......o.o......', '.....ooooo.....', '....ooooooo....', '...oooooooooo..', '..ooxoooooooo..', '.ooooooooooooo.', 'oooooooooooooo.', 'oooooooooooooo.', 'ooo..ooooooooo.', '.o..oooooooooo.', '....ooooooooo..', '...ooooooooo...', '..oooooooooo...', '..ooooooooooo..', '.ooooooooooooo.', '.ooooooooooooo.'],
    ['.......o.......', '......ooo......', '.....ooxoo.....', '....ooxxooo....', '...oooxooooo...', '...ooooooooo...', '...ooooooooo...', '....ooooooo....', '.....xxxxx.....', '....ooooooo....', '.....ooooo.....', '.....ooooo.....', '....ooooooo....', '..ooooooooooo..', '.ooooooooooooo.', '.ooooooooooooo.'],
    ['.ooo..oo', '.ooo..oo', '.ooooooo', '.ooooooo', '...xxxxx', '...ooooo', '...ooooo', '...ooooo', '...ooooo', '...ooooo', '...xxxxx', '..oooooo', '.ooooooo', 'oooooooo', 'oooooooo'],
    ['.......o', 'o...o..o', 'o...o..o', 'oo..oo.o', 'oo..oooo', 'ooo.oooo', 'oooooooo', '.ooooooo', '.ooooooo', '..oooooo', '..xxxxxx', '...ooooo', '..oooooo', '.ooooooo', 'oooooooo', 'oooooooo'],
    ['.......o', '......oo', '.......o', '.ooo...o', 'oooooo.o', 'oooooooo', 'ooxooooo', 'ooxoooox', 'oooxooox', '.ooooooo', '..oooooo', '..xxxxxx', '..oooooo', '.ooooooo', 'oooooooo', 'oooooooo']];
  const inteira = s => s.length === 15 ? s : s + [...s.slice(0, 7)].reverse().join('');
  // corpo, luz, sombra, contorno
  const CORES = { 1: ['#f6ecd4', '#ffffff', '#c4b08c', '#1a1024'], '-1': ['#33234a', '#8a68b4', '#1e1230', '#0b0714'] };

  // ---------- Textos das lições ----------
  const NOME = ['', 'PEÃO', 'CAVALO', 'BISPO', 'TORRE', 'DAMA', 'REI'], FEM = [0, 0, 0, 0, 1, 1, 0];
  const art = t => (FEM[t] ? 'A ' : 'O ') + NOME[t], seu = t => (FEM[t] ? 'SUA ' : 'SEU ') + NOME[t], meu = t => (FEM[t] ? 'MINHA ' : 'MEU ') + NOME[t];
  const pelo = t => (FEM[t] ? 'PELA ' : 'PELO ');
  const TEMAS = { solta: 'PEÇA SOLTA', soltaV: 'PEÇA DE GRAÇA', troca: 'TROCA RUIM', trocaV: 'TROCA BOA', garfo: 'GARFO MEU', garfoV: 'GARFO SEU', espeto: 'ESPETO MEU', espetoV: 'ESPETO SEU',
    cravada: 'CRAVADA MINHA', cravadaV: 'CRAVADA SUA', mateSofrido: 'REI EM PERIGO', matePerdido: 'MATE PERDIDO' };
  const DICAS = {
    solta: 'DICA: ANTES DE JOGAR, VEJA QUAL PEÇA SUA FICOU SEM DEFESA.', soltaV: 'DICA: A CADA LANCE MEU, PROCURE PEÇA MINHA SEM DEFESA.',
    troca: 'DICA: CONTE QUANTO VALE O QUE SAI E O QUE ENTRA NA TROCA.', trocaV: 'DICA: PEÇA BARATA ATACANDO PEÇA CARA É SEMPRE BOM SINAL.',
    garfo: 'DICA: CUIDADO COM DUAS PEÇAS AO ALCANCE DO MESMO CAVALO OU PEÃO.', garfoV: 'DICA: PROCURE A CASA QUE ATACA DUAS PEÇAS DE UMA VEZ.',
    espeto: 'DICA: EVITE REI E DAMA NA MESMA LINHA OU DIAGONAL.', espetoV: 'DICA: DUAS PEÇAS EM FILA? ATAQUE A DA FRENTE.',
    cravada: 'DICA: PEÇA NA FRENTE DO REI PODE FICAR PRESA. TIRE O REI DA LINHA.', cravadaV: 'DICA: PEÇA PRESA NA FRENTE DO REI É ALVO FÁCIL.',
    mateSofrido: 'DICA: CONFIRA OS MEUS XEQUES ANTES DE CADA LANCE.', matePerdido: 'DICA: COMECE SEMPRE OLHANDO OS XEQUES.',
    outro: 'DICA: XEQUES, CAPTURAS E AMEAÇAS. OLHE NESSA ORDEM.',
  };
  const chaveTema = a => a.tema + (a.quem === 'voce' ? 'V' : '');
  // a: resultado de Xadrez.analisar; p: posição antes do lance; l: lance jogado
  function explicar(p, l, a) {
    const voce = a.quem === 'voce', q = Xadrez.ler(Xadrez.escrever(p));
    if (voce) Xadrez.fazer(q, a.bom); else { Xadrez.fazer(q, l); if (a.resposta) Xadrez.fazer(q, a.resposta); }
    const alvo = (a.alvos || []).map(s => Math.abs(q.b[s])).sort((x, y) => a.tema === 'garfo' ? (y === 6) - (x === 6) || y - x : 0);
    const dele = voce ? meu : seu, dono = voce ? seu : meu;
    switch (a.tema) {
      case 'mateSofrido': return a.lances > 1 ? `DEPOIS DESTE LANCE EU TINHA MATE EM ${a.lances}.` : 'DEPOIS DESTE LANCE EU DAVA MATE NA HORA!';
      case 'matePerdido': return a.lances > 1 ? `AQUI VOCÊ TINHA MATE EM ${a.lances}!` : 'AQUI VOCÊ TINHA MATE EM UM LANCE!';
      case 'solta': return voce ? `${meu(a.peca)} ESTAVA SEM DEFESA. DAVA PARA PEGAR DE GRAÇA!` : `${seu(a.peca)} FICOU SEM DEFESA. EU PEGAVA DE GRAÇA.`;
      case 'troca': return voce ? `DAVA PARA TROCAR ${seu(a.por)} ${pelo(a.peca)}${meu(a.peca)}.` : `TROCA RUIM: ${seu(a.peca)} ${pelo(a.por)}${meu(a.por)}.`;
      case 'garfo': return `GARFO! ${dono(a.peca)} ${voce ? 'PODIA ATACAR' : 'ATACAVA'} ${dele(alvo[0])} E ${dele(alvo[1])} JUNTOS.`;
      case 'espeto': return `ESPETO! EU ${voce ? 'TINHA' : 'ATACAVA'} ${dele(alvo[0])} NA FRENTE E ${art(alvo[1])} ATRÁS.`;
      case 'cravada': return `CRAVADA! SE ${dele(alvo[0])} SAI, O REI FICA EM XEQUE.`;
      default: return 'AQUI HAVIA UM LANCE BEM MELHOR QUE ESTE.';
    }
  }
  // Os momentos que mais ensinam (até dois), na ordem em que aconteceram
  function escolher(analises) {
    const peso = x => Math.min(x.a.perda, 1200) + (x.a.tema === 'outro' ? 0 : 400), ruins = analises.filter(x => x.a.tema && x.a.perda >= 150).sort((x, y) => peso(y) - peso(x)), r = [];
    for (const x of ruins) if (r.length < 2 && !r.some(y => Math.abs(y.q - x.q) <= 3 && chaveTema(y.a) === chaveTema(x.a))) r.push(x);
    return r.sort((x, y) => x.q - y.q);
  }
  // Com o tempo do outro esgotado, rei sozinho (ou com uma peça menor) não ganha: empate
  function podeGanhar(p, lado) {
    let menores = 0;
    for (const v of p.b) { const t = v * lado; if (t === 1 || t === 4 || t === 5) return true; if (t === 2 || t === 3) menores++; }
    return menores > 1;
  }

  function criar(k) {
    const X = Xadrez, um = l => l[Math.floor(Math.random() * l.length)], agora = () => performance.now();
    const st = { cor: -1, nivel: 'tranquilo', tab: -1, niveis: {}, temas: {}, ...(k.recordes().xadrez || {}) };
    let pecas = null, tab, fase, eu, p, vistas, relogio, feitos, meus, sel, alvos, ultimo, anima, resposta, pensa, vez = 0, antes = agora(), t = 0;
    let recado = '', recadoAte = 0, certezaAte = 0, susto = 0, feliz = 0, analises = [], pendentes = 0, fimEm = 0, resultado = 0, motivo = '', licoes = null, lic = null, aviso10 = false, perigo = false;

    // ---------- Pensar em segundo plano: um para o jogo do Fox, outro para as lições ----------
    const fila = new Map();
    let ultimoId = 0;
    const naMao = (pedido, args, ok) => setTimeout(() => ok(X[pedido](...args)), 20);
    function ajudante() {
      const a = { w: null, meus: new Set() };
      const desistir = () => {                       // sem Worker: pensa aqui mesmo
        if (a.w) a.w.terminate();
        a.w = null;
        for (const id of a.meus) { const f = fila.get(id); fila.delete(id); if (f) naMao(f.pedido, f.args, f.ok); }
        a.meus.clear();
      };
      try {
        a.w = new Worker('xadrez.js');
        a.w.onmessage = e => { const f = fila.get(e.data.id); fila.delete(e.data.id); a.meus.delete(e.data.id); if (f) f.ok(e.data.r); };
        a.w.onerror = desistir;
      } catch { a.w = null; }
      return a;
    }
    const cabeca = ajudante(), professor = ajudante();
    function pedir(a, pedido, args, ok) {
      if (!a.w) return naMao(pedido, args, ok);
      const id = ++ultimoId;
      fila.set(id, { pedido, args, ok }); a.meus.add(id);
      a.w.postMessage({ id, pedido, args });
    }

    const guardar = () => k.recorde('xadrez', st);
    const placar = n => ({ v: 0, e: 0, d: 0, ...(st.niveis[n] || {}) });
    function dizer(s, tempo = 48) { recado = s; recadoAte = t + tempo; }
    function escolherNivel() {
      fase = 'nivel'; vez++; eu = -st.cor; p = X.ler(X.INICIO); sel = -1; alvos = []; lic = null; licoes = null; susto = feliz = 0;
      const op = TABULEIROS.map((_, i) => i).filter(i => i !== st.tab), forcado = k.teste('tab');
      tab = TABULEIROS[st.sorteado = forcado !== null && TABULEIROS[forcado] ? +forcado : um(op)];
    }
    function comecar(nivel) {
      st.nivel = nivel; st.cor = eu; st.tab = st.sorteado; delete st.sorteado; guardar();
      p = X.ler(k.teste('fen') || X.INICIO); vistas = [X.chave(p)];
      if (k.teste('fen')) eu = p.lado;
      relogio = { 1: TEMPO, '-1': TEMPO }; feitos = meus = 0; sel = -1; alvos = []; ultimo = 0; anima = null; resposta = 0; certezaAte = 0; aviso10 = perigo = false;
      analises = []; pendentes = 0; fase = 'joga'; vez++;
      dizer(p.lado === eu ? um(['VOCÊ COMEÇA. BOA SORTE!', 'AS BRANCAS SÃO SUAS. VAI!']) : um(['EU COMEÇO! PRESTA ATENÇÃO.', 'HOJE AS BRANCAS SÃO MINHAS.']), 60);
      if (p.lado !== eu) pensar();
    }
    function pensar() {
      const v = vez, r = relogio[-eu];
      resposta = 0;
      pensa = r < 10000 ? 250 : r < 30000 ? 400 + Math.random() * 600 : feitos < 8 ? 500 + Math.random() * 900 : 800 + Math.random() * Math.random() * 4200;
      pedir(cabeca, 'jogar', [X.escrever(p), st.nivel, [...vistas]], l => { if (v === vez) resposta = l; });
    }
    function jogar(l) {
      const lado = p.lado, deu = lado === eu, fen = X.escrever(p), tomou = X.tipo(l) === 1 ? 1 : Math.abs(p.b[X.para(l)]);
      if (deu) {
        const v = vez, q = ++meus;
        pendentes++;
        pedir(professor, 'analisar', [fen, l], a => { if (v !== vez) return; pendentes--; analises.push({ fen, l, a, q }); });
      }
      if (feitos >= 2) relogio[lado] += BONUS;
      X.fazer(p, l); vistas.push(X.chave(p)); feitos++; ultimo = l; anima = { l, ini: t };
      perigo = X.emXeque(p);
      if (deu) { sel = -1; alvos = []; }
      const f = X.fim(p, vistas);
      if (f) return acabar(f === 'mate' ? (deu ? 1 : -1) : 0, f);
      if (deu) {
        if (perigo) { susto = t + 14; dizer(um(['AI, XEQUE!', 'OPA, MEU REI!'])); }
        else if (tomou > 1) { susto = t + 14; dizer(um([`EI! ${meu(tomou)}!`, `ADEUS, ${meu(tomou)}.`])); }
        pensar();
      } else {
        if (perigo) dizer(um(['XEQUE!', 'XEQUE! E AGORA?']));
        else if (tomou > 1) { feliz = t + 16; dizer(um([`PEGUEI ${art(tomou)}!`, `${art(tomou)} É ${FEM[tomou] ? 'MINHA' : 'MEU'}!`])); }
        if (sel >= 0) escolherPeca(sel);             // a peça que já estava escolhida continua
      }
    }
    function acabar(r, por) {
      resultado = r; motivo = por; fase = 'fim'; fimEm = t; sel = -1; alvos = []; licoes = null; certezaAte = 0;
      st.niveis[st.nivel] = placar(st.nivel);
      st.niveis[st.nivel][r > 0 ? 'v' : r < 0 ? 'd' : 'e']++;
      guardar();
    }
    function montarLicoes() {
      licoes = escolher(analises);
      for (const { a } of licoes) if (a.tema !== 'outro') st.temas[chaveTema(a)] = (st.temas[chaveTema(a)] || 0) + 1;
      if (licoes.length) guardar();
    }
    function abrirLicao(i) {
      const x = licoes[i], base = X.ler(x.fen);
      fase = 'licao'; p = X.ler(x.fen); perigo = X.emXeque(p); sel = -1; alvos = []; anima = null; ultimo = 0;
      lic = { i, x, etapa: 'mostra', ini: t, texto: explicar(base, x.l, x.a), certo: 0, testando: false };
    }
    function tentar() { lic.etapa = 'tenta'; lic.ini = t; p = X.ler(lic.x.fen); sel = -1; alvos = []; anima = null; lic.texto = `SUA VEZ: ACHE UM LANCE MELHOR COM ${eu > 0 ? 'AS BRANCAS' : 'AS PRETAS'}.`; }
    function revelar(l, texto) {
      lic.etapa = 'certo'; lic.certo = l; lic.ini = t; lic.testando = false; sel = -1; alvos = [];
      p = X.ler(lic.x.fen); X.fazer(p, l); anima = { l, ini: t };
      lic.texto = texto + ' ' + DICAS[chaveTema(lic.x.a)];
    }
    function arriscar(l) {                           // lance tentado na lição
      if (lic.testando) return;
      if (l === lic.x.l) { lic.texto = 'ESSE FOI O DA PARTIDA! PROCURE OUTRO.'; sel = -1; alvos = []; return; }
      const meuLic = lic;
      lic.testando = true; lic.texto = 'DEIXA EU VER...'; sel = -1; alvos = [];
      pedir(professor, 'testar', [lic.x.fen, l, lic.x.a.bom], ok => {
        if (lic !== meuLic || lic.etapa !== 'tenta') return;
        if (ok) { feliz = t + 36; revelar(l, 'ISSO!'); } else { lic.testando = false; lic.texto = um(['AINDA NÃO. OLHE DE NOVO!', 'HUM, ESSE NÃO RESOLVE. TENTE OUTRO.']); }
      });
    }
    function escolherPeca(s) { sel = s; alvos = p.lado === eu ? X.lances(p).filter(l => X.de(l) === s && (!X.promo(l) || X.promo(l) === 5)) : []; if (p.b[s] * eu <= 0) sel = -1; }
    const casaEm = (x, y) => {
      const a = Math.floor((x - BX) / L), b = Math.floor((y - BY) / L);
      return a < 0 || a > 7 || b < 0 || b > 7 ? -1 : eu > 0 ? a + 16 * (7 - b) : 7 - a + 16 * b;
    };
    const lugar = s => eu > 0 ? [BX + (s & 7) * L, BY + (7 - (s >> 4)) * L] : [BX + (7 - (s & 7)) * L, BY + (s >> 4) * L];
    const hora = ms => { if (ms < 10000) return (Math.max(0, ms) / 1000).toFixed(1).replace('.', ','); const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const saldo = () => { let s = 0; for (const v of p.b) s += Math.sign(v) * [0, 1, 3, 3, 5, 9, 0][Math.abs(v)]; return s * eu; };

    // ---------- Desenho ----------
    function prepararPecas() {
      pecas = {};
      for (const lado of [1, -1]) for (let n = 1; n < 7; n++) {
        const [c, d] = k.tela(17, 18), ls = DESENHOS[n].map(inteira), y0 = 17 - ls.length, [corpo, luz, sombra, contorno] = CORES[lado];
        const px = (x, y, cor) => { d.fillStyle = cor; d.fillRect(x, y, 1, 1); };
        const cada = f => ls.forEach((s, y) => [...s].forEach((ch, x) => { if (ch !== '.') f(x + 1, y + y0, ch, s[x - 1] || '.', s[x + 1] || '.'); }));
        cada((x, y) => { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) px(x + a, y + b, contorno); });
        cada((x, y, ch, e, dir) => px(x, y, ch === 'x' ? (lado > 0 ? '#6d4a7a' : '#c8a8ec') : e === '.' ? luz : dir === '.' ? sombra : corpo));
        pecas[n * lado] = c;
      }
    }
    function moldura(x, y, cor) { const { R } = k; R(x, y, L, 2, cor); R(x, y + L - 2, L, 2, cor); R(x, y, 2, L, cor); R(x + L - 2, y, 2, L, cor); }
    function desenharTabuleiro(b, marcas) {          // marcas: [casa, cor][]
      const { R } = k;
      k.caixa(BX - 3, BY - 3, L * 8 + 5, L * 8 + 5, '#0b0912', '#4a4060');
      for (let i = 0; i < 64; i++) R(BX + (i & 7) * L, BY + (i >> 3) * L, L, L, tab[(i & 7) + (i >> 3) & 1]);
      for (const [s, cor, cheia] of marcas) { const [x, y] = lugar(s); if (cheia) R(x, y, L, L, cor); else moldura(x, y, cor); }
      const indo = anima && t - anima.ini < 3 ? anima : null;
      for (let s = 0; s < 120; s++) {
        if (s & 0x88) { s += 7; continue; }
        if (!b[s] || indo && s === X.para(indo.l)) continue;
        const [x, y] = lugar(s);
        k.carimbo(pecas[b[s]], x + 2, y + 1);
      }
      if (indo && b[X.para(indo.l)]) {               // a peça desliza em três quadros
        const [x0, y0] = lugar(X.de(indo.l)), [x1, y1] = lugar(X.para(indo.l)), f = (t - indo.ini + 1) / 4;
        k.carimbo(pecas[b[X.para(indo.l)]], x0 + (x1 - x0) * f + 2, y0 + (y1 - y0) * f + 1);
      }
      for (const l of alvos) {                       // para onde a peça escolhida pode ir
        const [x, y] = lugar(X.para(l));
        if (b[X.para(l)]) moldura(x, y, '#f0d040'); else { R(x + 7, y + 7, 7, 7, '#0b0912'); R(x + 8, y + 8, 5, 5, '#f0d040'); }
      }
    }
    function relogioEm(x, y, lado) {
      const ativo = fase === 'joga' && p.lado === lado && feitos >= 2, pouco = relogio[lado] < 20000, s = hora(relogio[lado]);
      k.caixa(x, y, 46, 17, ativo ? '#2a1830' : '#0b0912', ativo ? (pouco ? '#ff5a5a' : '#ff7fca') : '#4a4060');
      k.R(x + 4, y + 5, 7, 7, '#8a84a4'); k.R(x + 5, y + 6, 5, 5, lado > 0 ? '#f6ecd4' : '#1e1230');   // de que cor joga
      k.T(s, x + 43 - s.length * 6, y + 2, pouco ? '#ff7f7f' : ativo ? '#ffffff' : '#b9c0cc');
    }
    function quadroDeTexto(s, x, y, l, cor, borda) {
      const ls = k.quebrar(s, Math.floor((l - 8) / 6));
      k.caixa(x, y, l, 43, '#0b0912', borda);
      ls.slice(0, 3).forEach((s2, i) => k.T(s2, x + 5, y + 3 + Math.floor((3 - Math.min(3, ls.length)) * 6) + i * 13, cor));
    }
    function desenharNiveis() {
      const { R, T } = k;
      k.caixa(BX - 3, BY - 3, L * 8 + 5, 214, '#0b0912', '#4a4060');
      T('COM QUAL FOX VOCÊ JOGA?', 22, 101, '#f0b040');
      NIVEIS.forEach(([id, nome, descricao, cor], i) => {
        const y = 119 + i * 41, n = placar(id), s = `${n.v}-${n.e}-${n.d}`;
        k.caixa(9, y, 162, 36, st.nivel === id ? '#1c1828' : '#120f1c', st.nivel === id ? cor : '#2a2438');
        R(15, y + 9, 4, 4, cor); T(nome, 24, y + 4, cor); T(descricao, 24, y + 18, '#8a84a4');
        if (n.v + n.e + n.d) T(s, 166 - s.length * 6, y + 4, '#e8e4c8');
      });
      T(`VOCÊ JOGA DE ${eu > 0 ? 'BRANCAS' : 'PRETAS'}`, 30, 244, '#e8e4c8'); k.carimbo(pecas[2 * eu], 9, 242);
      T('2 MIN + 2 S POR LANCE', 30, 258, '#8a84a4');
      const [c, q] = Object.entries(st.temas).sort((a, b) => b[1] - a[1])[0] || [];
      if (q > 1 && TEMAS[c]) { const s = `FIQUE DE OLHO: ${TEMAS[c]}`; T(s, (180 - s.length * 6) >> 1, 275, '#5ccbd9'); }
      else T('VITÓRIAS-EMPATES-DERROTAS', 15, 275, '#5a5474');
      for (let i = 0; i < 32; i++) R(10 + (i & 15) * 10, 291 + (i >> 4) * 8, 10, 8, tab[(i & 15) + (i >> 4) & 1]);   // amostra do tabuleiro sorteado
    }
    const POR = { mate: ['MATE!', 'MATE!'], tempo: ['MEU TEMPO ACABOU!', 'SEU TEMPO ACABOU!'], desistiu: ['', 'VOCÊ DESISTIU.'] };
    const EMPATES = { afogado: 'REI AFOGADO.', repeticao: 'POSIÇÃO REPETIDA.', 50: '50 LANCES SEM CAPTURA.', pecas: 'FALTAM PEÇAS PARA O MATE.', tempo: 'TEMPO, MAS SEM PEÇAS PARA O MATE.' };
    function textoDoFim() {
      const a = resultado ? POR[motivo][resultado > 0 ? 0 : 1] : EMPATES[motivo];
      if (!licoes) return a + ' REVENDO A PARTIDA...';
      if (licoes.length) return `${a} ${licoes.length > 1 ? 'TENHO DOIS MOMENTOS' : 'TENHO UM MOMENTO'} PARA TE MOSTRAR.`;
      return a + (meus < 3 ? ' FOI RÁPIDO! MAIS UMA?' : ' E NENHUM ERRO GRAVE SEU. BOA!');
    }
    prepararPecas(); escolherNivel();
    if (NIVEIS.some(([id]) => id === k.teste('nivel'))) comecar(k.teste('nivel'));

    return {
      placa: 'XADREZ',
      estado: () => ({ fase, p, eu, relogio, licoes, lic, st, pendentes, resultado, motivo, recado }),
      linha: () => fase === 'nivel' ? 'PARTIDA RÁPIDA' : fase === 'licao' ? `LIÇÃO ${lic.i + 1} DE ${licoes.length}` : NIVEIS.find(([id]) => id === st.nivel)[1] + (fase === 'joga' ? '  LANCE ' + (Math.floor(feitos / 2) + 1) : ''),
      botao() {
        if (fase === 'nivel') return { nome: 'JOGAR', desenho: 'play' };
        if (fase === 'joga') return t < certezaAte ? { nome: 'CERTEZA?', desenho: 'bandeira', aceso: true } : { nome: 'DESISTIR', desenho: 'bandeira' };
        if (fase === 'fim') return !licoes ? { nome: 'REVENDO', desenho: 'play', apagado: true } : licoes.length ? { nome: 'LIÇÃO', desenho: 'play' } : { nome: 'DE NOVO', desenho: 'play' };
        if (lic.etapa === 'mostra') return { nome: 'TENTAR', desenho: 'play' };
        if (lic.etapa === 'tenta') return { nome: 'MOSTRAR', desenho: 'ok' };
        return lic.i + 1 < licoes.length ? { nome: 'PRÓXIMA', desenho: 'play' } : { nome: 'PRONTO', desenho: 'ok' };
      },
      apertar() {
        if (fase === 'nivel') comecar(st.nivel);
        else if (fase === 'joga') {
          if (t >= certezaAte) certezaAte = t + 36;
          else if (meus < 2) escolherNivel();        // mal começou: não conta
          else acabar(-1, 'desistiu');
        } else if (fase === 'fim') { if (licoes) { if (licoes.length) abrirLicao(0); else escolherNivel(); } }
        else if (lic.etapa === 'mostra') tentar();
        else if (lic.etapa === 'tenta') revelar(lic.x.a.bom, 'ERA ESTE!');
        else if (lic.i + 1 < licoes.length) abrirLicao(lic.i + 1);
        else escolherNivel();
      },
      toque(x, y) {
        if (fase === 'nivel') { const i = Math.floor((y - 119) / 41); if (y >= 119 && i < 3) comecar(NIVEIS[i][0]); return; }
        if (fase === 'licao' && lic.etapa === 'mostra' && y >= BY) return tentar();
        if (fase !== 'joga' && !(fase === 'licao' && lic.etapa === 'tenta')) return;
        const s = casaEm(x, y);
        if (s < 0) return;
        const l = alvos.find(v => X.para(v) === s);
        if (l) { if (fase === 'joga') jogar(l); else arriscar(l); return; }
        if (p.b[s] * eu > 0 && s !== sel) escolherPeca(s); else { sel = -1; alvos = []; }
      },
      segurar(x, y) { this.toque(x, y); },
      passo() {
        t++;
        const a = agora(), dt = Math.min(250, a - antes);   // com aviso na tela ou app escondido, o relógio para
        antes = a;
        if (fase === 'joga') {
          if (feitos >= 2) {
            relogio[p.lado] -= dt;
            if (p.lado === eu && relogio[eu] < 10000 && !aviso10) { aviso10 = true; dizer('10 SEGUNDOS! CORRE!'); }
            if (relogio[p.lado] <= 0) { const vence = -p.lado; relogio[p.lado] = 0; return acabar(podeGanhar(p, vence) ? (vence === eu ? 1 : -1) : 0, 'tempo'); }
          }
          pensa -= dt;
          if (p.lado !== eu && resposta && pensa <= 0) { const l = resposta; resposta = 0; jogar(l); }
        } else if (fase === 'fim' && !licoes && (t - fimEm > 14 && !pendentes || t - fimEm > 120)) montarLicoes();
        else if (fase === 'licao' && lic.etapa === 'mostra') {   // repete: a posição, o lance jogado e a resposta
          const c = (t - lic.ini) % 66, { l, a } = lic.x;
          if (c === 1) { p = X.ler(lic.x.fen); anima = null; lic.passo = 0; }
          if (c === 14) { X.fazer(p, l); anima = { l, ini: t }; lic.passo = 1; }
          if (c === 32 && a.resposta && a.quem !== 'voce' && a.tema !== 'matePerdido' && a.tema !== 'outro') { X.fazer(p, a.resposta); anima = { l: a.resposta, ini: t }; lic.passo = 2; }
        }
      },
      pose(q) {
        q.costas = q.boca = q.susto = q.bracos = 0;
        const acabou = fase === 'fim', ri = () => [1, 2, 3, 2][Math.floor(t / 2) % 4];
        if (t < susto || acabou && resultado > 0 && t - fimEm < 24) { q.susto = 1; q.abertura = 1; q.dx = 0; q.dy = 3; }
        else if (t < feliz || acabou && resultado < 0 && t - fimEm < 40) { q.boca = ri(); q.dx = q.dy = 0; }
        else if (fase === 'joga' && p.lado !== eu) { q.dy = 3; q.dx = [-2, -1, 1, 2, 1, -1][Math.floor(t / 5) % 6]; }   // pensando: varre o tabuleiro
        else if (fase === 'joga') { q.dx = 0; q.dy = t % 70 < 48 ? 3 : 0; }            // espera e olha para você
        else if (fase === 'licao') { q.dy = t % 50 < 30 ? 3 : 0; q.dx = 0; if (t - lic.ini < 20) q.boca = ri(); }
        else q.dx = q.dy = 0;
      },
      desenhar() {
        const { R, T, S } = k;
        k.fox(58, 46 + (t < feliz ? -Math.abs(3 - t % 6) : 0), 2 / 3);
        if (fase === 'nivel') { desenharNiveis(); return; }
        const marcas = [];
        if (fase === 'licao') {
          const { l, a } = lic.x;
          if (lic.etapa === 'mostra') {
            if (lic.passo === 2) marcas.push([X.de(a.resposta), '#f0b040'], [X.para(a.resposta), '#f0b040']);
            else if (lic.passo === 1) marcas.push([X.de(l), '#ff3b3b'], [X.para(l), '#ff3b3b']);
          } else if (lic.etapa === 'certo') marcas.push([X.de(lic.certo), '#4dff88'], [X.para(lic.certo), '#4dff88']);
        } else if (ultimo) for (const c of [X.de(ultimo), X.para(ultimo)]) marcas.push([c, tab === TABULEIROS[4] ? 'rgba(80,220,255,.55)' : 'rgba(255,222,50,.6)', 1]);
        if (fase !== 'licao' && perigo) marcas.push([p.lado > 0 ? p.rb : p.rp, '#ff3b3b']);
        if (sel >= 0) marcas.push([sel, '#f0d040']);
        desenharTabuleiro(p.b, marcas);
        const mao = k.cor('pele'), dedo = k.cor('peleSombra');
        for (const x of [51, 119]) { R(x, BY - 9, 10, 7, mao); for (let d = 3; d < 9; d += 3) R(x + d, BY - 9, 1, 7, dedo); }
        if (fase === 'licao') {
          const s = { mostra: 'O QUE HOUVE', tenta: 'SUA VEZ', certo: 'MELHOR' }[lic.etapa], cor = { mostra: '#ff7fca', tenta: '#f0d040', certo: '#6fd08a' }[lic.etapa];
          S('LANCE ' + lic.x.q, 5, 78, '#b9c0cc'); if (lic.etapa !== 'mostra') S(s, 175 - s.length * 6, 78, cor);
          return quadroDeTexto(lic.texto, 3, 269, 173, '#e8e4c8', cor);
        }
        relogioEm(130, 76, -eu);
        if (fase === 'fim') {
          const cor = resultado > 0 ? '#6fd08a' : resultado < 0 ? '#ff7fca' : '#f0b040';
          if (t - fimEm > 8 && t - fimEm < 60) { const s = resultado > 0 ? 'VOCÊ VENCEU!' : resultado < 0 ? 'EU VENCI!' : 'EMPATE!', l = s.length * 12 + 14; k.caixa((180 - l) >> 1, 166, l, 32, '#0b0912', cor); T(s, (180 - s.length * 12 + 2) >> 1, 169, cor, 2); }
          return quadroDeTexto(textoDoFim(), 3, 269, 173, '#e8e4c8', cor);
        }
        relogioEm(130, 269, eu);
        const s = saldo(), texto = t < recadoAte ? recado : p.lado !== eu ? 'HUM' + '.'.repeat(1 + Math.floor(t / 5) % 3) : 'SUA VEZ.';
        if (s) { const m = s > 0 ? '+' + s : String(s); T(m, 173 - m.length * 6, 291, s > 0 ? '#6fd08a' : '#ff7fca'); }
        quadroDeTexto(texto, 3, 269, 122, '#5ccbd9', '#8f1c6b');
      },
      sair() { vez++; for (const a of [cabeca, professor]) if (a.w) a.w.terminate(); fila.clear(); },
    };
  }
  return { criar, explicar, escolher, podeGanhar, DICAS, TEMAS };
})();
if (typeof module !== 'undefined') module.exports = JogoXadrez;
