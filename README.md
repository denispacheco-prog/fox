# Fox

Um alienígena que observa São Paulo da sua mesa e avisa quando algo acontece. Companheiro
do [Monitor SP](https://denispacheco-prog.github.io/monitor-sp/) para um celular em pé, ligado
na tomada. Feito em HTML, CSS e JavaScript puros, sem build.

## Instalar no celular (Android)

1. Abra https://denispacheco-prog.github.io/fox/ no Chrome.
2. Menu ⋮ → **Adicionar à tela inicial** → **Instalar**.
3. Abra o Fox pelo ícone e toque na tela uma vez.

## O que ele faz

- **Sem novidades:** pesquisa, se concentra, relaxa, olha a janela, toma café ou lê. Da 0h às
  6h, dorme, com a tela escura. Embaixo ficam a hora, a temperatura e o estado da cidade.
- **Avisos**, só quando algo acontece, sem repetir:
  - chuva forte no radar sobre áreas de risco alto, também no horário de só avisos do tempo;
  - tempo: chuva em até 30 min, queda de temperatura, calor, sol forte, ar seco ou poluído;
  - alagamentos ativos (CGE), metrô e trem com problema, 3 mil clientes ou mais sem luz num distrito (Enel);
  - notícias da capital com lugar ou linha no mapa do Monitor: ocorrências na hora, outras uma por hora.
- **Tocar:** fecha o aviso ou mostra o resumo de agora. **Segurar:** painel de ajustes.
- **Diagnóstico**: o pulso no canto de baixo, à esquerda, junta tempo, metrô e trem, luz, alagamentos e ocorrências de agora.
- **Botão de ônibus** (opcional): o ônibus pequeno no canto de baixo compara, na hora, ônibus e metrô: quando sair e quando
  chega (~ é estimativa). De manhã mostra a ida; depois do meio-dia, a volta. Só aparece em quem abriu um link `#jornada=`.
- **Chuva:** vale a mais forte entre a previsão (Open-Meteo) e o radar no lugar da pessoa (no painel de ajustes dá para informar o lugar).
- **Roupa e cabelo** mudam sozinhos. A base é o suéter com o cabelo bagunçado; topete e coque
  aparecem em alguns dias. Chuva: capa. Sensação de 30 graus ou mais: roupa leve. 17 ou menos: agasalho.
  Das 22h às 6h: pijama. Em dezembro e em junho entram o suéter de Natal e a roupa de festa junina.
- **Trem:** a cada 6 minutos, um trem de superfície cruza a cidade, uma vez em cada sentido; das 0h às 4h, não circula.
- **Época:** bandeirinhas e cachecol em junho, luzinhas em dezembro.

## Arquivos

- `cena.js`: luz do dia, cidade e quarto. `personagem.js`: rosto, cabelos e roupas. `fox.js`: poses e movimento.
- `weather.js`: clima. `cidade.js`: metrô, trem, luz e alagamentos. `news.js`: notícias.
- `radar.js`: chuva forte (RainViewer) sobre as áreas de risco da Prefeitura.
- `diagnostico.js`: o botão de diagnóstico.
- `jornada.js`: o botão de ônibus. Linhas, pontos e tempos a pé ficam só no aparelho: nunca no código nem nos commits.
- `app.js`: rotina, avisos, desenho de cada quadro e toques. `sw.js`: uso sem internet.

## Regras

- **Só o que o Monitor SP mostra.** Sem jogos, agenda, curiosidades, visitas ou outros quartos.
- As regras de seleção das notícias são uma cópia das do `monitor-sp/mapa.js`: se mudarem lá, mude em `news.js`.
  O mesmo vale para a leitura do radar (`mapa-chuva.js` e `chuvaEmRisco`): mude em `radar.js`.
- O cabelo é sempre rosa. Silencioso, textos em português, caminhos relativos.
- Aumente `CACHE` no `sw.js` a cada publicação.
- A versão antiga, em pixel art e com jogos, está na marca `fox-pixel-v64` do git.

## Testes

`?debug` mostra o estado na tela. Some, por exemplo: `&acao=livro`, `&roupa=capa`, `&cabelo=coque`,
`&epoca=junho`, `&hora=19:20`, `&data=2027-06-10`, `&clima=tempestade&temp=15`, `&alerta=chuva`, `&metro=3`,
`&alagamentos=09/12/2026`, `&noticia`, `&radar=52,-8` (radar de outro lugar do mundo), `&bateria=15`, `&trem` (um atrás do outro), `&rapido` (troca de pose a cada 6 s), `&limpo` (esconde o texto).

Clima: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0); a localização fica no aparelho e vai, arredondada
(cerca de 1 km), só para lá. Notícias: [Reader](https://denispacheco-prog.github.io/reader/). Fonte: Outfit (OFL).
