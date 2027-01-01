/* UI strings only. Historical sources, physics, geometry and native oracles are not localized. */
(function(root,factory){
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.CometI18n=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root){
  'use strict';
  const STORAGE_KEY='comet-pinball-language';
  const copy={
    en:{
      tagline:'The space pinball game',score:'SCORE',ball:'BALL',follow:'◉ Follow ball',overview:'▦ Full table',
      viewTitle:'Switch between following the ball and viewing the full table',
      boardLabel:'Comet Pinball: playable pinball table',canvasLabel:'Playing field',launch:'🚀 LAUNCH',space:'Space',
      stuck:'Ball stuck?',stuckAction:'Choose what to do',controls:'Game controls',left:'left',right:'right',launchWord:'launch',pauseWord:'pause',
      touchHelp:'Hold the flippers · Tap Launch',sfxTitle:'Turn sound effects on or off',musicTitle:'Turn music on or off',
      volume:'Music volume',pause:'Pause Ⅱ',resume:'▶ Resume',restart:'Restart ↻',menu:'Menu ☰',
      sfxOn:'🔊 Effects on',sfxOff:'🔇 Effects off',musicOn:'♫ Music on',musicOff:'♫ Music off',
      ballEnded:'Ball ended',ballLost:'Ball lost',nextBall:'Next ball',
      newGameQuestion:'New game?',newGameBody:'Reset your score and start over?',newGameButton:'New game',backToGame:'Back to game',
      leaveQuestion:'Leave this game?',leaveBody:'Your current score will be lost.',leaveYes:'Yes, go to menu',
      pausedHeading:'PAUSED',pausedBody:'Your game is on hold. Resume whenever you like.',
      stuckPause:'Ball stuck? End this ball',backMenu:'Back to menu',forfeitQuestion:'End this ball?',
      forfeitBody:'Use this only if you cannot keep playing. This ball will count as lost; your score will not increase.',
      forfeitYes:'Yes, next ball',backPause:'Back to pause',
      intro:'Three balls. One space pinball table.<br>Hit the bumpers and set your high score!',play:'▶ PLAY',highScores:'🏆 High scores',creditsButton:'✦ Credits',
      menuTip:'← / →: flippers · Space: launch<br>On phones, use the buttons below.',
      creditsTitle:'CREDITS',original:'Original game (2013)',authors:'Patrick Haring and Christian Bürgi',restoration:'HTML5 restoration',
      libreProject:'A Libre Arcade project',visitLibre:'Visit Libre Arcade ↗',musicCredit:'Music',
      webLicense:'Web version code: Apache 2.0',originalSource:'Original game source ↗',backCredits:'← Back to menu',
      playerFallback:'Player',emptyScores:'Your score could be the first!',storageNote:'High scores are available for this session only: your browser does not allow local saving.',
      gameOver:'GAME OVER',totalPrefix:'You scored',points:'points',playerPlaceholder:'Your name',playerAria:'Player name',saveRecord:'Save score',playAgain:'Play again',
      languageButton:'Language: English. Switch to Italian',languageTitle:'Switch to Italian',pageTitle:'Comet Pinball — Play'
    },
    it:{
      tagline:"O pinball espacial",score:"PONTOS",ball:"BOLA",follow:"◉ Seguir a bola",overview:"▦ Mesa inteira",
      viewTitle:"Alterna entre seguir a bola e ver a mesa inteira",
      boardLabel:"Comet Pinball: mesa de pinball",canvasLabel:"Mesa",launch:"🚀 LANÇAR",space:"Espaço",
      stuck:"Bola presa?",stuckAction:"Escolha o que fazer",controls:"Controles do jogo",left:"esquerda",right:"direita",launchWord:"lançar",pauseWord:"pausa",
      touchHelp:"Segure as palhetas · Toque em Lançar",sfxTitle:"Liga ou desliga os efeitos",musicTitle:"Liga ou desliga a música",
      volume:"Volume da música",pause:"Pausa Ⅱ",resume:"▶ Continuar",restart:"Recomeçar ↻",menu:"Menu ☰",
      sfxOn:"🔊 Efeitos ligados",sfxOff:"🔇 Efeitos desligados",musicOn:"♫ Música ligada",musicOff:"♫ Música desligada",
      ballEnded:"Bola encerrada",ballLost:"Bola perdida",nextBall:"Próxima bola",
      newGameQuestion:"Novo jogo?",newGameBody:"Zerar os pontos e começar de novo?",newGameButton:"Novo jogo",backToGame:"Voltar ao jogo",
      leaveQuestion:"Sair desta partida?",leaveBody:"Os pontos desta partida serão perdidos.",leaveYes:"Sim, ir ao menu",
      pausedHeading:"EM PAUSA",pausedBody:"O jogo está parado. Continue quando quiser.",
      stuckPause:"Bola presa? Encerrar esta bola",backMenu:"Voltar ao menu",forfeitQuestion:"Encerrar esta bola?",
      forfeitBody:"Use só se não der mais para jogar. A bola conta como perdida e os pontos não aumentam.",
      forfeitYes:"Sim, próxima bola",backPause:"Voltar à pausa",
      intro:"Três bolas. Uma mesa espacial.<br>Acerte os alvos e faça o seu recorde!",play:"▶ JOGAR",highScores:"🏆 Recordes",creditsButton:"✦ Créditos",
      menuTip:"← / →: palhetas · Espaço: lançar<br>No celular, use os botões abaixo.",
      creditsTitle:"CRÉDITOS",original:"Jogo original (2013)",authors:"Patrick Haring e Christian Bürgi",restoration:"Versão HTML5",
      libreProject:"Um projeto da Libre Arcade",visitLibre:"Visitar a Libre Arcade ↗",musicCredit:"Música",
      webLicense:"Código da versão web: Apache 2.0",originalSource:"Código do jogo original ↗",backCredits:"← Voltar ao menu",
      playerFallback:"Jogador",emptyScores:"O primeiro recorde pode ser o seu!",storageNote:"Os recordes valem só até fechar: o navegador não deixou salvar.",
      gameOver:"FIM DE JOGO",totalPrefix:"Você fez",points:"pontos",playerPlaceholder:"Seu nome",playerAria:"Nome do jogador",saveRecord:"Salvar recorde",playAgain:"Jogar de novo",
      languageButton:"Idioma: português",languageTitle:"Idioma",pageTitle:"Comet Pinball"
    }
  };
  function browserLanguage(nav){
    const values=(Array.isArray(nav?.languages)&&nav.languages.length?nav.languages:[nav?.language]).filter(Boolean);
    return values.some(value=>/^it(?:-|$)/i.test(String(value)))?'it':'en';
  }
  function readLanguage(storage,nav){
    try{const selected=storage?.getItem(STORAGE_KEY);if(selected==='it'||selected==='en')return selected;}catch{}
    return browserLanguage(nav);
  }
  function safeStorage(){try{return root.localStorage;}catch{return null;}}
  let language=readLanguage(safeStorage(),root.navigator);
  function getLanguage(){return language;}
  function t(key){if(!Object.prototype.hasOwnProperty.call(copy.en,key))throw new Error('Missing UI translation: '+key);return copy[language][key];}
  function setLanguage(next,persist=true){
    if(next!=='it'&&next!=='en')return language;
    language=next;
    if(persist){try{safeStorage()?.setItem(STORAGE_KEY,next);}catch{}}
    return language;
  }
  return {t,getLanguage,setLanguage,browserLanguage,readLanguage,copy,STORAGE_KEY};
});
