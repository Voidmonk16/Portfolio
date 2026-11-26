/* /hack — full-screen fake shell. "hack" types itself, an install-style stream scrolls, then it asks y/n.
   Everything is decoration: nothing here touches anything.

   SWAP POINT: makeStream() below builds the scrolling lines. It is placeholder "installing" text for now.
   When the secret-message system exists, replace its output with the decrypted-looking lines (the player() just prints what it returns).

   Opens over everything. Esc or CLOSE exits. Styles: hack.css (injected here). */

const CANCEL=Symbol('cancel');
const rand=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const hex=n=>Array.from({length:n},()=>rand(0,255).toString(16).padStart(2,'0')).join(' ');
const addr=()=>'0x'+rand(0x10000000,0x7fffffff).toString(16).padStart(8,'0');
const ascii=n=>Array.from({length:n},()=>String.fromCharCode(rand(33,126))).join('');

const PKGS=['libcrypt-core','argon2-kdf','vm-kernel-bridge','netfilter-ng','libssl3','zlib-dev','vm-shadowfs','portmap-ng','libpcap0.8','vm-hexlib','proxychains-ng','libffi8','vm-sockd','tls-shim'];
const FILES=['aes_gcm','kdf_argon2','sockd','shadowfs','bridge','hexlib','netfilter','tls_shim','portmap','keystore','vault_io','sandbox'];

function makeStream(){
  const L=[],t=(text,c,d)=>L.push({t:text,c,d});
  t('[ OK ] Establishing uplink to 10.13.37.1 ...','tm-hk-ok',350);
  t('[ OK ] Handshake complete (cipher: TLS_AES_256_GCM_SHA384)','tm-hk-ok',200);
  t('[ OK ] Resolving host mirror.vm.local ... done','tm-hk-ok');
  t('[ OK ] Mounting /dev/shadow ... done','tm-hk-ok');
  t('Reading package lists... Done','tm-hk-dim',250);
  t('Building dependency tree... Done','tm-hk-dim',250);
  t('The following NEW packages will be installed:','',150);
  t('  '+PKGS.slice(0,8).join(' '),'tm-hk-dim',200);
  t('','');
  PKGS.forEach((p,i)=>t(`Get:${i+1} https://mirror.vm.local/pool/main ${p} ${rand(1,9)}.${rand(0,9)}.${rand(0,20)} [${rand(40,4800)} kB]`,'tm-hk-dim'));
  t('','');
  ['payload.bin','vm-core.tar.gz','keyring.pkg'].forEach(b=>L.push({bar:b}));
  t('','');
  PKGS.forEach(p=>t(`Unpacking ${p} (${rand(1,9)}.${rand(0,9)}.${rand(0,20)}-${rand(1,4)}) ...`,'tm-hk-dim'));
  PKGS.forEach(p=>t(`Setting up ${p} (${rand(1,9)}.${rand(0,9)}.${rand(0,20)}-${rand(1,4)}) ...`,''));
  t('Processing triggers for vm-core (2.0.26) ...','tm-hk-dim',300);
  t('','');
  for(let i=1;i<=32;i++){const p=Math.min(100,Math.round(i/32*100));t(`[${String(p).padStart(3)}%] Building C object src/${pick(FILES)}.c.o`,'tm-hk-dim',rand(14,50))}
  t('[100%] Linking C executable vm-core','tm-hk-ok',300);
  t('','');
  for(let i=0;i<26;i++)t(`${addr()}  ${hex(16)}  |${ascii(16)}|`,'tm-hk-dim',rand(10,35));
  t('','');
  t('[ OK ] 128 modules loaded','tm-hk-ok',200);
  t('[ OK ] Shell hook attached','tm-hk-ok',200);
  t('Injecting payload ...','',500);
  t('[ OK ] Payload delivered','tm-hk-ok',300);
  t('','');
  t('Operation complete.','tm-hk-hi',600);
  return L;
}

const MSG_Y="Sorry im a good person, i dont need anyone's info nor ill ever hack anyone for fun...dont hack ok? its unethical just have fun and enjoy ur peace ok?";
const MSG_N="then why the heck you typed the cmd to hack, i mean yeah i wanted you type so that i can show you this cool stuff i made...anyways dont hack anyone ok? its unethical just enjoy ur peace";

const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let cssReady=null,active=false;
function loadCss(){
  if(cssReady)return cssReady;
  cssReady=new Promise(ok=>{
    const l=document.createElement('link');
    l.id='tm-hk-css';l.rel='stylesheet';l.href=new URL('./hack.css',import.meta.url).href;
    l.addEventListener('load',ok);l.addEventListener('error',ok);setTimeout(ok,2000);
    document.head.appendChild(l);
  });
  return cssReady;
}

export async function startHack(R,onClose){
  if(active)return;
  active=true;await loadCss();

  const sp=parseFloat(getComputedStyle(R).getPropertyValue('--tm-speed'))||1,T=ms=>Math.max(1,Math.round(ms/sp));
  R.insertAdjacentHTML('beforeend',`<div class="tm-hk" role="dialog" aria-label="Terminal" tabindex="-1">
    <i class="tm-hk-c tm-hk-tl"></i><i class="tm-hk-c tm-hk-tr"></i><i class="tm-hk-c tm-hk-bl"></i><i class="tm-hk-c tm-hk-br"></i>
    <div class="tm-hk-hud tm-hk-h1">VOIDMONK // REMOTE SHELL</div>
    <div class="tm-hk-hud tm-hk-h2">SESSION // ACTIVE</div>
    <div class="tm-hk-hud tm-hk-h3">ESC TO EXIT</div>
    <button class="tm-btn tm-btn-in tm-hk-close" type="button"><i class="tm-tick"></i><span>CLOSE</span><i class="tm-tail"></i></button>
    <div class="tm-hk-win">
      <div class="tm-hk-title">C:\\VOIDMONK\\SYSTEM32\\CMD.EXE</div>
      <div class="tm-hk-out" aria-live="off"></div>
    </div>
  </div>`);
  const H=R.lastElementChild,win=H.querySelector('.tm-hk-win'),out=H.querySelector('.tm-hk-out');
  let dead=false,closing=false;
  const wait=ms=>new Promise((ok,no)=>setTimeout(()=>dead?no(CANCEL):ok(),ms));
  const scroll=()=>{out.scrollTop=out.scrollHeight};

  function line(text,cls){
    const d=document.createElement('div');d.className='tm-hk-l'+(cls?' '+cls:'');d.textContent=text||'';
    out.appendChild(d);while(out.children.length>400)out.removeChild(out.firstElementChild);scroll();return d;
  }
  function promptRow(){
    const d=document.createElement('div');d.className='tm-hk-l tm-hk-pr';
    d.innerHTML='<span class="tm-hk-ps">VM C:\\Users&gt;</span> <span class="tm-hk-ty"></span><i class="tm-hk-cur"></i>';
    out.appendChild(d);scroll();return d;
  }
  async function type(el,text,ms){
    for(const ch of text){el.textContent+=ch;scroll();await wait(T(ms)+rand(0,Math.round(T(ms)*.6)))}
  }
  const bar=(label,p)=>`${label.padEnd(18)} [${'#'.repeat(Math.round(p*.24)).padEnd(24,'-')}] ${String(p).padStart(3)}%`;

  function ask(){
    return new Promise(ok=>{
      const row=promptRow();row.querySelector('.tm-hk-cur').remove();
      const inp=document.createElement('input');
      inp.className='tm-hk-in';inp.maxLength=12;inp.autocomplete='off';inp.spellcheck=false;inp.setAttribute('autocapitalize','off');inp.setAttribute('aria-label','Answer y or n');
      row.appendChild(inp);inp.focus();scroll();
      inp.addEventListener('keydown',e=>{
        if(e.key!=='Enter')return;
        const v=inp.value;row.querySelector('.tm-hk-ty').textContent=v;inp.remove();ok(v);
      });
    });
  }
  win.addEventListener('click',()=>{const i=out.querySelector('.tm-hk-in');if(i)i.focus()});

  const onKey=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}};
  document.addEventListener('keydown',onKey,true);
  H.querySelector('.tm-hk-close').addEventListener('click',close);
  function close(){
    if(closing)return;closing=true;dead=true;
    document.removeEventListener('keydown',onKey,true);
    H.classList.add('tm-hk-out-anim');
    setTimeout(()=>{H.remove();active=false;onClose&&onClose()},reduce?0:T(320));
  }
  H.focus({preventScroll:true});

  try{
    await wait(T(900));
    line('VoidMonk Shell [Version 2.0.26]','tm-hk-dim');
    line('(c) VoidMonk. All rights reserved.','tm-hk-dim');
    line('');
    const row=promptRow();
    await wait(T(800));
    await type(row.querySelector('.tm-hk-ty'),'hack',150);   /* "hack" types itself */
    await wait(T(450));
    row.querySelector('.tm-hk-cur').remove();
    await wait(T(300));

    for(const s of makeStream()){
      if(s.bar){
        const el=line('','tm-hk-dim');
        for(let p=0;p<100;p+=rand(5,16)){el.textContent=bar(s.bar,p);scroll();await wait(T(rand(30,70)))}
        el.textContent=bar(s.bar,100)+'  done';
      }else line(s.t,s.c);
      await wait(T(s.d??rand(14,60)));
    }

    await wait(T(700));
    line('');
    const q=line('');
    await type(q,'you sure you want me to hack your system? y/n',26);

    let ans='';
    for(;;){
      const a=(await ask()).trim().toLowerCase();
      if(a==='y'||a==='yes'){ans='y';break}
      if(a==='n'||a==='no'){ans='n';break}
      line('type y or n','tm-hk-hi');
    }
    await wait(T(500));
    line('');
    await type(line(''),ans==='y'?MSG_Y:MSG_N,24);
    await wait(T(700));
    line('');
    promptRow();
  }catch(e){if(e!==CANCEL)console.error(e)}
}