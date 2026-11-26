
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const CHARS='アイウエオカキクケコサシスセソ0123456789ABCDEF∞√∑πΩ';
const WORD='VOIDMONK';
const S=16;
const rgb=h=>{h=String(h).trim();if(h[0]!=='#')return[255,255,255];if(h.length===4)h='#'+[...h.slice(1)].map(c=>c+c).join('');const n=parseInt(h.slice(1),16);return[n>>16,(n>>8)&255,n&255]};
const A=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
const rnd=()=>CHARS[Math.floor(Math.random()*CHARS.length)];

let cssReady=null,active=false;
function loadCss(){
  if(cssReady)return cssReady;
  cssReady=new Promise(ok=>{
    const l=document.createElement('link');
    l.id='tm-mx-css';l.rel='stylesheet';l.href=new URL('./matrix.css',import.meta.url).href;
    l.addEventListener('load',ok);l.addEventListener('error',ok);setTimeout(ok,2000);
    document.head.appendChild(l);
  });
  return cssReady;
}

export async function startMatrix(R,onClose){
  if(active)return;
  active=true;await loadCss();

  const sp=parseFloat(getComputedStyle(R).getPropertyValue('--tm-speed'))||1,T=ms=>Math.round(ms/sp);
  R.insertAdjacentHTML('beforeend',`<div class="tm-mx" role="dialog" aria-label="Matrix" tabindex="-1">
    <canvas class="tm-mx-cv" aria-hidden="true"></canvas>
    <i class="tm-mx-c tm-mx-tl"></i><i class="tm-mx-c tm-mx-tr"></i><i class="tm-mx-c tm-mx-bl"></i><i class="tm-mx-c tm-mx-br"></i>
    <div class="tm-mx-hud tm-mx-h1">VOIDMONK // MATRIX UPLINK</div>
    <div class="tm-mx-hud tm-mx-h2">SIGNAL // STABLE</div>
    <div class="tm-mx-hud tm-mx-h3">ESC TO EXIT</div>
    <button class="tm-btn tm-btn-in tm-mx-close" type="button"><i class="tm-tick"></i><span>CLOSE</span><i class="tm-tail"></i></button>
  </div>`);
  const M=R.lastElementChild,cv=M.querySelector('.tm-mx-cv'),ctx=cv.getContext('2d');

  const s=getComputedStyle(document.body);
  const pal={fg:rgb(s.getPropertyValue('--fg')),ac:rgb(s.getPropertyValue('--accent')),bg:rgb(s.getPropertyValue('--bg'))};

  let W=0,H=0,cols=0,drops=[],lastCh=[],lastAc=[],word=[];
  function fit(){
    const d=Math.min(devicePixelRatio||1,2);
    W=cv.clientWidth;H=cv.clientHeight;cv.width=Math.round(W*d);cv.height=Math.round(H*d);
    ctx.setTransform(d,0,0,d,0,0);
    ctx.fillStyle=A(pal.bg,1);ctx.fillRect(0,0,W,H);
    cols=Math.ceil(W/S);
    drops=Array.from({length:cols},()=>Math.floor(-Math.random()*H/S));
    lastCh=Array(cols).fill('');lastAc=Array(cols).fill(false);word=Array(cols).fill(-1);
  }
  fit();
  ctx.textBaseline='top';

  function draw(){
    ctx.fillStyle=A(pal.bg,.08);ctx.fillRect(0,0,W,H);
    ctx.font=`15px "Share Tech Mono",monospace`;
    for(let i=0;i<cols;i++){
      const x=i*S,y=drops[i];
      if(lastCh[i]){ctx.fillStyle=lastAc[i]?A(pal.ac,.75):A(pal.fg,.5);ctx.fillText(lastCh[i],x,(y-1)*S)}
      let ch,ac=false;
      if(word[i]>=0){ch=WORD[word[i]++];ac=true;if(word[i]>=WORD.length)word[i]=-1}
      else{ch=rnd();ac=Math.random()<.04}
      ctx.fillStyle=ac?A(pal.ac,1):A(pal.fg,.95);
      ctx.fillText(ch,x,y*S);
      lastCh[i]=ch;lastAc[i]=ac;
      if(y*S>H&&Math.random()>.975){drops[i]=0;lastCh[i]='';if(Math.random()<.05)word[i]=0}
      drops[i]++;
    }
  }

  const STEP=reduce?150:55;
  let acc=0,prev=performance.now(),raf=0,closing=false;
  function frame(t){
    raf=requestAnimationFrame(frame);
    if(document.hidden){prev=t;return}
    acc+=t-prev;prev=t;if(acc<STEP)return;acc=0;draw();
  }
  raf=requestAnimationFrame(frame);

  const onKey=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}};
  document.addEventListener('keydown',onKey,true);
  addEventListener('resize',fit);
  M.querySelector('.tm-mx-close').addEventListener('click',close);

  function close(){
    if(closing)return;closing=true;
    cancelAnimationFrame(raf);
    document.removeEventListener('keydown',onKey,true);removeEventListener('resize',fit);
    M.classList.add('tm-mx-out');
    setTimeout(()=>{M.remove();active=false;onClose&&onClose()},reduce?0:T(320));
  }
  M.focus({preventScroll:true});
}