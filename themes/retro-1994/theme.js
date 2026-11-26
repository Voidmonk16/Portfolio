import {loadContent} from '../../core/content.js';
import {go as gotoTheme} from '../../core/router.js';
import {HOST,esc,buildSite,buildFS} from './render.js';
import {makeShell} from './commands.js';

const BASE=new URL('./',import.meta.url);
const loadCss=(id,href)=>new Promise(ok=>{
  if(document.getElementById(id))return ok();
  const l=document.createElement('link');l.id=id;l.rel='stylesheet';l.href=new URL(href,BASE).href;
  l.onload=l.onerror=()=>ok();document.head.appendChild(l);setTimeout(ok,2000);
});
const MENU='<main id="menu"><section class="menu-panel"><div class="menu-stamp">VOIDMONK PRESENTS</div><h1>VooM</h1><p class="menu-sub">ONE LEVEL \u00b7 ONE LAST HOPE</p><button id="play-voom" type="button">PLAY</button><p class="menu-foot"><strong>W A S D</strong> MOVE &nbsp;\u00b7&nbsp; <strong>ARROWS / MOUSE</strong> TURN<br><strong>CLICK / CTRL / F</strong> FIRE &nbsp;\u00b7&nbsp; <strong>E / SPACE</strong> USE<br><strong>ESC</strong> EXIT TO DESKTOP</p></section></main>';
const GROUPS=[
  ['VoidMonk',[['About Me','i','ic-a',['ns','about']],['Projects','P','ic-a',['ns','projects']],['WIP','W','ic-a',['ns','wip']],['Skills','S','ic-a',['ns','skills']],['Contact','@','ic-a',['ns','contact']]]],
  ['Main',[['Netscape','N','ic-n',['ns']],['File Manager','FM','ic-f',['fm']],['MS-DOS Prompt','C:\\&gt;','ic-d',['dos']],['Task List','TL','ic-t',['tl']],['Windows Setup','SU','ic-f',['setup']]]],
  ['Accessories',[['Notepad','&equiv;','ic-t',['notepad']]]],
  ['Games',[['VooM','V','ic-v',['voom']]]]
];

export async function mount(root,{mode='free'}={}){
  await loadCss('rt-theme-css','theme.css');
  let data;
  try{data=await loadContent()}catch(e){console.warn('retro-1994: content unavailable',e);data={index:{folders:[]},items:{}}}
  const SITE=buildSite(data),FS=buildFS(data);
  root.innerHTML='<div class="rt-root" data-mode="'+esc(mode)+'"><div id="desk"><div id="minis"></div><button class="pi dsk" type="button" data-k="voom"><span class="ic ic-v">V</span><span class="lb">VooM</span></button></div></div>';
  const R=root.firstElementChild,$=(s,r=R)=>r.querySelector(s),desk=$('#desk'),minis=$('#minis'),wins={};
  let S=1,Z=10,game=null;const offs=[];
  const on=(t,e,f,o)=>{t.addEventListener(e,f,o);offs.push(()=>t.removeEventListener(e,f,o))};
  const fit=()=>{S=innerWidth<700?1:Math.max(1,Math.min(2,Math.floor(Math.min(innerWidth/800,innerHeight/600)*4)/4));R.style.setProperty('--s',S)};
  fit();on(window,'resize',fit);
  const coarse=()=>matchMedia('(pointer:coarse)').matches;
  const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};

  function dlg({t,m='',b=[['OK']],f=[],cls=''}){
    const o=document.createElement('div');o.className='modal';
    o.innerHTML=`<div class="win on dlg ${cls}"><div class="tb"><span class="tt">${esc(t)}</span></div><div class="cl"><div class="mg"><span class="ai">!</span><div class="dm">${m}</div></div>${f.map(([l,ty],i)=>`<label class="df">${esc(l)}<input data-i="${i}" type="${ty||'text'}"></label>`).join('')}<div class="dbtns">${b.map(([l],i)=>`<button class="b${i?'':' def'}" data-i="${i}" type="button">${esc(l)}</button>`).join('')}</div></div></div>`;
    o.onclick=e=>{const bt=e.target.closest('.dbtns .b');if(!bt)return;const fn=b[+bt.dataset.i][1],vals=[...o.querySelectorAll('input')].map(i=>i.value),sel=o.querySelector('select');const sv=sel?sel.value:null;o.remove();fn&&fn(vals,sv)};
    o.onkeydown=e=>{if(e.key==='Escape')o.remove();else if(e.key==='Enter'&&e.target.tagName!=='TEXTAREA'){e.preventDefault();$('.def',o).click()}};
    desk.append(o);(o.querySelector('input')||o.querySelector('.def')).focus();return o;
  }
  const alertBox=(t,m,cb)=>dlg({t,m,b:[['OK',cb]]});
  const na=()=>alertBox('Windows','This command is not available in this version.');
  const stub=names=>names.map(n=>[n,na]);
  function closePop(){document.querySelectorAll('.rt-root .pop').forEach(p=>p.remove())}
  on(document,'pointerdown',e=>{if(!e.target.closest('.pop'))closePop()},true);
  function pop(anchor,items){
    closePop();const p=document.createElement('div');p.className='pop';
    items.forEach(([l,f])=>{
      if(l==='-'){p.append(document.createElement('hr'));return}
      const d=document.createElement('div');d.textContent=l;d.onclick=e=>{e.stopPropagation();closePop();f&&f()};p.append(d)});
    anchor.append(p);
  }
  function authDlg(name){
    dlg({t:'Username and Password Required',m:`Enter username for <b>${esc(String(name).toUpperCase())}</b> at ${HOST}:`,f:[['User ID:'],['Password:','password']],b:[['OK',()=>alertBox('Netscape','Authorization failed.<br>Access to this file is restricted.')],['Cancel']]});
  }

  function focus(id){Object.values(wins).forEach(w=>w.el.classList.remove('on'));const w=wins[id];if(w){w.el.classList.add('on');w.el.style.zIndex=++Z}}
  function show(id){const w=wins[id];if(!w)return;w.el.classList.remove('hid');w.mini&&w.mini.remove();w.mini=null;focus(id)}
  function close(id){
    if(id==='pm'){exitWindows();return}
    const w=wins[id];if(!w)return;w.el.remove();w.mini&&w.mini.remove();delete wins[id];
    const next=Object.keys(wins).filter(k=>!wins[k].mini).pop();next&&focus(next);
  }
  function minimize(id){
    const w=wins[id];if(!w||w.mini)return;w.el.classList.add('hid');
    const b=document.createElement('button');b.className='pi';b.innerHTML=`<span class="ic ${w.o.cls}">${w.o.ic}</span><span class="lb">${w.o.short}</span>`;
    b.ondblclick=()=>show(id);b.onclick=()=>{if(coarse())show(id)};b.onkeydown=e=>{if(e.key==='Enter')show(id)};
    minis.append(b);w.mini=b;
    const next=Object.keys(wins).filter(k=>!wins[k].mini).pop();next&&focus(next);
  }
  function mk(id,o,init){
    if(wins[id]){show(id);return wins[id]}
    const el=document.createElement('div');el.className='win'+(o.max?' max':'');
    el.style.cssText=`left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px`;
    el.innerHTML=`<div class="tb"><span class="sb" tabindex="0"></span><span class="tt">${o.title}</span><span class="bt mn">&#9660;</span><span class="bt mx">&#9650;</span></div><div class="mb"></div><div class="cl"></div>`;
    const w=wins[id]={el,o,mini:null};
    w.title=t=>$('.tt',el).textContent=t;
    w.menu=m=>{const mb=$('.mb',el);mb.innerHTML='';Object.entries(m).forEach(([n,items])=>{
      const s=document.createElement('span');s.className='mi';s.textContent=n;
      s.onclick=()=>{if($('.pop',s)){closePop();return}pop(s,typeof items==='function'?items():items)};mb.append(s)})};
    const sb=$('.sb',el);
    sb.onclick=()=>pop(sb,[['Restore',()=>el.classList.remove('max')],['Minimize',()=>minimize(id)],['Maximize',()=>el.classList.add('max')],['-'],['Close',()=>close(id)]]);
    sb.ondblclick=()=>close(id);
    $('.mn',el).onclick=()=>minimize(id);
    $('.mx',el).onclick=()=>el.classList.toggle('max');
    $('.tt',el).ondblclick=()=>el.classList.toggle('max');
    el.addEventListener('pointerdown',()=>focus(id));
    $('.tb',el).addEventListener('pointerdown',e=>{
      if(e.target.closest('.bt,.sb')||el.classList.contains('max')||innerWidth<700)return;
      const sx=e.clientX,sy=e.clientY,ox=el.offsetLeft,oy=el.offsetTop,t=e.currentTarget;t.setPointerCapture(e.pointerId);
      const mv=ev=>{el.style.left=(ox+(ev.clientX-sx)/S)+'px';el.style.top=Math.max(0,oy+(ev.clientY-sy)/S)+'px'};
      t.addEventListener('pointermove',mv);t.addEventListener('pointerup',()=>t.removeEventListener('pointermove',mv),{once:true});
    });
    desk.append(el);init(w,$('.cl',el));focus(id);return w;
  }

  function exitWindows(){dlg({t:'Exit Windows',m:'This will end your Windows session.',b:[['OK',toDOS],['Cancel']]})}
  function toDOS(){
    Object.keys(wins).forEach(k=>{if(k!=='pm')close(k)});
    const o=document.createElement('div');o.className='dosfull';R.append(o);desk.style.visibility='hidden';
    dosUI(o,true);
  }
  function taskList(){
    const ids=Object.keys(wins);
    dlg({t:'Task List',m:`<select class="sel" size="6">${ids.map(i=>`<option value="${i}">${wins[i].o.title}</option>`).join('')}</select>`,
      b:[['Switch To',(v,s)=>s&&show(s)],['End Task',(v,s)=>s&&s!=='pm'&&close(s)],['Cancel']]});
  }
  on(document,'keydown',e=>{if(e.ctrlKey&&e.key==='Escape'){e.preventDefault();taskList()}});
  on(desk,'dblclick',e=>{if(e.target===desk)taskList()});

  function openAct(a){
    if(!a)return;
    if(a.k==='nav')launch('ns',{go:a.key});else if(a.k==='app')launch(a.id);else if(a.k==='deny')authDlg(a.name);
  }
  const nodeText=n=>{
    if(n.act&&n.act.k==='nav'&&SITE.pages[n.act.key]){const t=document.createElement('div');t.innerHTML=SITE.pages[n.act.key].h;return t.textContent.replace(/\s+/g,' ').replace(/\. /g,'.\n')}
    return n.act&&n.act.k==='deny'?'Access denied.':n.n+': binary file';
  };

  const NAV_HELP=[
    'NAVIGATION',
    '  Program Manager   Double-click an icon to open it (one tap on touch screens).',
    '  Netscape          Click the underlined links. Back / Forward / Home are on the toolbar.',
    '                    Or type a page (home, about, projects, wip, skills, contact) in',
    '                    Location and press Enter.',
    '  File Manager      Browse C:\\PORTFOLIO. Double-click a file to open it.',
    '  Windows           Drag a title bar to move a window. The arrow buttons maximize or',
    '                    minimize it. Ctrl+Esc, or a double-click on the desktop, opens the',
    '                    Task List.',
    '  Switch theme      Windows Setup (Main group), or type SETUP in the MS-DOS Prompt.',
    '  Leave Windows     Program Manager > File > Exit Windows opens the full-screen DOS',
    '                    prompt. Type WIN there to come back, or EXIT for the terminal theme.',
    '',
    'COMMANDS (MS-DOS Prompt)'
  ];
  function helpDlg(){
    const sh=makeShell(FS,{cls(){},text:nodeText,act(){},exit(){},theme(){}});
    const txt=[...NAV_HELP,...sh.run('help').slice(1)].join('\n');
    dlg({t:'Help Contents',m:`<textarea class="src" readonly>${esc(txt)}</textarea>`,cls:'wide'});
  }
  const THEMES=[['terminal','Terminal'],['medieval','Medieval'],['ai-chat','AI Chat']];
  function restartTo(id){
    const o=document.createElement('div');o.className='dosfull';o.innerHTML='<div class="dos">Starting Windows...</div>';R.append(o);
    setTimeout(()=>gotoTheme(id),matchMedia('(prefers-reduced-motion:reduce)').matches?0:1200);
  }
  function setupDlg(){
    dlg({t:'Windows Setup',m:`Display:<br><select class="sel" size="3">${THEMES.map(([v,l],i)=>`<option value="${v}"${i?'':' selected'}>${l}</option>`).join('')}</select>`,
      b:[['OK',(v,sv)=>{if(sv)dlg({t:'Windows Setup',m:'To complete this change you must restart Windows.<br>Do you want to restart now?',b:[['Restart Windows',()=>restartTo(sv)],['Return to Windows']]})}],['Cancel']]});
  }

  function ns(w,cl,arg){
    cl.innerHTML=`<div class="ns"><div class="tools">${['Back','Forward','Home','Reload','Open','Print','Find','Stop'].map(b=>`<button class="b" data-b="${b}">${b}</button>`).join('')}<span class="thr">N</span></div>
    <div class="loc"><b>Location:</b><input spellcheck="false" aria-label="Location"></div>
    <div class="dir">${["What's Cool!",'Handbook','Net Search','Net Directory','Newsgroups'].map(b=>`<button class="b" data-d="${b}">${b}</button>`).join('')}</div>
    <div class="view"><div class="doc"></div></div>
    <div class="stat"><span class="st"></span><i class="pg"><u></u></i></div></div>`;
    const q=s=>$(s,cl),box=cl.firstChild,doc=q('.doc'),view=q('.view'),st=q('.st'),loc=q('input'),pg=q('.pg u'),H=[],seen=new Set;let i=-1,T=[],cur='home';
    const page=k=>SITE.pages[k]||SITE.pages.nf,url=k=>'http://'+HOST+(k==='home'?'/':'/'+k+'.html');
    const say=t=>st.textContent=t,busy=f=>box.classList.toggle('busy',f),calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
    function render(k){
      cur=k;doc.innerHTML=page(k).h;w.title('Netscape - ['+page(k).t+']');seen.add(k);
      doc.querySelectorAll('a[href^="#/"]').forEach(a=>{if(seen.has(a.getAttribute('href').slice(2)))a.classList.add('v')});
      doc.classList.remove('rv');void doc.offsetWidth;doc.classList.add('rv');view.scrollTop=0;
    }
    function nav(k,push=true){
      T.forEach(clearTimeout);T=[];
      if(push){H.splice(i+1);H.push(k);i=H.length-1}
      loc.value=url(k);busy(true);const d=calm()?0:1,step=(ms,f)=>T.push(setTimeout(f,ms*d));
      say('Looking up host '+HOST+'...');pg.style.width='10%';
      step(300,()=>{say('Host contacted. Waiting for reply...');pg.style.width='35%'});
      step(750,()=>{render(k);say('Transferring document...');pg.style.width='75%'});
      step(1300,()=>{say('Document: Done.');pg.style.width='0';busy(false)});
    }
    const go=n=>{const j=i+n;if(j>=0&&j<H.length){i=j;nav(H[i],false)}};
    const bms=()=>{try{return JSON.parse(store('rt.bm')||'[]')}catch(e){return[]}};
    const onHost=u=>u.replace(/^https?:\/\/[^/]*\/?/,'').replace(/\.html?$/,'')||'home';
    cl.onclick=e=>{
      const b=e.target.closest('button[data-b],button[data-d]');
      if(b){const n=b.dataset.b,d=b.dataset.d;
        if(n==='Back')go(-1);else if(n==='Forward')go(1);else if(n==='Home')nav('home');else if(n==='Reload')nav(cur,false);
        else if(n==='Open')loc.focus();else if(n==='Print')printIt();else if(n==='Find')findIt();
        else if(n==='Stop'){T.forEach(clearTimeout);busy(false);pg.style.width='0';say('Transfer interrupted!')}
        else if(d==="What's Cool!")nav('cool');else if(d==='Handbook')handbook();else alertBox('Netscape','This directory is not available right now.');
        return}
      const a=e.target.closest('.doc a');if(!a)return;
      const h=a.getAttribute('href');
      if(h.startsWith('#/')){e.preventDefault();nav(h.slice(2)||'home')}
      else if(h.startsWith('#app:')){e.preventDefault();launch(h.slice(5))}
      else if(a.dataset.ext){e.preventDefault();const u=a.dataset.ext;if(/^(https?:|[\w./-]+$)/.test(u))window.open(u,'_blank','noopener')}
      else if(a.dataset.auth){e.preventDefault();authDlg(a.dataset.auth)}
    };
    cl.onmouseover=e=>{const a=e.target.closest('.doc a');if(a){const h=a.getAttribute('href');say(h.startsWith('#/')?url(h.slice(2)):a.dataset.ext||a.dataset.auth?'http://'+HOST+'/restricted/':h.startsWith('#app:')?'file:///C:/WINDOWS/'+h.slice(5)+'.exe':h)}};
    cl.onmouseout=e=>{if(e.target.closest('.doc a')&&!box.classList.contains('busy'))say('Document: Done.')};
    cl.addEventListener('submit',e=>{e.preventDefault();const f=e.target;
      if(f.dataset.mail!==undefined){const v=Object.fromEntries(new FormData(f));
        if(!f.dataset.mail)return alertBox('Netscape','No e-mail address is listed yet.');
        location.href='mailto:'+f.dataset.mail+'?subject='+encodeURIComponent(v.subject||'Hello')+'&body='+encodeURIComponent((v.message||'')+'\n\n'+(v.name||''));
        alertBox('Netscape','Your mail program should open now.<br>If it does not, write to '+esc(f.dataset.mail)+'.')}});
    loc.onkeydown=e=>{if(e.key==='Enter')nav(onHost(loc.value.trim()))};
    function printIt(){alertBox('Print','Printing "'+esc(page(cur).t)+'" to LPT1: ...<br>(No printer is attached.)')}
    function findIt(){dlg({t:'Find',m:'Find what:',f:[['']],b:[['Find Next',v=>{if(v[0]&&!(window.find&&window.find(v[0])))alertBox('Find','Cannot find "'+esc(v[0])+'".')}],['Cancel']]})}
    function handbook(){helpDlg()}
    function src(){dlg({t:'Document Source',m:`<textarea class="src" readonly>${esc(doc.innerHTML)}</textarea>`,cls:'wide'})}
    const toggle=c=>()=>box.classList.toggle(c);
    const chk=(c,l)=>[(box.classList.contains(c)?'':'\u2713 ')+l,toggle(c)];
    w.menu({
      File:[['Open Location...',()=>loc.focus()],['Print...',printIt],['-'],['Exit',()=>close('ns')]],
      Edit:[['Copy',()=>{const s=getSelection().toString();s&&navigator.clipboard&&navigator.clipboard.writeText(s)}],['Select All',()=>{const r=document.createRange();r.selectNodeContents(doc);const s=getSelection();s.removeAllRanges();s.addRange(r)}],['Find...',findIt]],
      View:[['Reload',()=>nav(cur,false)],['Document Source...',src]],
      Go:()=>[['Back',()=>go(-1)],['Forward',()=>go(1)],['Home',()=>nav('home')],['-'],...[...new Set(H)].slice(-8).reverse().map(k=>[page(k).t,()=>nav(k)])],
      Bookmarks:()=>[['Add Bookmark',()=>{const b=bms();if(!b.includes(cur))b.push(cur);store('rt.bm',JSON.stringify(b))}],['-'],...['home','about','projects','wip','skills','contact'].concat(bms()).filter((k,j,a)=>SITE.pages[k]&&a.indexOf(k)===j).map(k=>[page(k).t,()=>nav(k)])],
      Options:()=>[chk('no-tools','Show Toolbar'),chk('no-loc','Show Location'),chk('no-dir','Show Directory Buttons'),['-'],['Preferences...',()=>alertBox('Preferences','Netscape is configured for a 28.8 Kbps modem.')]],
      Directory:[["What's Cool!",()=>nav('cool')],['Handbook',handbook]],
      Help:[['Handbook',handbook],['About Netscape...',()=>alertBox('About Netscape','Netscape Navigator 1.1N<br>Copyright &copy; 1994 Netscape Communications Corp.')]]
    });
    w.api={nav};
    nav(arg&&arg.go||'home');
  }

  function notepad(w,cl){
    cl.innerHTML='<textarea class="nt" spellcheck="false"></textarea>';const t=$('.nt',cl);
    t.value=store('rt.notes')??('NOTES.TXT\r\n\r\nThis file is saved in your browser.\r\n');
    t.oninput=()=>store('rt.notes',t.value);
    w.menu({File:[['New',()=>{t.value='';t.oninput()}],['Exit',()=>close('notepad')]],
      Edit:[['Select All',()=>{t.focus();t.select()}],['Time/Date',()=>{t.setRangeText(new Date().toLocaleString(),t.selectionStart,t.selectionEnd,'end');t.oninput()}]],
      Search:[['Find...',()=>dlg({t:'Find',m:'Find what:',f:[['']],b:[['Find Next',v=>{const k=t.value.toLowerCase().indexOf((v[0]||'').toLowerCase(),t.selectionEnd);if(k<0||!v[0])return alertBox('Notepad','Cannot find "'+esc(v[0])+'".');t.focus();t.setSelectionRange(k,k+v[0].length)}],['Cancel']]})]],
      Help:[['About Notepad...',()=>alertBox('About Notepad','Microsoft Notepad 3.1')]]});
  }
  function fm(w,cl){
    cl.innerHTML='<div class="fm"><div class="fmt"></div><div class="fml"></div></div><div class="stat"><span class="st">C:\\</span></div>';
    const tr=$('.fmt',cl),ls=$('.fml',cl),st=$('.st',cl),byId={};let cur=FS,sel=null,path=[FS];
    const reg=n=>{byId[n.id]=n;(n.c||[]).forEach(reg)};reg(FS);
    const tnode=(n,d)=>`<div class="fn${n===cur?' on':''}" data-id="${n.id}" style="padding-left:${2+d*14}px"><i class="ico"></i>${esc(n.n)}</div>`+n.c.filter(x=>x.t==='d').map(x=>tnode(x,d+1)).join('');
    function draw(){
      tr.innerHTML=tnode(FS,0);
      ls.innerHTML=cur.c.map(x=>`<div class="fr${x===sel?' on':''}" data-id="${x.id}"><i class="ico ${x.t==='f'?'f':''}"></i><span class="nm">${esc(x.n)}</span><span class="sz">${x.t==='f'?x.size:''}</span><span class="in">${esc(x.info||'')}</span></div>`).join('')||'<div class="fr">(empty)</div>';
      st.textContent=(sel&&sel.info?sel.n+': '+sel.info:cur.c.length+' item(s)')+'   '+(cur===FS?'C:\\':'C:\\...\\'+cur.n);
    }
    tr.onclick=e=>{const r=e.target.closest('.fn');if(r){cur=byId[r.dataset.id];sel=null;draw()}};
    ls.onclick=e=>{const r=e.target.closest('.fr[data-id]');if(r){sel=byId[r.dataset.id];draw()}};
    ls.ondblclick=e=>{const r=e.target.closest('.fr[data-id]');if(!r)return;const n=byId[r.dataset.id];if(n.t==='d'){cur=n;sel=null;draw()}else openAct(n.act)};
    ls.onkeydown=e=>{if(e.key==='Enter'&&sel)sel.t==='d'?(cur=sel,sel=null,draw()):openAct(sel.act)};
    draw();
    w.menu({File:[['Open',()=>{if(sel)sel.t==='d'?(cur=sel,sel=null,draw()):openAct(sel.act)}],['Run...',runDlg],['-'],['Exit',()=>close('fm')]],
      Disk:stub(['Copy Disk...','Format Disk...']),Tree:[['Expand All',draw]],View:stub(['Tree and Directory','Name','All File Details']),Options:stub(['Confirmation...','Font...']),Help:[['Help Contents',helpDlg],['-'],['About File Manager...',()=>alertBox('About File Manager','Microsoft Windows File Manager 3.1')]]});
  }
  function dosUI(el,full){
    const d=document.createElement('div');d.className='dos';el.append(d);
    let inp;
    const hooks={cls:()=>d.querySelectorAll('.l').forEach(x=>x.remove()),text:nodeText,
      act:a=>a&&a.k==='app'&&a.id==='voom'?playVoom(()=>inp.focus()):a&&a.k==='app'&&a.id==='setup'&&full?out('Type SETUP terminal, SETUP medieval or SETUP ai-chat.'):openAct(a),
      theme:id=>restartTo(id),
      exit:full?()=>gotoTheme('terminal'):()=>close('dos'),
      win:full?()=>{el.remove();desk.style.visibility=''}:null};
    const sh=makeShell(FS,hooks),row=document.createElement('div');
    row.innerHTML='<span class="pr"></span><input aria-label="DOS command" spellcheck="false" autocomplete="off">';d.append(row);
    inp=row.querySelector('input');const pr=row.querySelector('.pr');
    const out=t=>{const l=document.createElement('div');l.className='l';l.textContent=t;d.insertBefore(l,row)};
    out(full?'Microsoft(R) MS-DOS(R) Version 6.22':'Microsoft(R) MS-DOS(R) Version 6.22');
    out('    (C)Copyright Microsoft Corp 1981-1994.');out('');
    if(full){out('Type WIN to start Windows again, or EXIT to return to the terminal.');out('')}
    const upd=()=>{pr.textContent=sh.prompt()};upd();
    inp.onkeydown=async e=>{
      if(e.key!=='Enter')return;
      const v=inp.value;
      out(sh.prompt()+v);
      inp.value='';
      const res=await sh.run(v);
      (Array.isArray(res)?res:[]).forEach(out);
      upd();
      d.scrollTop=1e9;
    };
    el.onclick=()=>inp.focus();setTimeout(()=>inp.focus(),0);
  }
  function dosWin(w,cl){dosUI(cl,false);w.menu({File:[['Exit',()=>close('dos')]],Edit:stub(['Copy','Paste']),Settings:stub(['Font...']),Help:[['Help Contents',helpDlg]]})}

  const APPS={
    ns:{title:'Netscape',short:'Netscape',ic:'N',cls:'ic-n',x:30,y:24,w:600,h:400,max:true,init:ns},
    notepad:{title:'Notepad - NOTES.TXT',short:'Notepad',ic:'&equiv;',cls:'ic-t',x:130,y:80,w:360,h:260,init:notepad},
    fm:{title:'File Manager',short:'File Manager',ic:'FM',cls:'ic-f',x:60,y:40,w:480,h:300,init:fm},
    dos:{title:'MS-DOS Prompt',short:'MS-DOS Prompt',ic:'C:\\&gt;',cls:'ic-d',x:70,y:60,w:520,h:300,init:dosWin}
  };
  function launch(k,arg){
    if(k==='voom')return playVoom();
    if(k==='tl')return taskList();
    if(k==='setup')return setupDlg();
    const A=APPS[k];if(!A)return alertBox('Program Manager','Cannot find '+esc(String(k).toUpperCase())+'.EXE');
    const had=!!wins[k],w=mk(k,A,(w,cl)=>A.init(w,cl,arg));
    if(had&&arg&&arg.go&&w.api)w.api.nav(arg.go);
  }
  const act=a=>a[0]==='ns'?launch('ns',a[1]?{go:a[1]}:null):launch(a[0]);
  function runDlg(){
    dlg({t:'Run',m:'Command Line:',f:[['']],b:[['OK',v=>{
      const c=(v[0]||'').trim().toLowerCase().replace(/\.exe$/,'');if(!c)return;
      const map={voom:'voom',doom:'voom',netscape:'ns',ns:'ns',notepad:'notepad',setup:'setup',winfile:'fm',command:'dos',cmd:'dos','msdos':'dos',taskman:'tl'};
      map[c]?launch(map[c]):alertBox('Run','Cannot find file '+esc(v[0])+' (or one of its components). Make sure the path and filename are correct.')}],['Cancel']]});
  }
  function pm(w,cl){
    cl.innerHTML='<div class="grps">'+GROUPS.map(([n,L],gi)=>`<div class="grp"><div class="tb"><span class="tt">${n}</span></div><div class="icons">${L.map(([l,g,c],i)=>`<button class="pi" type="button" data-g="${gi}" data-i="${i}"><span class="ic ${c}">${g}</span><span class="lb">${l}</span></button>`).join('')}</div></div>`).join('')+'</div>';
    cl.querySelectorAll('.pi').forEach(b=>{const go=()=>act(GROUPS[b.dataset.g][1][b.dataset.i][3]);
      b.ondblclick=go;b.onclick=()=>{if(coarse())go()};b.onkeydown=e=>{if(e.key==='Enter')go()}});
    w.menu({File:[['New...',na],['Run...',runDlg],['Windows Setup...',setupDlg],['-'],['Exit Windows...',exitWindows]],Options:stub(['Auto Arrange','Minimize on Use','Save Settings on Exit']),Window:stub(['Cascade','Tile']),Help:[['Help Contents',helpDlg],['-'],['About Program Manager...',()=>alertBox('About Program Manager','Microsoft Windows 3.1<br>Running in 386 Enhanced Mode')]]});
  }
  const deskIcon=$('.dsk');
  deskIcon.ondblclick=()=>playVoom();deskIcon.onclick=()=>{if(coarse())playVoom()};deskIcon.onkeydown=e=>{if(e.key==='Enter')playVoom()};

  async function playVoom(done){
    if(game)return;
    if(coarse()){alertBox('VOOM.EXE','VooM needs a keyboard.');done&&done();return}
    await loadCss('rt-voom-css','games/voom.css');
    const {VoidGame}=await import('./games/voom.js');
    if(game)return;
    const L=document.createElement('div');L.id='voom';L.style.cssText='position:fixed;inset:0;z-index:9000;background:#000';
    document.body.append(L);R.style.visibility='hidden';
    if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
    let inst=null;
    const esc2=e=>{if(e.code==='Escape'){e.preventDefault();bye()}};
    const kill=()=>{document.removeEventListener('keydown',esc2,true);inst&&inst.stop&&inst.stop();L.remove();R.style.visibility='';game=null};
    function bye(){kill();done&&done()}
    game={kill};
    function menu(){
      L.innerHTML=MENU;document.addEventListener('keydown',esc2,true);
      const b=L.querySelector('#play-voom');b.focus();
      b.onclick=()=>{document.removeEventListener('keydown',esc2,true);L.innerHTML='';inst=VoidGame.start(L,menu,1)};
    }
    menu();
  }

  mk('pm',{title:'Program Manager',short:'Program Manager',ic:'PM',cls:'ic-f',x:20,y:20,w:520,h:360},pm);
  launch('ns',{go:'home'});

  return function unmount(){offs.forEach(f=>f());closePop();if(game)game.kill()};
}