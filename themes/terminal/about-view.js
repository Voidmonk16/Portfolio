import {loadContent,getAbout,getSkills,getItem} from '../../core/content.js';
import {openProject,hasProject} from './project-view.js';
import {openFolder} from './folder.js';

const GALLERY={'art-gallery':'nf-gallery'};

const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let cssReady=null,opening=false;
function loadCss(){
  if(cssReady)return cssReady;
  cssReady=new Promise(ok=>{
    const l=document.createElement('link');
    l.id='tm-ab-css';l.rel='stylesheet';l.href=new URL('./about-view.css',import.meta.url).href;
    l.addEventListener('load',ok);l.addEventListener('error',ok);setTimeout(ok,2000);
    document.head.appendChild(l);
  });
  return cssReady;
}

const ORDER=['intro','work','skills','drive','beyond','achievements','background','next','links'];
const NAV_TITLE={skills:'SKILLS',achievements:'ACHIEVEMENTS',background:'BACKGROUND',links:'LINKS'};

export async function openAbout(R,onClose){
  if(opening||R.querySelector('.tm-ab'))return;
  opening=true;
  try{await Promise.all([loadCss(),loadContent()])}catch(e){console.error(e);opening=false;return}
  opening=false;
  if(R.querySelector('.tm-ab'))return;
  const A=getAbout(),S=getSkills();
  if(!A){console.error('about: content/about.json is missing or invalid');return}

  const sp=parseFloat(getComputedStyle(R).getPropertyValue('--tm-speed'))||1,T=ms=>Math.round(ms/sp);
  const byKey=Object.fromEntries((A.sections||[]).map(s=>[s.key,s]));
  let n=0;const st=()=>`style="--i:${n++}"`;

  const prose=p=>p.startsWith('> ')?`<p class="tm-ab-quote">${esc(p.slice(2))}</p>`:`<p class="tm-ab-p">${esc(p)}</p>`;
  const row=r=>`<div class="tm-ab-row"><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`;

  const blocks={
    skills:()=>{
      if(!S)return null;
      return{title:NAV_TITLE.skills,html:`<h2 class="tm-ab-h">SKILLS</h2>
        <p class="tm-ab-p">${esc(S.intro||'')}</p>
        ${(S.categories||[]).map((c,ci)=>`<h3 class="tm-ab-sub">${esc(c.title)}</h3>
          <div class="tm-ab-chips">${c.skills.map((k,si)=>`<button class="tm-ab-chip" type="button" data-c="${ci}" data-s="${si}" aria-pressed="false"${(k.proof&&k.proof.length)?'':' disabled'}>${esc(k.name)}</button>`).join('')}</div>`).join('')}
        ${(S.practices&&S.practices.length)?`<h3 class="tm-ab-sub">PRACTICES</h3><ul class="tm-ab-list">${S.practices.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
        ${(S.also&&S.also.length)?`<h3 class="tm-ab-sub">ALSO</h3><div class="tm-ab-chips">${S.also.map(x=>`<span class="tm-ab-chip tm-ab-static">${esc(x)}</span>`).join('')}</div>`:''}
        ${S.disclaimer?`<p class="tm-ab-note">${esc(S.disclaimer)}</p>`:''}`};
    },
    achievements:()=>(A.achievements&&A.achievements.length)?{title:NAV_TITLE.achievements,html:`<h2 class="tm-ab-h">ACHIEVEMENTS</h2>${A.achievements.map(row).join('')}`}:null,
    background:()=>{
      const b=A.background;if(!b)return null;
      const ex=(b.experience||[]).map(x=>`<div class="tm-ab-entry"><div><b>${esc(x.role)}</b><span>${esc(x.org)}</span><p>${esc(x.note||'')}</p></div><em>${esc(x.dates||'')}</em></div>`).join('');
      const ed=(b.education||[]).map(x=>`<div class="tm-ab-entry"><div><b>${esc(x.title)}</b><p>${esc(x.note||'')}</p></div></div>`).join('');
      return{title:NAV_TITLE.background,html:`<h2 class="tm-ab-h">BACKGROUND</h2>${ex?`<h3 class="tm-ab-sub">EXPERIENCE</h3>${ex}`:''}${ed?`<h3 class="tm-ab-sub">EDUCATION</h3>${ed}`:''}`};
    },
    links:()=>(A.links&&A.links.length)?{title:NAV_TITLE.links,html:`<h2 class="tm-ab-h">LINKS</h2><div class="tm-ab-chips">${A.links.map(l=>`<button class="tm-ab-chip tm-ab-link" type="button" data-href="${esc(l.href)}">${esc(l.label)}</button>`).join('')}</div>`}:null
  };
  const sectionBlock=k=>{const s=byKey[k];return s?{title:s.title,html:`<h2 class="tm-ab-h">${esc(s.title)}</h2>${s.paras.map(prose).join('')}`}:null};

  const parts=ORDER.map(k=>{const b=blocks[k]?blocks[k]():sectionBlock(k);return b?{k,...b}:null}).filter(Boolean);

  R.insertAdjacentHTML('beforeend',`<div class="tm-ab" role="dialog" aria-label="About" tabindex="-1">
    <header class="tm-ab-head">
      <div>
        <div class="tm-ab-k tm-ab-w" style="--i:0">DOSSIER</div>
        <h1 class="tm-ab-h1 tm-ab-w" style="--i:1">${esc(A.title||'ABOUT')}</h1>
        ${A.headline?`<div class="tm-ab-sub1 tm-ab-w" style="--i:2">${esc(A.headline)}</div>`:''}
      </div>
      <button class="tm-btn tm-btn-in tm-ab-close" type="button"><i class="tm-tick"></i><span>CLOSE</span><i class="tm-tail"></i></button>
    </header>
    <div class="tm-ab-body">
      <nav class="tm-ab-nav" aria-label="Sections"><div class="tm-ab-lbl tm-ab-w" style="--i:0">INDEX</div>
        ${parts.map((p,i)=>`<button class="tm-ab-navb tm-ab-w" type="button" data-k="${esc(p.k)}" style="--i:${i+1}">${esc(p.title)}</button>`).join('')}
      </nav>
      <main class="tm-ab-main">
        ${(A.facts&&A.facts.length)?`<div class="tm-ab-facts tm-ab-w" ${st()}>${A.facts.map(row).join('')}</div>`:''}
        ${parts.map(p=>`<section class="tm-ab-sec tm-ab-w" data-k="${esc(p.k)}" ${st()}>${p.html}</section>`).join('')}
      </main>
      <aside class="tm-ab-panel" aria-live="polite" hidden></aside>
    </div>
  </div>`);

  const W=R.lastElementChild,main=W.querySelector('.tm-ab-main'),panel=W.querySelector('.tm-ab-panel');
  let closing=false,curChip=null;

  function showProof(chip){
    const cat=S.categories[+chip.dataset.c],k=cat.skills[+chip.dataset.s];
    if(curChip)curChip.setAttribute('aria-pressed','false');
    curChip=chip;chip.setAttribute('aria-pressed','true');
    const proof=k.proof.map(p=>{
      if(p.item){
        const it=getItem(p.item),ok=hasProject(p.item);
        return `<button class="tm-ab-proof" type="button"${ok?` data-item="${esc(p.item)}"`:' disabled'}>
          <span class="tm-ab-pt"><b>${esc(it?it.title:p.item)}</b>${it&&it.status?`<i>${esc(it.status)}</i>`:''}</span>
          <span class="tm-ab-pn">${esc(p.note||'')}</span></button>`;
      }
      const ok=!!GALLERY[p.gallery];
      return `<button class="tm-ab-proof"${ok?` type="button" data-gal="${esc(p.gallery)}"`:' type="button" disabled'}>
        <span class="tm-ab-pt"><b>ART GALLERY</b></span><span class="tm-ab-pn">${esc(p.note||'')}</span></button>`;
    }).join('');
    panel.hidden=false;W.classList.add('tm-ab-has');
    panel.innerHTML=`<div class="tm-ab-pv">
      <div class="tm-ab-prow"><div class="tm-ab-lbl">PROOF OF WORK</div><button class="tm-ab-x" type="button" data-a="pclose" aria-label="Close panel">&times;</button></div>
      <h3 class="tm-ab-pk">${esc(k.name)}</h3><div class="tm-ab-pc">${esc(cat.title)}</div>${proof}</div>`;
  }
  function hidePanel(){
    if(panel.hidden)return;
    panel.hidden=true;panel.innerHTML='';W.classList.remove('tm-ab-has');
    if(curChip){curChip.setAttribute('aria-pressed','false');curChip.focus({preventScroll:true});curChip=null}
  }

  W.addEventListener('click',e=>{
    const chip=e.target.closest('.tm-ab-chip[data-c]');
    if(chip&&!chip.disabled){showProof(chip);return}
    const link=e.target.closest('[data-href]');
    if(link){const h=link.dataset.href||'';if(/^https:\/\//.test(h))window.open(h,'_blank','noopener');return}
    const nb=e.target.closest('.tm-ab-navb');
    if(nb){const el=main.querySelector(`.tm-ab-sec[data-k="${nb.dataset.k}"]`);if(el)el.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});return}
    if(e.target.closest('[data-a="pclose"]')){hidePanel();return}
    const pr=e.target.closest('.tm-ab-proof');
    if(!pr||pr.disabled)return;
    if(pr.dataset.item)openProject(R,pr.dataset.item,()=>pr.focus({preventScroll:true}));
    else if(pr.dataset.gal)openFolder(R,GALLERY[pr.dataset.gal]);
  });
  W.querySelector('.tm-ab-close').addEventListener('click',close);

  const navs=[...W.querySelectorAll('.tm-ab-navb')];
  const io=new IntersectionObserver(es=>{
    for(const en of es){
      if(!en.isIntersecting)continue;const k=en.target.dataset.k;navs.forEach(b=>b.classList.toggle('tm-ab-on',b.dataset.k===k));
      const on=navs.find(b=>b.dataset.k===k),nv=on&&on.parentElement;
      if(nv&&nv.scrollWidth>nv.clientWidth+2)nv.scrollTo({left:on.offsetLeft-nv.clientWidth/2+on.offsetWidth/2,behavior:reduce?'auto':'smooth'});
    }
  },{root:main,rootMargin:'0px 0px -65% 0px',threshold:0});
  main.querySelectorAll('.tm-ab-sec').forEach(s=>io.observe(s));
  if(navs[0])navs[0].classList.add('tm-ab-on');

  const onKey=e=>{
    if(e.key!=='Escape')return;
    if([...R.querySelectorAll('.tm-fw,.tm-pv')].some(el=>W.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING))return;
    if(!panel.hidden){hidePanel();return}
    close();
  };
  document.addEventListener('keydown',onKey);

  function close(){
    if(closing)return;closing=true;
    document.removeEventListener('keydown',onKey);io.disconnect();
    W.classList.add('tm-ab-out');
    setTimeout(()=>{W.remove();onClose?onClose():R.querySelector('.tm-folder[data-k="nf-about"]')?.focus({preventScroll:true})},reduce?0:T(320));
  }
  W.focus({preventScroll:true});
}