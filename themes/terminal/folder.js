import {FOLDER_SVG,FILE_SVG} from './folder-icons.js';
import {openProject,hasProject} from './project-view.js';
import {openAbout} from './about-view.js';
import {openContact} from './contact-view.js';
import {openGallery} from './gallery-view.js';
import {loadContent,getIndex,getAbout} from '../../core/content.js';

const cnt=n=>String(n).padStart(2,'0')+(n===1?' ITEM':' ITEMS');
let M=null;
function model(){
  if(M)return M;
  const idx=getIndex();if(!idx)return null;
  const A=getAbout();
  const info=i=>(i.name==='dossier'&&A)?{meta:'PROFILE',desc:A.headline||i.desc}:{meta:i.meta,desc:i.desc};
  const ROOTS=idx.folders.map(f=>[f.key,{title:f.title,items:f.items.map(i=>({type:'file',name:i.name,...info(i)}))}]);
  const byKey=Object.fromEntries(ROOTS);
  const F=idx.files;
  const FILES={title:F.title,items:F.sections.map(s=>{const n=byKey[s.root];
    return{type:'folder',name:s.name,title:s.title,root:s.root,meta:cnt(n.items.length),desc:s.desc,items:n.items}})};
  const m={ROOTS,ALL:[...ROOTS,[F.key,FILES]]};
  if(A)M=m;
  return m;
}
export const folderCount=key=>{const m=model();if(!m)return 0;const r=m.ALL.find(x=>x[0]===key);return r?r[1].items.length:0};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse=matchMedia('(pointer: coarse)').matches;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const label=n=>String(n.title||n.name).toUpperCase();
const pad=n=>String(n).padStart(2,'0')+(n===1?' ITEM':' ITEMS');

let cssReady=null,opening=false;
function loadCss(){
  if(cssReady)return cssReady;
  cssReady=new Promise(ok=>{
    const l=document.createElement('link');
    l.id='tm-fw-css';l.rel='stylesheet';l.href=new URL('./folder.css',import.meta.url).href;
    l.addEventListener('load',ok);l.addEventListener('error',ok);setTimeout(ok,2000);
    document.head.appendChild(l);
  });
  return cssReady;
}

const IB=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

const opens=name=>hasProject(name)||name==='dossier';

export async function openFolder(R,key){
  if(key==='nf-contact'){openContact(R);return}
  if(key==='nf-gallery'){openGallery(R);return}
  if(opening||R.querySelector('.tm-fw'))return;
  opening=true;
  try{await Promise.all([loadCss(),loadContent()])}catch(e){console.error(e);opening=false;return}
  opening=false;
  const {ROOTS,ALL}=model();
  const first=ALL.find(r=>r[0]===key);if(!first)return;
  if(R.querySelector('.tm-fw'))return;

  const sp=parseFloat(getComputedStyle(R).getPropertyValue('--tm-speed'))||1,T=ms=>Math.round(ms/sp);

  R.insertAdjacentHTML('beforeend',`<div class="tm-fw" role="dialog" aria-label="Folder" tabindex="-1">
    <div class="tm-fw-top">
      <div class="tm-fw-navb">
        <button class="tm-fw-ib" type="button" data-a="back" aria-label="Back">${IB('M15 5 L8 12 L15 19')}</button>
        <button class="tm-fw-ib" type="button" data-a="fwd" aria-label="Forward">${IB('M9 5 L16 12 L9 19')}</button>
        <button class="tm-fw-ib" type="button" data-a="up" aria-label="Up one level">${IB('M12 19 L12 6 M6 12 L12 6 L18 12')}</button>
        <button class="tm-fw-ib" type="button" data-a="refresh" aria-label="Refresh">${IB('M18.5 12 A6.5 6.5 0 1 1 16.4 7.3 M17.5 4 L17.5 8.5 L13 8.5')}</button>
      </div>
      <div class="tm-fw-crumb"></div>
      <label class="tm-fw-search"><input type="text" placeholder="SEARCH" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Search this folder"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="5.5"/><path d="M14.5 14.5 L19.5 19.5"/></svg></label>
      <button class="tm-btn tm-btn-in tm-fw-close" type="button"><i class="tm-tick"></i><span>CLOSE</span><i class="tm-tail"></i></button>
    </div>
    <div class="tm-fw-tools">
      <button class="tm-fw-tb" type="button" data-a="new" style="--i:0">+ NEW</button>
      <button class="tm-fw-tb" type="button" data-a="sort" style="--i:1">SORT A-Z</button>
      <button class="tm-fw-tb" type="button" data-a="view" style="--i:2">VIEW GRID</button>
      <button class="tm-fw-tb" type="button" data-a="more" style="--i:3" aria-label="More">...</button>
      <span class="tm-fw-sp"></span>
      <button class="tm-fw-tb" type="button" data-a="preview" style="--i:4" aria-pressed="true">PREVIEW</button>
    </div>
    <div class="tm-fw-body">
      <nav class="tm-fw-side" aria-label="Sections">
        <div class="tm-fw-lbl">SYS // SECTIONS</div>
        <ul class="tm-fw-tree">${ROOTS.map(([k,n],i)=>`<li style="--i:${i}"><button class="tm-fw-leaf" type="button" data-k="${k}"><span class="tm-fw-ico">${FOLDER_SVG}</span><span>${esc(label(n))}</span></button></li>`).join('')}</ul>
      </nav>
      <main class="tm-fw-main"><div class="tm-fw-grid"></div></main>
      <aside class="tm-fw-prev" aria-live="polite"></aside>
    </div>
    <div class="tm-fw-status">
      <span class="tm-fw-count"></span><span class="tm-fw-msg"></span>
      <div class="tm-fw-views">
        <button type="button" data-v="grid" aria-label="Grid view" aria-pressed="true"><svg viewBox="0 0 16 16"><rect x="2" y="2" width="5" height="5"/><rect x="9" y="2" width="5" height="5"/><rect x="2" y="9" width="5" height="5"/><rect x="9" y="9" width="5" height="5"/></svg></button>
        <button type="button" data-v="list" aria-label="List view" aria-pressed="false"><svg viewBox="0 0 16 16"><path d="M2 4 L14 4 M2 8 L14 8 M2 12 L14 12"/></svg></button>
      </div>
    </div>
  </div>`);

  const W=R.lastElementChild,$=s=>W.querySelector(s),$$=s=>[...W.querySelectorAll(s)];
  const grid=$('.tm-fw-grid'),crumb=$('.tm-fw-crumb'),prev=$('.tm-fw-prev'),count=$('.tm-fw-count'),msg=$('.tm-fw-msg'),search=$('.tm-fw-search input');
  const bBack=$('[data-a="back"]'),bFwd=$('[data-a="fwd"]'),bUp=$('[data-a="up"]'),bSort=$('[data-a="sort"]'),bView=$('[data-a="view"]'),bPrev=$('[data-a="preview"]');

  let path=[first[1]],back=[],fwd=[],sel=null,shown=[],q='',dir=1,view=R.hasAttribute('data-mobile')?'list':'grid',tick=0,wait=0,flashT=0,closing=false;

  const activeKey=()=>{
    const r=ROOTS.find(x=>x[1]===path[0]);if(r)return r[0];
    const n=path.find(p=>p.root);return n?n.root:null;
  };

  function setCount(n,anim){
    clearInterval(tick);clearTimeout(wait);
    if(!anim||reduce||n<2){count.textContent=pad(n);return}
    count.textContent=pad(0);
    wait=setTimeout(()=>{let i=0;tick=setInterval(()=>{i++;count.textContent=pad(i);if(i>=n)clearInterval(tick)},Math.max(40,T(420)/n))},T(650));
  }
  function flash(t){msg.textContent=t;clearTimeout(flashT);flashT=setTimeout(()=>{msg.textContent=''},2200)}

  function showPrev(){
    W.classList.toggle('tm-fw-has',!!sel);
    if(!sel){prev.innerHTML='<div class="tm-fw-pv-empty">SELECT A FILE<br>TO PREVIEW</div>';return}
    const f=sel.type==='folder',where=path.map(label).join(' / ');
    prev.innerHTML=`<div class="tm-fw-pv">
      <div class="tm-fw-ico ${f?'tm-fw-ico-d':'tm-fw-ico-f'}" style="--i:0">${f?FOLDER_SVG:FILE_SVG}</div>
      <h3 style="--i:1">${esc(sel.name)}</h3>
      <div class="tm-fw-prow" style="--i:2"><span>TYPE</span><b>${f?'FOLDER':'FILE'}</b></div>
      <div class="tm-fw-prow" style="--i:3"><span>${f?'ITEMS':'INFO'}</span><b>${f?(sel.items||[]).length:esc(sel.meta||'-')}</b></div>
      <div class="tm-fw-prow" style="--i:4"><span>PATH</span><b>${esc(where)}</b></div>
      ${sel.desc?`<p class="tm-fw-pdesc" style="--i:5">${esc(sel.desc)}</p>`:''}
      ${(!f&&(opens(sel.name)||activeKey()==='nf-contact'))?'<button class="tm-btn tm-btn-in tm-fw-close tm-fw-open" type="button" data-a="open" style="--i:6"><i class="tm-tick"></i><span>OPEN</span><i class="tm-tail"></i></button>':''}
    </div>`;
  }

  function render(anim){
    const node=path[path.length-1];
    const list=(node.items||[]).filter(i=>!q||i.name.toLowerCase().includes(q));
    list.sort((a,b)=>(a.type===b.type?0:a.type==='folder'?-1:1)||a.name.localeCompare(b.name)*dir);
    shown=list;
    grid.className='tm-fw-grid'+(view==='list'?' tm-fw-list':'')+(anim?'':' tm-fw-still');
    grid.innerHTML=list.length?list.map((it,i)=>`<button class="tm-fw-item tm-fw-${it.type}${it===sel?' tm-fw-sel':''}" type="button" style="--i:${i}" data-i="${i}" data-meta="${esc(it.meta||'')}"><span class="tm-fw-ico">${it.type==='folder'?FOLDER_SVG:FILE_SVG}</span><span class="tm-fw-name">${esc(it.name)}</span></button>`).join(''):`<div class="tm-fw-empty">${q?'NO MATCHES':'EMPTY FOLDER'}</div>`;
    crumb.innerHTML='<span>VOIDMONK</span>'+path.map((n,i)=>'<i>&rsaquo;</i>'+(i<path.length-1?`<button type="button" data-p="${i}">${esc(label(n))}</button>`:`<b>${esc(label(n))}</b>`)).join('');
    bFwd.disabled=!fwd.length;bUp.disabled=path.length<2;
    const ak=activeKey();
    $$('.tm-fw-leaf').forEach(b=>b.classList.toggle('tm-fw-on',b.dataset.k===ak));
    setCount(list.length,anim);
    showPrev();
  }

  function go(np){
    if(np.length===1){const r=ROOTS.find(x=>x[1]===np[0]);if(r&&r[0]==='nf-gallery'){openGallery(R,()=>W.focus({preventScroll:true}));return}}
    back.push(path);fwd=[];path=np;sel=null;q='';search.value='';render(true)}
  function goBack(){if(!back.length){close();return}fwd.push(path);path=back.pop();sel=null;render(true)}
  function goFwd(){if(!fwd.length)return;back.push(path);path=fwd.pop();sel=null;render(true)}
  function goUp(){if(path.length>1)go(path.slice(0,-1))}

  function select(it){
    sel=it;
    $$('.tm-fw-item').forEach(b=>b.classList.toggle('tm-fw-sel',shown[+b.dataset.i]===it));
    showPrev();
  }
  function openItem(it){
    if(it.type==='folder'){
      if(it.root==='nf-gallery'){openGallery(R,()=>$('.tm-fw-item.tm-fw-sel')?.focus({preventScroll:true}));return}
      go([...path,it]);return}
    if(W.classList.contains('tm-fw-nopv')&&!(opens(it.name)||activeKey()==='nf-contact'))setPv(true);
    select(it);
    const back=()=>$('.tm-fw-item.tm-fw-sel')?.focus({preventScroll:true});
    if(activeKey()==='nf-contact')openContact(R,back);
    else if(it.name==='dossier')openAbout(R,back);
    else if(hasProject(it.name))openProject(R,it.name,back);
  }
  function setPv(on){W.classList.toggle('tm-fw-nopv',!on);bPrev.setAttribute('aria-pressed',String(on))}
  function setView(v){
    view=v;bView.textContent='VIEW '+v.toUpperCase();
    $$('.tm-fw-views button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)));
    render(false);
  }

  grid.addEventListener('click',e=>{
    const b=e.target.closest('.tm-fw-item');if(!b)return;
    const it=shown[+b.dataset.i];select(it);
    if(coarse&&it.type==='folder')openItem(it);
  });
  grid.addEventListener('dblclick',e=>{const b=e.target.closest('.tm-fw-item');if(b)openItem(shown[+b.dataset.i])});
  grid.addEventListener('keydown',e=>{
    if(e.key!=='Enter')return;const b=e.target.closest('.tm-fw-item');if(!b)return;
    e.preventDefault();openItem(shown[+b.dataset.i]);
  });
  crumb.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b)go(path.slice(0,+b.dataset.p+1))});
  $('.tm-fw-tree').addEventListener('click',e=>{
    const b=e.target.closest('.tm-fw-leaf');if(!b)return;
    if(b.dataset.k==='nf-gallery'){openGallery(R,()=>W.focus({preventScroll:true}));return}
    const n=ROOTS.find(r=>r[0]===b.dataset.k)[1];
    if(path.length===1&&path[0]===n)return;go([n]);
  });
  search.addEventListener('input',()=>{q=search.value.trim().toLowerCase();render(false)});
  W.addEventListener('click',e=>{
    const b=e.target.closest('[data-a],[data-v]');if(!b)return;
    if(b.dataset.v){setView(b.dataset.v);return}
    ({back:goBack,fwd:goFwd,up:goUp,refresh:()=>{sel=null;render(true)},
      sort:()=>{dir*=-1;bSort.textContent='SORT '+(dir>0?'A-Z':'Z-A');render(false)},
      view:()=>setView(view==='grid'?'list':'grid'),
      preview:()=>setPv(W.classList.contains('tm-fw-nopv')),
      open:()=>{if(sel)openItem(sel)},new:()=>flash('// ACCESS DENIED'),more:()=>flash('// ACCESS DENIED')})[b.dataset.a]?.();
  });
  $('.tm-fw-close').addEventListener('click',close);

  const onKey=e=>{
    if(e.key!=='Escape')return;
    if([...R.querySelectorAll('.tm-ab')].some(el=>W.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING))return;
    if(document.activeElement===search&&search.value){search.value='';q='';render(false);return}
    close();
  };
  document.addEventListener('keydown',onKey);

  function close(){
    if(closing)return;closing=true;
    document.removeEventListener('keydown',onKey);clearInterval(tick);clearTimeout(wait);clearTimeout(flashT);
    W.classList.add('tm-fw-out');
    setTimeout(()=>{W.remove();R.querySelector(`.tm-folder[data-k="${key}"]`)?.focus({preventScroll:true})},reduce?0:T(340));
  }

  if(view==='list'){bView.textContent='VIEW LIST';$$('.tm-fw-views button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===view)))}
  render(true);
  W.focus({preventScroll:true});
}