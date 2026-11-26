import {shell,aMsg,ACTS,histHtml,emptyHtml,esc} from './render.js';
import {buildQA,buildChats,SUGGEST_IDS} from './history.js';
import {eggCommands,devClick,devInput,initDev} from './commands.js';
import {createBrain} from './answers.js';
import {loadContent,getIndex,getItem,getAbout,getSkills,getContact} from '../../core/content.js';
import {stopMatrix} from './eggs/matrix.js';
import {tttClick} from './games/tictactoe.js';
import {universal} from '../../core/commands.js';

const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mob=()=>innerWidth<=800;
const greet=()=>{const h=new Date().getHours();return h<5?'Good night':h<12?'Good morning':h<17?'Good afternoon':h<21?'Good evening':'Good night'};

let cssReady=null;
function loadCss(){
  if(cssReady)return cssReady;
  cssReady=new Promise(ok=>{
    if(document.getElementById('sam-css')){ok();return}
    const l=document.createElement('link');
    l.id='sam-css';l.rel='stylesheet';l.href=new URL('./theme.css',import.meta.url).href;
    l.addEventListener('load',ok);l.addEventListener('error',ok);setTimeout(ok,2000);
    document.head.appendChild(l);
  });
  return cssReady;
}

export async function mount(root ){
  await loadCss();
  root.innerHTML=shell();
  const R=root.firstElementChild,ac=new AbortController();
  const on=(t,e,f)=>t.addEventListener(e,f,{signal:ac.signal});
  const $=k=>R.querySelector(`[data-sam="${k}"]`);
  const main=R.querySelector('.sam-main'),comp=R.querySelector('.sam-comp'),col=$('col'),scroll=$('scroll'),hist=$('hist'),input=$('in'),sendBtn=$('send'),side=$('side'),modal=$('modal'),styleSel=$('style'),ifaceSel=$('iface');

  const qa=buildQA(),byQ=Object.fromEntries(qa.map(q=>[q.id,q]));
  const chats=buildChats(qa),byChat=Object.fromEntries(chats.map(c=>[c.id,c]));
  const timers=new Set();
  const ready=loadContent().then(()=>true,e=>{console.warn('S.A.M.: content not loaded',e);return false});
  const chatCfg=fetch(new URL('../../content/chat.json',import.meta.url)).then(r=>r.ok?r.json():null).catch(()=>null);
  let brain=null,last=null;
  async function getBrain(){
    if(brain)return brain;
    const ok=await ready,cfg=await chatCfg;
    const content=ok?{index:getIndex(),item:getItem,about:getAbout(),skills:getSkills(),contact:getContact()}:null;
    return brain=createBrain({qa,content,cfg});
  }
  const ARG_CMDS=new Set(['calc','format','encode','decode','regex','theme','sudo','rm']);
  let alive=true,cur=null,busy=false;
  const later=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);if(alive)fn()},ms);timers.add(t)};
  const wait=ms=>new Promise(r=>later(r,ms));
  const end=()=>{scroll.scrollTop=scroll.scrollHeight};

  const renderHist=()=>{hist.innerHTML=histHtml(chats,cur);R.querySelector('[data-act=new-chat]').classList.toggle('on',cur===null)};
  const dock=()=>{if(comp.parentNode!==main)main.appendChild(comp)};
  const centre=()=>{const sub=col.querySelector('.sam-sub');if(sub)sub.after(comp)};
  const refocus=()=>{if(!mob())input.focus({preventScroll:true})};
  const addUser=t=>{const d=document.createElement('div');d.className='sam-msg sam-u';const b=document.createElement('div');b.className='sam-b';b.textContent=t;d.appendChild(b);col.appendChild(d)};
  const say=h=>{col.insertAdjacentHTML('beforeend',aMsg(h));end();initDev(col.lastElementChild)};
  function openChat(id){
    const c=byChat[id];if(!c)return;
    cur=id;last=null;dock();col.innerHTML='';
    c.msgs.forEach(m=>{addUser(m.question);col.insertAdjacentHTML('beforeend',aMsg(m.html))});
    renderHist();scroll.scrollTop=0;
  }
  function newChat(){
    cur=null;last=null;renderHist();dock();
    col.innerHTML=emptyHtml(greet(),SUGGEST_IDS.map(i=>byQ[i]).filter(Boolean));
    centre();refocus();
  }
  async function reply(ans){
    const w=document.createElement('div');w.className='sam-msg sam-a';
    w.innerHTML='<div class="sam-b"><div class="sam-dots"><i></i><i></i><i></i></div></div>';
    col.appendChild(w);end();await wait(reduce?0:600);
    const b=w.firstChild;b.innerHTML='';
    if(!reduce){
      const parts=ans.split(/(<[^>]+>|\s+)/).filter(Boolean);let out='';
      const step=Math.max(3,Math.ceil(parts.length/110));
      for(let i=0;i<parts.length;i++){out+=parts[i];if(i%step===0){b.innerHTML=out;end();await wait(16)}}
    }
    b.innerHTML=ans+ACTS;end();initDev(b);
  }

  const setChatTheme=n=>{const g=n==='gemini';R.classList.toggle('sam-gemini',g);styleSel.value=g?'gemini':'default';return `<p>Switched UI theme to <strong>${g?'Gemini':'Default'} Dark</strong> style.</p>`};
  const getChatTheme=()=>R.classList.contains('sam-gemini')?'gemini':'default';
  const switchInterface=t=>window.dispatchEvent(new CustomEvent('vm:switch-theme',{detail:{theme:t}}));
  const closeSettings=()=>modal.classList.remove('open');
  ifaceSel.value='ai-chat';

  const cmds=eggCommands({R,say,later,setChatTheme,getChatTheme,switchInterface});
  async function ask(q){
    q=q.trim();if(busy||!q)return;busy=true;
    if(!cur&&col.querySelector('.sam-empty')){dock();col.innerHTML='';refocus()}
    addUser(q);
    const low=q.toLowerCase(),w=low.split(/\s+/),first=w[0];
    const cmd=(first[0]==='/'||w.length===1||ARG_CMDS.has(first))?cmds[first]:null;
    let ans;
    if(cmd)ans=typeof cmd==='function'?cmd(q):cmd;
    else{
      const u=await universal(q,'ai-chat');
      if(u){
        ans=u.lines.map(l=>`<p>${esc(l)}</p>`).join('');
        if(u.open)window.open(u.open,'_blank','noopener');
        if(u.ask){const r=(await getBrain()).answer(u.ask,{last});ans+=r.html;if(r.last!==undefined)last=r.last}
      }else{const r=(await getBrain()).answer(q,{last});ans=r.html;if(r.last!==undefined)last=r.last}
    }
    await reply(ans);busy=false;
  }
  async function askQuestion(id){
    const c=byQ[id];if(busy||!c)return;busy=true;
    if(!cur&&col.querySelector('.sam-empty')){dock();col.innerHTML='';refocus()}
    addUser(c.question);await reply(c.html);busy=false;
  }
  const fit=()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,200)+'px'};
  const submit=()=>{const v=input.value;if(!v.trim())return;input.value='';fit();sendBtn.classList.remove('on');ask(v)};

  on(R,'click',e=>{
    const t=e.target;
    if(t===modal){closeSettings();return}
    const cell=t.closest('.sam-cell');if(cell){tttClick(cell);return}
    const fq=t.closest('[data-q]');if(fq){ask(fq.dataset.q);return}
    const chip=t.closest('[data-chip]');if(chip){askQuestion(chip.dataset.chip);return}
    const nav=t.closest('[data-id]');if(nav&&hist.contains(nav)){openChat(nav.dataset.id);if(mob())side.classList.remove('open');return}
    const a=t.closest('[data-act]');if(!a)return;
    const act=a.dataset.act;
    if(devClick(act,a))return;
    if(act==='copy'){const b=a.closest('.sam-b'),f=b.querySelector('.sam-follow');if(f)f.style.display='none';const txt=b.innerText.trim();if(f)f.style.display='';navigator.clipboard?.writeText(txt).catch(()=>{})}
    else if(act==='new-chat'){newChat();if(mob())side.classList.remove('open')}
    else if(act==='focus-input')input.focus();
    else if(act==='open-side')mob()?side.classList.toggle('open'):side.classList.toggle('closed');
    else if(act==='close-side')mob()?side.classList.remove('open'):side.classList.add('closed');
    else if(act==='settings-open')modal.classList.add('open');
    else if(act==='settings-close')closeSettings();
  });
  on(R,'input',e=>devInput(e.target));
  on(input,'input',()=>{fit();sendBtn.classList.toggle('on',!!input.value.trim())});
  on(input,'keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();submit()}});
  on(sendBtn,'click',submit);
  on(styleSel,'change',()=>setChatTheme(styleSel.value));
  on(ifaceSel,'change',()=>{if(ifaceSel.value!=='ai-chat')switchInterface(ifaceSel.value)});
  on(window,'keydown',e=>{if(e.key==='Escape')closeSettings()});

  renderHist();newChat();

  return function unmount(){
    alive=false;ac.abort();
    timers.forEach(clearTimeout);timers.clear();
    stopMatrix();
  };
}