
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let cssReady=null,dataReady=null,opening=false;
function loadCss(){
  if(cssReady)return cssReady;
  cssReady=new Promise(ok=>{
    const l=document.createElement('link');
    l.id='tm-ct-css';l.rel='stylesheet';l.href=new URL('./contact-view.css',import.meta.url).href;
    l.addEventListener('load',ok);l.addEventListener('error',ok);setTimeout(ok,2000);
    document.head.appendChild(l);
  });
  return cssReady;
}
function loadData(){
  if(!dataReady)dataReady=fetch(new URL('../../content/contact.json',import.meta.url),{cache:'no-cache'})
    .then(r=>{if(!r.ok)throw new Error('contact.json '+r.status);return r.json()});
  return dataReady.catch(e=>{dataReady=null;throw e});
}

const ICON={
  mail:'<path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z"/>',
  linkedin:'<path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>',
  github:'<path transform="scale(1.5)" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/>',
  play:'<path d="M5 3.2v17.6a.8.8 0 0 0 1.2.7l15-8.8a.8.8 0 0 0 0-1.4L6.2 2.5A.8.8 0 0 0 5 3.2z"/>',
  out:'<path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>',
  down:'<path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>'
};
const svg=(k,cls='')=>`<svg class="tm-ct-i ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="currentColor">${ICON[k]}</g></svg>`;
const https=u=>/^https:\/\//.test(u||'')?u:'';
const tail=(u,after)=>{try{const p=new URL(u).pathname.split('/').filter(Boolean);return p[p.length-1]||new URL(u).hostname}catch(_){return u}};

export async function openContact(R,onClose){
  if(opening||R.querySelector('.tm-ct'))return;
  opening=true;
  let C;
  try{[C]=await Promise.all([loadData(),loadCss()])}catch(e){console.error('contact:',e);opening=false;return}
  opening=false;
  if(R.querySelector('.tm-ct'))return;

  const sp=parseFloat(getComputedStyle(R).getPropertyValue('--tm-speed'))||1,T=ms=>Math.round(ms/sp);
  const L=C.links||{},H=C.hire||{};

  const rows=[];
  if(C.email)rows.push({k:'email',icon:'mail',label:'EMAIL',value:C.email,
    href:'mailto:'+C.email+'?subject='+encodeURIComponent(C.emailSubject||'Hello'),copy:C.email});
  if(https(L.linkedin))rows.push({k:'linkedin',icon:'linkedin',label:'LINKEDIN',value:'in/'+tail(L.linkedin),href:L.linkedin});
  if(https(L.github))rows.push({k:'github',icon:'github',label:'GITHUB',value:tail(L.github),href:L.github});
  if(https(L.googlePlay))rows.push({k:'play',icon:'play',label:'GOOGLE PLAY',value:(C.handle||'Developer')+' apps',href:L.googlePlay});

  const line=c=>{
    const body=`${svg(c.icon,'tm-ct-ico')}<span class="tm-ct-lbl">${c.label}</span><span class="tm-ct-val">${esc(c.value)}</span>`;
    if(c.copy)return`<div class="tm-ct-ln" data-k="${c.k}">
        <a class="tm-ct-main tm-ct-main--c" href="${esc(c.href)}">${body}</a>
        <button class="tm-ct-act tm-ct-copy" type="button" data-copy="${esc(c.copy)}" aria-label="Copy email address"><span>COPY</span></button>
      </div>`;
    return`<div class="tm-ct-ln" data-k="${c.k}">
        <a class="tm-ct-main" href="${esc(c.href)}" target="_blank" rel="noopener noreferrer">${body}<span class="tm-ct-act">${svg('out','tm-ct-go')}</span></a>
      </div>`;
  };

  const st=String(H.status||'').toLowerCase(),avail=st==='available'||st==='open';
  const prow=(l,v)=>`<div class="tm-ct-row"><span>${l}</span><b>${v}</b></div>`;
  const profile=[
    C.handle?prow('HANDLE',esc(C.handle)):'',
    C.location?prow('BASE',esc(C.location)):'',
    C.timezone?prow('TIMEZONE',esc(C.timezone)):'',
    avail?prow('STATUS','AVAILABLE'):''
  ].join('');

  const roles=(C.roles||[]).filter(Boolean);
  const R_=C.resume||{},resumeHref=R_.href?String(R_.href):'';
  const sec=t=>`<h2 class="tm-ct-sec"><i>//</i>${t}<s class="tm-ct-hatch" aria-hidden="true"></s></h2>`;
  const resume=resumeHref
    ?`<a class="tm-ct-bar" href="${esc(resumeHref)}" download>${svg('down','tm-ct-ico')}<span class="tm-ct-lbl">RESUME</span><span class="tm-ct-val">${esc(R_.label||'DOWNLOAD PDF')}</span></a>`
    :`<div class="tm-ct-bar is-off" aria-disabled="true">${svg('down','tm-ct-ico')}<span class="tm-ct-lbl">RESUME</span><span class="tm-ct-val">COMING SOON</span></div>`;

  R.insertAdjacentHTML('beforeend',`<div class="tm-ct" role="dialog" aria-label="Contact" tabindex="-1">
    <header class="tm-ct-head">
      <div>
        <div class="tm-ct-k tm-ct-w">DOSSIER</div>
        <h1 class="tm-ct-h1 tm-ct-w">CONTACT</h1>
        ${C.name?`<div class="tm-ct-sub tm-ct-w">${esc(C.name)}</div>`:''}
      </div>
      <button class="tm-btn tm-btn-in tm-ct-close" type="button"><i class="tm-tick"></i><span>CLOSE</span><i class="tm-tail"></i></button>
    </header>
    <div class="tm-ct-body">
      <main class="tm-ct-stack">
        ${roles.length?`<section class="tm-ct-pan tm-ct-w"><div class="tm-ct-in">${sec('ROLES')}<ul class="tm-ct-roles" style="--n:${roles.length}">${roles.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div></section>`:''}
        <div class="tm-ct-cols">
          <section class="tm-ct-pan tm-ct-w"><div class="tm-ct-in">${sec('PROFILE')}${profile}</div></section>
          <section class="tm-ct-pan tm-ct-w"><div class="tm-ct-in">${sec('CHANNELS')}${rows.map(line).join('')}</div></section>
        </div>
        <section class="tm-ct-pan tm-ct-w"><div class="tm-ct-in">${resume}</div></section>
      </main>
    </div>
    <div class="tm-ct-live" aria-live="polite"></div>
  </div>`);

  const W=R.lastElementChild,live=W.querySelector('.tm-ct-live');
  const order=[...W.querySelectorAll('.tm-ct-head .tm-ct-w')];
  order.forEach((e,i)=>e.style.setProperty('--i',i));
  let bi=order.length;
  [...W.querySelector('.tm-ct-stack').children].forEach(el=>{
    (el.classList.contains('tm-ct-cols')?[...el.children]:[el]).forEach(p=>p.style.setProperty('--i',bi));bi++;
  });
  let closing=false,copyTimer=0;

  async function copy(btn){
    const text=btn.dataset.copy;let ok=false;
    try{await navigator.clipboard.writeText(text);ok=true}catch(_){
      const t=document.createElement('textarea');t.value=text;t.setAttribute('readonly','');t.style.cssText='position:fixed;opacity:0;pointer-events:none';
      W.appendChild(t);t.select();try{ok=document.execCommand('copy')}catch(__){}t.remove();btn.focus({preventScroll:true});
    }
    const s=btn.querySelector('span');
    s.textContent=ok?'COPIED':'FAILED';btn.classList.toggle('is-done',ok);live.textContent=ok?'Email address copied':'Copy failed';
    clearTimeout(copyTimer);copyTimer=setTimeout(()=>{s.textContent='COPY';btn.classList.remove('is-done')},1800);
  }
  W.addEventListener('click',e=>{const b=e.target.closest('.tm-ct-copy');if(b)copy(b)});
  W.querySelector('.tm-ct-close').addEventListener('click',close);

  const onKey=e=>{
    if(e.key!=='Escape')return;
    if([...R.querySelectorAll('.tm-fw,.tm-pv')].some(el=>W.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING))return;
    close();
  };
  document.addEventListener('keydown',onKey);

  function close(){
    if(closing)return;closing=true;
    document.removeEventListener('keydown',onKey);clearTimeout(copyTimer);
    W.classList.add('tm-ct-out');
    setTimeout(()=>{W.remove();onClose?onClose():R.querySelector('.tm-folder[data-k="nf-contact"]')?.focus({preventScroll:true})},reduce?0:T(320));
  }
  W.focus({preventScroll:true});
}