import {start,go} from './router.js';
import {mount as mountTerminal} from '../themes/terminal/theme.js';
import {mount as mountMedieval} from '../themes/medieval/theme.js';
import {mount as mountRetro} from '../themes/retro-1994/theme.js';
import {mount as mountAiChat} from '../themes/ai-chat/theme.js';
import {mount as mountMedievalGame} from '../themes/medieval/game.js';
import {startVisitCounter} from '../shared/visitor-counter.js';
import {loadUniversal} from './commands.js';
import {initTour,startTour} from './tour.js';
startVisitCounter();
loadUniversal();
initTour();

const intro=document.getElementById('intro-root');
const view=document.getElementById('view');
let entered=false;
let currentTheme=null;
let cleanupCurrent=null;

window.addEventListener('vm:enter',e=>{
  const work=e.detail.route==='work';
  go('terminal',work?'guided':'free');
  if(work)startTour();
});

window.addEventListener('vm:switch-theme',e=>{
  if(e.detail&&e.detail.theme){
    go(e.detail.theme);
  }
});

start(async ({name,mode})=>{
  if(mode==='guided'&&name)history.replaceState(null,'','#/'+name);
  if(!name){
    if(entered){
      go('terminal','free');
    }
    return;
  }

  if(currentTheme===name) return;

  entered=true;
  intro.hidden=true;
  view.hidden=false;

  if(cleanupCurrent){
    try{ cleanupCurrent(); }catch(_){}
    cleanupCurrent=null;
  }
  view.innerHTML='';

  currentTheme=name;

  if(name==='medieval'){
    document.body.setAttribute('data-theme','medieval');
    cleanupCurrent=await mountMedieval(view,{mode});
  }else if(name==='medieval-game'){
    document.body.setAttribute('data-theme','medieval');
    cleanupCurrent=await mountMedievalGame(view,{mode});
  }else if(name==='ai-chat'){
    document.body.setAttribute('data-theme','ai-chat');
    cleanupCurrent=await mountAiChat(view,{mode});
  }else if(name==='retro-1994'){
    document.body.setAttribute('data-theme','retro-1994');
    cleanupCurrent=await mountRetro(view,{mode});
  }else{
    document.body.setAttribute('data-theme','terminal');
    cleanupCurrent=await mountTerminal(view,{mode});
  }
});