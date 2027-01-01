// SPDX-FileCopyrightText: 2026 Libre Arcade contributors
// SPDX-License-Identifier: GPL-3.0-or-later
//
// The page's own words in English and Italian, as the collection's other pages have them. The game itself draws no
// text, so its pictures do not depend on the language. The help and the credits are written in both languages in
// index.html (data-lang blocks); everything shorter is here.

export const LANGS = ["en", "it"];

export const TEXT = {
  en: {
    canvasLabel: "Caph: draw objects with the mouse or a finger",
    loading: "Loading…",
    controlsLabel: "Game controls", penLabel: "Pen", gameLabel: "Game", editorLabel: "Editor",
    solid: "Solid", solidTitle: "Solid object (A)",
    rope: "Rope", ropeTitle: "Rope (S)",
    bend: "Bend", bendTitle: "Bendable wire (B)",
    undo: "Undo", undoTitle: "Delete the last object (D or Esc)",
    time: "Time", timeTitle: "Stop or restart time (T)",
    restart: "Restart", restartTitle: "Reload the level (R)",
    prev: "Prev", prevTitle: "Previous level (M)",
    next: "Next", nextTitle: "Next level (N)",
    edit: "Edit", editTitle: "Level editor on or off (P)",
    tilt: "Tilt", tiltTitle: "The pencil tilts as it follows the pointer, on or off (U)",
    help: "Help", credits: "Credits", close: "Close",
    move: "Move", moveTitle: "While on, presses pick objects up and move them (the right mouse button does the same)",
    fixed: "Fixed", fixedTitle: "Motionless object (C)",
    phantom: "Phantom", phantomTitle: "Phantom object (X), coloured with 1, 2, 3",
    fly: "Fly", flyTitle: "Flying object (F)",
    red: "Red", redTitle: "Phantom red (1)",
    green: "Green", greenTitle: "Phantom green (2)",
    blue: "Blue", blueTitle: "Phantom blue (3)",
    player: "Player", playerTitle: "Player flag, red (4)",
    target: "Target", targetTitle: "Target flag, green (5)",
    loop: "Loop", loopTitle: "Loop flag, ropes only (L)",
    back: "Back", backTitle: "Background object flag (G)",
    noLink: "No link", noLinkTitle: "Do not link the object (H)",
    erase: "Erase all", eraseTitle: "Erase everything (E)",
    level: "Level", timeStopped: "time stopped", editMode: "edit mode",
    penSolid: "solid", penRope: "rope", penBend: "bendable", penFixed: "motionless", penPhantom: "phantom",
    penFly: "flying",
  },
  it: {
    canvasLabel: "Caph: desenhe objetos com o dedo ou o mouse",
    loading: "Carregando…",
    controlsLabel: "Controles do jogo", penLabel: "Lápis", gameLabel: "Jogo", editorLabel: "Editor",
    solid: "Sólido", solidTitle: "Objeto sólido (A)",
    rope: "Corda", ropeTitle: "Corda (S)",
    bend: "Arame", bendTitle: "Arame que dobra (B)",
    undo: "Desfazer", undoTitle: "Apaga o último objeto (D ou Esc)",
    time: "Tempo", timeTitle: "Para ou solta o tempo (T)",
    restart: "Recomeçar", restartTitle: "Recomeça a fase (R)",
    prev: "Anterior", prevTitle: "Fase anterior (M)",
    next: "Próxima", nextTitle: "Próxima fase (N)",
    edit: "Editor", editTitle: "Editor de fases (P)",
    tilt: "Inclinar", tiltTitle: "O lápis inclina ao seguir o dedo (U)",
    help: "Ajuda", credits: "Créditos", close: "Fechar",
    move: "Mover", moveTitle: "Ligado, o toque pega e move os objetos",
    fixed: "Fixo", fixedTitle: "Objeto parado (C)",
    phantom: "Fantasma", phantomTitle: "Objeto fantasma (X), cores em 1, 2, 3",
    fly: "Voador", flyTitle: "Objeto que voa (F)",
    red: "Vermelho", redTitle: "Fantasma vermelho (1)",
    green: "Verde", greenTitle: "Fantasma verde (2)",
    blue: "Azul", blueTitle: "Fantasma azul (3)",
    player: "Jogador", playerTitle: "Marca do jogador, vermelha (4)",
    target: "Alvo", targetTitle: "Marca do alvo, verde (5)",
    loop: "Laço", loopTitle: "Laço, só para cordas (L)",
    back: "Fundo", backTitle: "Objeto de fundo (G)",
    noLink: "Sem ligar", noLinkTitle: "Não liga o objeto (H)",
    erase: "Apagar tudo", eraseTitle: "Apaga tudo (E)",
    level: "Fase", timeStopped: "tempo parado", editMode: "editor",
    penSolid: "sólido", penRope: "corda", penBend: "arame", penFixed: "fixo", penPhantom: "fantasma",
    penFly: "voador",
  },
};

// A language chosen before wins; otherwise the first of the browser's languages that the page has, else English.
export function pickLanguage(stored, browserLanguages) {
  if (LANGS.includes(stored)) return stored;
  for (const l of browserLanguages ?? []) {
    const code = String(l || "").toLowerCase().slice(0, 2);
    if (LANGS.includes(code)) return code;
  }
  return "en";
}

// Puts one language's words into the page: text, titles, labels, and the help and credits blocks.
export function applyLanguage(doc, lang) {
  const t = TEXT[lang];
  doc.documentElement.lang = lang;
  for (const el of doc.querySelectorAll("[data-i18n]")) el.textContent = t[el.dataset.i18n];
  for (const el of doc.querySelectorAll("[data-i18n-title]")) el.title = t[el.dataset.i18nTitle];
  for (const el of doc.querySelectorAll("[data-i18n-aria]")) el.setAttribute("aria-label", t[el.dataset.i18nAria]);
  for (const el of doc.querySelectorAll("[data-lang]")) el.hidden = el.dataset.lang !== lang;
}
