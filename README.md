# Fox

Um ETzinho punk dos anos 80, em pixel art, que mora num console portátil, com
São Paulo ao fundo. Companheiro de mesa para um celular em pé, ligado na tomada.

Feito em HTML, CSS e JavaScript puros, sem build.

## Instalar no celular (Android)

1. Abra https://denispacheco-prog.github.io/fox/ no Chrome.
2. Menu ⋮ → **Adicionar à tela inicial** → **Instalar**.
3. Abra o Fox pelo ícone e toque na tela uma vez.

## Tela

Em cima, o humor do Fox, o que ele está fazendo e a temperatura. Atrás dele, um bairro de
São Paulo por hora, que desliza devagar. A fala aparece numa caixa e some sozinha. Embaixo,
o console: relógio, bateria, botão de reações e MENU.

## Gestos

- **Tocar no Fox:** resumo do momento. Durante um aviso, o toque fecha o aviso; durante
  um lembrete (água, olhos, levantar), marca como feito e o Fox conta quantos foram no dia.
- **Reações:** o botão redondo mostra cinco ícones por alguns segundos: joinha, coração,
  risada, afago e tchau. Ele responde conforme o assunto, a hora e o visual. O afago também é um
  gesto: esfregar o dedo nele, indo e voltando. Três reações no dia deixam o Fox animado.
- **Modo foco, no MENU ou com dois toques no Fox:** 25 minutos sem interrupções. Para cancelar, o
  botão redondo, que nessa hora mostra quanto falta. O Fox trabalha junto num notebook; depois de cada foco vem uma pausa de 5 minutos (15 a
  cada quatro focos), e dois toques na pausa começam o próximo foco.
- **MENU:** modo foco, modo trabalho, tarefas do dia (até três; o que ficou de ontem já aparece) e jogos.
- **Jogos:** SAIR volta ao Fox. Na partida, só bateria e ônibus interrompem, e o jogo espera.
  - **Palavra do dia:** cinco letras, seis tentativas, uma por dia. Os acentos entram sozinhos;
    o botão redondo envia; segurar o apagar limpa a linha. Guarda a partida do dia, os acertos
    e os dias seguidos. Palavras em `palavras.js`, com dicionário de
    [fserb/pt-br](https://github.com/fserb/pt-br) (MIT).
  - **Xadrez:** 2 minutos para cada um, mais 2 segundos por lance, sem voltar atrás. As cores
    alternam e o tabuleiro muda a cada partida. Três níveis: tranquilo, esperto e bravo. No fim,
    o Fox mostra até dois momentos para rever (peça solta, garfo, mate perdido...) e deixa você
    tentar de novo. O motor (`xadrez.js`) é próprio, roda no aparelho e em segundo plano.
  - **Campo minado:** 8 x 10, com 10 alfinetes. O botão redondo alterna entre cavar e
    marcar; segurar o dedo também marca. Tocar num número já completo abre os vizinhos.
  - **Duelo de monstros:** você é o besouro, o Fox é o polvo. Golpe vence raio, raio vence
    escudo, escudo vence golpe. A provocação dele às vezes entrega o golpe. Com duas vidas,
    o botão redondo libera a fúria, que dobra o próximo acerto.
  - Testes: `?debug&jogo=palavra&palavra=banco`, `?debug&jogo=xadrez&nivel=esperto&tab=2&fen=...`, `?debug&jogo=minado` e `?debug&jogo=duelo`.
- **Duas batidinhas na mesa:** o Fox acena. Uma pancada forte assusta; tirar o celular
  do lugar também. Só usa o acelerômetro (nada de câmera ou microfone). Para calibrar,
  abra com `?debug` e veja a força em "sensor"; `&limiar=` muda a sensibilidade.
- **Sozinho:** depois de 2 horas sem toque nem batidinha, de dia, o Fox cochila; quando
  você volta, ele comemora.
- **Deslizar para o lado:** no Fox, troca o visual (couro, astronauta, mecânico, escafandro, botânico ou um dos
  estilos do `estilos.js`, em que outro artista desenha o Fox: anime, aventura 80, art déco,
  detetive pulp e armadura); no console, troca a cor do casco
  transparente. Os dois voltam ao automático (um por dia) no dia seguinte.
- **Segurar o dedo:** painel de lembretes e horários.
- **Modo trabalho (no MENU):** liga ou desliga (luz verde do console acesa). Segue a
  rotina de dias úteis, mostra o bloco da agenda no topo, desliga os plantões de
  notícia e se desliga sozinho às 15h30.

Notícias: manchetes do [Reader](https://denispacheco-prog.github.io/reader/). Feriados: [BrasilAPI](https://brasilapi.com.br/).

Cidade ao vivo, das mesmas fontes do [Monitor SP](https://denispacheco-prog.github.io/monitor-sp/):
situação das linhas do Metrô (1–5, 15, 17) e da CPTM (10), com plantão quando uma linha
entra em problema (desligável no painel, "Avisos do metrô"), e helicópteros reais por
perto (ADS-B do [adsb.lol](https://adsb.lol/)), que aparecem na janela. Testes:
`?debug&metro=17` (plantão), `?debug&heli` (helicóptero de verdade), `?debug&cidade` (fala da cidade).

Ônibus chegando: com os pontos escolhidos na aba Ônibus do Monitor SP (no mesmo
navegador), o Fox avisa quando um ônibus está perto, de segunda a sexta, nas janelas de
ida e volta do painel. Nessas janelas o aviso vale até no silêncio e no modo trabalho.
Previsão da SPTrans (Olho Vivo). Teste: `?debug&onibus`.

Dados do clima: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0). A localização fica
no aparelho e vai, arredondada (cerca de 1 km), só para o Open-Meteo.
