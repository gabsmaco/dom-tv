// SPDX-FileCopyrightText: 2026 Libre Arcade contributors
// SPDX-License-Identifier: GPL-3.0-or-later
// Interface strings and short rules, in English and Italian. The rules are
// written from what the engine does.

export const TEXT = {
  en: {
    games: 'Games', rules: 'Rules', settings: 'Settings', newGame: 'New', restart: 'Restart', undo: 'Undo', redo: 'Redo',
    hint: 'Hint', deal: 'Deal', reshuffle: 'Reshuffle', collect: 'To stacks', up: 'Rotate ↑', down: 'Rotate ↓',
    close: 'Close', deck: 'Cards', deckAuto: 'Automatic', deckClassic: 'Classic', deckWoodcut: 'Woodcut', deckLarge: 'Large index',
    dealShort: 'Deal no.', oneTap: 'One tap moves the card (as in the original)', number: 'Deal number', play: 'Play this number',
    auto: 'Play the suggested moves', mark: 'Set bookmark', goMark: 'Back to bookmark', custom: 'Rules of this game',
    apply: 'Apply and deal', standard: 'Standard rules', score: 'Score', moves: 'Moves', penalties: 'Penalties', stock: 'Stock',
    redeals: 'Redeals left', shuffles: 'Reshuffles left', rotations: 'Rotations left', won: 'You won!',
    noHint: 'No suggestion. There may still be a legal move.', noMove: 'That card has nowhere to go.',
    noDeal: 'No cards can be dealt now.', badRules: 'These rules cannot be dealt.', marked: 'Bookmark set.',
    lost: 'The saved game could not be read; a new one was dealt.',
    decks: 'Decks', slots: 'Columns', faceup: 'Face-up cards per column', facedown: 'Face-down cards per column',
    jokers: 'Jokers', tmps: 'Free cells',
    spider0: 'Dealing while a column is empty', spiderNever: 'Not allowed',
    spiderSuit: 'If each column is one run in one suit', spiderAny: 'If each column is one run, any suit',
    klondike0: 'Cards may leave the stacks', redealCount: 'Passes through the stock', turn: 'Cards turned each time',
    relaxed: 'No limit on the size of a moved group', shuffleCount: 'Reshuffles', rotationCount: 'Rotations',
    credits: 'Credits', creditsLink: 'Licences and details',
    creditsText: 'XPat2 by Heiko Eißfeldt and Michael Bischoff (1993-2000), free software, brought to the browser from its original code by Libre Arcade. Cards: letele/playing-cards and SONDLecT/woodcut-cards, CC0.',
    turned: 'On this screen the four rows are drawn as columns, with the Aces at the top: “left of” reads as “above”.',
    help: 'Tap a card, then where to put it. Tap it again to let the game choose. Dragging works too.',
  },
  it: {
    games: "Jogos", rules: "Regras", settings: "Opções", newGame: "Novo", restart: "Recomeçar", undo: "Desfazer", redo: "Refazer",
    hint: "Dica", deal: "Dar cartas", reshuffle: "Embaralhar", collect: "Às bases", up: "Girar ↑", down: "Girar ↓",
    close: "Fechar", deck: "Cartas", deckAuto: "Automático", deckClassic: "Clássico", deckWoodcut: "Gravura", deckLarge: "Números grandes",
    dealShort: "Partida nº", oneTap: "Um toque já move a carta", number: "Número da partida", play: "Jogar este número",
    auto: "Fazer as jogadas sugeridas", mark: "Marcar este ponto", goMark: "Voltar ao ponto marcado", custom: "Regras deste jogo",
    apply: "Aplicar e dar cartas", standard: "Regras padrão", score: "Pontos", moves: "Jogadas", penalties: "Penalidades", stock: "Monte",
    redeals: "Voltas que restam", shuffles: "Embaralhadas que restam", rotations: "Giros que restam", won: "Você venceu!",
    noHint: "Sem sugestão. Ainda pode haver uma jogada possível.", noMove: "Essa carta não tem para onde ir.",
    noDeal: "Agora não dá para dar cartas.", badRules: "Com essas regras não dá para dar as cartas.", marked: "Ponto marcado.",
    lost: "Não consegui ler a partida salva. Comecei uma nova.",
    decks: "Baralhos", slots: "Colunas", faceup: "Cartas abertas por coluna", facedown: "Cartas fechadas por coluna",
    jokers: "Curingas", tmps: "Células livres",
    spider0: "Dar cartas com coluna vazia", spiderNever: "Não pode",
    spiderSuit: "Se cada coluna for uma sequência do mesmo naipe", spiderAny: "Se cada coluna for uma sequência, de qualquer naipe",
    klondike0: "As cartas podem sair das bases", redealCount: "Voltas no monte", turn: "Cartas viradas por vez",
    relaxed: "Sem limite no grupo movido", shuffleCount: "Embaralhadas", rotationCount: "Giros",
    credits: "Créditos", creditsLink: "Licenças e detalhes",
    creditsText: "XPat2, de Heiko Eißfeldt e Michael Bischoff (1993-2000), software livre, trazido para o navegador pela Libre Arcade. Cartas: letele/playing-cards e SONDLecT/woodcut-cards, CC0.",
    turned: "Nesta tela as quatro fileiras aparecem em colunas, com os Ases em cima: “à esquerda” quer dizer “acima”.",
    help: "Toque numa carta e depois no lugar dela. Toque de novo na mesma carta para o jogo escolher. Arrastar também funciona.",
  },
};

// Label of each adjustable parameter, by game.
export const PARAM_LABELS = {
  Spider: { param0: 'spider0' },
  Klondike: { param0: 'klondike0', param1: 'redealCount', param2: 'turn' },
  Seahaven: { param0: 'relaxed' },
  'Free Cell': { param0: 'relaxed' },
  'Midnight Oil': { param1: 'shuffleCount', param3: 'rotationCount' },
  "Michael's Fantasy": { param3: 'rotationCount' },
};

export const RULES = {
  Spider: {
    en: 'Two decks, ten columns. Build columns downwards, any suit; only a run of one suit moves as a group. A complete run from King to Ace in one suit goes to a stack. Deal adds one card to every column, and empty columns must be filled first.',
    it: "Dois baralhos, dez colunas. Nas colunas as cartas descem, de qualquer naipe; só uma sequência do mesmo naipe anda junta. A sequência completa, do Rei ao Ás, do mesmo naipe vai para uma base. “Dar cartas” põe uma carta em cada coluna, mas antes as colunas vazias precisam ser preenchidas.",
  },
  Gypsy: {
    en: 'Two decks, eight columns. Build downwards in alternating colours; any card may fill an empty column. Stacks go up by suit from the Ace. Deal adds one card to every column.',
    it: "Dois baralhos, oito colunas. Desça alternando as cores; uma coluna vazia aceita qualquer carta. As bases sobem por naipe, a partir do Ás. “Dar cartas” põe uma carta em cada coluna.",
  },
  Klondike: {
    en: 'Seven columns. Build downwards in alternating colours; only Kings fill empty columns. Stacks go up by suit from the Ace. Turn cards from the stock; the number of passes is limited.',
    it: "A paciência clássica: sete colunas. Desça alternando as cores; só Reis entram em coluna vazia. As bases sobem por naipe, a partir do Ás. Vire cartas do monte; o número de voltas é limitado.",
  },
  Seahaven: {
    en: 'Ten columns of five cards and four free cells. Build downwards in the same suit; only Kings fill empty columns. The size of a moved group depends on the free cells.',
    it: "Dez colunas de cinco cartas e quatro células livres. Desça no mesmo naipe; só Reis entram em coluna vazia. O tamanho do grupo que anda junto depende das células livres.",
  },
  'Free Cell': {
    en: 'Eight columns, all cards face up, four free cells. Build downwards in alternating colours; any card may fill an empty column. The size of a moved group depends on the free cells and empty columns. Deal numbers are not Microsoft’s.',
    it: "Oito colunas, todas as cartas abertas, quatro células livres. Desça alternando as cores; uma coluna vazia aceita qualquer carta. O tamanho do grupo que anda junto depende das células e colunas livres.",
  },
  "Idiot's Delight": {
    en: 'Four columns. Discard a top card to the stack when another column shows a higher card of the same suit (Ace is highest). Any top card may move to an empty column. Deal adds a card to every column. Win by leaving only the four Aces.',
    it: "Quatro colunas. Descarte a carta de cima quando outra coluna mostrar uma maior do mesmo naipe (o Ás é a maior). Qualquer carta de cima pode ir para uma coluna vazia. “Dar cartas” põe uma carta em cada coluna. Vence quem deixar só os quatro Ases.",
  },
  'Monte Carlo': {
    en: 'A 5 × 5 grid. Remove two cards of the same rank that touch, also diagonally: move one onto the other. Deal closes the gaps and adds cards from the stock.',
    it: "Uma grade de 5 × 5. Tire duas cartas do mesmo valor que se encostam, também na diagonal: leve uma até a outra. “Dar cartas” fecha os buracos e completa com cartas do monte.",
  },
  'Midnight Oil': {
    en: 'Eighteen columns of three. Build downwards in the same suit; empty columns stay empty. Stacks go up by suit from the Ace. You may reshuffle twice and rotate a column once.',
    it: "Dezoito colunas de três. Desça no mesmo naipe; colunas vazias continuam vazias. As bases sobem por naipe, a partir do Ás. Dá para embaralhar duas vezes e girar uma coluna uma vez.",
  },
  Calculation: {
    en: 'Four stacks, counting up by one, two, three and four (King, then Ace, follow on). Play the top card of the discard pile to a stack or a column; cards on columns go only to stacks. The stacks show the next rank wanted.',
    it: "Quatro bases, que sobem de um em um, de dois em dois, de três em três e de quatro em quatro (depois do Rei vem o Ás). A carta de cima do descarte vai para uma base ou coluna; das colunas só se vai para as bases. Cada base mostra o valor que espera.",
  },
  modCanfield: {
    en: 'The first card sets the base rank of the stacks, which go up by suit and wrap round. Build columns downwards in alternating colours. All cards are visible. Empty columns take the top of the stock.',
    it: "A primeira carta define o valor inicial das bases, que sobem por naipe e recomeçam depois do Rei. Nas colunas, desça alternando as cores. Todas as cartas ficam à vista. Colunas vazias recebem a carta de cima do monte.",
  },
  "Michael's Fantasy": {
    en: 'Six columns and four free cells. Build downwards in alternating colours; any card may fill an empty column. You may rotate a column around a face-up card five times.',
    it: "Seis colunas e quatro células livres. Desça alternando as cores; uma coluna vazia aceita qualquer carta. Dá para girar uma coluna em torno de uma carta aberta cinco vezes.",
  },
  Canfield: {
    en: 'A reserve of 13 cards and four columns. The first card sets the base rank of the stacks. Build columns downwards in alternating colours, wrapping from Ace to King. Empty columns are filled from the reserve. Turn three cards at a time.',
    it: "Uma reserva de 13 cartas e quatro colunas. A primeira carta define o valor inicial das bases. Nas colunas, desça alternando as cores, do Ás para o Rei. Colunas vazias são preenchidas pela reserva. Vire três cartas por vez.",
  },
  'Royal Cotillion': {
    en: 'Two decks. Four stacks start at the Ace and four at the Two, each going up by two in one suit. Play from the reserve, the three columns and the discard pile. A gap in the reserve is filled at once. No moves between columns.',
    it: "Dois baralhos. Quatro bases começam no Ás e quatro no Dois, subindo de dois em dois no mesmo naipe. Jogue da reserva, das três colunas e do descarte. Um buraco na reserva é preenchido na hora. Não se move carta entre colunas.",
  },
  "Baker's Dozen": {
    en: 'Thirteen columns of four, Kings at the bottom. Build downwards, any suit, one card at a time; empty columns stay empty. Stacks go up by suit from the Ace.',
    it: "Treze colunas de quatro, com os Reis no fundo. Desça com qualquer naipe, uma carta por vez; colunas vazias continuam vazias. As bases sobem por naipe, a partir do Ás.",
  },
  Oonsoo: {
    en: 'A deck without Kings, twelve columns. A card goes onto another of the same rank and a lower suit (clubs, spades, hearts, diamonds, from low to high). Only clubs fill empty columns. Win with four of a rank in order in every column.',
    it: "Um baralho sem Reis, doze colunas. Uma carta vai sobre outra do mesmo valor e de naipe menor (paus, espadas, copas, ouros, do menor para o maior). Só paus entram em coluna vazia. Vence com os quatro naipes em ordem em cada coluna.",
  },
  'Blue Moon': {
    en: 'Four rows, Aces on the left. Move a card into a gap when it follows, in the same suit, the card to the left of the gap. Nothing goes after a King. Reshuffle gathers the cards that are out of sequence and deals them again; each time costs ten points.',
    it: "Quatro fileiras, com os Ases à esquerda. Leve para um buraco a carta que vem depois, no mesmo naipe, da carta à esquerda do buraco. Nada vem depois de um Rei. “Embaralhar” junta as cartas fora de sequência e dá de novo; cada vez custa dez pontos.",
  },
};
