
const CANCEL=Symbol('tour-cancel');
const KEY='vm-tour-on';
const READY={
  terminal:'.tm-root.tm-n-on .tm-folder',
  medieval:'.med-root #shelf .bk',
  'retro-1994':'.rt-root #desk .win',
  'ai-chat':'#view > *'
};

let T=null,steps=[],cps=[],idx=-1,run=0,paused=false,touched=false,keep=false,playing=false,armedAt=0,ui=null,loading=null,ovSkip=false,lastTarget=null,cur={x:0,y:0,on:false};
const cfg=()=>({caption:(T&&T.ui&&T.ui.caption)||'lower',highlight:(T&&T.ui&&T.ui.highlight)||'cursor'});
const INTERACTIVE='button,a,input,select,textarea,[role=button],.pi,.mi,.bk,.tm-folder,.tm-fw-top';
const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
const norm=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').trim();
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const words=s=>String(s||'').trim().split(/\s+/).filter(Boolean).length;

export const stepDwell=(s,p)=>{
  if(s.dwell!=null)return s.dwell;
  p=p||{};
  return Math.max(p.min||2500,Math.min(p.max||8000,(p.base||1800)+words(s.say)*(p.perWord||330)));
};
const actMs=a=>{
  if(a.macro)return 2200;
  if(a.list!=null)return typeof a.list==='number'?a.list:3000;
  if(a.sweep)return (a.open??450)+(a.count||30)*(a.each||500)+(a.stops||[]).reduce((n,s)=>n+(s.hold||2000)-(a.each||500),0);
  if(a.scroll)return (a.delay||0)+(a.duration??6000);
  if(a.wait!=null)return a.wait;
  if(a.repeat)return a.repeat*(a.every||900)+700;
  if(a.waitFor)return 300;
  if(a.type!=null)return String(a.type).length*55+260+(a.after||0);
  return (a.ring===false?0:660+(a.pause??420))+(a.after||0);
};
export function estimateMs(t){
  let ms=0;
  for(const c of t.checkpoints){
    if(c.off)continue;
    for(const s of c.steps){
      if(s.overlay){ms+=s.overlay.lines.join('').length*24+s.overlay.lines.length*900+(s.overlay.hold||2200);continue}
      ms+=stepDwell(s,t.pace);
      for(const a of s.do||[])ms+=actMs(a);
    }
  }
  return ms;
}
function loadTour(){
  if(loading)return loading;
  loading=fetch(new URL('../content/tour.json',import.meta.url)).then(r=>r.ok?r.json():null).catch(()=>null).then(t=>{
    T=t;if(!T||!Array.isArray(T.checkpoints))return null;
    steps=[];cps=[];
    T.checkpoints.filter(c=>!c.off).forEach((c,ci)=>{cps.push({id:c.id,title:c.title,first:steps.length});c.steps.forEach(s=>steps.push({...s,cp:ci}))});
    window.__vmTourMinutes=Math.max(1,Math.round(estimateMs(T)/60000));
    return T;
  });
  return loading;
}

const tick=(ms,my)=>new Promise((ok,no)=>setTimeout(()=>my!==run?no(CANCEL):ok(),ms));
async function nap(ms,my){let t=0;while(t<ms){await tick(60,my);if(!paused)t+=60}}
async function waitFor(sel,ms,my){const t0=performance.now();while(performance.now()-t0<ms){const e=q(sel);if(e)return e;await tick(80,my)}return null}

async function find(a,my,wait){
  const sel=a.click||a.dbl||a.ring||a.into||a.select;if(!sel)return null;
  const t0=performance.now(),want=norm(a.text);
  for(;;){
    let list=qa(sel);
    if(a.text)list=list.filter(e=>a.exact?norm(e.textContent)===want:norm(e.textContent).includes(want));
    const el=list[a.nth||0];
    if(el)return el;
    if(performance.now()-t0>(wait??2500))return null;
    await tick(100,my);
  }
}
function hideRing(){if(!ui)return;ui.ring.classList.remove('on');ui.cur.classList.remove('on','press')}
function covered(el,r){
  const x=r.left+r.width/2,y=r.top+r.height/2;
  if(x<0||y<0||x>innerWidth||y>innerHeight)return true;
  if(typeof document.elementFromPoint!=='function')return false;
  const h=document.elementFromPoint(x,y);
  return !!h&&!ui.root.contains(h)&&!el.contains(h)&&!h.contains(el);
}
async function highlight(el,my,hold){
  const inView=r=>r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth;
  let r=el.getBoundingClientRect();
  if(!inView(r)){try{el.scrollIntoView({block:'nearest',inline:'center',behavior:calm()?'auto':'smooth'})}catch(_){}await tick(calm()?0:480,my);r=el.getBoundingClientRect()}
  if(r.width<2||r.height<2)return;
  lastTarget=el;
  if(covered(el,r))return;
  const mode=cfg().highlight;
  if(mode!=='cursor'){
    Object.assign(ui.ring.style,{left:r.left-6+'px',top:r.top-6+'px',width:r.width+12+'px',height:r.height+12+'px'});
    ui.ring.classList.add('on');
  }
  if(mode!=='brackets'){
    const tx=r.left+r.width*.62,ty=r.top+r.height*.62;
    if(!ui.cur.classList.contains('on')){
      ui.cur.classList.add('snap');
      ui.cur.style.transform=`translate(${cur.on?cur.x:innerWidth-70}px,${cur.on?cur.y:innerHeight-70}px)`;
      void ui.cur.offsetWidth;ui.cur.classList.remove('snap');ui.cur.classList.add('on');
    }
    ui.cur.style.transform=`translate(${tx}px,${ty}px)`;cur={x:tx,y:ty,on:true};
    await tick(calm()?0:660,my);
  }
  await nap(hold??(calm()?250:420),my);
}
function ripple(){
  if(!ui||cfg().highlight==='brackets'||calm())return;
  ui.cur.classList.add('press');
  ui.rip.style.left=cur.x-18+'px';ui.rip.style.top=cur.y-18+'px';
  ui.rip.classList.remove('go');void ui.rip.offsetWidth;ui.rip.classList.add('go');
}
const guard=a=>{
  const has=p=>{const [s,t]=p;return qa(s).some(e=>norm(e.textContent).includes(norm(t)))};
  if(a.unless&&q(a.unless))return false;
  if(a.if&&!q(a.if))return false;
  if(a.unlessText&&has(a.unlessText))return false;
  if(a.ifText&&!has(a.ifText))return false;
  return true;
};
async function act(a,my){
  if(a.macro){
    const m=(T.macros||{})[a.macro];if(!m)return true;
    const rep=v=>typeof v==='string'?v.replace(/\{(\w+)\}/g,(x,k)=>a[k]!=null?a[k]:x):Array.isArray(v)?v.map(rep):v;
    for(const x of m){const y={};for(const k in x)y[k]=rep(x[k]);if(await act(y,my)===false)return false}
    return true;
  }
  if(!guard(a))return true;
  if(a.list!=null){openList();await nap(typeof a.list==='number'?a.list:3000,my);closeList();return true}
  if(a.scroll)return scrollAct(a,my);
  if(a.sweep)return sweepAct(a,my);
  if(a.waitFor){await waitFor(a.waitFor,a.timeout||6000,my);return true}
  if('wait' in a&&!a.click&&!a.dbl&&!a.ring&&!a.type&&!a.select){await nap(a.wait,my);return true}
  const n=a.repeat||1;
  for(let i=0;i<n;i++){
    const el=await find(a,my,a.timeout);
    if(!el)return a.req?false:true;
    if(a.type!=null){
      el.focus();
      for(const ch of String(a.type)){el.value+=ch;el.dispatchEvent(new Event('input',{bubbles:true}));await nap(calm()?0:55,my)}
      await nap(260,my);
      el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true}));
    }else if(a.select!=null){
      if(a.ring!==false)await highlight(el,my,a.pause);
      el.value=a.value;el.dispatchEvent(new Event('change',{bubbles:true}));
    }else{
      if(a.ring!==false)await highlight(el,my,a.pause);
      if(a.click||a.dbl)ripple();
      if(a.dbl){el.click();el.dispatchEvent(new MouseEvent('dblclick',{bubbles:true,cancelable:true,view:window}))}
      else if(a.click)el.click();
    }
    hideRing();
    if(a.after)await nap(a.after,my);
    if(n>1&&i<n-1)await nap(a.every||900,my);
  }
  return true;
}

let carryOn=false;
const frame=my=>new Promise((ok,no)=>requestAnimationFrame(()=>my!==run?no(CANCEL):ok()));
const scroller=sel=>qa(sel).find(e=>e.clientHeight>20&&e.scrollHeight>e.clientHeight+4)||null;
const maxTop=c=>Math.max(0,c.scrollHeight-c.clientHeight);
const topFor=(c,el,pad)=>Math.max(0,Math.min(maxTop(c),el.getBoundingClientRect().top-c.getBoundingClientRect().top+c.scrollTop-pad));
async function glide(c,to,ms,my,onFrame,ease){
  let from=c.scrollTop,dist=to-from;
  const total=Math.abs(dist),ms0=ms;
  if(Math.abs(dist)<2||ms<=0||calm()){c.scrollTop=to;if(onFrame)onFrame(1);return}
  const was=[c.style.scrollBehavior,c.style.scrollSnapType];
  c.style.scrollBehavior='auto';c.style.scrollSnapType='none';
  try{
    let t=0,last=performance.now(),set=from;
    while(t<ms){
      await frame(my);
      const now=performance.now(),dt=Math.min(100,now-last);last=now;
      if(paused)continue;
      if(Math.abs(c.scrollTop-set)>3){
        from=c.scrollTop;dist=to-from;t=0;ms=Math.max(600,ms0*Math.abs(dist)/total);
        if(Math.abs(dist)<2)break;
      }
      t+=dt;const p=Math.min(1,t/ms);set=from+dist*(ease?p*p*(3-2*p):p);c.scrollTop=set;
      if(onFrame)onFrame(t/ms);
    }
    c.scrollTop=to;
  }finally{c.style.scrollBehavior=was[0];c.style.scrollSnapType=was[1]}
}
async function scrollAct(a,my){
  if(a.fresh&&carryOn)return true;
  const c=scroller(a.scroll),ms0=a.duration??6000;
  if(!c){await nap(ms0,my);return true}
  if(a.delay)await nap(a.delay,my);
  if(a.top&&!carryOn)c.scrollTop=0;
  const pad=a.pad??24;
  let to=maxTop(c);
  if(a.to&&a.to!=='end'){const el=q(a.to);if(el)to=topFor(c,el,pad)}
  const start=a.top?0:c.scrollTop,full=Math.abs(to-start),left=Math.abs(to-c.scrollTop);
  let ms=ms0;
  if(a.maxSpeed)ms=Math.max(ms,full/a.maxSpeed*1000);
  if(a.top&&carryOn&&full>0)ms=Math.max(600,ms*left/full);
  const cues=(a.cues||[]).filter(x=>x.say).map(x=>({say:x.say,at:x.at,el:x.at?q(x.at):null,line:x.line??.6})).filter(x=>!x.at||x.el);
  if(calm()&&cues.length){
    for(const x of cues){if(x.el)c.scrollTop=topFor(c,x.el,pad);caption(x.say);await nap(ms/cues.length,my)}
    c.scrollTop=to;return true;
  }
  const hold=a.minHold??2500;
  let shown=-1,shownAt=0;
  const latest=()=>{
    const top=c.getBoundingClientRect().top;let k=-1;
    cues.forEach((x,i)=>{if(!x.el||x.el.getBoundingClientRect().top-top<=c.clientHeight*x.line)k=i});
    return k;
  };
  const show=i=>{shown=i;shownAt=performance.now();caption(cues[i].say)};
  const check=()=>{
    const k=latest();
    if(k<=shown)return;
    if(shown<0)show(k);
    else if(performance.now()-shownAt>=hold)show(shown+1);
  };
  check();
  await glide(c,to,ms,my,check);
  for(let k=latest();shown<k;){await nap(Math.max(0,hold-(performance.now()-shownAt)),my);show(shown+1)}
  return true;
}
const catOf=(e,g)=>{const h=e.closest(g),t=h&&h.previousElementSibling;return norm(t?t.textContent:'')};
async function sweepAct(a,my){
  const sc=a.scroll||'.tm-ab-main',c=scroller(sc)||q(sc),chips=qa(a.sweep).filter(e=>!e.disabled);
  if(!c||!chips.length)return a.req?false:true;
  const each=a.each||500;
  const stops=(a.stops||[]).filter(s=>s.text).map(s=>({...s,key:norm(s.text)}));
  const cues=(a.cues||[]).filter(x=>x.cat&&x.say).map(x=>({...x,key:norm(x.cat)}));
  hideRing();
  const at=carryOn?chips.findIndex(e=>e.getAttribute('aria-pressed')==='true'):-1;
  const begin=at+1;
  let cat=null,catSay='';
  try{
    if(begin===0){chips[0].click();await nap(a.open??450,my)}
    for(let i=begin;i<chips.length;i++){
      const chip=chips[i];
      if(!chip.isConnected)break;
      const k=a.group?catOf(chip,a.group):'';
      if(k!==cat){cat=k;const cue=cues.find(x=>k.includes(x.key));catSay=cue?cue.say:'';if(catSay)caption(catSay)}
      const stop=stops.find(s=>s.key===norm(chip.textContent));
      const cr=c.getBoundingClientRect(),r=chip.getBoundingClientRect(),h=c.clientHeight,rel=r.top-cr.top;
      let mv=null;
      const want=Math.max(0,Math.min(maxTop(c),c.scrollTop+rel-h*.38));
      if(Math.abs(want-c.scrollTop)>12)mv=glide(c,want,Math.max(each,250),my,null,true);
      if(i>0)chip.click();
      if(stop&&stop.say)caption(stop.say);
      await Promise.all([mv,nap(stop?(stop.hold||2000):each,my)]);
      if(stop&&stop.say)caption(catSay);
    }
  }finally{hideRing()}
  return true;
}

async function ensureTheme(theme,my){
  if(!theme)return;
  const sel=READY[theme];
  if(document.body.getAttribute('data-theme')===theme&&(!sel||q(sel)))return;
  ui.fade.classList.add('on');
  await tick(380,my);
  if(document.body.getAttribute('data-theme')!==theme)location.replace('#/'+theme);
  await waitFor(sel,25000,my);
  await tick(450,my);
  ui.fade.classList.remove('on');
}

function hideOverlay(){if(!ui)return;ui.ov.classList.remove('on');ui.ov.hidden=true;ui.ovT.innerHTML=''}
async function overlayStep(s,my){
  const o=s.overlay;ovSkip=false;
  caption('');
  ui.ovT.innerHTML='';ui.ov.hidden=false;void ui.ov.offsetWidth;ui.ov.classList.add('on');
  await tick(500,my);
  for(const line of o.lines){
    if(ovSkip)break;
    const p=document.createElement('p');ui.ovT.appendChild(p);
    if(calm()){p.textContent=line}
    else for(const ch of line){if(ovSkip){p.textContent=line;break}p.textContent+=ch;await nap(24,my)}
    await nap(calm()?400:900,my);
  }
  if(!ovSkip)await nap(o.hold||2200,my);
  ui.ov.classList.remove('on');
  await tick(450,my);
  hideOverlay();
}

let capSeq=0;
function clearLater(ms,my){const seq=capSeq;nap(ms,my).then(()=>{if(capSeq===seq)caption('')},()=>{})}
function caption(t){
  capSeq++;
  ui.capT.textContent=t||'';ui.cap.classList.toggle('on',!!t);
  if(!t){ui.lead.classList.remove('on');return}
  placeCaption();
}
const hit=(a,b)=>!(a.right<b.left||a.left>b.right||a.bottom<b.top||a.top>b.bottom);
function placeCaption(){
  const c=ui.cap,mode=cfg().caption;
  c.classList.remove('top');Object.assign(c.style,{left:'',top:'',bottom:'',width:'',transform:''});ui.lead.classList.remove('on');
  const t=lastTarget&&lastTarget.isConnected?lastTarget.getBoundingClientRect():null;
  const vis=t&&t.width>1&&t.bottom>0&&t.top<innerHeight;
  if(mode==='callout'&&vis&&innerWidth>650){
    const W=Math.min(280,innerWidth-24),gap=26,h=c.offsetHeight;
    let x=t.right+gap,side='r';
    if(x+W>innerWidth-12){x=t.left-gap-W;side='l'}
    if(x>=12){
      const y=Math.max(12,Math.min(innerHeight-h-12,t.top+t.height/2-h/2));
      Object.assign(c.style,{left:x+'px',top:y+'px',bottom:'auto',width:W+'px',transform:'none'});
      Object.assign(ui.lead.style,{left:(side==='r'?t.right+6:x+W+4)+'px',top:Math.max(12,Math.min(innerHeight-12,t.top+t.height/2))+'px',width:(gap-10)+'px'});
      ui.lead.classList.add('on');return;
    }
  }
  if(innerWidth<=650&&ui.root.classList.contains('run')){
    const b=ui.bar.getBoundingClientRect();
    if(b.height&&b.top>innerHeight/2)c.style.bottom=(innerHeight-b.top+8)+'px';
  }
  if(vis&&hit(c.getBoundingClientRect(),t)){c.classList.add('top');c.style.bottom=''}
}
function place(el){
  if(!el||!ui)return;
  const w=el.offsetWidth,h=el.offsetHeight,W=innerWidth,H=innerHeight,m=10,narrow=W<=650;
  const spots=narrow?[[(W-w)/2,58],[(W-w)/2,H-h-150]]:[[W-w-m,m],[W-w-m,H-h-14],[m,m],[m,H-h-14]];
  const was=el.style.visibility;el.style.visibility='hidden';
  let best=spots[0],bs=1e9;
  if(typeof document.elementFromPoint==='function')for(const [x,y] of spots){
    let sc=0;
    for(const fx of[.05,.5,.95])for(const fy of[.15,.85]){
      const e=document.elementFromPoint(Math.max(0,Math.min(W-1,x+w*fx)),Math.max(0,Math.min(H-1,y+h*fy)));
      if(e&&!ui.root.contains(e)&&e.closest(INTERACTIVE))sc++;
    }
    if(sc<bs){bs=sc;best=[x,y]}
    if(!sc)break;
  }
  el.style.visibility=was;
  el.style.left=Math.round(best[0])+'px';el.style.top=Math.round(best[1])+'px';
}
const placeUI=()=>{if(!ui)return;place(ui.root.classList.contains('run')?ui.bar:ui.pill);if(ui.cap.classList.contains('on'))placeCaption()};
async function runStep(s,my){
  if(s.overlay)return overlayStep(s,my);
  caption('');lastTarget=null;
  await ensureTheme(s.theme,my);
  placeUI();
  if(s.intro){caption(s.intro);if(s.introFor)clearLater(s.introFor,my)}
  if(s.sayFirst)caption(s.say);
  for(const a of s.do||[])if(await act(a,my)===false){if(!s.sayFirst)caption('');return}
  placeUI();
  if(s.say!=null)caption(s.say);
  await nap(stepDwell(s,T.pace),my);
}
async function play(from){
  await loadTour();if(!T||!steps.length)return;
  build();
  const my=++run,resumed=keep,first=Math.max(0,Math.min(steps.length-1,from));
  keep=false;
  paused=false;touched=false;playing=true;armedAt=performance.now()+1500;
  hideRing();hideOverlay();closeList();
  ui.root.classList.add('run');ui.root.classList.remove('paused');
  try{
    for(let i=first;i<steps.length;i++){
      if(my!==run)return;
      idx=i;render();carryOn=resumed&&i===first;
      try{await runStep(steps[i],my)}catch(e){if(e===CANCEL)return;console.warn('tour: step skipped',e)}
    }
    if(my!==run)return;
    caption(T.end||'');hideRing();
    try{await nap(T.endFor||6000,my)}catch(e){if(e===CANCEL)return}
    stop();
  }catch(e){if(e!==CANCEL)console.warn('tour',e)}
}
export function startTour(from=0){try{sessionStorage.setItem(KEY,'1')}catch(_){}return play(from)}
export function stopTour(){stop()}
function stop(){
  if(!ui)return;
  run++;playing=false;paused=false;touched=false;
  hideRing();hideOverlay();caption('');ui.fade.classList.remove('on');closeList();
  ui.root.classList.remove('run','paused');render();
}
function setPaused(v,byUser){
  if(!playing)return;
  paused=v;if(v&&byUser)touched=true;
  ui.root.classList.toggle('paused',v);render();
}
function resume(){
  if(touched){touched=false;paused=false;ui.root.classList.remove('paused');keep=true;play(idx)}
  else setPaused(false);
}

function build(){
  if(ui)return ui;
  const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./tour.css',import.meta.url).href;document.head.appendChild(l);
  const root=document.createElement('div');
  const c=cfg();
  root.className='vmt cap-'+c.caption+' hl-'+c.highlight;
  root.innerHTML=`<div class="vmt-ring"></div>
    <div class="vmt-cur"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 2 L4 19 L8.6 15 L11.6 21.6 L14.2 20.4 L11.3 14 L17.5 13.6 Z" fill="#fff" stroke="#000" stroke-width="1.3" stroke-linejoin="round"/></svg></div>
    <div class="vmt-rip"></div>
    <div class="vmt-lead"></div>
    <div class="vmt-cap" role="status" aria-live="polite"><div class="vmt-tag"></div><div class="vmt-tx"></div></div>
    <div class="vmt-bar" role="toolbar" aria-label="Guided tour">
      <button type="button" data-a="prev" aria-label="Previous step"><i class="vi vi-prev"></i></button>
      <button type="button" class="vmt-pp" data-a="play" aria-label="Pause"><svg class="vmt-arc" viewBox="0 0 34 34" aria-hidden="true"><circle class="t" cx="17" cy="17" r="15"/><circle class="f" cx="17" cy="17" r="15"/></svg><i class="vi vi-pause"></i></button>
      <button type="button" data-a="next" aria-label="Next step"><i class="vi vi-next"></i></button>
      <button type="button" class="vmt-now" data-a="list" aria-label="Checkpoints"><b></b><span></span></button>
      <button type="button" data-a="stop" aria-label="End tour"><i class="vi vi-x"></i></button>
      <div class="vmt-prog"><i></i></div>
    </div>
    <button type="button" class="vmt-pill" data-a="list">GUIDED TOUR</button>
    <div class="vmt-list" hidden></div>
    <div class="vmt-ov" hidden><div class="vmt-ovt"></div><button type="button" class="vmt-skip" data-a="ovskip">SKIP &#8250;</button></div>
    <div class="vmt-fade"></div>`;
  document.body.appendChild(root);
  const $=s=>root.querySelector(s);
  ui={root,ring:$('.vmt-ring'),cur:$('.vmt-cur'),rip:$('.vmt-rip'),lead:$('.vmt-lead'),cap:$('.vmt-cap'),capT:$('.vmt-tx'),tag:$('.vmt-tag'),bar:$('.vmt-bar'),pill:$('.vmt-pill'),
      list:$('.vmt-list'),ov:$('.vmt-ov'),ovT:$('.vmt-ovt'),fade:$('.vmt-fade'),arc:$('.vmt-arc .f')};
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-a],[data-cp]');if(!b)return;
    if(b.dataset.cp!=null){startTour(cps[+b.dataset.cp].first);return}
    ({prev:()=>play(Math.max(0,idx-1)),next:()=>play(Math.min(steps.length-1,idx+1)),
      play:()=>paused?resume():setPaused(true,false),
      list:()=>{ui.list.hidden?openList():closeList()},stop:()=>stop(),ovskip:()=>{ovSkip=true}})[b.dataset.a]?.();
  });
  root.addEventListener('animationend',e=>{if(e.target===ui.rip)ui.rip.classList.remove('go')});
  const onUser=e=>{
    if(!playing||paused||!e.isTrusted||performance.now()<armedAt)return;
    if(ui.root.contains(e.target))return;
    setPaused(true,true);
  };
  ['pointerdown','wheel','keydown'].forEach(t=>addEventListener(t,onUser,{capture:true,passive:true}));
  addEventListener('resize',()=>{placeUI();if(ui.cap.classList.contains('on'))placeCaption()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!paused)setPaused(true,false)});
  return ui;
}
function openList(){
  render();ui.list.hidden=false;
  const host=ui.root.classList.contains('run')?ui.bar:ui.pill,r=host.getBoundingClientRect(),lw=ui.list.offsetWidth,lh=ui.list.offsetHeight;
  const x=Math.max(8,Math.min(innerWidth-lw-8,r.left+r.width/2<innerWidth/2?r.left:r.right-lw));
  const y=r.top+r.height/2<innerHeight/2?r.bottom+6:Math.max(8,r.top-lh-6);
  ui.list.style.left=x+'px';ui.list.style.top=y+'px';
}
function closeList(){if(ui)ui.list.hidden=true}
function render(){
  if(!ui||!T)return;
  const cp=idx>=0?steps[idx].cp:-1,now=ui.bar.querySelector('.vmt-now');
  const p=idx>=0?(idx+1)/steps.length:0;
  now.querySelector('b').textContent=cp>=0?(cp+1)+'/'+cps.length:'';
  now.querySelector('span').textContent=cp>=0?cps[cp].title:'';
  ui.tag.textContent=cp>=0?String(cp+1).padStart(2,'0')+' / '+cps[cp].title.toUpperCase():'';
  ui.root.style.setProperty('--p',(p*100)+'%');
  const C=2*Math.PI*15;ui.arc.style.strokeDasharray=(p*C)+' '+C;
  const pb=ui.bar.querySelector('[data-a="play"]');
  pb.classList.toggle('is-paused',paused);pb.setAttribute('aria-label',paused?'Resume':'Pause');
  ui.list.innerHTML=`<div class="vmt-lh"><b>GUIDED TOUR</b><i>about ${window.__vmTourMinutes||3} min</i></div>`+
    cps.map((c,i)=>`<button type="button" data-cp="${i}" class="${playing&&i<cp?'done':''}${playing&&i===cp?' cur':''}"><u>${String(i+1).padStart(2,'0')}</u>${c.title}</button>`).join('')+
    `<p>${playing?'Click a checkpoint to jump there.':'Click a checkpoint to start the tour from there.'}</p>`;
  placeUI();
}

export function initTour(){
  loadTour();
  let on=false;try{on=sessionStorage.getItem(KEY)==='1'}catch(_){}
  if(on)loadTour().then(()=>{if(T){build();render()}});
  window.vmTour={start:startTour,stop:stopTour};
}