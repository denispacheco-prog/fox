'use strict';
// O Fox: pele, rosto, cabelos (sempre rosa) e roupas para combinar.
const liga = (c, d, cor, w) => forma(c, d, null, cor, w);
const ROSA = ['#f56aa6', '#b03a78', '#ffa8d0'];
function girar(c, x, y, a, fn) { c.save(); c.translate(x, y); c.rotate(a); c.translate(-x, -y); fn(); c.restore(); }
function rosa(c, d, x0, y0, x1, y1, mechas = []) {
  const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, ROSA[2]); g.addColorStop(.4, ROSA[0]); g.addColorStop(1, ROSA[1]);
  forma(c, d, g); for (const m of mechas) liga(c, m, css(ROSA[1], .55), 7);
}

// ---------- Cabelos ----------
const solta = k => Solto.mecha[k] || 0;            // atraso das pontas quando a cabeça se move
const CABELOS = {
  coque: { nome: 'Coque', f(c, t) {
    const b = Math.sin(t * 1.3) * 3 + solta('dy') * .7, h = Math.sin(t * 1.3 - .8) * 3 + solta('dx');
    oval(c, 262, 892 + b, 74, 70, ROSA[0]); oval(c, 246, 876 + b, 44, 38, css(ROSA[2], .7)); liga(c, `M306 ${862 + b} C262 ${846 + b} 214 ${884 + b} 236 ${922 + b} C256 ${946 + b} 298 ${926 + b} 284 ${898 + b}`, css(ROSA[1], .55), 7);
    rosa(c, 'M576 1000 C584 926 508 880 412 882 C300 884 228 960 222 1070 C220 1112 230 1150 246 1180 C270 1160 292 1130 306 1086 C330 1024 384 986 446 986 C498 986 542 1010 576 1000Z', 300, 870, 400, 1140,
      ['M546 944 C470 900 380 890 306 938', 'M500 972 C430 950 360 950 290 960', 'M326 1030 C310 1000 296 976 282 956', 'M244 1100 C246 1040 256 990 270 958']);
    liga(c, `M566 984 C606 1000 ${612 + h} 1040 ${598 + h * 1.4} 1078`, ROSA[0], 11); liga(c, `M240 1170 C226 1200 ${222 + h} 1230 ${236 + h * 1.4} 1254`, ROSA[0], 11);
  } },
  baguncado: { nome: 'Bagunçado', f(c, t) {
    const b = Math.sin(t * 1.1) * 4 + solta('dx'), h = Math.sin(t * 1.1 - .9) * 4 + solta('dx') * .7;
    rosa(c, `M590 1022 C606 960 600 908 ${566 + b} 874 C562 888 556 896 548 898 C530 848 486 822 ${434 + b} 824 C440 836 440 846 436 852 C388 820 320 822 ${272 + b} 858 C286 864 296 872 300 880 C240 898 194 948 ${182 + h} 1010 C196 1008 206 1010 212 1014 C188 1070 182 1130 ${192 + h} 1188 C206 1178 216 1174 226 1176 C232 1212 246 1244 268 1268 C300 1220 316 1150 322 1092 C350 1050 380 1028 408 1014 C410 1032 404 1046 394 1060 C430 1050 456 1030 470 1006 C484 1012 490 1022 490 1034 C510 1024 522 1012 528 998 C552 1000 574 1008 590 1022Z`, 300, 830, 420, 1200,
      ['M546 902 C536 940 510 962 474 974', 'M436 856 C420 900 380 930 336 966', 'M302 884 C270 930 256 980 254 1030', 'M216 1018 C216 1070 224 1120 238 1160']);
  } },
  topete: { nome: 'Topete', f(c, t) {
    const b = Math.sin(t * 1.1) * 4 + solta('dx'), h = Math.sin(t * 1.1 - .9) * 4 + solta('dx') * .7;
    rosa(c, `M566 972 C592 938 588 900 ${556 + b} 878 C552 898 540 908 524 912 C522 872 484 842 ${428 + b} 838 C434 852 434 862 430 870 C380 846 312 858 ${262 + b} 902 C276 904 286 908 292 914 C238 940 200 998 ${184 + h} 1062 C196 1056 206 1054 214 1056 C206 1100 214 1146 236 1184 C262 1176 290 1130 306 1086 C330 1024 384 984 446 984 C496 984 536 1000 566 972Z`, 300, 850, 420, 1130,
      ['M524 914 C520 946 494 962 462 964', 'M430 872 C414 896 372 916 334 958', 'M294 916 C268 950 248 996 244 1042']);
  } },
};

// ---------- Roupas ----------
const golaAlta = (c, cor, linha, sulco) => {
  forma(c, 'M288 1396 C284 1352 288 1322 300 1300 C346 1344 402 1362 456 1360 C466 1378 468 1396 464 1412 C402 1428 336 1420 288 1396Z', cor, linha, 5);
  for (const d of ['M318 1330 L314 1398', 'M350 1348 L346 1408', 'M384 1360 L382 1414', 'M420 1366 L420 1414']) liga(c, d, sulco, 5);
};
const GOLA_CARECA = 'M284 1392 C286 1368 292 1350 302 1338 C346 1376 404 1390 456 1384 C462 1396 462 1406 460 1416 C400 1430 336 1422 284 1392Z';
const CORPO = 'M296 1376 C240 1396 212 1470 206 1580 L212 1930 H520 C528 1740 522 1560 496 1450 C486 1410 468 1384 448 1372Z';
const ROUPAS = {
  uniforme: { nome: 'Observador', la: '#ece8f0', la2: '#c2bcd0', la3: '#ff8a4a', linha: '#6a6480',   // macacão de viagem
    estampa(c) { liga(c, 'M470 1400 C494 1560 500 1740 494 1930', '#8e87a4', 6); forma(c, 'M200 1716 H530 V1752 H200Z', '#ff8a4a'); caixa(c, 384, 1500, 66, 50, 8, '#2f6a7c'); oval(c, 417, 1525, 13, 13, '#ffd84a'); liga(c, 'M398 1532 C410 1518 428 1536 438 1518', '#fff', 4); },
    gola: c => forma(c, 'M282 1396 C278 1350 284 1318 298 1298 C346 1344 402 1362 458 1358 C470 1378 472 1398 466 1414 C402 1430 336 1422 282 1396Z', '#ff8a4a', '#8c3f1a', 5) },
  moletom: { nome: 'Moletom', la: '#3b5b8c', la2: '#2b4470', la3: '#5a7db2', linha: '#1c2d4e',
    estampa(c) { forma(c, 'M330 1690 H480 L500 1810 H310Z', '#2b4470'); liga(c, 'M440 1420 l6 92 M474 1430 l10 78', '#f4eefa', 6); },
    gola(c) { forma(c, 'M236 1424 C214 1340 262 1290 320 1284 C340 1340 420 1372 470 1364 C486 1392 480 1424 456 1440 C380 1462 290 1470 236 1424Z', '#5a7db2', '#1c2d4e', 5); forma(c, 'M262 1410 C254 1350 286 1320 318 1314 C344 1364 410 1392 462 1390 C460 1410 440 1420 420 1422 C360 1432 300 1436 262 1410Z', '#2b4470'); } },
  cardiga: { nome: 'Cardigã', la: '#e0a63e', la2: '#b97f22', la3: '#f2c468', linha: '#6e4710',
    estampa(c) {   // aberto, sobre camiseta listrada
      forma(c, 'M420 1350 H580 V1930 H480 C490 1720 474 1540 420 1350Z', '#f6f0e4'); for (let y = 1430; y < 1930; y += 44) forma(c, `M430 ${y} H580 V${y + 16} H436Z`, '#d8506e');
      forma(c, 'M396 1360 C452 1500 470 1720 458 1930 H492 C504 1720 482 1520 430 1366Z', '#f2c468', '#6e4710', 4); for (const y of [1560, 1680, 1800]) oval(c, 470 + (y - 1560) * .02, y, 9, 9, '#6e4710'); caixa(c, 300, 1720, 110, 14, 6, '#b97f22');
    },
    gola: c => forma(c, GOLA_CARECA, '#f6f0e4', '#a89878', 5) },
  explorador: { nome: 'Explorador', la: '#efe2c6', la2: '#cbb78e', la3: '#fff6e2', linha: '#8a7650',
    estampa(c) { forma(c, 'M180 1360 H430 L470 1500 L486 1930 H180Z', '#5f7348'); forma(c, 'M396 1660 H476 V1770 H396Z', '#4a5c38'); forma(c, 'M392 1650 H480 V1682 H392Z', '#7b9160'); liga(c, 'M430 1380 L470 1500 L486 1920', '#3c4c2e', 6); oval(c, 450, 1570, 13, 13, '#e6b84a'); },
    gola(c) { forma(c, 'M280 1396 C286 1346 292 1322 306 1302 C350 1346 410 1364 462 1358 C480 1380 482 1404 468 1420 L446 1492 L404 1430 C356 1430 312 1420 280 1396Z', '#d8563e', '#8a2e22', 5); for (const [x, y] of [[326, 1372], [368, 1396], [414, 1402], [446, 1440], [446, 1388]]) oval(c, x, y, 6, 6, '#ffe6c0'); } },
  capa: { nome: 'Capa de chuva', la: '#f0b830', la2: '#cc9018', la3: '#ffd868', linha: '#7c5208',
    estampa(c) { liga(c, 'M474 1400 C494 1560 500 1740 494 1930', '#cc9018', 7); for (const y of [1500, 1610, 1720, 1830]) oval(c, 470, y, 12, 12, '#7c5208'); forma(c, 'M300 1720 H420 V1748 H300Z', '#cc9018'); },
    gola: c => forma(c, 'M250 1420 C232 1346 270 1302 322 1292 C350 1342 420 1370 472 1362 C488 1390 482 1424 460 1440 C390 1460 300 1462 250 1420Z', '#ffd868', '#7c5208', 5) },
  sueter: { nome: 'Suéter', la: '#7a4668', la2: '#5c3352', la3: '#96608a', linha: '#42243c',
    estampa(c) { for (let i = 0; i < 4; i++) for (let yy = 1440; yy < 1920; yy += 34) liga(c, `M${262 + i * 66} ${yy} l12 15 l12 -15`, css('#5c3352', .75), 5); },
    gola: c => golaAlta(c, '#96608a', '#42243c', css('#7a4668', .9)) },
};

// ---------- Roupas com acessório ----------
const xadrez = (c, cor, passo, w) => { c.save(); c.globalAlpha = .55; for (let y = 1400; y < 1930; y += passo) forma(c, `M190 ${y} H540`, null, cor, w); for (let x = 220; x < 530; x += passo) forma(c, `M${x} 1370 V1930`, null, cor, w); c.restore(); };
const colarinho = (cor, linha) => c => { forma(c, GOLA_CARECA, K.pele2); forma(c, 'M282 1398 C280 1362 290 1332 306 1318 C340 1356 390 1376 440 1378 L424 1446 C370 1440 310 1424 282 1398Z', cor, linha, 5); forma(c, 'M440 1378 L468 1372 C484 1392 486 1412 478 1436 L456 1416Z', cor, linha, 5); };
Object.assign(ROUPAS, {
  jeans: { nome: 'Jaqueta jeans', la: '#4f7fb5', la2: '#3a6394', la3: '#7ba6d4', linha: '#22426a', acess: ['oculos'],
    estampa(c) { forma(c, 'M410 1350 H580 V1930 H476 C488 1720 470 1540 410 1350Z', '#f4f1ea'); forma(c, 'M386 1360 C446 1500 466 1720 456 1930 H486 C500 1720 476 1520 420 1366Z', '#7ba6d4', '#22426a', 4);
      for (const y of [1540, 1650, 1760]) oval(c, 468 + (y - 1540) * .02, y, 8, 8, '#e8c37a'); c.setLineDash([12, 9]); liga(c, 'M216 1500 H420', '#e8c37a', 4); liga(c, 'M250 1510 L262 1930', '#e8c37a', 4); c.setLineDash([]); },
    gola(c) { forma(c, GOLA_CARECA, '#f4f1ea', '#b3ab98', 5); forma(c, 'M272 1404 C262 1360 280 1326 300 1316 C316 1356 350 1384 392 1398 L404 1452 C350 1448 300 1432 272 1404Z', '#7ba6d4', '#22426a', 5); } },
  marinheiro: { nome: 'Listrado', la: '#f5f1e8', la2: '#d3cdc0', la3: '#2c3f73', linha: '#2c3f73', acess: ['marujo'],
    estampa(c) { for (let y = 1424; y < 1930; y += 46) forma(c, `M190 ${y} Q360 ${y + 26} 560 ${y - 6}`, null, '#2c3f73', 15); },
    gola: c => forma(c, GOLA_CARECA, '#f5f1e8', '#2c3f73', 5) },
  florida: { nome: 'Camisa florida', la: '#1f9c94', la2: '#157a76', la3: '#4cc4b8', linha: '#0c4c4c', acess: ['flor'],
    estampa(c) { for (const [x, y, r, k] of [[240, 1470, 1, 0], [232, 1640, .9, 1], [276, 1800, 1.1, 0], [442, 1500, 1, 1], [478, 1640, .9, 0], [430, 1760, 1.1, 1], [500, 1840, .8, 0], [360, 1430, .7, 0]]) florzinha(c, x, y, 25 * r, k ? '#ffd35a' : '#ff8a7a'); liga(c, 'M462 1420 C488 1560 492 1740 488 1930', '#157a76', 6); for (const y of [1530, 1650, 1770]) oval(c, 484, y, 8, 8, '#fff3da'); },
    gola: colarinho('#4cc4b8', '#0c4c4c') },
  jardineira: { nome: 'Jardineira', la: '#f3dfb4', la2: '#d8bd84', la3: '#fff0cf', linha: '#8a6a34', acess: ['presilha'],
    estampa(c) { forma(c, 'M180 1640 C260 1640 300 1560 372 1540 H560 V1930 H180Z', '#c8663a'); forma(c, 'M380 1548 H520', null, '#8c3f1c', 6); forma(c, 'M262 1376 C300 1440 330 1500 384 1560', null, '#c8663a', 34); forma(c, 'M436 1370 C450 1430 458 1490 462 1560', null, '#c8663a', 28); oval(c, 392, 1566, 14, 14, '#ffd84a'); oval(c, 464, 1566, 14, 14, '#ffd84a'); caixa(c, 402, 1630, 84, 84, 14, '#a94f28'); },
    gola: c => forma(c, GOLA_CARECA, '#fff0cf', '#8a6a34', 5) },
  casaco: { nome: 'Casaco e cachecol', la: '#6d4a3a', la2: '#50342a', la3: '#8c6450', linha: '#33201a', acess: ['gorro'], semLenco: true,
    estampa(c) { liga(c, 'M470 1430 C496 1560 502 1740 496 1930', '#50342a', 7); for (const y of [1560, 1670, 1780]) { oval(c, 462, y, 14, 14, '#33201a'); oval(c, 459, y - 3, 5, 5, '#a98570'); } forma(c, 'M390 1720 H456', null, '#33201a', 7); },
    gola(c) { forma(c, 'M406 1404 L474 1396 L496 1640 L428 1652Z', '#2f8f8a', '#17524f', 5); for (let i = 0; i < 4; i++) forma(c, `M${412 + i * 6} ${1456 + i * 46} l66 -9`, null, '#ffd35a', 11); forma(c, 'M262 1400 C254 1344 276 1300 306 1284 C346 1334 410 1354 470 1346 C492 1378 490 1416 466 1436 C396 1460 306 1450 262 1400Z', '#3aa8a2', '#17524f', 5); liga(c, 'M300 1330 C340 1376 410 1396 474 1384', '#ffd35a', 11); } },
  bomber: { nome: 'Corta-vento anos 90', la: '#7b52c0', la2: '#5a3a96', la3: '#ffce4a', linha: '#33205c', acess: ['fones'],
    estampa(c) { forma(c, 'M180 1370 H560 V1490 L440 1540 L330 1480 L180 1540Z', '#22b8a8'); forma(c, 'M180 1540 L330 1480 L440 1540 L560 1490', null, '#ffce4a', 14); liga(c, 'M474 1400 C496 1560 502 1740 496 1930', '#f4eefa', 7); },
    gola: c => { forma(c, 'M276 1400 C270 1346 282 1310 300 1292 C346 1340 404 1358 460 1354 C474 1376 476 1400 468 1418 C402 1434 332 1424 276 1400Z', '#ffce4a', '#33205c', 5); liga(c, 'M300 1340 C346 1384 408 1400 466 1392', '#e09a20', 6); } },
  pijama: { nome: 'Pijama', la: '#8fb4e8', la2: '#6c90c8', la3: '#c4dcff', linha: '#38568c', acess: ['touca'],
    estampa(c) { for (const [x, y, k] of [[236, 1460, 0], [250, 1590, 1], [226, 1720, 0], [280, 1840, 1], [430, 1470, 1], [456, 1600, 0], [420, 1710, 1], [466, 1810, 0]]) if (k) { oval(c, x, y, 17, 17, '#fff3c4'); oval(c, x + 8, y - 5, 14, 14, '#8fb4e8'); } else forma(c, estrela(x, y, 15), '#fff'); liga(c, 'M466 1410 C490 1560 494 1740 490 1930', '#6c90c8', 6); },
    gola: colarinho('#c4dcff', '#38568c') },
  natalino: { nome: 'Suéter de Natal', la: '#c23a42', la2: '#94262f', la3: '#f4ece0', linha: '#5c141c', acess: ['gorrinho'],
    estampa(c) { for (const y of [1450, 1760]) { forma(c, `M190 ${y} H560`, null, '#f4ece0', 12); for (let x = 200; x < 560; x += 40) forma(c, `M${x} ${y + 48} l20 -26 l20 26Z`, '#2f8f5a'); forma(c, `M190 ${y + 66} H560`, null, '#f4ece0', 12); } for (let x = 214; x < 540; x += 52) for (const y of [1580, 1650, 1700]) oval(c, x + (y === 1650 ? 26 : 0), y, 6, 6, '#f4ece0'); },
    gola: c => golaAlta(c, '#f4ece0', '#5c141c', css('#cbbfae', .9)) },
  junina: { nome: 'Festa junina', la: '#d8483c', la2: '#a83028', la3: '#ffd35a', linha: '#5c1612', acess: ['palha'], semLenco: true,
    estampa(c) { xadrez(c, '#ffe2b0', 56, 16); xadrez(c, '#5c1612', 56, 5); forma(c, 'M232 1650 H300 V1722 H232Z', '#3a78b8', '#ffe2b0', 5); liga(c, 'M470 1410 C494 1560 498 1740 492 1930', '#5c1612', 6); },
    gola: colarinho('#ffd35a', '#5c1612') },
});
function estrela(x, y, r) { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; d += `${i ? 'L' : 'M'}${x + Math.cos(a) * q} ${y + Math.sin(a) * q}`; } return d + 'Z'; }
function florzinha(c, x, y, r, cor) { for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - .3; oval(c, x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .5, r * .42, cor, a); } oval(c, x, y, r * .32, r * .32, '#fff3da'); }
// Acessórios. topo: sobre o cabelo; rosto: some quando ele olha a janela; orelha: acompanha a orelha
const ACESSORIOS = {
  oculos: { rosto(c) { c.lineWidth = 9; c.strokeStyle = '#3a2430'; c.fillStyle = 'rgba(190,230,255,.16)'; c.beginPath(); c.ellipse(536, 1080, 62, 66, .04, 0, TAU); c.fill(); c.stroke(); liga(c, 'M475 1072 L380 1062', '#3a2430', 9); liga(c, 'M598 1070 L612 1068', '#3a2430', 9); liga(c, 'M506 1042 Q518 1030 534 1028', 'rgba(255,255,255,.7)', 6); } },
  marujo: { topo(c) { forma(c, 'M262 900 C262 806 330 762 416 764 C502 768 556 812 558 890Z', '#fbf8f0', '#2c3f73', 5); liga(c, 'M330 868 C330 822 350 796 376 782 M470 862 C474 822 462 796 446 780', '#d9d4c8', 5);
    forma(c, 'M232 962 C222 916 226 880 238 850 C330 880 490 872 578 830 C592 864 594 898 584 932 C480 962 340 976 232 962Z', '#fffdf6', '#2c3f73', 5); liga(c, 'M240 934 C340 950 484 938 584 906', '#2c3f73', 9); liga(c, 'M250 874 C340 898 480 890 570 856', '#e4dfd2', 5); } },
  flor: { orelha(c) { florzinha(c, 366, 1040, 62, '#ff7a6a'); oval(c, 366, 1040, 11, 11, '#ffc23a'); } },
  presilha: { topo(c) { c.save(); c.translate(486, 944); c.rotate(.45); forma(c, estrela(0, 0, 32), '#ffd84a', '#a8741c', 5); c.restore(); } },
  gorro: { topo(c) { forma(c, 'M224 1000 C196 850 300 776 412 780 C530 784 606 862 590 968 C480 918 340 926 224 1000Z', '#ffb648', '#8a5410', 5); for (const d of ['M300 930 C292 870 312 820 346 796', 'M384 914 C384 860 392 816 404 786', 'M470 914 C480 866 474 822 462 794']) liga(c, d, '#dc8f22', 7); forma(c, 'M212 996 C320 906 490 896 600 956 C610 982 606 1004 596 1012 C490 958 340 966 232 1052 C218 1040 210 1016 212 996Z', '#ffd08a', '#8a5410', 5); } },
  fones: { topo(c) { liga(c, 'M372 1080 C330 880 380 806 456 806 C500 806 520 830 530 860', '#2a2440', 26); liga(c, 'M366 1040 C340 890 386 818 452 816', '#5a4e86', 8); }, orelha(c) { caixa(c, 322, 1052, 92, 132, 40, '#2a2440'); caixa(c, 336, 1068, 64, 100, 30, '#ffce4a'); caixa(c, 350, 1088, 36, 60, 18, '#e09a20'); } },
  touca: { topo(c) { forma(c, 'M596 962 C580 850 470 780 350 806 C230 832 130 910 96 1050 C92 1076 110 1086 124 1070 C160 1010 200 990 236 1004 C340 910 500 910 596 962Z', '#8fb4e8', '#38568c', 5); for (const [x, y] of [[250, 896], [360, 858], [480, 868], [170, 960]]) forma(c, estrela(x, y, 17), '#fff3c4'); forma(c, 'M214 992 C320 900 500 892 602 950 C610 976 606 996 596 1004 C490 952 340 958 234 1042 C220 1030 212 1010 214 992Z', '#f0f6ff', '#38568c', 5); oval(c, 104, 1078, 34, 34, '#f0f6ff'); } },
  gorrinho: { topo(c) { forma(c, 'M596 962 C586 850 480 776 360 800 C240 826 150 900 128 1030 C126 1052 142 1060 154 1046 C180 996 210 986 236 1004 C340 910 500 910 596 962Z', '#d8323c', '#7a141c', 5); forma(c, 'M210 992 C320 896 500 888 604 946 C614 976 610 1000 598 1010 C490 954 340 960 234 1048 C218 1034 208 1012 210 992Z', '#fff8f0', '#cbbfae', 5); oval(c, 136, 1054, 36, 36, '#fff8f0'); } },
  palha: { topo(c) { forma(c, 'M272 930 C270 830 330 778 414 778 C500 778 552 822 560 902 C470 880 360 884 272 930Z', '#efcf7c', '#8a6420', 5); forma(c, 'M270 928 C360 880 470 876 562 900 L564 936 C470 910 360 916 268 964Z', '#d8433c'); forma(c, 'M130 1020 C240 916 520 872 700 960 C708 974 700 986 684 984 C520 926 300 946 160 1044 C138 1050 126 1036 130 1020Z', '#efcf7c', '#8a6420', 5); liga(c, 'M190 1002 C320 926 520 908 650 958', '#cda24a', 5); } },
};
const acessorio = (lado, c, t) => { for (const a of K.acess || []) ACESSORIOS[a][lado]?.(c, t); };

// ---------- Rosto ----------
const CABECA = 'M246 1020 C284 934 396 904 482 924 C562 944 604 1006 606 1076 C608 1098 620 1110 640 1136 C648 1150 632 1160 614 1161 C617 1174 616 1184 610 1194 C616 1204 612 1216 602 1226 C592 1276 550 1318 488 1326 C414 1334 326 1290 278 1220 C234 1156 222 1080 246 1020Z';
// Olhando a janela: o rosto virado para longe; sobra a bochecha, um pedaço do nariz e o cílio.
const CABECA_VIRADA = 'M246 1020 C284 934 396 904 472 922 C540 942 572 1004 574 1070 C575 1092 590 1100 594 1118 C595 1132 582 1138 574 1141 C575 1150 577 1160 577 1170 C577 1184 576 1200 571 1222 C561 1268 540 1296 500 1318 C414 1340 326 1290 278 1220 C234 1156 222 1080 246 1020Z';
// Forma no meio do caminho entre duas de mesma estrutura
const NUM = /-?\d*\.?\d+/g;
function entre(a, b, k) { if (k <= 0) return a; if (k >= 1) return b; const n = b.match(NUM); let i = 0; return a.replace(NUM, v => (+v + (n[i++] - v) * k).toFixed(1)); }
const TINTA = '#22584a';
const K = { pele: '#58c088', pele2: '#3c9a70', pele3: '#86dda8', borda: '#2f8462', luz: '#ffd84a',
  antenas: [{ raiz: [392, 960], meio: [396, 830], ponta: [318, 716] }, { raiz: [486, 950], meio: [500, 840], ponta: [560, 752], longe: true }] };
const vestir = (roupa, cabelo) => Object.assign(K, { acess: [], semLenco: false }, ROUPAS[roupa], { cabelo: CABELOS[cabelo] });

function olho(c, v) {
  const ab = Math.max(0, Est.olho * Cena.pisca * (1 - .35 * Cena.gole) * (1 - .8 * Math.sin(Math.PI * v))), ex = 532, ey = 1078 + 18 * Math.max(0, 1 - ab) ** 2, rx = 45, h = 55 * Math.min(1.1, ab);
  if (ab <= .08) { liga(c, `M${ex - 44} 1086 Q${ex} 1112 ${ex + 42} 1084`, TINTA, 8); return; }
  const ix = ex + Est.iris + Cena.olhar, iy = ey + 2 + Est.irisY;
  c.save(); c.beginPath(); c.ellipse(ex, ey, rx, h, .05, 0, TAU); c.fillStyle = '#fff8e6'; c.fill(); c.clip();
  oval(c, ix, iy, 29, 33, '#f0a028'); oval(c, ix + 3, iy, 15, 19, '#1c1420'); oval(c, ix + 10, iy - 11, 7, 8, '#fff');
  c.fillStyle = 'rgba(30,60,60,.2)'; c.fillRect(ex - 50, ey - 60 * ab, 100, 18); c.restore();
  c.strokeStyle = TINTA; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.ellipse(ex, ey, 46, h + 1, .05, -2.95, -.2); c.stroke();
}
function boca(c, o) {
  if (o.boca > .05) { forma(c, `M608 1196 Q570 ${1192 - 4 * o.boca} 552 1202 Q566 ${1206 + 44 * o.boca} 601 ${1214 + 24 * o.boca}Z`, '#5a1c34'); oval(c, 580, 1210 + 18 * o.boca, 15, 7 * o.boca, '#ff8a94'); return; }
  const [x, y, cx, cy, x2, y2] = [0, 1, 2, 3, 4, 5].map(i => Est['b' + i]); liga(c, `M${x} ${y} Q${cx} ${cy} ${x2} ${y2}`, TINTA, 7);
}
function orelha(c, v) {
  c.save(); c.translate(96 * v, 0);
  girar(c, 346, 1130, Est.orelha + Cena.orelha - solta('dx') * .004, () => {
    forma(c, 'M372 1086 C320 1040 210 1004 96 988 C122 1084 212 1184 330 1198 C384 1196 400 1122 372 1086Z', K.pele, K.borda, 5);
    if (v < 1) { c.globalAlpha = 1 - v; forma(c, 'M346 1102 C296 1066 226 1036 150 1020 C184 1088 250 1142 322 1158 C354 1158 362 1124 346 1102Z', K.pele2); }
    if (v > 0) { c.globalAlpha = v; liga(c, 'M356 1112 C300 1076 220 1036 150 1018', css(K.pele2, .8), 9); }
    c.globalAlpha = 1;
  });
  c.restore();
}
// v: 0 de perfil, 1 olhando a janela. Contorno, orelha e traços passam de um ao outro sem corte.
function cabeca(c, t, o) {
  const v = Est.vira < .004 ? 0 : Math.min(1, Est.vira), rosto = Math.min(1, Math.max(0, (.62 - v) / .3));
  haste(c, 1, t);
  const cab = forma(c, entre(CABECA, CABECA_VIRADA, v), K.pele);
  c.save(); c.clip(cab); oval(c, 320, 1290, 250, 120, css(K.pele2, .75), .5); oval(c, 500, 985, 90, 34, css(K.pele3, .6), .25); oval(c, 540, 1186, 40, 24, css(K.pele3, .55));
  if (rosto) { c.globalAlpha = rosto; for (const [x, y] of [[466, 1178], [486, 1196], [456, 1204]]) oval(c, x + 60 * v, y, 5, 5, K.pele2); }
  c.restore();
  haste(c, 0, t);
  if (v) {                                         // o cabelo de trás aparece conforme a cabeça gira
    c.save(); c.translate(230, 0); c.scale(.3 + .7 * v, 1); c.translate(-230, 0); c.globalAlpha = Math.min(1, v * 4);
    rosa(c, 'M560 985 C520 910 300 890 236 1030 C214 1110 236 1200 288 1252 C360 1286 436 1258 470 1200 C484 1140 520 1080 560 985Z', 300, 880, 420, 1270, ['M420 960 C360 1010 330 1100 340 1220', 'M480 980 C430 1040 410 1120 412 1210', 'M340 960 C290 1020 272 1100 284 1190']);
    c.restore();
  }
  K.cabelo.f(c, t); acessorio('topo', c, t);
  if (rosto) {
    c.save(); if (v) { c.clip(cab); c.globalAlpha = rosto; c.translate(560 + 60 * v, 0); c.scale(1 - .5 * v, 1); c.translate(-560, 0); }
    olho(c, v); const s = Est.sob; liga(c, `M494 ${1006 + s * .8} Q532 ${986 + s} 570 ${1006 + (s < 0 ? s * .4 : s * 1.7)}`, ROSA[1], 11);
    acessorio('rosto', c, t); boca(c, o); c.restore();
  }
  if (v > .7) { c.save(); c.globalAlpha = (v - .7) / .3; liga(c, 'M574 1066 l20 -9 M575 1080 l20 2', TINTA, 7); c.restore(); }
  orelha(c, v);
  c.save(); c.translate(96 * v, 0); acessorio('orelha', c, t); c.restore();
}
