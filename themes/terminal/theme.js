import {startGlobe,preloadEarth} from '../../shared/globe.js';
import {mountGlobeText} from './globe-text.js';
import {openFolder,folderCount} from './folder.js';
import {loadContent} from '../../core/content.js';
import {eggCommands} from './commands.js';
import {openThemeModal} from './theme-modal.js';
import {go} from '../../core/router.js';
import {universal,helpLines} from '../../core/commands.js';
import {mountMobile} from './mobile.js';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

const GEO=[['LAT','10.7828° N'],['LONG','79.1318° E'],['REGION','TAMIL NADU'],['COUNTRY','INDIA']];
const geoRows=GEO.map(([k,v])=>`<div class="tm-grow"><span>${k}</span><b>${v}</b></div>`).join('');

function loadFonts(){
  return new Promise(ok=>{
    let l=document.getElementById('tm-fonts');
    if(!l){l=document.createElement('link');l.id='tm-fonts';l.rel='stylesheet';
      l.href='https://fonts.googleapis.com/css2?family=Orbitron:wght@700;800;900&display=swap';document.head.appendChild(l)}
    const done=()=>Promise.race([Promise.all([document.fonts.load('800 1em Orbitron'),document.fonts.load('1em "Black Ops One"')]),sleep(1500)]).then(ok,ok);
    l.sheet?done():(l.addEventListener('load',done),l.addEventListener('error',ok),setTimeout(ok,2500));
  });
}

export async function mount(root,{mode='free'}={}){
  root.innerHTML=`<div class="tm-root" data-mode="${mode}">
    <header class="tm-top"><div class="tm-bar"></div><img class="tm-logo" src="media/icons/voidmonk-logo.svg" alt="Voidmonk logo" onerror="this.style.visibility='hidden'"></header>
    <aside class="tm-dossier" aria-label="About">
      <div class="tm-dossier-head">
        <div class="tm-glabel">SYS // DOSSIER</div>
      </div>
      <div class="tm-dossier-body">
        <p class="tm-dossier-line tm-dossier-active" data-i="0">Indie dev creating ideas into functioning products while learning new experiences along the way. Keeps iterating through testing, feedback, and redesigns until it works the way it was imagined.</p>
        <p class="tm-dossier-line" data-i="1">Published two apps on Google Play: Cipher Compass, a privacy-focused encrypted vault, and Chess of Chaos, a 3D chess variant. Also built BMS Guardian, an open-source Android prototype, and Indian Bison Mount, a Minecraft Bedrock add-on with 1000+ downloads on CurseForge.</p>
        <p class="tm-dossier-line" data-i="2">Uses AI tools across the development cycle, from architecture planning to implementation and debugging. Defines the requirements, reviews the output, and validates everything through testing before release.</p>
        <p class="tm-dossier-line" data-i="3">Architecture and testing are my strongest skills. They let me build and ship reliable products across Flutter, Unity, and web technologies without being tied to a single language.</p>
      </div>
    </aside>
    <aside class="tm-nav" aria-label="Sections">
      <div class="tm-glabel">SYS // SECTIONS</div>
      <ul class="tm-nav-list">
        <li><button class="tm-folder" type="button" data-k="nf-about">
          <svg class="tm-ficon" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M3 8 L3 26 L29 26 L29 10 L14 10 L12 8 Z"/>
            <path d="M12 8 L14 10" class="tm-fico-line"/>
          </svg>
          <span class="tm-flabel">ABOUT</span>
          <span class="tm-fcount">01</span>
        </button></li>
        <li><button class="tm-folder" type="button" data-k="nf-projects">
          <svg class="tm-ficon" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M3 8 L3 26 L29 26 L29 10 L14 10 L12 8 Z"/>
            <path d="M12 8 L14 10" class="tm-fico-line"/>
          </svg>
          <span class="tm-flabel">PROJECTS</span>
          <span class="tm-fcount">03</span>
        </button></li>
        <li><button class="tm-folder" type="button" data-k="nf-files">
          <svg class="tm-ficon" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M3 8 L3 26 L29 26 L29 10 L14 10 L12 8 Z"/>
            <path d="M12 8 L14 10" class="tm-fico-line"/>
          </svg>
          <span class="tm-flabel">FILES</span>
          <span class="tm-fcount">06</span>
        </button></li>
        <li><button class="tm-folder" type="button" data-k="nf-contact">
          <svg class="tm-ficon" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M3 8 L3 26 L29 26 L29 10 L14 10 L12 8 Z"/>
            <path d="M12 8 L14 10" class="tm-fico-line"/>
          </svg>
          <span class="tm-flabel">CONTACT</span>
          <span class="tm-fcount">01</span>
        </button></li>
      </ul>
    </aside>
    <div class="tm-title-area">
      <div class="tm-title" tabindex="0" role="button" aria-label="VoidMonk - switch to Muthu Vignesh">
        <div class="tm-word-container">
          <span class="tm-letter" data-k="v">V</span><span class="tm-suffix tm-hidden" data-k="oid">oid</span>
          <span class="tm-letter" data-k="m">M</span><span class="tm-suffix tm-hidden" data-k="onk">onk</span>
        </div>
        <div class="tm-new-words-layer" data-k="layer">
          <div class="tm-word-target"><span class="tm-placeholder-letter" data-k="tm">M</span><span class="tm-suffix-new" data-k="uthu">uthu</span></div>
          <div class="tm-word-target"><span class="tm-placeholder-letter" data-k="tv">V</span><span class="tm-suffix-new" data-k="ignesh">ignesh</span></div>
        </div>
      </div>
      <div class="tm-subtitle"><span class="tm-subtitle-void">digital wanderer // independent developer</span><span class="tm-subtitle-real">games // software // systems</span></div>
    </div>
    <section class="tm-globe" aria-label="Globe">
      <div class="tm-glabel">GEO // ORIGIN</div>
      <canvas class="tm-gcv" tabindex="0" aria-label="Globe. Double-click or press Enter to expand."></canvas>
      ${geoRows}
      <div class="tm-ghint">DOUBLE-CLICK TO EXPAND</div>
    </section>
    <section class="tm-metrics" aria-label="System metrics">
      <div class="tm-glabel">SYS // METRICS</div>
      <div class="tm-metric">
        <div class="tm-metric-hdr"><span>IDEAS</span><b data-k="mv-ideas">--</b></div>
        <canvas class="tm-graph" data-k="mg-ideas" height="38"></canvas>
      </div>
      <div class="tm-metric">
        <div class="tm-metric-hdr"><span>AI ASSIST</span><b data-k="mv-ai">--</b></div>
        <canvas class="tm-graph" data-k="mg-ai" height="38"></canvas>
      </div>
      <div class="tm-metric">
        <div class="tm-metric-hdr"><span>MONEY</span><b data-k="mv-money">--</b></div>
        <canvas class="tm-graph" data-k="mg-money" height="38"></canvas>
      </div>
    </section>
    <section class="tm-gpage" aria-hidden="true">
      <button class="tm-gtitle" type="button" aria-pressed="false" aria-label="Switch globe view"><span class="tm-gtl">HOME</span></button>
      <button class="tm-btn tm-gclose" type="button"><i class="tm-tick"></i><span>CLOSE</span><i class="tm-tail"></i></button>
      <canvas class="tm-gcv-big" aria-label="Interactive globe. Drag to rotate."></canvas>
    </section>
    <div class="tm-out" aria-live="polite"></div>
    <footer class="tm-dock">
      <div class="tm-dbar"></div>
      <button class="tm-orb" type="button" aria-label="Open the other themes" title="Other themes"><i class="tm-orb-ring"></i><i class="tm-orb-dash"></i><i class="tm-orb-core"></i><i class="tm-orb-ping"></i></button>
      <label class="tm-prompt"><span class="tm-ps">voidmonk@dev:~$</span><input class="tm-cmd" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="type a command… try help" aria-label="Terminal command line"></label>
    </footer>
    <div class="tm-hexfx"><svg aria-hidden="true"></svg></div>
  </div>`;
  const R=root.querySelector('.tm-root'),$=k=>root.querySelector(`[data-k="${k}"]`);
  const title=root.querySelector('.tm-title'),subtitle=root.querySelector('.tm-subtitle'),area=root.querySelector('.tm-title-area');
  const v=$('v'),m=$('m'),oid=$('oid'),onk=$('onk'),uthu=$('uthu'),ignesh=$('ignesh'),layer=$('layer'),targetM=$('tm'),targetV=$('tv');
  requestAnimationFrame(()=>requestAnimationFrame(()=>R.classList.add('tm-go')));

  const sp=parseFloat(getComputedStyle(R).getPropertyValue('--tm-speed'))||1,T=ms=>Math.round(ms/sp);
  let isReal=false,busy=true;

  function setTheme(light,x,y){
    const b=document.body;if(b.classList.contains('light')===light)return;
    if(!document.startViewTransition||reduce){
      b.classList.toggle('light',light);
      document.querySelector('meta[name="theme-color"]').content=light?'#eef2f5':'#080b0c';
      return;
    }
    const fx=R.querySelector('.tm-hexfx'),svg=fx.querySelector('svg');
    const W=innerWidth,H=innerHeight,size=Math.max(22,Math.min(42,W/36)),dx=size*1.72,dy=size*1.49;
    const maxD=Math.max(Math.hypot(x,y),Math.hypot(W-x,y),Math.hypot(x,H-y),Math.hypot(W-x,H-y));
    const ang=[0,1,2,3,4,5].map(k=>Math.PI/3*k-Math.PI/6),cells=[];
    for(let r=-2;r<Math.ceil(H/dy)+3;r++)for(let c=-2;c<Math.ceil(W/dx)+3;c++){
      const cx=c*dx+((r&1)?dx/2:0)-dx,cy=r*dy-dy;cells.push({cx,cy,n:Math.min(1,Math.hypot(cx-x,cy-y)/maxD)})}
    const D=T(1100),K=16;
    const hexPath=t=>cells.map(({cx,cy,n})=>{const p=Math.min(1,Math.max(0,(t-n*.5)/.5)),rr=size*1.12*(1-Math.pow(1-p,3));
      return 'M'+ang.map(a=>(cx+rr*Math.cos(a)).toFixed(1)+' '+(cy+rr*Math.sin(a)).toFixed(1)).join('L')+'Z'}).join('');
    const frames=Array.from({length:K+1},(_,k)=>({clipPath:`path("${hexPath(k/K)}")`}));
    svg.innerHTML=cells.map(({cx,cy,n})=>`<polygon class="tm-hexcell" points="${ang.map(a=>(cx+size*Math.cos(a)).toFixed(1)+','+(cy+size*Math.sin(a)).toFixed(1)).join(' ')}" style="--tm-hdel:${Math.round(n*.5*D)}ms;--tm-hd:${Math.round(.5*D)}ms;--tm-ho:${(.25+.7*(1-n)).toFixed(2)}"/>`).join('');
    const vt=document.startViewTransition(()=>{
      b.classList.toggle('light',light);
      document.querySelector('meta[name="theme-color"]').content=light?'#eef2f5':'#080b0c';
      fx.classList.add('tm-on');
    });
    vt.ready.then(()=>document.documentElement.animate(frames,{duration:D,easing:'linear',pseudoElement:'::view-transition-new(root)'})).catch(()=>{});
    vt.finished.finally(()=>{fx.classList.remove('tm-on');svg.innerHTML=''});
  }

  const EASE="cubic-bezier(.22, 1, .36, 1)",MOVE_TIME=T(900);
  const getRect=el=>el.getBoundingClientRect();

  function fit(){
    root.style.removeProperty('--tm-fs');R.style.removeProperty('--tm-fs');
    const words=layer.querySelectorAll('.tm-word-target');
    const need=[...words].reduce((a,w)=>a+w.getBoundingClientRect().width,0)+parseFloat(getComputedStyle(layer).columnGap||0);
    const have=area.getBoundingClientRect().width*0.96;
    if(need>have){const fs=parseFloat(getComputedStyle(layer).fontSize);R.style.setProperty('--tm-fs',(fs*have/need).toFixed(2)+'px')}
  }

  function playForward(){
    busy=true;
    oid.classList.add("tm-hidden");onk.classList.add("tm-hidden");
    setTimeout(()=>{
      layer.style.visibility="visible";
      v.classList.add("tm-font-target");m.classList.add("tm-font-target");
      const currentVRect=getRect(v),currentMRect=getRect(m),targetMRect=getRect(targetM),targetVRect=getRect(targetV);
      const mTargetX=targetMRect.left-currentMRect.left,vTargetX=targetVRect.left-currentVRect.left;
      m.style.transition=`transform ${MOVE_TIME}ms ${EASE}`;v.style.transition=`transform ${MOVE_TIME}ms ${EASE}`;
      m.style.transform=`translateX(${mTargetX}px)`;v.style.transform=`translateX(${vTargetX}px)`;
      setTimeout(()=>{
        uthu.classList.add("tm-visible");ignesh.classList.add("tm-visible");R.classList.add("tm-is-real");
        setTimeout(()=>{isReal=true;busy=false;title.setAttribute('aria-label','Muthu Vignesh - switch to VoidMonk')},T(400));
      },MOVE_TIME);
    },T(300));
  }
  function playBackward(){
    busy=true;
    uthu.classList.remove("tm-visible");ignesh.classList.remove("tm-visible");R.classList.remove("tm-is-real");
    setTimeout(()=>{
      v.classList.remove("tm-font-target");m.classList.remove("tm-font-target");
      m.style.transition=`transform ${MOVE_TIME}ms ${EASE}`;v.style.transition=`transform ${MOVE_TIME}ms ${EASE}`;
      m.style.transform="translateX(0px)";v.style.transform="translateX(0px)";
      setTimeout(()=>{
        layer.style.visibility="hidden";oid.classList.remove("tm-hidden");onk.classList.remove("tm-hidden");
        setTimeout(()=>{isReal=false;busy=false;title.setAttribute('aria-label','VoidMonk - switch to Muthu Vignesh')},T(300));
      },MOVE_TIME);
    },T(400));
  }
  function toggle(){
    if(busy)return;
    const tr=title.getBoundingClientRect();
    setTheme(!document.body.classList.contains('light'),tr.left+tr.width/2,tr.top+tr.height/2);
    isReal?playBackward():playForward();
  }
  title.addEventListener("click",toggle);
  title.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();toggle()}});
  const orb=R.querySelector('.tm-orb');
  orb.addEventListener('click',()=>{
    orb.classList.remove('tm-pressed');void orb.offsetWidth;orb.classList.add('tm-pressed');
    openThemeModal(R);
    window.dispatchEvent(new CustomEvent('vm:themes'));
  });
  window.addEventListener('vm:themes',()=>openThemeModal(R));
  R.querySelectorAll('.tm-folder').forEach(b=>b.addEventListener('click',()=>openFolder(R,b.dataset.k)));
  loadContent().then(()=>R.querySelectorAll('.tm-folder').forEach(b=>{const c=b.querySelector('.tm-fcount');if(c)c.textContent=String(folderCount(b.dataset.k)).padStart(2,'0')})).catch(()=>{});

  const out=R.querySelector('.tm-out'),cmd=R.querySelector('.tm-cmd'),hist=[];let hi=0;
  const print=(lines,cls)=>{
    const L=[].concat(lines);if(!L.length)return;
    for(const l of L){
      const d=document.createElement('div');
      d.className='tm-ol '+(cls||'');
      d.textContent=l||' ';
      out.appendChild(d);
    }
    out.classList.add('tm-has');
    while(out.children.length>1&&out.scrollHeight>out.clientHeight+1){
      out.removeChild(out.firstElementChild);
    }
  };
  const cmds={
    help:()=>['help ............ list commands','clear ........... clear the screen','theme [dark|light|medieval] switch theme','themes .......... select interface theme',...helpLines('terminal')],
    clear:()=>{out.textContent='';out.classList.remove('tm-has');return[]},
    themes:()=>{openThemeModal(R);return['opening interface selector…']},
    medieval:()=>{go('medieval');return['transferring to medieval theme…']},
    theme:a=>{
      if(a==='medieval'){go('medieval');return['transferring to medieval theme…']};
      if(a==='terminal')return['already running terminal interface'];
      if(a&&a!=='dark'&&a!=='light')return[['usage: theme [dark|light|medieval]'],'tm-ol-err'];
      const cur=document.body.classList.contains('light'),want=a?a==='light':!cur;
      if(want===cur)return['already '+(cur?'white':'dark')];
      const r=cmd.getBoundingClientRect();setTheme(want,r.left+r.width/2,r.top);return['theme → '+(want?'white':'dark')];
    }
  };
  Object.assign(cmds,eggCommands({R,cmd}));
  const run=async raw=>{
    const [c,...a]=raw.trim().split(/\s+/);if(!c)return;
    print('> '+raw,'tm-ol-cmd');hist.push(raw);hi=hist.length;
    const f=cmds[c.toLowerCase()];
    if(!f){
      const u=await universal(raw,'terminal');
      if(u){print(u.lines);if(u.nav)openFolder(R,'nf-'+u.nav);if(u.open)window.open(u.open,'_blank','noopener');return}
      print(`command not found: ${c} — type help`,'tm-ol-err');return}
    const res=await f(a[0]&&a[0].toLowerCase());
    if(Array.isArray(res)&&Array.isArray(res[0]))print(res[0],res[1]);else print(res);
  };
  cmd.addEventListener('keydown',e=>{
    if(e.key==='Enter'){run(cmd.value);cmd.value=''}
    else if(e.key==='ArrowUp'&&hist.length){e.preventDefault();hi=Math.max(0,hi-1);cmd.value=hist[hi]}
    else if(e.key==='ArrowDown'){e.preventDefault();hi=Math.min(hist.length,hi+1);cmd.value=hist[hi]||''}
    else if(e.key==='Escape')cmd.value='';
  });

  const dossierLines=[...R.querySelectorAll('.tm-dossier-line')];
  let dossierIdx=0,dossierTimer=null;
  function dossierCycle(){
    const current=dossierLines[dossierIdx];
    const next=dossierLines[(dossierIdx+1)%dossierLines.length];
    current.classList.remove('tm-dossier-in');
    current.classList.remove('tm-dossier-active');
    current.classList.add('tm-dossier-out');
    setTimeout(()=>{
      current.classList.remove('tm-dossier-out');
      next.classList.add('tm-dossier-active');
      next.classList.add('tm-dossier-in');
      dossierIdx=(dossierIdx+1)%dossierLines.length;
    },T(700));
  }
  function startDossier(){
    if(reduce||dossierTimer)return;
    dossierLines[0].classList.add('tm-dossier-in');
    const ms=()=>R.hasAttribute('data-mobile')?10000:20000;
    const tick=()=>{dossierCycle();dossierTimer=setTimeout(tick,ms())};
    dossierTimer=setTimeout(tick,ms());
  }

  const gcv=R.querySelector('.tm-gcv'),bcv=R.querySelector('.tm-gcv-big'),gcard=R.querySelector('.tm-globe'),gpage=R.querySelector('.tm-gpage'),gclose=R.querySelector('.tm-gclose');
  const gstate={ang:0,tilt:.22,vel:0,idle:2,real:false};
  const gtitle=R.querySelector('.tm-gtitle'),gtl=gtitle.querySelector('.tm-gtl');
  function setReal(on){gstate.real=on;gtitle.setAttribute('aria-pressed',String(on));gtl.textContent=on?'EARTH':'HOME';gtext.setMode(on?'real':'wire');
    gtl.classList.remove('tm-gtl-in');void gtl.offsetWidth;gtl.classList.add('tm-gtl-in')}
  gtitle.addEventListener('click',()=>setReal(!gstate.real));
  const gtext=mountGlobeText(gpage,bcv);
  let stopSmall=startGlobe(gcv,{interactive:false,state:gstate}),stopBig=null;
  function openGlobe(){
    preloadEarth();
    if(R.classList.contains('tm-g-open'))return;
    const r=gcv.getBoundingClientRect();
    gpage.style.setProperty('--tm-gx',(r.left+r.width/2)+'px');gpage.style.setProperty('--tm-gy',(r.top+r.height/2)+'px');
    R.classList.add('tm-g-open');gpage.setAttribute('aria-hidden','false');gtext.open();
    gclose.classList.remove('tm-btn-in');void gclose.offsetWidth;gclose.classList.add('tm-btn-in');
    if(stopSmall){stopSmall();stopSmall=null}
    stopBig=startGlobe(bcv,{interactive:true,state:gstate});
    gclose.focus({preventScroll:true});
  }
  function closeGlobe(){
    if(!R.classList.contains('tm-g-open'))return;
    R.classList.remove('tm-g-open');gpage.setAttribute('aria-hidden','true');
    if(stopBig){stopBig();stopBig=null}
    gtext.close();setReal(false);gstate.mix=0;
    stopSmall=startGlobe(gcv,{interactive:false,state:gstate});
    gcv.focus({preventScroll:true});
  }
  const mobileGlobe={
    start(){if(stopBig)return;if(stopSmall){stopSmall();stopSmall=null}stopBig=startGlobe(bcv,{interactive:true,state:gstate})},
    stop(){if(stopBig){stopBig();stopBig=null}},
    quiet(){if(stopSmall){stopSmall();stopSmall=null}},
    resume(){if(!stopSmall&&!stopBig&&!R.classList.contains('tm-g-open'))stopSmall=startGlobe(gcv,{interactive:false,state:gstate})}
  };
  gcard.addEventListener('dblclick',openGlobe);
  gcv.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();openGlobe()}});
  gclose.addEventListener('click',closeGlobe);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeGlobe()});

  const GD={
    ideas:{v:Array(55).fill(0).map(()=>40+Math.random()*50),cur:65,c:'#d85a4f',id:'mg-ideas',lbl:'mv-ideas'},
    ai:   {v:Array(55).fill(0).map((_,i)=>i<45?30+Math.random()*50:2+Math.random()*8),cur:55,c:'#4ecde6',id:'mg-ai',lbl:'mv-ai'},
    money:{v:Array(55).fill(0).map((_,i)=>Math.max(0,70-(i*1.1)+Math.random()*6)),cur:12,c:'#f0a500',id:'mg-money',lbl:'mv-money'},
  };
  const gEls={};
  Object.values(GD).forEach(g=>{gEls[g.id]=$(g.id);gEls[g.lbl]=$(g.lbl)});
  function resizeGraphs(){
    Object.values(GD).forEach(g=>{const cv=gEls[g.id];if(cv&&cv.parentElement)cv.width=cv.parentElement.offsetWidth});
  }
  function drawGraph(id,data,color){
    const cv=gEls[id];if(!cv)return;
    const ctx=cv.getContext('2d');const W=cv.width,H=cv.height;
    ctx.clearRect(0,0,W,H);
    ctx.strokeStyle='rgba(255,255,255,.04)';ctx.lineWidth=.5;
    [.25,.5,.75].forEach(y=>{ctx.beginPath();ctx.moveTo(0,y*H);ctx.lineTo(W,y*H);ctx.stroke()});
    const step=W/(data.length-1);
    ctx.beginPath();
    data.forEach((v,i)=>{const px=i*step,py=H-(v/100)*H;i===0?ctx.moveTo(px,py):ctx.lineTo(px,py)});
    ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();
    const hex=color.replace('#','');
    const r=parseInt(hex.slice(0,2),16),g=parseInt(hex.slice(2,4),16),b=parseInt(hex.slice(4,6),16);
    const grad=ctx.createLinearGradient(0,0,0,H);
    grad.addColorStop(0,`rgba(${r},${g},${b},.28)`);grad.addColorStop(1,`rgba(${r},${g},${b},.03)`);
    ctx.fillStyle=grad;ctx.fill();
    ctx.beginPath();
    data.forEach((v,i)=>{const px=i*step,py=H-(v/100)*H;i===0?ctx.moveTo(px,py):ctx.lineTo(px,py)});
    ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.stroke();
    const lx=(data.length-1)*step,ly=H-(data[data.length-1]/100)*H;
    ctx.beginPath();ctx.arc(lx,ly,2.5,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  }
  function updateGraphs(){
    GD.ideas.cur=Math.max(20,Math.min(99,GD.ideas.cur+(Math.random()-.38)*18));
    if(Math.random()<.04) GD.ai.cur=2+Math.random()*10;
    else GD.ai.cur=Math.max(5,Math.min(92,GD.ai.cur+(Math.random()-.42)*14));
    GD.money.cur=Math.max(0,Math.min(30,GD.money.cur-(Math.random()*1.1)+(Math.random()*.3)));
    Object.values(GD).forEach(g=>{
      g.v.push(g.cur);g.v.shift();
      drawGraph(g.id,g.v,g.c);
      const el=gEls[g.lbl];if(el)el.textContent=Math.round(g.cur)+'%';
    });
  }
  let graphInterval=null;
  function startGraphs(){resizeGraphs();updateGraphs();graphInterval=setInterval(updateGraphs,130)}

  const showDock=()=>{
    R.classList.add('tm-dock-on');
    setTimeout(()=>{
      R.classList.add('tm-g-on');
      R.classList.add('tm-m-on');
      R.classList.add('tm-n-on');
      R.classList.add('tm-d-on');
      startGraphs();
      startDossier();
    },T(700));
    if(matchMedia('(hover:hover) and (pointer:fine)').matches)setTimeout(()=>cmd.focus({preventScroll:true}),T(1400));
  };

  addEventListener('resize',()=>{if(!busy&&!isReal)fit();resizeGraphs()});

  const mob=mountMobile(R,{openThemes:()=>openThemeModal(R),globeStart:mobileGlobe.start,globeStop:mobileGlobe.stop,globeQuiet:mobileGlobe.quiet,globeResume:mobileGlobe.resume,preload:preloadEarth});
  await mob.ready;

  await loadFonts();fit();
  if(reduce){[v,m].forEach(e=>e.classList.add('tm-enter'));[oid,onk].forEach(e=>e.classList.remove('tm-hidden'));subtitle.classList.add('tm-show');showDock();busy=false;return}
  await sleep(T(1300));
  v.classList.add('tm-enter');await sleep(T(140));m.classList.add('tm-enter');await sleep(T(420));
  oid.classList.remove('tm-hidden');await sleep(T(160));onk.classList.remove('tm-hidden');await sleep(T(250));
  subtitle.classList.add('tm-show');showDock();await sleep(T(700));busy=false;

  return function unmount(){
    if(graphInterval)clearInterval(graphInterval);
    if(dossierTimer)clearTimeout(dossierTimer);
    mob.destroy();
    if(stopSmall){stopSmall();stopSmall=null}
    if(stopBig){stopBig();stopBig=null}
  };
}