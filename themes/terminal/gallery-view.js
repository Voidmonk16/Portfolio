/* ART GALLERY VIEW — full-screen trading-card gallery for the terminal theme (same pattern as contact-view.js).
   Reads content/gallery.json and draws:  tabs (ALL + one per category)  ->  rows of preview cards.
     - A preview card shows the whole piece (never cropped) in a small window.
     - Click a card: it opens as a big card that reshapes to the image (portrait = side panel, landscape = strip below). Arrows / ← → move, Esc closes.
     - A category with "hidden": true (the sketchbook) starts FACE DOWN. Clicking a card back flips it; clicking it again opens it. Arrow navigation never reveals face-down cards.
   Facts (project, tool, year, caption) are shown only when gallery.json has them. CANVAS is read from the image itself.
   Esc or CLOSE closes. Styles live in gallery-view.css (injected here).
   Open it with:  openGallery(R, onClose)   (R = the .tm-root element) */

const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=(n,l=3)=>String(n).padStart(l,'0');
const BASE=new URL('../../',import.meta.url);
const CHEV={l:'M15 5 L8 12 L15 19',r:'M9 5 L16 12 L9 19'};
const chev=(d,s=18)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true" focusable="false"><path d="${CHEV[d]}"/></svg>`;

let cssReady=null,dataReady=null,opening=false;
function loadCss(){
  if(cssReady)return cssReady;
  cssReady=new Promise(ok=>{
    const l=document.createElement('link');
    l.id='tm-ga-css';l.rel='stylesheet';l.href=new URL('./gallery-view.css',import.meta.url).href;
    l.addEventListener('load',ok);l.addEventListener('error',ok);setTimeout(ok,2000);
    document.head.appendChild(l);
  });
  return cssReady;
}
function loadData(){
  if(!dataReady)dataReady=fetch(new URL('content/gallery.json',BASE),{cache:'no-cache'})
    .then(r=>{if(!r.ok)throw new Error('gallery.json '+r.status);return r.json()});
  return dataReady.catch(e=>{dataReady=null;throw e});
}

export async function openGallery(R,onClose){
  if(opening||R.querySelector('.tm-ga'))return;
  opening=true;
  let G;
  try{[G]=await Promise.all([loadData(),loadCss()])}catch(e){console.error('gallery:',e);opening=false;return}
  opening=false;
  if(R.querySelector('.tm-ga'))return;

  const sp=parseFloat(getComputedStyle(R).getPropertyValue('--tm-speed'))||1,T=ms=>Math.round(ms/sp);
  const cats=G.categories||[],catBy=Object.fromEntries(cats.map(c=>[c.key,c]));
  const count={};
  const items=(G.items||[]).filter(it=>catBy[it.cat]&&it.src).map((it,i)=>{
    count[it.cat]=(count[it.cat]||0)+1;
    return{...it,c:catBy[it.cat],n:pad(i+1),ci:count[it.cat],url:new URL(it.src,BASE).href};
  });
  const byId=Object.fromEntries(items.map(it=>[it.id,it]));
  const seen=new Set();
  let tab='all',cur=null,X=null,xr=null,closing=false;
  const hidden=it=>it.c.hidden&&!seen.has(it.id);
  const inTab=()=>items.filter(it=>tab==='all'||it.c.key===tab);
  const nav=()=>inTab().filter(it=>!hidden(it));

  /* ---------- preview cards ---------- */
  const fa=(k,v)=>v?`<span class="tm-ga-fa"><b>${k}</b><em>${esc(v)}</em></span>`:'';
  function face(it){
    if(hidden(it))return`<span class="tm-ga-cb"><span class="tm-ga-ci tm-ga-back"><span class="tm-ga-hd"><span><i>//</i> ${it.n}</span><span>${esc(it.c.tag||'')}</span></span><span class="tm-ga-emb"><span class="tm-ga-dm"><span></span></span></span><span class="tm-ga-ttl">${esc(it.c.backTitle||'HIDDEN')} ${pad(it.ci,2)}</span><span class="tm-ga-sm">FLIP TO VIEW</span></span></span>`;
    return`<span class="tm-ga-cb"><span class="tm-ga-ci"><span class="tm-ga-hd"><span><i>//</i> ${it.n}</span><span>${esc(it.c.tag||'')}</span></span><span class="tm-ga-art"><img src="${esc(it.url)}" alt="" loading="lazy" decoding="async"></span><span class="tm-ga-ttl">${esc(it.title)}</span><span class="tm-ga-rule"></span>${fa('PROJECT',it.project)}${fa('TOOL',it.tool)}</span></span>`;
  }
  const label=it=>hidden(it)?`${it.c.backTitle||'Hidden'} ${it.ci}, face down, press to reveal`:`${it.title}, ${it.c.title}, press to open`;
  const card=(it,k)=>`<button class="tm-ga-card${it.foil?' tm-ga-'+esc(it.foil):''}" type="button" data-id="${esc(it.id)}" style="--i:${k}" aria-label="${esc(label(it))}">${face(it)}</button>`;

  const W=(R.insertAdjacentHTML('beforeend',`<div class="tm-ga" role="dialog" aria-label="Art gallery" tabindex="-1">
    <header class="tm-ga-head">
      <div><div class="tm-ga-k tm-ga-w" style="--i:0">ARCHIVE</div><h1 class="tm-ga-h1 tm-ga-w" style="--i:1">ART GALLERY</h1></div>
      <button class="tm-btn tm-btn-in tm-ga-close" type="button"><i class="tm-tick"></i><span>CLOSE</span><i class="tm-tail"></i></button>
    </header>
    <nav class="tm-ga-tabs tm-ga-w" style="--i:2" role="tablist" aria-label="Gallery sections"></nav>
    <div class="tm-ga-body"><main class="tm-ga-wrap"></main></div>
    <div class="tm-ga-live" aria-live="polite"></div>
  </div>`),R.lastElementChild);
  const tabsEl=W.querySelector('.tm-ga-tabs'),body=W.querySelector('.tm-ga-body'),wrap=W.querySelector('.tm-ga-wrap'),live=W.querySelector('.tm-ga-live');

  function drawTabs(){
    const all=[['all','ALL',items.length],...cats.map(c=>[c.key,c.title,count[c.key]||0])];
    tabsEl.innerHTML=all.map(([k,t,n])=>`<button class="tm-ga-tab" type="button" role="tab" data-t="${esc(k)}" aria-selected="${k===tab}">${esc(t)}<b>${pad(n,2)}</b></button>`).join('');
  }
  function drawGrid(){
    let k=0;
    wrap.innerHTML=(tab==='all'?cats:cats.filter(c=>c.key===tab)).map(c=>{
      const its=items.filter(it=>it.c===c);if(!its.length)return'';
      return`<section class="tm-ga-sec" aria-label="${esc(c.title)}"><div class="tm-ga-sl"><span><i>//</i> ${esc(c.note||c.title)}</span><span>${pad(its.length,2)} ${its.length===1?'CARD':'CARDS'}</span></div><div class="tm-ga-row">${its.map(it=>card(it,k++)).join('')}</div></section>`;
    }).join('')||'<p class="tm-ga-empty">NOTHING HERE YET</p>';
  }
  drawTabs();drawGrid();

  function flip(btn,it){
    const swap=()=>{seen.add(it.id);btn.innerHTML=face(it);btn.setAttribute('aria-label',label(it));live.textContent='Card revealed: '+it.title};
    if(reduce){swap();return}
    const a=btn.animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:T(170),easing:'ease-in',fill:'forwards'});
    a.onfinish=()=>{a.cancel();swap();btn.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:T(220),easing:'ease-out'})};
  }

  const facts=(it,tag,cls)=>[['PROJECT',esc(it.project||'')],['TOOL',esc(it.tool||'')],['CANVAS','<span data-dim>—</span>'],['YEAR',esc(it.year||'')]]
    .filter(f=>f[1]).map(f=>`<div class="${cls}"><b>${f[0]}</b><span>${f[1]}</span></div>`).join('');

  function xHtml(it,por){
    const l=nav(),pos=l.indexOf(it)+1,tot=l.length,one=tot<2?' disabled':'';
    const head=`<div class="tm-ga-hd"><span><i>//</i> ${it.n}</span><span>${esc(it.c.tag||'')}</span></div>`;
    const ctl=`<div class="tm-ga-ctl"><button class="tm-ga-sq" type="button" data-a="prev" aria-label="Previous card"${one}>${chev('l')}</button><span class="tm-ga-cnt">${pad(pos)} / ${pad(tot)}</span><button class="tm-ga-sq" type="button" data-a="next" aria-label="Next card"${one}>${chev('r')}</button></div>`;
    const act=`<a class="tm-ga-act" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">VIEW FULL SIZE</a>`;
    const stage=`<div class="tm-ga-stage"><img src="${esc(it.url)}" alt="${esc(it.alt||it.title)}" decoding="async"></div>`;
    const inner=por
      ?`${stage}<div class="tm-ga-info">${head}<span class="tm-ga-big">${esc(it.title)}</span><span class="tm-ga-rule"></span>${facts(it,'',"tm-ga-f")}${it.caption?`<p class="tm-ga-cap">${esc(it.caption)}</p>`:''}<span class="tm-ga-sp"></span>${ctl}${act}</div>`
      :`${stage}<div class="tm-ga-r2"><div class="tm-ga-left">${head}<span class="tm-ga-big">${esc(it.title)}</span></div><div class="tm-ga-facts">${facts(it,'',"tm-ga-fc")}</div><div class="tm-ga-right">${ctl}${act}</div></div>${it.caption?`<p class="tm-ga-cap tm-ga-capl">${esc(it.caption)}</p>`:''}`;
    return`<div class="tm-ga-xt"><div class="tm-ga-hud"><i>//</i> GALLERY // ${esc(it.c.title)} // ${pad(pos)} / ${pad(tot)}</div><button class="tm-btn tm-ga-close tm-ga-xclose" type="button" data-a="close"><i class="tm-tick"></i><span>CLOSE</span><i class="tm-tail"></i></button></div>
      <button class="tm-ga-arr tm-ga-al" type="button" data-a="prev" aria-label="Previous card"${one}>${chev('l',20)}</button>
      <button class="tm-ga-arr tm-ga-ar" type="button" data-a="next" aria-label="Next card"${one}>${chev('r',20)}</button>
      <div class="tm-ga-xc ${por?'tm-ga-por':'tm-ga-lan'}${it.foil?' tm-ga-'+esc(it.foil):''}"><div class="tm-ga-cb"><div class="tm-ga-ci">${inner}</div></div></div>`;
  }

  function fit(){
    if(!X||!xr)return;
    const c=X.querySelector('.tm-ga-xc');if(!c)return;
    const vw=X.clientWidth,vh=X.clientHeight,r=xr.r;
    let sw,sh,cw;
    if(vw<=650){sw=vw-28-4-28;sh=Math.min(sw/r,vh*.6);sw=Math.min(sw,sh*r);cw=vw-28}
    else if(xr.por){const maxH=Math.max(260,vh-200),maxW=Math.max(200,vw-288-36-4-28-340);sh=Math.min(maxH,maxW/r);sw=sh*r}
    else{const maxH=Math.max(160,vh-368),maxW=Math.max(300,Math.min(1064,vw-288-40));sw=Math.min(maxW,maxH*r);sh=sw/r;cw=Math.min(vw-288,Math.max(sw+40,900))}
    c.style.setProperty('--sw',Math.round(sw)+'px');c.style.setProperty('--sh',Math.round(sh)+'px');
    if(cw)c.style.setProperty('--cw',Math.round(cw)+'px');else c.style.removeProperty('--cw');
  }

  function showX(it){
    cur=it;
    const im=new Image();
    const go=()=>{
      if(cur!==it)return;
      const w=im.naturalWidth,h=im.naturalHeight,r=w&&h?w/h:4/3;
      xr={r,por:r<1};
      const first=!X;
      if(first){
        X=document.createElement('div');X.className='tm-ga-x';X.setAttribute('role','dialog');X.setAttribute('aria-modal','true');X.tabIndex=-1;
        X.addEventListener('click',onX);W.appendChild(X);
        [W.querySelector('.tm-ga-head'),tabsEl,body].forEach(e=>{e.inert=true});
      }
      X.setAttribute('aria-label',it.title);
      X.innerHTML=xHtml(it,xr.por);
      if(!w){const s=X.querySelector('.tm-ga-stage');if(s)s.innerHTML='<span class="tm-ga-miss">IMAGE UNAVAILABLE</span>'}
      const d=X.querySelector('[data-dim]');if(d&&w)d.textContent=`${w} × ${h} PX`;
      fit();
      if(first||!X.contains(document.activeElement))X.focus({preventScroll:true});
      live.textContent=`${it.title}, ${pad(nav().indexOf(it)+1)} of ${pad(nav().length)}`;
    };
    im.onload=im.onerror=go;im.src=it.url;
  }
  function step(n){
    const l=nav();if(l.length<2||!cur)return;
    showX(l[(l.indexOf(cur)+n+l.length)%l.length]);
  }
  function closeX(){
    if(!X||X.classList.contains('tm-ga-xout'))return;
    const id=cur&&cur.id,x=X;cur=null;X=null;xr=null;
    [W.querySelector('.tm-ga-head'),tabsEl,body].forEach(e=>{e.inert=false});
    x.classList.add('tm-ga-xout');
    setTimeout(()=>{x.remove();const b=id&&wrap.querySelector(`[data-id="${CSS.escape(id)}"]`);(b||W).focus({preventScroll:true})},reduce?0:T(220));
  }
  function onX(e){
    const b=e.target.closest('[data-a]');
    if(b){const a=b.dataset.a;if(a==='close')closeX();else if(a==='prev')step(-1);else if(a==='next')step(1);return}
    if(e.target===X)closeX();
  }
  addEventListener('resize',fit);

  W.addEventListener('click',e=>{
    if(X&&X.contains(e.target))return;
    const c=e.target.closest('.tm-ga-card');
    if(c){const it=byId[c.dataset.id];if(!it)return;hidden(it)?flip(c,it):showX(it);return}
    const t=e.target.closest('.tm-ga-tab');
    if(t&&t.dataset.t!==tab){tab=t.dataset.t;drawTabs();drawGrid();body.scrollTop=0;tabsEl.querySelector('[aria-selected="true"]').focus({preventScroll:true})}
  });
  W.addEventListener('error',e=>{
    if(e.target.tagName!=='IMG'||X&&X.contains(e.target))return;
    const s=document.createElement('span');s.className='tm-ga-miss';s.textContent='IMAGE UNAVAILABLE';e.target.replaceWith(s);
  },true);
  W.querySelector('.tm-ga-head .tm-ga-close').addEventListener('click',close);

  const onKey=e=>{
    if(X){
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeX()}
      else if(e.key==='ArrowRight'){e.preventDefault();step(1)}
      else if(e.key==='ArrowLeft'){e.preventDefault();step(-1)}
      return;
    }
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}
  };
  document.addEventListener('keydown',onKey,true);

  function close(){
    if(closing)return;closing=true;
    document.removeEventListener('keydown',onKey,true);removeEventListener('resize',fit);
    W.classList.add('tm-ga-out');
    setTimeout(()=>{W.remove();onClose?onClose():R.querySelector('.tm-folder[data-k="nf-files"]')?.focus({preventScroll:true})},reduce?0:T(300));
  }
  W.focus({preventScroll:true});
}