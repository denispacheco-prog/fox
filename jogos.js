'use strict';
// Joguinhos do Fox. Cada jogo é um objeto que o app.js chama a cada quadro:
//   placa, linha()          textos do topo
//   botao()                 { nome, desenho, apagado, aceso } do botão redondo
//   apertar()               toque no botão redondo
//   toque(x, y), segurar(x, y)   dedo na tela, em pixels lógicos (180 x 314)
//   passo()                 um quadro de jogo (parado enquanto há aviso na tela)
//   pose(p)                 muda a cara do Fox
//   desenhar()              desenha por cima da cidade
//   sair()                  desfaz o que mexeu na cena
// k: ferramentas do app.js (desenho, recordes e a briga de monstros).
const Jogos = (() => {
  const QPS = 12;
  const relogio = q => { const s = Math.floor(q / QPS); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const faixa = (k, y, linhas, cor) => {
    const l = Math.max(...linhas.map(t => t.length)) * 6 + 18, x = (180 - l) >> 1;
    k.caixa(x, y, l, linhas.length * 12 + 7, '#0b0912', cor);
    linhas.forEach((t, i) => k.T(t, (180 - t.length * 6 + 1) >> 1, y + 2 + i * 12, i ? '#b9c0cc' : cor));
  };

  // ---------- Campo minado: 8 x 10, com 10 alfinetes ----------
  // O primeiro toque nunca espeta. O botão redondo alterna entre cavar e marcar;
  // segurar o dedo também marca. Tocar num número já completo abre os vizinhos.
  function minado(k) {
    const COL = 8, LIN = 10, BOMBAS = 10, L = 18, X = 18, Y = 130;
    const CORES = ['', '#5ad0ff', '#6fd08a', '#ff7fca', '#c08fff', '#f0b040', '#3fb6c8', '#e8e4c8', '#b9c0cc'];
    let casas, marcando = false, fase, quadros, armado, medoAte = 0, fimEm = 0, recorde = false, espetada = -1, t = 0;
    const vizinhas = i => {
      const x = i % COL, y = Math.floor(i / COL), v = [];
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++)
        if ((a || b) && x + a >= 0 && x + a < COL && y + b >= 0 && y + b < LIN) v.push((y + b) * COL + x + a);
      return v;
    };
    function novo() {
      casas = Array.from({ length: COL * LIN }, () => ({ bomba: false, aberta: false, marca: false, q: 0 }));
      fase = 'joga'; quadros = 0; armado = false; marcando = false; recorde = false; espetada = -1; medoAte = 0;
    }
    function armar(livre) {
      const proibidas = new Set([livre, ...vizinhas(livre)]), op = casas.map((_, i) => i).filter(i => !proibidas.has(i));
      for (let q = 0; q < BOMBAS; q++) casas[op.splice(Math.floor(Math.random() * op.length), 1)[0]].bomba = true;
      casas.forEach((c, i) => { c.q = vizinhas(i).filter(v => casas[v].bomba).length; });
      armado = true;
    }
    function abrir(i) {
      const fila = [i];
      while (fila.length) {
        const j = fila.pop(), c = casas[j];
        if (c.aberta || c.marca) continue;
        c.aberta = true;
        if (c.bomba) { espetada = j; fase = 'perdeu'; fimEm = t; medoAte = 0; return; }
        if (!c.q) fila.push(...vizinhas(j));
      }
      if (casas.every(c => c.aberta || c.bomba)) ganhar();
    }
    function ganhar() {
      fase = 'ganhou'; fimEm = t; medoAte = 0;
      recorde = !(k.recordes().minado <= quadros);
      if (recorde) k.recorde('minado', quadros);
    }
    function marcar(i) { const c = casas[i]; if (!c.aberta) c.marca = !c.marca; }
    const casaEm = (x, y) => {
      const a = Math.floor((x - X) / L), b = Math.floor((y - Y) / L);
      return a >= 0 && a < COL && b >= 0 && b < LIN ? b * COL + a : -1;
    };
    novo();
    return {
      placa: 'CAMPO MINADO',
      estado: () => ({ fase, casas, marcando }),
      linha: () => `ALFINETES ${BOMBAS - casas.filter(c => c.marca).length}  ${relogio(quadros)}`,
      botao: () => fase !== 'joga' ? { nome: 'DE NOVO', desenho: 'play' } : marcando ? { nome: 'MARCAR', desenho: 'bandeira' } : { nome: 'CAVAR', desenho: 'pa' },
      apertar() { if (fase !== 'joga') novo(); else marcando = !marcando; },
      toque(x, y) {
        const i = casaEm(x, y);
        if (fase !== 'joga' || i < 0) return;
        const c = casas[i];
        if (c.aberta) {                            // número completo: abre o resto em volta
          const v = vizinhas(i);
          if (c.q && v.filter(j => casas[j].marca).length === c.q) for (const j of v) if (fase === 'joga') abrir(j);
          return;
        }
        if (marcando) return marcar(i);
        if (c.marca) return;
        if (!armado) armar(i);
        else if (vizinhas(i).some(j => casas[j].aberta)) medoAte = t + 8;   // o Fox nem quer ver
        abrir(i);
      },
      segurar(x, y) { const i = casaEm(x, y); if (fase === 'joga' && i >= 0) marcar(i); },
      passo() { t++; if (fase === 'joga' && armado) quadros++; },
      pose(p) {
        p.costas = p.boca = p.susto = p.bracos = 0;
        if (fase === 'ganhou') { p.boca = t - fimEm < 40 ? [1, 2, 3, 2][Math.floor(t / 2) % 4] : 0; p.dx = p.dy = 0; }
        else if (fase === 'perdeu') {
          p.dx = 0; p.dy = 3;
          if (t - fimEm < 24) { p.susto = 1; p.abertura = 1; p.boca = 2; } else if (p.abertura === 1) p.abertura = 0.5;
        } else { p.dy = 3; p.dx = [-2, 0, 2, 0][Math.floor(t / 20) % 4]; }     // acompanha o tabuleiro
      },
      desenhar() {
        const { R, T } = k, pulo = fase === 'ganhou' && t - fimEm < 40 ? -Math.abs(4 - t % 8) : 0, fx = 42, fy = 50 + pulo;
        k.fox(fx, fy);
        const mao = k.cor('pele'), dedo = k.cor('peleSombra');
        if (t < medoAte) {                         // mãos nos olhos, espiando por entre os dedos
          for (const x of [fx + 24, fx + 50]) { R(x, fy + 55, 22, 18, mao); for (let d = 5; d < 20; d += 6) R(x + d, fy + 55, 1, 13, dedo); }
          R(fx + 57, fy + 61, 3, 4, '#120a18');
        }
        k.caixa(X - 3, Y - 3, COL * L + 5, LIN * L + 5, '#0b0912', '#4a4060');
        if (t >= medoAte) for (const x of [X + 22, X + 108]) { R(x, Y - 7, 14, 8, mao); for (let d = 4; d < 13; d += 5) R(x + d, Y - 7, 1, 8, dedo); }
        casas.forEach((c, i) => {
          const x = X + i % COL * L, y = Y + Math.floor(i / COL) * L;
          if (c.aberta && !c.bomba) {
            R(x, y, L - 1, L - 1, '#161220');
            if (c.q) T(String(c.q), x + 6, y + 3, CORES[c.q]);
            return;
          }
          const mostra = c.bomba && fase === 'perdeu';
          R(x, y, L - 1, L - 1, i === espetada ? '#8a1c2a' : mostra ? '#2a1830' : '#3a3458');
          if (!mostra) {                           // casa fechada, em relevo
            R(x, y, L - 1, 1, '#5e5488'); R(x, y, 1, L - 1, '#5e5488');
            R(x, y + L - 2, L - 1, 1, '#221d38'); R(x + L - 2, y, 1, L - 1, '#221d38');
          }
          if (mostra || c.bomba && fase === 'ganhou') {                        // alfinete espetado
            R(x + 8, y + 7, 1, 8, '#b9c0cc'); R(x + 6, y + 3, 5, 5, '#ff7fca'); R(x + 7, y + 2, 3, 7, '#ff7fca'); R(x + 7, y + 4, 1, 1, '#ffe6f6');
          } else if (c.marca) {                                                // bandeira
            R(x + 6, y + 3, 1, 11, '#e8e4c8'); R(x + 7, y + 3, 5, 2, '#f0b040'); R(x + 7, y + 5, 4, 2, '#f0b040');
            R(x + 7, y + 7, 2, 1, '#f0b040'); R(x + 4, y + 14, 5, 1, '#e8e4c8');
            if (fase === 'perdeu') for (let d = 0; d < 11; d++) { R(x + 3 + d, y + 3 + d, 1, 1, '#ff5a5a'); R(x + 13 - d, y + 3 + d, 1, 1, '#ff5a5a'); }   // marcou errado
          }
        });
        if (fase !== 'joga' && t - fimEm > 8 && t - fimEm < 60) {              // some logo, para dar para ver o tabuleiro
          if (fase === 'ganhou') faixa(k, 266, ['CAMPO LIMPO!', (recorde ? 'RECORDE: ' : 'TEMPO: ') + relogio(quadros)], '#6fd08a');
          else faixa(k, 266, ['AI! ESPETOU!', 'TENTA DE NOVO?'], '#ff7fca');
        }
      },
      sair() {},
    };
  }

  // ---------- Duelo de monstros: você é o besouro, o Fox é o polvo ----------
  // Golpe interrompe raio, raio fura escudo, escudo devolve golpe. Antes de cada rodada
  // o Fox provoca, e a provocação entrega o que ele vai fazer em metade das vezes (no chute seria um terço).
  // Fúria: liberada quando restam 2 vidas, dobra o próximo acerto (o Fox também tem uma).
  const VENCE = { golpe: 'raio', raio: 'escudo', escudo: 'golpe' };
  const GOLPES = Object.keys(VENCE);
  const PROVOCA = {
    golpe: ['VOU CHEGAR BATENDO!', 'OLHA O TAMANHO DO MEU TENTÁCULO!', 'CORRE, BESOURO!'],
    raio: ['MEU OLHO ESTÁ ESQUENTANDO...', 'PREPARA O ÓCULOS ESCURO!', 'SENTE ESSA ENERGIA!'],
    escudo: ['DAQUI NINGUÉM ME TIRA.', 'PODE VIR, ESTOU PRONTO.', 'HOJE EU SOU UMA PAREDE.'],
  };
  const resultado = (a, b) => a === b ? 0 : VENCE[a] === b ? 1 : -1;
  function duelo(k) {
    const VIDA = 4, XA = 60, XO = 110;             // posição de cada um na cidade
    const um = l => l[Math.floor(Math.random() * l.length)];
    let b, vida, fase, vez, dica, texto, furia, furiaFox, anima, t = 0, fimEm = 0, venceu = false;
    function rodada() {
      fase = 'escolha';
      vez = um(GOLPES);
      dica = um(PROVOCA[Math.random() < 0.5 ? vez : um(GOLPES.filter(g => g !== vez))]);
      texto = '';
    }
    function novo() {
      const monstro = (x, dir) => ({ x, y: 0, dir, braco: 0, anda: false, escudo: false, pisca: 0 });
      b = { a: monstro(XA, 1), o: monstro(XO, -1), raio: null, duelo: true };
      b.passos = { next: () => ({ done: false }) };  // quem move os monstros é o passo() daqui
      vida = { a: VIDA, o: VIDA }; furia = 'espera'; furiaFox = true; anima = null; fimEm = 0;
      k.briga(b);
      rodada();
    }
    function* pausa(q) { while (q-- > 0) yield; }
    function* investir(m, ate) {
      m.braco = 1; m.anda = true;
      while ((ate - m.x) * m.dir > 0) { m.x += m.dir * 5; yield; }
      m.anda = false;
    }
    function* voltar() {
      for (const m of [b.a, b.o]) { m.braco = 0; m.escudo = false; }
      while (b.a.x !== XA || b.o.x !== XO) {
        for (const [m, x] of [[b.a, XA], [b.o, XO]]) { m.anda = m.x !== x; m.x += Math.max(-2, Math.min(2, x - m.x)); }
        yield;
      }
      b.a.anda = b.o.anda = false;
    }
    function* apanhar(m, dano) {
      k.estourar(m.x, 50, ['#f0d040', '#fff0b0', '#ff9a4a'], 8 + dano * 6); k.tremer();
      for (let i = 0; i < 6; i++) { m.x -= m.dir * 2; m.pisca = i % 2; yield; }
      m.pisca = 0;
      k.demolir(m.x, 0.3 + dano * 0.2);
    }
    function* lutar(meu) {
      const r = resultado(meu, vez), { a, o } = b, [bate, leva, g] = r >= 0 ? [a, o, meu] : [o, a, vez];
      let dano = 1;
      if (r > 0 && furia === 'armada') { dano = 2; furia = 'usada'; }
      if (r < 0 && furiaFox && vida.o <= 2) { dano = 2; furiaFox = false; }
      a.escudo = meu === 'escudo'; o.escudo = vez === 'escudo';
      a.braco = meu === 'raio' ? 1 : 0; o.braco = vez === 'raio' ? 1 : 0;
      yield* pausa(5);
      if (!r && meu === 'golpe') {                   // os dois correm e se batem no meio
        for (let i = 0; i < 4; i++) { a.x += 3; o.x -= 3; a.braco = o.braco = 1; yield; }
        k.estourar(85, 50, ['#f0d040', '#e8e4c8'], 12); k.tremer();
        yield* pausa(5);
      } else if (!r && meu === 'raio') {             // os raios se encontram no meio
        for (let i = 0; i < 14; i++) { b.raio = { de: i % 2 ? a : o, para: { x: 85 } }; if (i % 4 === 0) k.estourar(85, 50, ['#5ad0ff', '#c08fff'], 5); yield; }
        b.raio = null;
      } else if (!r) yield* pausa(12);               // dois escudos: ninguém ataca
      else if (g === 'golpe') {
        yield* investir(bate, leva.x - bate.dir * 26); yield* apanhar(leva, dano);
      } else if (g === 'raio') {
        b.raio = { de: bate, para: leva };
        for (let i = 0; i < 12; i++) { if (i === 6) { leva.escudo = false; k.estourar(leva.x + leva.dir * 12, 50, ['#8fd0dc', '#d8f4ff'], 14); } yield; }
        yield* apanhar(leva, dano);
        b.raio = null;
      } else {                                       // o golpe bate no escudo e volta
        yield* investir(leva, bate.x - leva.dir * 30);
        k.estourar(bate.x + bate.dir * 16, 50, ['#8fd0dc', '#d8f4ff'], 10);
        yield* apanhar(leva, dano);
      }
      if (r > 0) vida.o = Math.max(0, vida.o - dano); else if (r < 0) vida.a = Math.max(0, vida.a - dano);
      if (furia === 'espera' && vida.a <= 2) furia = 'pronta';
      texto = um(!r ? ['EMPATE! QUASE...', 'IGUALZINHO! ME COPIOU?']
        : r > 0 ? (dano > 1 ? ['AI! ESSA FOI COM FÚRIA!'] : ['AI! ESSA DOEU.', 'EI! CUIDADO COM O MOICANO!', 'SORTE DE INICIANTE!'])
        : dano > 1 ? ['FÚRIA DO FOX! HAHA!'] : ['HAHA! PEGUEI VOCÊ!', 'ESSA VAI PARA O MURAL!', 'TOMA ESSA, BESOURO!']);
      if (vida.a && vida.o) { yield* voltar(); yield* pausa(14); rodada(); return; }
      venceu = !!vida.a;                             // fim: quem perdeu afunda, quem ganhou acena
      const [fica, cai] = venceu ? [a, o] : [o, a];
      fica.escudo = cai.escudo = false; cai.braco = 0;
      k.demolir(cai.x, 0.8); k.tremer();
      while (cai.y < 70) { cai.y += 2; if (cai.y % 8 === 0) k.estourar(cai.x, 84, ['#6f7684', '#4a525e'], 4); yield; }
      const placar = { v: 0, d: 0, ...(k.recordes().duelo || {}) };
      placar[venceu ? 'v' : 'd']++;
      k.recorde('duelo', placar);
      texto = um(venceu ? ['VOCÊ VENCEU! QUERO REVANCHE.', 'PERDI... O POLVO ESTAVA CANSADO.'] : ['GANHEI! O POLVO É CAMPEÃO!', 'VITÓRIA DO FOX! MAIS UMA?']);
      fase = 'fim'; fimEm = t;
      while (true) { fica.braco = Math.floor(t / 5) % 2; yield; }
    }
    const placarTotal = () => { const p = { v: 0, d: 0, ...(k.recordes().duelo || {}) }; return `VOCÊ ${p.v} X ${p.d} FOX`; };
    novo();
    return {
      placa: 'DUELO',
      estado: () => ({ fase, vida, vez, furia, venceu }),
      linha: placarTotal,
      botao: () => fase === 'fim' ? { nome: 'REVANCHE', desenho: 'play' }
        : { nome: furia === 'armada' ? 'ARMADA!' : 'FÚRIA', desenho: 'raio', apagado: furia === 'espera' || furia === 'usada', aceso: furia === 'armada' },
      apertar() {
        if (fase === 'fim') novo();
        else if (furia === 'pronta') furia = 'armada';
        else if (furia === 'armada') furia = 'pronta';
      },
      toque(x, y) {
        if (fase !== 'escolha' || y < 258) return;
        fase = 'luta';
        anima = lutar(GOLPES[Math.max(0, Math.min(2, Math.floor((x - 5) / 57)))]);
      },
      segurar(x, y) { this.toque(x, y); },
      passo() { t++; if (anima && anima.next().done) anima = null; },
      pose() {},
      desenhar() {
        const { R, T, S } = k;
        S('VOCÊ', 10, 51, '#7ab8a4'); S('FOX', 153, 51, '#e08a54');
        for (let i = 0; i < VIDA; i++) for (const [x, q, cor] of [[10 + i * 10, vida.a, '#2fae86'], [163 - i * 10, vida.o, '#e0703a']]) {
          R(x, 63, 8, 5, '#05040a'); R(x + 1, 64, 6, 3, i < q ? cor : '#2a2438');
        }
        // Provocação, com o Foxinho do lado
        const ls = k.quebrar(texto || dica, 20), l = Math.max(...ls.map(s => s.length)) * 6 + 10;
        k.caixa(150 - l, 74, l, ls.length * 11 + 6, '#0b0912', '#8f1c6b'); R(150, 82, 3, 3, '#8f1c6b');
        ls.forEach((s, i) => T(s, 155 - l, 76 + i * 11, '#5ccbd9'));
        k.mini(157, 74 + (t % 12 < 6 ? 0 : 1), fase === 'luta' ? Math.floor(t / 3) % 2 : 0);
        if (fase === 'fim') {
          if (t - fimEm > 6) faixa(k, 270, [venceu ? 'VITÓRIA DO BESOURO!' : 'VITÓRIA DO POLVO!', placarTotal()], venceu ? '#6fd08a' : '#e08a54');
          return;
        }
        const livre = fase === 'escolha';
        GOLPES.forEach((g, i) => {
          const x = 6 + i * 57, c = livre ? ['#f0b040', '#5ad0ff', '#6fd08a'][i] : '#4a4060';
          k.caixa(x, 262, 54, 37, '#0b0912', c);
          T(g.toUpperCase(), x + ((55 - g.length * 6) >> 1), 285, livre ? '#e8e4c8' : '#5a5474');
          if (g === 'golpe') { R(x + 19, 268, 15, 11, c); for (let d = 0; d < 3; d++) R(x + 23 + d * 4, 268, 1, 6, '#0b0912'); R(x + 15, 272, 4, 6, c); }
          else if (g === 'raio') { R(x + 28, 266, 6, 3, c); R(x + 25, 269, 6, 3, c); R(x + 22, 272, 12, 3, c); R(x + 27, 275, 5, 3, c); R(x + 24, 278, 5, 3, c); }
          else { R(x + 19, 266, 17, 8, c); R(x + 20, 274, 15, 3, c); R(x + 22, 277, 11, 3, c); R(x + 25, 280, 5, 2, c); R(x + 27, 268, 1, 11, '#0b0912'); R(x + 22, 271, 11, 1, '#0b0912'); }
        });
        S('GOLPE', 15, 301, '#8a93b8'); S('RAIO', 59, 301, '#8a93b8'); S('ESCUDO', 97, 301, '#8a93b8'); S('GOLPE', 147, 301, '#8a93b8');
        for (const x of [49, 87, 137]) for (let j = 0; j < 5; j++) R(x, 304 + j, 1 + Math.min(j, 4 - j) * 2, 1, '#f0b040');   // setas: quem vence quem
      },
      sair() { k.briga(null); },
    };
  }

  // ---------- Palavra do dia: cinco letras, seis tentativas, uma por dia ----------
  // Os acentos não contam no palpite e aparecem sozinhos. Verde: letra no lugar certo.
  // Rosa, com um pontinho: existe, mas em outro lugar. O que foi feito no dia fica guardado.
  const semAcento = w => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  let aceitas = null;                              // palpite sem acento -> com acento, montado no primeiro uso
  function dicionario() {
    if (!aceitas) { aceitas = new Map(); for (let i = 0; i < Palavras.ACEITAS.length; i += 5) { const w = Palavras.ACEITAS.slice(i, i + 5); aceitas.set(semAcento(w), w.toUpperCase()); } }
    return aceitas;
  }
  // 2: lugar certo, 1: existe em outro lugar, 0: não tem (letra repetida só conta o que sobra)
  function corrigir(palpite, certa) {
    const r = [0, 0, 0, 0, 0], sobra = {};
    for (let i = 0; i < 5; i++) if (palpite[i] === certa[i]) r[i] = 2; else sobra[certa[i]] = (sobra[certa[i]] || 0) + 1;
    for (let i = 0; i < 5; i++) if (!r[i] && sobra[palpite[i]]) { r[i] = 1; sobra[palpite[i]]--; }
    return r;
  }
  const diaDe = s => Math.round(Date.parse(s + 'T12:00:00Z') / 86400000);
  function palavraDe(dia) {
    const q = Palavras.DO_DIA.length, i = diaDe(dia) - diaDe(Palavras.INICIO);
    return Palavras.DO_DIA[(i % q + q) % q].toUpperCase();
  }
  function palavra(k) {
    const X = 35, Y = 101, L = 22, TY = 247, TL = 22, MAX = 6;
    const TECLAS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM<'];   // <: apagar
    const CORES = ['#1c1828', '#e0369a', '#2a7a4a'], CLARAS = ['#2a2438', '#ff7fca', '#4fae6a'];   // rosa do moicano
    const um = l => l[Math.floor(Math.random() * l.length)];
    let dia, certa, alvo, palpites, notas, atual, fase, recado, recadoAte, viraEm, tecla = '', teclaAte = 0, t = 0, fimEm = -999, susto = 0, feliz = 0;
    const guardado = () => ({ jogos: 0, vitorias: 0, seq: 0, melhor: 0, ganhou: 0, dia: '', p: [], ...(k.recordes().palavra || {}) });
    const teclaX = (l, i) => l === 2 ? 10 + i * 18 : l === 1 ? 10 + i * 18 : 1 + i * 18;
    let st;
    function dizer(s, tempo = 60) { recado = s; recadoAte = t + tempo; }
    function carregar() {
      dia = k.dia(); certa = (k.forcada() || palavraDe(dia)).toUpperCase(); alvo = semAcento(certa);
      st = guardado();
      if (st.dia !== dia) { st.dia = dia; st.p = []; }
      palpites = [...st.p]; notas = palpites.map(p => corrigir(p, alvo));
      atual = ''; viraEm = -999; fase = palpites.includes(alvo) ? 'ganhou' : palpites.length >= MAX ? 'perdeu' : 'joga';
      fimEm = -999; recadoAte = 0; recado = '';
      if (fase === 'joga') dizer(palpites.length ? 'CONTINUANDO DE ONDE PAROU.' : 'QUAL É A PALAVRA DE HOJE?', 80);
    }
    const virando = () => t - viraEm < 18;           // as letras viram uma a uma
    function enviar() {
      if (atual.length < 5) return dizer('FALTAM LETRAS.');
      if (palpites.includes(atual)) return dizer('ESSA VOCÊ JÁ TENTOU.');
      if (!dicionario().has(atual) && atual !== alvo) { susto = t + 12; return dizer(um(['NÃO CONHEÇO ESSA PALAVRA.', 'ISSO É DO SEU PLANETA?'])); }
      const nota = corrigir(atual, alvo), certas = nota.filter(v => v === 2).length, meias = nota.filter(v => v === 1).length;
      palpites.push(atual); notas.push(nota); atual = ''; viraEm = t;
      st.p = [...palpites];
      if (certas === 5) {
        fase = 'ganhou'; st.jogos++; st.vitorias++;
        st.seq = st.ganhou === diaDe(dia) - 1 ? st.seq + 1 : 1;
        st.ganhou = diaDe(dia); st.melhor = Math.max(st.melhor, st.seq);
      } else if (palpites.length >= MAX) { fase = 'perdeu'; st.jogos++; st.seq = 0; }
      if (fase !== 'joga') fimEm = t + 18;
      else {
        dizer(certas === 4 ? um(['FALTA UMA! SÓ UMA!', 'QUASE! ESTOU NERVOSO.']) : certas >= 2 ? um(['ESTÁ ESQUENTANDO!', 'BOM PALPITE!'])
          : certas + meias >= 3 ? um(['AS LETRAS ESTÃO AÍ!', 'AGORA É SÓ ARRUMAR.']) : certas + meias ? um(['JÁ É ALGUMA COISA.', 'HUM... UMA PISTA.', 'VAMOS COM CALMA.'])
          : um(['NADINHA. CORAGEM!', 'ERROU TUDO. COM ESTILO!']), 90);
        if (certas >= 3) feliz = t + 42; else if (!certas && !meias) susto = t + 36;
      }
      k.recorde('palavra', st);
    }
    const seqAtual = () => st.ganhou >= diaDe(dia) - 1 ? st.seq : 0;
    carregar();
    return {
      placa: 'PALAVRA',
      estado: () => ({ fase, palpites, notas, atual, certa, recado, st }),
      linha: () => fase === 'joga' ? `TENTATIVA ${palpites.length + 1} DE ${MAX}` : 'ATÉ AMANHÃ!',
      botao: () => fase === 'joga' ? { nome: 'ENVIAR', desenho: 'ok', apagado: atual.length < 5 } : { nome: 'AMANHÃ', desenho: 'ok', apagado: true },
      apertar() { if (fase === 'joga' && !virando()) enviar(); },
      toque(x, y) {
        if (fase !== 'joga' || y < TY - 2) return;   // dá para digitar enquanto as letras viram
        const l = Math.max(0, Math.min(2, Math.floor((y - TY) / TL))), i = Math.floor((x - teclaX(l, 0)) / 18);
        const c = l === 2 && i >= 7 ? '<' : TECLAS[l][i];
        if (!c) return;
        tecla = c; teclaAte = t + 3;
        if (c === '<') atual = atual.slice(0, -1); else if (atual.length < 5) atual += c;
      },
      segurar(x, y) {                                // segurar o apagar limpa a linha
        const antes = atual; this.toque(x, y);
        if (tecla === '<' && antes !== atual) atual = '';
      },
      passo() { t++; if (t % 12 === 0 && fase !== 'joga' && k.dia() !== dia) carregar(); },
      pose(p) {
        p.costas = p.boca = p.susto = p.bracos = 0;
        const acabou = fase !== 'joga' && t >= fimEm;
        if (acabou && fase === 'ganhou') { p.boca = t - fimEm < 48 ? [1, 2, 3, 2][Math.floor(t / 2) % 4] : 0; p.dx = p.dy = 0; }
        else if (acabou) { p.dx = 0; p.dy = 3; if (p.abertura === 1) p.abertura = 0.5; }
        else if (t < susto && !virando()) { p.susto = 1; p.abertura = 1; p.dx = 0; p.dy = 3; }
        else { p.dy = 3; p.dx = virando() ? Math.floor((t - viraEm) / 18 * 5) - 2 : atual.length - 2; }   // acompanha as letras
      },
      desenhar() {
        const { R, T } = k, festa = t < feliz && !virando() || fase === 'ganhou' && t >= fimEm && t - fimEm < 48;
        k.fox(58, 49 + (festa ? -Math.abs(3 - t % 6) : 0), 2 / 3);   // menor, para sobrar espaço para a grade
        k.caixa(X - 3, Y - 3, 5 * L + 5, MAX * L + 5, '#0b0912', '#4a4060');
        const mao = k.cor('pele'), dedo = k.cor('peleSombra');
        for (const x of [X + 16, X + 83]) { R(x, Y - 6, 10, 6, mao); for (let d = 3; d < 9; d += 3) R(x + d, Y - 6, 1, 6, dedo); }
        const abertas = {};                          // melhor nota de cada letra, para pintar o teclado
        for (let l = 0; l < MAX; l++) for (let i = 0; i < 5; i++) {
          const x = X + i * L, y = Y + l * L, p = palpites[l], passou = l < palpites.length - 1 || t - viraEm > 2 + i * 3;
          if (p && passou) {
            const v = notas[l][i], bonita = p === alvo ? certa : dicionario().get(p) || p;
            R(x, y, L - 1, L - 1, CORES[v]); R(x, y, L - 1, 1, CLARAS[v]);
            if (v === 1) R(x + 18, y + 2, 2, 2, '#ffd6f2');
            T(bonita[i], x + 6, y + 1, v ? '#ffffff' : '#8a84a4', 2);
            abertas[p[i]] = Math.max(abertas[p[i]] ?? -1, v);
          } else {
            const letra = p ? p[i] : l === palpites.length && fase === 'joga' ? atual[i] : '', vez = l === palpites.length && fase === 'joga' && i === atual.length;
            R(x, y, L - 1, L - 1, vez && t % 12 < 6 ? '#8f1c6b' : letra ? '#5e5488' : '#2a2438'); R(x + 1, y + 1, L - 3, L - 3, '#120f1c');
            if (letra) T(letra, x + 6, y + 1, '#e8e4c8', 2);
          }
        }
        if (fase !== 'joga' && t >= fimEm) {
          const falta = 1440 - k.minutos(), tempo = falta >= 60 ? Math.floor(falta / 60) + 'H' + String(falta % 60).padStart(2, '0') : falta + ' MIN';
          const ganhou = fase === 'ganhou', cor = ganhou ? '#6fd08a' : '#ff7fca';
          k.caixa(8, 242, 164, 69, '#0b0912', cor);
          const q = palpites.length;
          [[ganhou ? ['DE PRIMEIRA! COMO ASSIM?', 'DE SEGUNDA! GENIAL!', 'EM TRÊS! MUITO BOM!', 'EM QUATRO! MANDOU BEM!', 'EM CINCO! NA RAÇA!', 'NA ÚLTIMA! QUE SUFOCO!'][q - 1] : 'A PALAVRA ERA ' + certa, cor],
            [`SEGUIDAS ${seqAtual()}   RECORDE ${st.melhor}`, '#e8e4c8'], [`ACERTOS ${st.vitorias} DE ${st.jogos}`, '#b9c0cc'], ['PRÓXIMA EM ' + tempo, '#f0b040']]
            .forEach(([s, c], i) => T(s, (180 - s.length * 6 + 1) >> 1, 247 + i * 15, c));
          return;
        }
        if (t < recadoAte && !virando()) {
          const l = recado.length * 6 + 7, x = (180 - l) >> 1;
          R(x, 235, l, 12, '#8f1c6b'); R(x + 1, 236, l - 2, 10, '#0b0912'); T(recado, x + 4, 235, '#5ccbd9');
        }
        TECLAS.forEach((linha, l) => [...linha].forEach((c, i) => {
          const x = teclaX(l, i), y = TY + l * TL, v = abertas[c], apaga = c === '<', larg = apaga ? 35 : 17, f = tecla === c && t < teclaAte ? 1 : 0;
          R(x, y + 1, larg, 20, '#05040a');
          R(x, y + f, larg, 19, v === undefined ? apaga ? '#56506e' : '#3a3458' : CORES[v]); R(x, y + f, larg, 1, v === undefined ? apaga ? '#8a84a4' : '#5e5488' : CLARAS[v]);
          if (apaga) { for (let d = 0; d < 5; d++) R(x + 11 + d, y + 9 - d + f, 1, 1 + d * 2, '#ffe6f6'); R(x + 16, y + 8 + f, 8, 3, '#ffe6f6'); }
          else T(c, x + 6, y + 4 + f, v === 0 ? '#5a5474' : '#ffffff');
        }));
      },
      sair() {},
    };
  }
  // O que aparece ao lado do nome no menu
  function marca(id, recordes, dia) {
    if (id !== 'palavra') return '';
    const p = recordes.palavra;
    if (!p || p.dia !== dia || !p.p.length) return 'NOVA';
    return p.p.length >= 6 || p.ganhou === diaDe(dia) ? 'FEITA' : p.p.length + '/6';
  }

  const criadores = { palavra, minado, duelo, xadrez: k => JogoXadrez.criar(k) };   // o xadrez mora no jogo-xadrez.js
  return { marca, corrigir, semAcento, palavraDe, LISTA: [['palavra', 'PALAVRA DO DIA'], ['xadrez', 'XADREZ'], ['minado', 'CAMPO MINADO'], ['duelo', 'DUELO DE MONSTROS']], criar: (id, k) => criadores[id](k) };
})();
if (typeof module !== 'undefined') module.exports = Jogos;
