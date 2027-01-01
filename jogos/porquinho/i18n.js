// i18n.js — UI strings for the standalone launcher (index.html). The Camila-hosted dashboard
// (dashboard-grugnetto-go.inc.php) has its own PHP-side loader (ai_load_lang, reading
// lang/*.lang.php) and injects window.I18N before app.js ever runs — this file exists only
// because index.html is meant to be a fully static, portable page (no PHP available to inject
// anything), so the same strings are duplicated here. Keep in sync with lang/it.lang.php and
// lang/en.lang.php by hand if either changes — there's no build step tying them together.
//
// Both languages are kept (not just one hardcoded default) so index.html's own language switcher
// (window.setGrugnettoLanguage(), wired up in its bootstrap script — see app.js's SettingsScreen()
// for the UI) has real data to switch between — pickLanguage() below is just the FIRST-visit
// default (browser language, falling back to Italian) before any explicit choice is saved.
export const STRINGS = {
  it: {
    "grugnettogo.title": "Grugnetto Go!",
    "grugnettogo.score": "Pontos: %s",
    "grugnettogo.controls": "Direcional para andar, botão A para pular.",
    "grugnettogo.won": "Fase completa!",
    "grugnettogo.error.load": "Não consegui abrir o jogo: %s",
    "grugnettogo.fullscreen": "Liga ou desliga a tela cheia",
    "grugnettogo.play": "Jogar",
    "grugnettogo.back": "Voltar",
    "grugnettogo.loading": "Carregando...",
    "grugnettogo.world.select": "Escolher",
    "grugnettogo.world.locked": "Complete o mundo anterior para liberar",
    "grugnettogo.world.comingsoon": "Em breve",
    "grugnettogo.level.select": "Escolha uma fase",
    "grugnettogo.level.complete.next": "Próxima fase",
    "grugnettogo.level.complete.levels": "Escolher fase",
    "grugnettogo.level.complete.worlds": "Escolher mundo",
    "grugnettogo.gameover": "Fim de jogo!",
    "grugnettogo.gameover.retry": "Tentar de novo",
    "grugnettogo.immune": "Protegido",
    "grugnettogo.hud.worldlevel": "Mundo %s · Fase %s",
    "grugnettogo.credits": "Créditos",
    "grugnettogo.credits.title": "Créditos",
    "grugnettogo.credits.graphics": "Arte",
    "grugnettogo.credits.audio": "Áudio",
    "grugnettogo.credits.libraries": "Bibliotecas",
    "grugnettogo.mode.select": "Escolha um modo",
    "grugnettogo.mode.practice": "Treino",
    "grugnettogo.mode.practice.desc": "Jogue qualquer fase, sem limites",
    "grugnettogo.mode.arcade": "Arcade",
    "grugnettogo.mode.arcade.desc": "Fases em sequência, 8 vidas no total",
    "grugnettogo.arcade.complete": "Você completou o modo Arcade!",
    "grugnettogo.hometitle": "Voltar ao início",
    "grugnettogo.superjump": "Super pulo: %s/%s",
    "grugnettogo.combo": "Combo x%s",
    "grugnettogo.bonus.time": "Bônus de velocidade: +%s",
    "grugnettogo.bonus.nodamage": "Bônus sem dano: +%s",
    "grugnettogo.bonus.coins": "Bônus de moedas: +%s",
    "grugnettogo.settings": "Ajustes",
    "grugnettogo.settings.volume": "Volume: %s%",
    "grugnettogo.settings.language": "Idioma",
    "grugnettogo.world.world1.name": "Campo de Casa",
    "grugnettogo.world.world2.name": "Floresta dos Esquilos",
    "grugnettogo.world.world3.name": "Dunas Douradas",
    "grugnettogo.world.world4.name": "Mina de Pedra",
    "grugnettogo.level.number": "Fase %s",
    "grugnettogo.mission": "Uma aventura espera o Grugnetto em quatro mundos: do Campo de Casa à Floresta dos Esquilos, das Dunas Douradas à Mina de Pedra. Pegue todas as moedas do caminho: só assim dá para chegar ao fim!",
  },
  en: {
    "grugnettogo.title": "Grugnetto Go!",
    "grugnettogo.score": "Score: %s",
    "grugnettogo.controls": "Arrow keys / WASD to move, Up / W / Space to jump.",
    "grugnettogo.won": "Level complete!",
    "grugnettogo.error.load": "Could not start the game: %s",
    "grugnettogo.fullscreen": "Toggle fullscreen",
    "grugnettogo.play": "Play",
    "grugnettogo.back": "Back",
    "grugnettogo.loading": "Loading...",
    "grugnettogo.world.select": "Select",
    "grugnettogo.world.locked": "Complete the previous world to unlock",
    "grugnettogo.world.comingsoon": "Coming soon",
    "grugnettogo.level.select": "Select a level",
    "grugnettogo.level.complete.next": "Next level",
    "grugnettogo.level.complete.levels": "Level select",
    "grugnettogo.level.complete.worlds": "World select",
    "grugnettogo.gameover": "Game over!",
    "grugnettogo.gameover.retry": "Try again",
    "grugnettogo.immune": "Immune",
    "grugnettogo.hud.worldlevel": "World %s · Level %s",
    "grugnettogo.credits": "Credits",
    "grugnettogo.credits.title": "Credits",
    "grugnettogo.credits.graphics": "Graphics",
    "grugnettogo.credits.audio": "Audio",
    "grugnettogo.credits.libraries": "Libraries",
    "grugnettogo.mode.select": "Choose a mode",
    "grugnettogo.mode.practice": "Practice",
    "grugnettogo.mode.practice.desc": "Try any level freely, no restrictions",
    "grugnettogo.mode.arcade": "Arcade",
    "grugnettogo.mode.arcade.desc": "Levels in sequence, 8 lives total",
    "grugnettogo.arcade.complete": "You completed Arcade mode!",
    "grugnettogo.hometitle": "Back to title",
    "grugnettogo.superjump": "Super jump: %s/%s",
    "grugnettogo.combo": "Combo x%s",
    "grugnettogo.bonus.time": "Speed bonus: +%s",
    "grugnettogo.bonus.nodamage": "No-damage bonus: +%s",
    "grugnettogo.bonus.coins": "Coins bonus: +%s",
    "grugnettogo.settings": "Settings",
    "grugnettogo.settings.volume": "Volume: %s%",
    "grugnettogo.settings.language": "Language",
    "grugnettogo.world.world1.name": "Home Meadow",
    "grugnettogo.world.world2.name": "Squirrel Forest",
    "grugnettogo.world.world3.name": "Golden Dunes",
    "grugnettogo.world.world4.name": "Stone Mine",
    "grugnettogo.level.number": "Level %s",
    "grugnettogo.mission": "A legendary adventure awaits Grugnetto across four enchanted worlds: from the Home Meadow to the Squirrel Forest, through the Golden Dunes and into the Stone Mine. Collect every coin along the way — only then can you reach the goal!",
  },
};

// Today's default: browser language if we have a translation for it, Italian otherwise (this
// game's primary language throughout development) — not a real language picker, just enough to
// not hardcode one language into a page meant to be dropped on any server for anyone.
export function pickLanguage() {
  const nav = (navigator.language || "it").slice(0, 2).toLowerCase();
  return STRINGS[nav] ? nav : "it";
}
