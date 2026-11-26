import {LOCK_FILE_SVG} from './folder-icons.js';
import {getItem,hasItem} from '../../core/content.js';

export const hasProject=name=>hasItem(name);

const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const isVideo=src=>/\.(mp4|webm|mov)(\?|$)/i.test(src||'');

const snaps=new Map();
function frameOf(src){
  if(snaps.has(src))return snaps.get(src);
  const p=new Promise(ok=>{
    const v=document.createElement('video');let done=false,t=0;
    const fin=r=>{if(done)return;done=true;clearTimeout(t);v.removeAttribute('src');v.load();ok(r)};
    t=setTimeout(()=>fin(null),8000);
    v.muted=true;v.playsInline=true;v.preload='metadata';
    v.addEventListener('error',()=>fin(null));
    v.addEventListener('loadedmetadata',()=>{v.currentTime=Math.min(.4,(v.duration||1)/2)});
    v.addEventListener('seeked',()=>{
      try{
        const w=v.videoWidth,h=v.videoHeight;if(!w||!h)return fin(null);
        const k=Math.min(1,260/Math.max(w,h)),c=document.createElement('canvas');
        c.width=Math.round(w*k);c.height=Math.round(h*k);
        c.getContext('2d').drawImage(v,0,0,c.width,c.height);
        fin(c.toDataURL('image/jpeg',.72));
      }catch(e){fin(null)}
    });
    v.src=src;
  });
  snaps.set(src,p);return p;
}
function snapThumbs(items,root){
  root.querySelectorAll('.tm-pv-th').forEach(th=>{
    const m=items[+th.dataset.i];
    if(!m||!m.src||!isVideo(m.src)||m.poster)return;
    frameOf(m.src).then(u=>{
      const ph=th.isConnected&&th.querySelector('.tm-pv-ph');if(!u||!ph)return;
      const im=new Image();im.alt='';im.className='tm-pv-snap';im.src=u;ph.replaceWith(im);
    });
  });
}

let cssReady=null,opening=false;
function loadCss(){
  if(cssReady)return cssReady;
  cssReady=new Promise(ok=>{
    const l=document.createElement('link');
    l.id='tm-pv-css';l.rel='stylesheet';l.href=new URL('./project-view.css',import.meta.url).href;
    l.addEventListener('load',ok);l.addEventListener('error',ok);setTimeout(ok,2000);
    document.head.appendChild(l);
  });
  return cssReady;
}

export async function openProject(R,name,onClose){
  const d=getItem(name);
  if(!d||opening||R.querySelector('.tm-pv'))return;
  opening=true;await loadCss();opening=false;
  if(R.querySelector('.tm-pv'))return;

  const sp=parseFloat(getComputedStyle(R).getPropertyValue('--tm-speed'))||1,T=ms=>Math.round(ms/sp);

  let rk=0;
  const fmt=s=>esc(s).replace(/\[#(\d+)\]/g,(m,n)=>`<span class="tm-pv-red" style="--n:${n};--k:${rk++}" role="img" aria-label="redacted"></span>`);
  const chip=s=>`<span class="tm-pv-chip${s==='LIVE'?'':' tm-pv-off'}">${esc(s)}</span>`;
  let c=0;const st=()=>`style="--i:${c++}"`;

  const ix=x=>typeof x==='string'
    ?`<li>${esc(x)}</li>`
    :`<li><button class="tm-pv-ix" type="button" data-p="${esc(x.p)}"${x.k?` data-k="${esc(x.k)}"`:''}${x.href?` data-href="${esc(x.href)}"`:''}>${esc(x.t)}</button></li>`;
  c=0;
  const tree=d.index.map(g=>`<div class="tm-pv-g tm-pv-w" ${st()}><div class="tm-pv-gh">${esc(g.h)}</div><ul>${g.i.map(ix).join('')}</ul></div>`).join('');

  c=0;
  const det=`<div class="tm-pv-tag tm-pv-w" ${st()}>PROJECT: [${esc(d.title)}]</div>`
    +d.fields.map(([k,v])=>`<div class="tm-pv-f tm-pv-w" ${st()}><span>${esc(k)}</span><b>${fmt(v)}</b></div>`).join('')
    +`<div class="tm-pv-sec tm-pv-w" ${st()}><span>PROJECT DESCRIPTION</span>${chip(d.status)}</div>`
    +`<div class="tm-pv-box tm-pv-w" ${st()}>${fmt(d.description)}</div>`
    +d.versions.map(x=>`<div class="tm-pv-ver tm-pv-w" ${st()}><div><span>${esc(x.v)}</span><p>${fmt(x.note)}</p></div>${chip(x.status)}</div>`).join('');

  const thumbs=(items,num)=>items.map((m,i)=>`<button class="tm-pv-th" type="button" data-i="${i}" style="--i:${i}" aria-label="${esc(m.label)}">${m.src&&!isVideo(m.src)?`<img src="${esc(m.src)}" alt="" loading="lazy">`:(m.poster?`<img src="${esc(m.poster)}" alt="" loading="lazy">`:'<span class="tm-pv-ph"></span>')}${isVideo(m.src)?'<b class="tm-pv-play" aria-hidden="true"></b>':''}${num?`<em>${pad(i+1)}</em>`:''}</button>`).join('');

  c=0;
  const list=d.media.map((m,i)=>`<button class="tm-pv-li tm-pv-w" type="button" data-i="${i}" ${st()}><span>${esc(m.label)}</span><i></i></button>`).join('');

  R.insertAdjacentHTML('beforeend',`<div class="tm-pv" role="dialog" aria-label="${esc(d.title)} project" tabindex="-1">
    <header class="tm-pv-head">
      <div>
        <div class="tm-pv-k tm-pv-w" style="--i:0">PROJECT FILE</div>
        <h1 class="tm-pv-h1 tm-pv-w" style="--i:1">${esc(d.title)}</h1>
        <div class="tm-pv-sub tm-pv-w" style="--i:2">${fmt(d.subtitle)}</div>
      </div>
      <button class="tm-btn tm-btn-in tm-pv-back" type="button"><i class="tm-tick"></i><span>BACK</span><i class="tm-tail"></i></button>
    </header>
    <nav class="tm-pv-tree" aria-label="Index"><div class="tm-pv-lbl tm-pv-w">INDEX</div>${tree}</nav>
    <section class="tm-pv-img tm-pv-panel"><div class="tm-pv-stage"></div><div class="tm-pv-imgtag"></div></section>
    <section class="tm-pv-det tm-pv-panel"><div class="tm-pv-scroll">${det}</div></section>
    <section class="tm-pv-car tm-pv-panel">
      <div class="tm-pv-carl tm-pv-w">PROJECT CAROUSEL</div>
      <button class="tm-pv-arr tm-pv-l" type="button" aria-label="Scroll left"><svg viewBox="0 0 24 24"><path d="M15 5 L8 12 L15 19"/></svg></button>
      <div class="tm-pv-track">${thumbs(d.media,true)}</div>
      <button class="tm-pv-arr tm-pv-r" type="button" aria-label="Scroll right"><svg viewBox="0 0 24 24"><path d="M9 5 L16 12 L9 19"/></svg></button>
    </section>
    <aside class="tm-pv-list tm-pv-panel"><div class="tm-pv-scroll"><div class="tm-pv-lbl tm-pv-w">MEDIA</div>${list}</div></aside>
    <section class="tm-pv-page tm-pv-panel" aria-live="polite"></section>
  </div>`);

  const P=R.lastElementChild,$=s=>P.querySelector(s),$$=s=>[...P.querySelectorAll(s)];
  const stage=$('.tm-pv-stage'),tag=$('.tm-pv-imgtag'),track=$('.tm-pv-track'),pg=$('.tm-pv-page');
  let closing=false,page='overview',mainGal=null,pageGal=null;
  if(d.portrait)P.classList.add('tm-pv-tall');

  function gallery({stage,track,items,tag,text,btns}){
    const N=items.length;let cur=0;
    const slot=m=>{
      if(m&&m.src)return isVideo(m.src)
        ?`<video src="${esc(m.src)}" controls playsinline preload="metadata"></video>`
        :`<div class="tm-pv-ds" aria-hidden="true"></div><div class="tm-pv-fr"><span class="tm-pv-fm"><img src="${esc(m.src)}" alt="${esc(m.label)}"></span></div>`;
      return `<div class="tm-pv-ph">${text&&N?`<span>IMAGE ${pad(cur+1)} / ${pad(N)}</span>`:''}</div>`;
    };
    function set(i,first){
      if(!N){stage.innerHTML=slot(null);return}
      cur=Math.max(0,Math.min(N-1,i));
      const m=items[cur];
      stage.innerHTML=slot(m);
      stage.classList.remove('tm-pv-por','tm-pv-lan');
      const im=stage.querySelector('img');
      if(im){
        const chk=()=>{
          if(stage.querySelector('img')!==im||!im.naturalWidth)return;
          const r=im.naturalWidth/im.naturalHeight;
          if(r<.95){stage.style.setProperty('--ar',r.toFixed(4));stage.classList.add('tm-pv-por')}
          else if(R.hasAttribute('data-mobile')){stage.style.setProperty('--ar',r.toFixed(4));stage.classList.add('tm-pv-por','tm-pv-lan')}
        };
        im.complete?chk():im.addEventListener('load',chk,{once:true});
      }
      if(tag)tag.textContent=`IMG ${pad(cur+1)} // ${m.label}`;
      first?stage.style.setProperty('--d','.85'):stage.style.removeProperty('--d');
      stage.classList.remove('tm-pv-swap');void stage.offsetWidth;stage.classList.add('tm-pv-swap');
      btns().forEach(b=>b.classList.toggle('tm-pv-on',+b.dataset.i===cur));
      const th=track.children[cur];
      if(th&&!first)track.scrollTo({left:th.offsetLeft-track.clientWidth/2+th.clientWidth/2,behavior:reduce?'auto':'smooth'});
    }
    return{set,step:n=>set(cur+n)};
  }

  let n=0;const s=()=>`style="--i:${n++}"`;
  const head=t=>`<div class="tm-pv-lbl tm-pv-w" ${s()}>${esc(t)}</div>`;
  const wrap=html=>`<div class="tm-pv-scroll">${html}</div>`;

  const treeHtml=(nodes,ext)=>`<ul class="tm-pv-tr">${nodes.map(x=>{
    if(typeof x==='string')return `<li class="tm-pv-tf tm-pv-w" ${s()}>${esc(x.includes('.')?x:x+ext)}</li>`;
    if(x.b!=null)return `<li class="tm-pv-tf"><span class="tm-pv-red" style="--n:${x.b};--k:${rk++}" role="img" aria-label="redacted file"></span></li>`;
    return `<li><span class="tm-pv-dn tm-pv-w" ${s()}>${esc(x.d)}/${x.n!=null?`<em class="tm-pv-fc">${x.n} ${x.n===1?'FILE':'FILES'}</em>`:''}</span>${x.c?treeHtml(x.c,ext):''}</li>`;
  }).join('')}</ul>`;

  const render={
    tree:(p,t)=>head(t)+`<div class="tm-pv-box tm-pv-w" ${s()}>${fmt(p.intro)}</div><div class="tm-pv-treebox">${treeHtml(p.tree,p.ext||'')}</div>`,
    releases:(p,t)=>head(t)+p.items.map(x=>`<div class="tm-pv-ver tm-pv-w" ${s()}><div><span>${esc(x.v)}</span><p>${fmt(x.title)} // ${esc(x.date)}</p>${x.notes?`<ul class="tm-pv-notes">${x.notes.map(l=>`<li>${fmt(l)}</li>`).join('')}</ul>`:''}</div>${chip(x.status)}</div>`).join(''),
    points:(p,t,cls)=>head(t)+p.items.map(([h,b])=>`<div class="tm-pv-pt${cls||''} tm-pv-w" ${s()}><span>${esc(h)}</span><p>${fmt(b)}</p></div>`).join('')+(p.foot?`<div class="tm-pv-box tm-pv-foot tm-pv-w" ${s()}>${fmt(p.foot)}</div>`:''),
    steps:(p,t)=>render.points(p,t,' tm-pv-st'),
    prose:(p,t)=>head(t)+p.paras.map(x=>
      x.startsWith('# ')?`<div class="tm-pv-lbl tm-pv-sub2 tm-pv-w" ${s()}>${esc(x.slice(2))}</div>`
     :x.startsWith('> ')?`<p class="tm-pv-quote tm-pv-w" ${s()}>${fmt(x.slice(2))}</p>`
     :`<p class="tm-pv-prose tm-pv-w" ${s()}>${fmt(x)}</p>`).join(''),
    locked:(p,t)=>`<div class="tm-pv-lockpg"><div class="tm-pv-lock" aria-hidden="true">${LOCK_FILE_SVG}</div><h2 class="tm-pv-w" ${s()}>${esc(p.title)}</h2><span class="tm-pv-chip tm-pv-w" ${s()}>${esc(p.chip||'')}</span><p class="tm-pv-w" ${s()}>${fmt(p.text)}</p></div>`
  };

  function showPage(p,k,btn){
    page=p;n=0;rk=0;pageGal=null;
    $$('.tm-pv-ix').forEach(b=>b.classList.toggle('tm-pv-ixon',b===btn));
    if(btn){const t=$('.tm-pv-tree');if(t&&t.scrollWidth>t.clientWidth+2)t.scrollTo({left:btn.offsetLeft-t.clientWidth/2+btn.offsetWidth/2,behavior:reduce?'auto':'smooth'})}
    P.scrollTop=0;
    P.classList.toggle('tm-pv-alt',p!=='overview');
    if(p==='overview'){pg.innerHTML='';return}
    if(p==='media'){
      const items=d[k||'media']||[];
      pg.innerHTML=`<div class="tm-pv-mp${d.portrait?' tm-pv-portrait':''}"><div class="tm-pv-stage"></div><div class="tm-pv-mt">
        <button class="tm-pv-arr tm-pv-l" type="button" aria-label="Scroll left"><svg viewBox="0 0 24 24"><path d="M15 5 L8 12 L15 19"/></svg></button>
        <div class="tm-pv-track">${thumbs(items,false)}</div>
        <button class="tm-pv-arr tm-pv-r" type="button" aria-label="Scroll right"><svg viewBox="0 0 24 24"><path d="M9 5 L16 12 L9 19"/></svg></button></div></div>`;
      pageGal=gallery({stage:pg.querySelector('.tm-pv-stage'),track:pg.querySelector('.tm-pv-track'),items,tag:null,text:false,btns:()=>pg.querySelectorAll('.tm-pv-th')});
      pageGal.set(0,true);
      snapThumbs(items,pg);
      return;
    }
    const data=d.pages&&d.pages[p];
    if(!data||!render[data.kind])return;
    const title=btn?btn.textContent:p.toUpperCase();
    pg.innerHTML=data.kind==='locked'?render.locked(data,title):wrap(render[data.kind](data,title));
  }

  mainGal=gallery({stage,track,items:d.media,tag,text:true,btns:()=>P.querySelectorAll('.tm-pv-car .tm-pv-th,.tm-pv-list .tm-pv-li')});
  const activeGal=()=>page==='overview'?mainGal:pageGal;

  P.addEventListener('click',e=>{
    const ixb=e.target.closest('.tm-pv-ix');
    if(ixb){
      if(ixb.dataset.p==='link'){const h=ixb.dataset.href||'';if(/^https:\/\//.test(h))window.open(h,'_blank','noopener');return}
      showPage(ixb.dataset.p,ixb.dataset.k,ixb);return;
    }
    const b=e.target.closest('.tm-pv-li,.tm-pv-th');
    if(b){const g=b.closest('.tm-pv-page')?pageGal:mainGal;if(g)g.set(+b.dataset.i);return}
    const a=e.target.closest('.tm-pv-arr');
    if(a){const tr=a.parentElement.querySelector('.tm-pv-track');if(tr)tr.scrollBy({left:(a.classList.contains('tm-pv-l')?-1:1)*tr.clientWidth*.8,behavior:reduce?'auto':'smooth'})}
  });
  $('.tm-pv-back').addEventListener('click',close);

  const onKey=e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}
    else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      const g=activeGal();if(!g)return;
      e.preventDefault();g.step(e.key==='ArrowRight'?1:-1);
    }
  };
  document.addEventListener('keydown',onKey,true);

  function close(){
    if(closing)return;closing=true;
    document.removeEventListener('keydown',onKey,true);
    P.classList.add('tm-pv-out');
    setTimeout(()=>{P.remove();onClose&&onClose()},reduce?0:T(300));
  }

  const first=$('.tm-pv-ix[data-p="overview"]');
  if(first)first.classList.add('tm-pv-ixon');
  mainGal.set(0,true);
  snapThumbs(d.media,track);
  P.focus({preventScroll:true});
}