import {startMatrix} from './eggs/matrix.js';
import {startHack} from './eggs/hack.js';

export function eggCommands({R,cmd}){
  const refocus=()=>{if(matchMedia('(hover:hover) and (pointer:fine)').matches)cmd.focus({preventScroll:true})};
  return {
    '/matrix':()=>{
      setTimeout(()=>startMatrix(R,refocus),600);
      return ['jacking in...'];
    },
    '/hack':()=>{
      setTimeout(()=>startHack(R,refocus),500);
      return ['opening remote shell...'];
    },
    '/reboot':()=>{
      setTimeout(()=>{
        R.style.transition='opacity .5s ease';R.style.opacity='0';
        setTimeout(()=>location.replace(new URL('../../',import.meta.url).href),550);
      },700);
      return ['rebooting...'];
    }
  };
}