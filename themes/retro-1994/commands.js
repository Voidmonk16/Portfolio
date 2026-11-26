import {universal,helpLines} from '../../core/commands.js';

const NAV_PAGE={about:'about',projects:'projects',files:'gallery',contact:'contact'};

export function makeShell(root,hooks){
  let cwd=[root];
  const dir=()=>cwd[cwd.length-1];
  const prompt=()=>'C:\\'+cwd.slice(1).map(n=>n.n).join('\\')+'>';
  const low=s=>String(s).toLowerCase();
  const find=(d,name)=>d.c.find(x=>low(x.n)===low(name)||low(x.n).replace(/\.[a-z]+$/,'')===low(name));
  const pad=(s,n)=>String(s).padEnd(n);
  const HELP=['Commands:','  DIR [dir]     list files','  CD dir        change directory (CD.. and CD\\ work)','  TYPE file     show a file as text','  START file    open a file or program','  VOOM          run VOOM.EXE','  SETUP [theme] change the display: terminal, medieval, ai-chat','  VER  DATE  TIME  MEM  CLS  ECHO','  WIN           back to Windows (full-screen prompt only)','  EXIT          close this prompt'];
  async function run(line){
    const [c0,...a]=line.trim().split(/\s+/),c=low(c0||''),arg=a.join(' ');
    if(!c)return[];
    if(c==='help'||c==='?')return [...HELP,...helpLines('retro-1994')];
    if(c==='ver')return['','MS-DOS Version 6.22',''];
    if(c==='cls'){hooks.cls();return[]}
    if(c==='echo')return[arg];
    if(c==='date')return['Current date is '+new Date().toDateString()];
    if(c==='time')return['Current time is '+new Date().toLocaleTimeString()];
    if(c==='mem')return['','  655360 bytes total conventional memory','  589824 bytes available to MS-DOS','  Windows is '+(hooks.win?'not running':'running in 386 enhanced mode'),''];
    if(c==='cd'||c==='cd..'||c==='cd\\'){
      const t=c==='cd..'?'..':c==='cd\\'?'\\':arg;
      if(!t)return[prompt().slice(0,-1)];
      if(t==='..'){if(cwd.length>1)cwd.pop();return[]}
      if(t==='\\'||t==='/'){cwd=[root];return[]}
      const n=find(dir(),t);if(n&&n.t==='d'){cwd.push(n);return[]}
      return['Invalid directory'];
    }
    if(c==='dir'||c==='ls'){
      let d=dir();if(arg){const n=find(d,arg);if(!n||n.t!=='d')return['File not found'];d=n}
      const rows=d.c.map(n=>n.t==='d'?`${pad(n.n,13)}<DIR>`:`${pad(n.n,13)}${String(n.size).padStart(8)}  ${n.info}`);
      return['',' Volume in drive C is VOIDMONK',' Directory of C:\\'+cwd.slice(1).map(n=>n.n).concat(d===dir()?[]:[d.n]).join('\\'),'',...rows,'',`   ${d.c.length} file(s)`,''];
    }
    if(c==='type'){const n=find(dir(),arg);if(!n||n.t!=='f')return['File not found - '+arg.toUpperCase()];return hooks.text(n).split(/\n+/).slice(0,60)}
    if(c==='voom'||c==='doom'||c==='voom.exe'){hooks.act({k:'app',id:'voom'});return['Loading VOOM.EXE...']}
    if(c==='setup'){
      const T={terminal:'terminal',medieval:'medieval','ai-chat':'ai-chat',ai:'ai-chat'},t=T[low(arg)];
      if(!arg){
        if(!hooks.win){hooks.act({k:'app',id:'setup'});return['Starting Windows Setup...']}
        return['','Windows Setup','  Display: Retro 1994','','Usage: SETUP <terminal | medieval | ai-chat>',''];
      }
      if(!t)return['Invalid display - '+arg.toUpperCase(),'Usage: SETUP <terminal | medieval | ai-chat>'];
      hooks.theme(t);return['Setup is restarting your system...'];
    }
    if(c==='win'){if(hooks.win){hooks.win();return[]}return['Windows is already running.']}
    if(c==='exit'){hooks.exit();return[]}
    const n=find(dir(),c0)||(c==='start'&&arg?find(dir(),arg):null);
    if(n&&n.t==='f'){hooks.act(n.act);return[]}
    if(c==='start')return['Bad command or file name'];
    const u=await universal(line,'retro-1994');
    if(u){
      if(u.open)window.open(u.open,'_blank','noopener');
      if(u.nav){const pg=NAV_PAGE[u.nav];if(!pg)return['Bad command or file name'];hooks.act({k:'nav',key:pg})}
      return u.lines;
    }
    return['Bad command or file name'];
  }
  return{prompt,run};
}