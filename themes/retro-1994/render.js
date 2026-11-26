
export const HOST='voidmonk.example';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fmt=s=>esc(s).replace(/\[#(\d+)\]/g,(m,n)=>`<span class="rt-red" style="width:${(n*.55).toFixed(1)}em"></span>`);
const okUrl=s=>/^https?:\/\//.test(s||'');
const isVid=s=>/\.(mp4|webm|mov)(\?|$)/i.test(s||'');

const paras=a=>(a||[]).map(p=>p.startsWith('# ')?`<h3>${esc(p.slice(2))}</h3>`:p.startsWith('> ')?`<blockquote>${fmt(p.slice(2))}</blockquote>`:`<p>${fmt(p)}</p>`).join('');
const dl=rows=>`<dl>${(rows||[]).map(([h,b])=>`<dt><b>${fmt(h)}</b><dd>${fmt(b)}`).join('')}</dl>`;
const tree=(nodes,ext)=>`<ul>${nodes.map(x=>typeof x==='string'?`<li>${esc(x.includes('.')?x:x+(ext||''))}`:x.b!=null?`<li><span class="rt-red" style="width:${(x.b*.55).toFixed(1)}em"></span>`:`<li><b>${esc(x.d)}/</b>${x.n!=null?` (${x.n} file${x.n===1?'':'s'})`:''}${x.c?tree(x.c,ext):''}`).join('')}</ul>`;
const releases=a=>a.map(x=>`<h3>${esc(x.v)}${x.title?' - '+esc(x.title):''}</h3><p>${esc(x.date||'')}${x.status?' ['+esc(x.status)+']':''}</p>${x.notes?`<ul>${x.notes.map(n=>`<li>${fmt(n)}`).join('')}</ul>`:''}`).join('');
const KIND={
  prose:p=>paras(p.paras),
  points:p=>dl(p.items)+(p.foot?`<p><i>${fmt(p.foot)}</i>`:''),
  steps:p=>dl(p.items)+(p.foot?`<p><i>${fmt(p.foot)}</i>`:''),
  releases:p=>releases(p.items||[]),
  tree:p=>(p.intro?`<p>${fmt(p.intro)}`:'')+tree(p.tree||[],p.ext),
  locked:p=>`<p><b>${esc(p.title)}</b> <i>[${esc(p.chip||'LOCKED')}]</i></p><p>${fmt(p.text)}</p>`
};

export function buildSite(d){
  const idx=d.index||{folders:[]},items=d.items||{},ab=d.about,sk=d.skills,ct=d.contact||{};
  const fol=k=>idx.folders.find(f=>f.key===k)||{items:[]};
  const sec={};[['nf-projects','projects'],['nf-wip','wip']].forEach(([k,s])=>fol(k).items.forEach(e=>{sec[e.name]=s}));
  const T=n=>(items[n]&&items[n].title)||String(n).replace(/-/g,' ').toUpperCase();
  const name=ct.name||'VoidMonk',handle=ct.handle||'VoidMonk',email=ct.email||'';
  const lnk=n=>`<a href="#/${sec[n]||'projects'}/${n}">${esc(T(n))}</a>`;
  const foot=()=>`<hr><address><a href="#/home">Home</a> | <a href="#/about">About</a> | <a href="#/projects">Projects</a> | <a href="#/wip">WIP</a> | <a href="#/skills">Skills</a> | <a href="#/contact">Contact</a><br>Last modified: ${new Date().toDateString()}</address>`;
  const P={},add=(k,t,h)=>{P[k]={t,h:h+foot()}};

  const list=(key,fk,title,intro)=>{
    const rows=fol(fk).items.map(e=>{
      const has=e.page!==false&&items[e.name];
      const a=has?lnk(e.name):`<a href="#" data-auth="${esc(e.name)}">${esc(String(e.name).replace(/-/g,' ').toUpperCase())}</a>`;
      return `<dt>${a} <i>${esc(e.meta||'')}</i><dd>${esc(e.desc||'')}`;
    }).join('');
    add(key,title,`<h1>${esc(title)}</h1><p>${esc(intro)}</p><dl>${rows||'<dt>(nothing here yet)'}</dl>`);
  };
  list('projects','nf-projects','Projects','Click a name for the full page. Links marked as restricted ask for a password.');
  list('wip','nf-wip','Work in Progress','Not abandoned, just cooking.');

  const item=(s,e)=>{
    const dd=items[e.name];if(!dd)return;const key=`${s}/${e.name}`;let toc='';
    for(const g of dd.index||[]){
      let lis='';
      for(const it of g.i||[]){
        if(!it.p||it.p==='overview')continue;
        if(it.p==='link'){if(okUrl(it.href))lis+=`<li><a href="#" data-ext="${esc(it.href)}">${esc(it.t)}</a> (opens a new window)`;continue}
        const media=it.p==='media',sub=`${key}/${media?(it.k==='recordings'?'recordings':'screenshots'):it.p}`;
        let body;
        if(media){const ms=dd[it.k||'media']||[];
          body=ms.length?ms.map(m=>`<p>${m.src&&!isVid(m.src)?`<img src="${esc(m.src)}" alt="${esc(m.label)}">`:m.src?`<a href="#" data-ext="${esc(m.src)}">[video]</a>`:`<span class="img">[ ${esc(m.label)} ]</span>`}<br>${esc(m.label)}`).join(''):'<p>No files yet.';
        }else{const pg=(dd.pages||{})[it.p];if(!pg||!KIND[pg.kind])continue;body=KIND[pg.kind](pg)}
        if(!P[sub])add(sub,`${dd.title} - ${it.t}`,`<h1>${esc(it.t)}</h1><p><a href="#/${key}">&lt;&lt; Back to ${esc(dd.title)}</a></p>${body}`);
        lis+=`<li><a href="#/${sub}">${esc(it.t)}</a>`;
      }
      if(lis)toc+=`<h3>${esc(g.h)}</h3><ul>${lis}</ul>`;
    }
    const vers=(dd.versions||[]).length?`<h3>Versions</h3><ul>${dd.versions.map(v=>`<li><b>${esc(v.v)}</b> [${esc(v.status||'')}]: ${fmt(v.note)}`).join('')}</ul>`:'';
    add(key,dd.title,`<h1>${esc(dd.title)}</h1><address>${fmt(dd.subtitle)}</address><p>Status: <b>${esc(dd.status||'')}</b></p>${dl(dd.fields)}<p>${fmt(dd.description)}</p>${vers}<h2>Contents</h2>${toc||'<p>(no further pages)'}<p><a href="#/${s}">&lt;&lt; Back to ${s==='wip'?'Work in Progress':'Projects'}</a>`);
  };
  fol('nf-projects').items.forEach(e=>item('projects',e));
  fol('nf-wip').items.forEach(e=>item('wip',e));

  const intro=(ab&&ab.intro&&ab.intro.subtitle)||'Indie developer.';
  const nP=fol('nf-projects').items.length,nW=fol('nf-wip').items.length;
  add('home',`${handle}'s Home Page`,`<h1>${esc(handle)}'s Home Page</h1><p>Welcome to the World Wide Web page of <b>${esc(name)}</b>. ${esc(intro)}</p><h2>Menu</h2><ul><li><a href="#/about">About Me</a><li><a href="#/projects">My Projects</a> (${nP})<li><a href="#/wip">Work in Progress</a> (${nW})<li><a href="#/skills">Things I Know</a><li><a href="#/contact">Contact</a><li><a href="#/cool">What's Cool</a></ul>`);
  add('about','About Me',ab?`<h1>${esc((ab.intro&&ab.intro.title)||'About Me')}</h1>${ab.intro&&ab.intro.subtitle?`<address>${esc(ab.intro.subtitle)}</address>`:''}${paras(ab.intro&&ab.intro.paras)}${(ab.sections||[]).map(s=>`<h2>${esc(s.title)}</h2>${paras(s.paras)}`).join('')}${ab.facts&&ab.facts.length?`<h2>Quick facts</h2>${dl(ab.facts)}`:''}`:`<h1>About Me</h1><p>This page is still being written. (content/about.json was not found.)`);

  add('skills','Things I Know',sk?`<h1>Things I Know</h1><p>${esc(sk.intro||'')}</p>${(sk.categories||[]).map(c=>`<h2>${esc(c.title)}</h2><ul>${c.skills.map(s=>`<li><b>${esc(s.name)}</b>${(s.proof||[]).length?`<ul>${s.proof.map(p=>p.item?`<li>${lnk(p.item)}: ${fmt(p.note)}`:`<li>${esc(p.gallery)}: ${fmt(p.note)}`).join('')}</ul>`:''}`).join('')}</ul>`).join('')}${(sk.practices||[]).length?`<h2>How I work</h2><ul>${sk.practices.map(x=>`<li>${esc(x)}`).join('')}</ul>`:''}${sk.disclaimer?`<p><i>${esc(sk.disclaimer)}</i>`:''}`:`<h1>Things I Know</h1><p>No skills file found.`);

  const loc=ct.location||'',tz=ct.timezone||'',roles=(ct.roles||[]),links=ct.links||{},hire=ct.hire||{},resume=ct.resume||{};
  const workModes=(hire.workModes||[]).map(m=>esc(m)).join(', '),opps=(hire.opportunities||[]).map(m=>esc(m)).join(', '),interests=(hire.interests||[]).map(m=>esc(m)).join(', ');
  add('contact','Contact',`<h1>Contact</h1><pre>
 _______________________________________________
|                                               |
|   &#9608;&#9608; BUSINESS CARD &#9608;&#9608;                        |
|_______________________________________________|</pre><dl><dt>Name<dd>${esc(name)}<dt>Handle<dd>${esc(handle)}<dt>E-mail<dd>${email?`<a href="mailto:${esc(email)}">${esc(email)}</a>`:'(not listed)'}<dt>Location<dd>${esc(loc)}<dt>Timezone<dd>${esc(tz)}</dl>${roles.length?`<h2>Roles</h2><ul>${roles.map(r=>`<li>${esc(r)}`).join('')}</ul>`:''}<h2>Links</h2><ul>${links.linkedin?`<li><a href="#" data-ext="${esc(links.linkedin)}">LinkedIn</a> (opens a new window)`:''}\
${links.github?`<li><a href="#" data-ext="${esc(links.github)}">GitHub</a> (opens a new window)`:''}\
${links.googlePlay?`<li><a href="#" data-ext="${esc(links.googlePlay)}">Google Play</a> (opens a new window)`:''}</ul>${resume.href?`<p><a href="#" data-ext="${esc(resume.href)}">${esc(resume.label||'DOWNLOAD RESUME')}</a> (opens a new window)</p>`:''}<h2>Availability</h2><dl><dt>Status<dd><b>${esc((hire.status||'').toUpperCase())}</b><dt>Work Modes<dd>${workModes||'N/A'}<dt>Opportunities<dd>${opps||'N/A'}<dt>Interests<dd>${interests||'N/A'}</dl>`);
  const cool=[];Object.entries(items).forEach(([n,dd])=>(dd.index||[]).forEach(g=>(g.i||[]).forEach(it=>{if(it.p==='link'&&okUrl(it.href))cool.push(`<li><a href="#" data-ext="${esc(it.href)}">${esc(it.t)}</a> - ${esc(T(n))}`)})));
  add('cool',"What's Cool",`<h1>What's Cool</h1><p>Places on the Net related to my work.</p><ul>${cool.join('')||'<li>(none yet)'}</ul>`);
  add('gallery','Art Gallery',`<h1>Art Gallery</h1>${fol('nf-gallery').items.length?`<ul>${fol('nf-gallery').items.map(e=>`<li>${esc(e.name)}: ${esc(e.desc||'')}`).join('')}</ul>`:'<p>The gallery is empty. Logos, icons and artwork will be added here.'}`);
  add('nf','404 Not Found','<h1>404 Not Found</h1><p>The requested URL was not found on this server.');
  return{pages:P,sec};
}

export function buildFS(d){
  const idx=d.index||{folders:[]},items=d.items||{};let id=0;
  const dos=n=>{const s=String(n).toUpperCase().replace(/[^A-Z0-9]/g,'');return (s.length>8?s.slice(0,6)+'~1':s)||'FILE'};
  const dir=(n,c)=>({id:++id,n,t:'d',c});
  const file=(n,act,info,size)=>({id:++id,n,t:'f',act,info:info||'',size:size||1024});
  const secKey={'nf-about':'about','nf-projects':'projects','nf-wip':'wip','nf-contact':'contact','nf-gallery':'gallery'};
  const folders=idx.folders.map(f=>{
    const base=f.key==='nf-projects'?'projects':f.key==='nf-wip'?'wip':null;
    const dn=dos(f.title).slice(0,8)||'DIR';
    return dir(f.title==='ART GALLERY'?'ART_GALL':dn,f.items.map(e=>{
      const ok=e.page!==false&&items[e.name];
      const act=ok&&base?{k:'nav',key:`${base}/${e.name}`}:base?{k:'deny',name:e.name}:{k:'nav',key:secKey[f.key]||'home'};
      return file(dos(e.name)+'.HTM',act,e.meta,ok?JSON.stringify(items[e.name]).length:512);
    }));
  });
  const app=(n,idn,i)=>file(n,{k:'app',id:idn},i||'Program',65536);
  return dir('C:\\',[
    dir('PORTFOLIO',[file('INDEX.HTM',{k:'nav',key:'home'},'Home page'),file('SKILLS.HTM',{k:'nav',key:'skills'},'Things I know'),...folders]),
    dir('GAMES',[app('VOOM.EXE','voom','One level. One last hope.')]),
    dir('WINDOWS',[app('NETSCAPE.EXE','ns'),app('WINFILE.EXE','fm'),app('NOTEPAD.EXE','notepad'),app('SETUP.EXE','setup','Windows Setup'),app('TASKMAN.EXE','tl')])
  ]);
}