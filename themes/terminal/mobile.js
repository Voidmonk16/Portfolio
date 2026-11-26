
const MQ='(max-width:650px), (pointer:coarse) and (max-width:900px)';
const START=2,GLOBE=3,COUNT=5;
const NAMES=['Themes','Dossier','Home','Globe','Folders'];

let cssReady=null;
function loadCss(){
  if(cssReady)return cssReady;
  cssReady=new Promise(ok=>{
    const l=document.createElement('link');
    l.id='tm-mb-css';l.rel='stylesheet';l.href=new URL('./mobile.css',import.meta.url).href;
    l.addEventListener('load',ok);l.addEventListener('error',ok);setTimeout(ok,2000);
    document.head.appendChild(l);
  });
  return cssReady;
}

export function mountMobile(R,api){
  const mq=matchMedia(MQ);
  let pager=null,dotsWrap=null,dotEls=[],pages=[],parked=[],cur=-1,raf=0,gpage=null;

  const mk=cls=>{const s=document.createElement('section');s.className='tm-pg '+cls;s.setAttribute('aria-label',cls);return s};
  const take=(sel,page)=>{
    const el=R.querySelector(sel);if(!el)return null;
    const slot=document.createComment('tm-slot');el.replaceWith(slot);parked.push([el,slot]);page.appendChild(el);return el;
  };
  const go=(i,smooth)=>{if(pager)pager.scrollTo({left:i*pager.clientWidth,behavior:smooth?'smooth':'auto'})};

  function setCur(i){
    if(i===cur)return;
    const prev=cur;cur=i;
    dotEls.forEach((d,k)=>{d.classList.toggle('tm-dot-on',k===i);d.setAttribute('aria-current',k===i?'true':'false')});
    pages[i].classList.add('tm-pg-seen');
    if(i===GLOBE)api.globeStart();else if(prev===GLOBE)api.globeStop();
  }
  const onScroll=()=>{
    if(raf)return;
    raf=requestAnimationFrame(()=>{raf=0;if(!pager)return;const w=pager.clientWidth||1;setCur(Math.max(0,Math.min(COUNT-1,Math.round(pager.scrollLeft/w))))});
  };
  const onResize=()=>{if(pager&&cur>=0)go(cur,false)};

  function enter(){
    if(pager)return;
    R.setAttribute('data-mobile','');
    pager=document.createElement('div');pager.className='tm-pager';
    pages=[mk('tm-pg-themes'),mk('tm-pg-dossier'),mk('tm-pg-home'),mk('tm-pg-globe'),mk('tm-pg-folders')];

    pages[0].innerHTML=`<div class="tm-glabel">SYS // THEMES</div>
      <p class="tm-pg-note">Pick how this portfolio looks and feels.</p>
      <button class="tm-btn tm-btn-in tm-pg-themebtn" type="button"><i class="tm-tick"></i><span>THEMES</span><i class="tm-tail"></i></button>`;
    pages[0].querySelector('.tm-pg-themebtn').addEventListener('click',()=>api.openThemes());

    take('.tm-dossier',pages[1]);
    take('.tm-title-area',pages[2]);
    gpage=take('.tm-gpage',pages[3]);if(gpage)gpage.setAttribute('aria-hidden','false');
    take('.tm-nav',pages[4]);

    pages.forEach(p=>pager.appendChild(p));
    R.querySelector('.tm-top').after(pager);

    dotsWrap=document.createElement('div');dotsWrap.className='tm-dots';dotsWrap.setAttribute('role','tablist');
    dotEls=NAMES.map((n,i)=>{const b=document.createElement('button');b.type='button';b.className='tm-dot';b.setAttribute('aria-label',n);b.addEventListener('click',()=>go(i,true));dotsWrap.appendChild(b);return b});
    R.appendChild(dotsWrap);

    api.globeQuiet();api.preload();
    pager.addEventListener('scroll',onScroll,{passive:true});
    addEventListener('resize',onResize);
    cur=-1;go(START,false);setCur(START);
    requestAnimationFrame(()=>go(START,false));
  }

  function leave(){
    if(!pager)return;
    removeEventListener('resize',onResize);
    if(cur===GLOBE)api.globeStop();
    for(const [el,slot] of parked.reverse())slot.replaceWith(el);parked=[];
    if(gpage){gpage.setAttribute('aria-hidden','true');gpage=null}
    pager.remove();dotsWrap.remove();pager=dotsWrap=null;dotEls=[];pages=[];cur=-1;
    R.removeAttribute('data-mobile');
    api.globeResume();
  }

  const sync=()=>{mq.matches?enter():leave()};
  mq.addEventListener('change',sync);
  const ready=loadCss().then(sync);
  return{ready,destroy(){mq.removeEventListener('change',sync);leave()}};
}