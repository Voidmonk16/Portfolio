import {esc} from './render.js';
import {createViews} from './views.js';

const pick=a=>a[Math.floor(Math.random()*a.length)];
const fill=(s,o)=>s.replace(/\{(\w+)\}/g,(m,k)=>o[k]??'');
const norm=s=>' '+String(s).toLowerCase().replace(/c#/g,'csharp').replace(/[^a-z0-9+ ]+/g,' ').replace(/\s+/g,' ').trim()+' ';
const words=s=>String(s).toLowerCase().replace(/\./g,'').split(/[^a-z0-9]+/).filter(Boolean);

const PROPER={ANDROID:'Android',FLUTTER:'Flutter',DART:'Dart',KOTLIN:'Kotlin',REACT:'React',TYPESCRIPT:'TypeScript',JAVASCRIPT:'JavaScript',VITE:'Vite',UNITY:'Unity',CAPACITOR:'Capacitor',SUPABASE:'Supabase',REVENUECAT:'RevenueCat',ADMOB:'AdMob',SQLITE:'SQLite','THREE.JS':'Three.js','ITCH.IO':'itch.io',CURSEFORGE:'CurseForge',MINECRAFT:'Minecraft',BEDROCK:'Bedrock',GOOGLE:'Google',PLAY:'Play',GITHUB:'GitHub',TAMIL:'Tamil',HINDI:'Hindi',BENGALI:'Bengali',ENGLISH:'English',APACHE:'Apache',THREE:'Three',FIBER:'Fiber',CHAOS:'Chaos',CLASSIC:'Classic',AI:'AI'};
const ACR=new Set(['AES','GCM','PIN','BLE','API','RAM','GB','MB','UI','AI','IRT','SM','JSON','HTML','CSS','WIP','GATT','SHA','PDF','APK','ASO','QA','C#','US','KB','CLS','BMS','IST','UTC','XP','SDK','CSV']);
const SMALL=new Set(['of','and','or','the','vs','a','in']);
const MONTHS={JAN:'Jan',FEB:'Feb',MAR:'Mar',APR:'Apr',MAY:'May',JUN:'Jun',JUL:'Jul',AUG:'Aug',SEP:'Sep',SEPT:'Sept',OCT:'Oct',NOV:'Nov',DEC:'Dec',JANUARY:'January',FEBRUARY:'February',MARCH:'March',APRIL:'April',JUNE:'June',JULY:'July',AUGUST:'August',SEPTEMBER:'September',OCTOBER:'October',NOVEMBER:'November',DECEMBER:'December'};
const WORD=/(?<![0-9A-Za-z])[A-Za-z][A-Za-z.#+']*/g;
const keepDotted=w=>/[A-Za-z]\.[A-Za-z]|[#+]/.test(w);

function human(s,cap=true){
  let r=String(s).replace(WORD,w=>{
    const U=w.toUpperCase();
    if(PROPER[U])return PROPER[U];
    if(MONTHS[U])return MONTHS[U];
    if(ACR.has(U))return U;
    if(keepDotted(w))return w;
    return w.toLowerCase();
  });
  if(cap&&!/^itch\.io/.test(r))r=r.replace(/^([^A-Za-z0-9]*)([a-z])/,(m,p,c)=>p+c.toUpperCase());
  return r;
}
function titleCase(s){
  return String(s).replace(WORD,(w,off)=>{
    const U=w.toUpperCase();
    if(ACR.has(U))return U;
    if(PROPER[U])return PROPER[U];
    if(keepDotted(w))return w;
    const l=w.toLowerCase();
    if(off>0&&SMALL.has(l))return l;
    return l[0].toUpperCase()+l.slice(1);
  });
}
const sentenceCase=s=>{const r=human(s,true);return r.replace(/\bi\b/g,'I')};
const splitVals=v=>String(v).split(/\s*\/\/\s*|\s+\+\s+/).filter(Boolean);
function joinList(parts,style='and'){
  parts=parts.filter(Boolean);if(!parts.length)return '';
  const main=[],tail=[];
  parts.forEach((p,i)=>/^no\b/i.test(p)&&i>0?tail.push(p):main.push(p));
  let s=style==='comma'||main.length<2?main.join(', '):main.slice(0,-1).join(', ')+' and '+main[main.length-1];
  if(tail.length)s+=', with '+tail.join(' and ');
  return s;
}
const COMMA_FIELDS=new Set(['PLATFORM','STATUS','DESIGN','LICENSE','STORAGE','ENTRY','DESIGNED FOR']);
const val=v=>splitVals(v).map((x,i)=>human(x,i===0)).join(' · ');

const fmt=t=>esc(t).replace(/\[#(\d+)\]/g,(m,n)=>`<span class="sam-redact" style="width:${Math.min(+n,40)}ch" role="img" aria-label="redacted"></span>`);
const P=t=>`<p>${t}</p>`;

function renderParas(paras){
  return paras.map(t=>{
    if(t.startsWith('# '))return `<p class="sam-h">${fmt(sentenceCase(t.slice(2)))}</p>`;
    if(t.startsWith('> '))return `<blockquote class="sam-quote">${fmt(t.slice(2))}</blockquote>`;
    return P(fmt(t));
  }).join('');
}

const LINKS_RE=/\b(links?|download|get it|install|play store|google play|where (can|do|could) (i|we) (get|find|try|play|download|see)|github|source code|repo|repository|open source|itch|curseforge|try it|play it|use it)\b/;
const DOWN_RE=/\b(downloads|installs|how many (people|users|downloads)|popular|users)\b/;
const MEDIA_RE=/\b(screenshots?|video|videos|recordings?|demo|footage|look like|images?|pictures?)\b/;
const TECH_RE=/\b(tech|technolog\w*|stack|framework|libraries|library|engine|programming language|built (with|in|using)|made (with|in|using)|written in|what (do|did) you use|which language|what language)\b/;
const STATUS_RE=/\b(status|live|released|still (being )?(developed|developing|active|in development|going)|in progress|finished|done|complete|completed|paused|abandoned|available|published|current version|latest version|which version|what version|is it (out|ready))\b/;
const WHEN_RE=/\b(when|how long|how old|started|start date|built in|timeline|date)\b/;
const PRON=/\b(it|its|this|that|they|them|the (app|game|project|mod|addon|vault))\b/;

const PAGE_SYN=[
  [/\b(audits?|pen ?tests?|red ?team|vulnerabilit\w*|security review)\b/,['audits'],'the audits'],
  [/\b(secur\w*|encrypt\w*|crypto\w*|aes|protect\w*|safe|safety|keys?|privacy|private)\b/,['encryption','defense'],'security'],
  [/\b(unlock\w*|entry|enter|pin|bearing|gesture|fingerprint|biometric|log ?in|get in|open it|access)\b/,['entry'],'how you get in'],
  [/\b(architecture|structure|folders?|code ?base|layers?|file count|source files?|organi[sz]ed)\b/,['architecture'],'the architecture'],
  [/\b(release notes|changelog|what s new|updates?|release history|versions)\b/,['releases'],'the releases'],
  [/\b(abilit\w*|powers?)\b/,['abilities'],'the abilities'],
  [/\b(chaos mode|dice|die|rules?|how to play|how do you play|gameplay|mechanics?)\b/,['chaos'],'the rules'],
  [/\bclassic\b/,['classic'],'classic mode'],
  [/\b(defen[cs]e|defend\w*|hijack\w*|attack\w*|channel lock|problem)\b/,['defense'],'the defense'],
  [/\b(limits?|limitations?|weakness\w*|downsides?|drawbacks?|caveats?|not tested|real hardware)\b/,['limits'],'the limitations'],
  [/\b(lessons?|challenges?|learn(ed|t)?|difficult|hardest)\b/,['lessons'],'the lessons'],
  [/\b(ai|llm|chatgpt|claude|gemini|codex|copilot)\b/,['ai'],'how I used AI'],
  [/\b(how did you (build|make|create)|how was it (built|made)|development process|building)\b/,['building','journey'],'how it was built'],
  [/\b(features?|what can it do|what does it do)\b/,['features','how'],'the features'],
  [/\b(how (does|do) .* work|how it works|works)\b/,['how','defense','chaos','entry'],'how it works'],
  [/\b(inspir\w*|idea|origin|why did you (make|build|create)|why (does|is) .* exist|why it exists|motivation|why)\b/,['inspiration','why','story'],'the idea behind it'],
  [/\b(stor(y|ies)|how did (it|you) (start|begin)|background)\b/,['story','inspiration','why'],'the story'],
  [/\b(journey|timeline|progress)\b/,['journey'],'the journey']
];
function pageFor(n,item,own=[]){
  let missing=null;
  for(const [re,keys,label] of PAGE_SYN){
    if(!re.test(n))continue;
    const key=keys.find(k=>item.pages&&item.pages[k]);
    if(key)return {key};
    missing=missing||label;
  }
  if(!missing&&item.index){
    const toks=n.trim().split(' ');
    for(const sec of item.index)for(const e of sec.i||[]){
      if(['overview','media','link'].includes(e.p)||!(item.pages&&item.pages[e.p]))continue;
      if(words(e.t).some(w=>w.length>=5&&!own.includes(w)&&toks.includes(w)))return {key:e.p};
    }
  }
  return missing?{missing}:null;
}
function intentOf(n,item,own){
  if(DOWN_RE.test(n))return {k:'downloads'};
  if(LINKS_RE.test(n))return {k:'links'};
  if(MEDIA_RE.test(n))return {k:'media'};
  if(TECH_RE.test(n))return {k:'tech'};
  const pg=pageFor(n,item,own);
  if(pg&&pg.key)return {k:'page',key:pg.key};
  if(pg&&pg.missing)return {k:'nopage',label:pg.missing};
  if(STATUS_RE.test(n))return {k:'status'};
  if(WHEN_RE.test(n))return {k:'when'};
  return {k:'overview'};
}

function within1(a,b){
  if(a===b)return true;const la=a.length,lb=b.length;if(Math.abs(la-lb)>1)return false;
  let i=0;while(i<la&&i<lb&&a[i]===b[i])i++;
  if(i===la||i===lb)return Math.abs(la-lb)===1;
  if(la===lb)return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
  return la>lb?a.slice(i+1)===b.slice(i):a.slice(i)===b.slice(i+1);
}
const tokMatch=(q,t)=>q===t||(t.length>=5&&q.length>=4&&within1(q,t));

const EXTRA={
  'cipher-compass':['vault','compass'],
  'chess-of-chaos':['chess','dice'],
  'bms-guardian':['bluetooth','battery','rickshaw','rickshaws','hijack'],
  'indian-bison-mount':['minecraft','gaur','bedrock','addon','mods','curseforge'],
  'project-vedas':['exam','exams'],
  'bacteria-wars':['immune','roguelike'],
  'dragonfly-vs-mosquito':['mosquitos'],
  'project-square':['roast','roasting'],
  'project-cls':['classified','secret']
};
const STOP=new Set(['project','of','vs','the','and','mount','wars','indian']);
const STATUS_PHRASE={LIVE:'a live project',PROTOTYPE:'a prototype',PAUSED:'a paused project','IN PROGRESS':'a work in progress'};
const PILL={LIVE:'Live',PROTOTYPE:'Prototype',PAUSED:'Paused','IN PROGRESS':'In progress'};
const CARD_FIELDS=['PLATFORM','STACK','ENGINE','GENRE','DOWNLOADS','VERSION','STATUS','LICENSE','LANGUAGES','DESIGNED FOR','STARTED','BUILT','BUILD TIME','NOTE'];
const fld=(item,label)=>{const f=item&&item.fields&&item.fields.find(x=>x[0]===label);return f?f[1]:null};
const linksOf=item=>(item&&item.index?item.index.flatMap(s=>s.i||[]).filter(e=>e.p==='link'&&/^https?:\/\//.test(e.href||'')):[]);
const anchor=(href,label)=>`<a class="sam-link" href="${esc(href)}" target="_blank" rel="noopener">${esc(label)}</a>`;
const andList=a=>a.length<2?(a[0]||''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];

function buildKnowledge(content,cfg){
  const projects=[];
  content.index.folders.forEach(f=>(f.items||[]).forEach(it=>{
    if(it.meta==='PLACEHOLDER')return;
    const item=it.page===false?null:content.item(it.name);
    const toks=new Set([...words(item?item.title:''),...words(it.name)].filter(w=>w.length>=3&&!STOP.has(w)));
    [...(EXTRA[it.name]||[]),...((cfg&&cfg.aliases&&cfg.aliases[it.name])||[])].forEach(a=>words(a).forEach(w=>toks.add(w)));
    projects.push({name:it.name,folder:f,meta:it.meta,desc:it.desc,item,title:titleCase(item?item.title:it.name.replace(/-/g,' ')),toks:[...toks]});
  }));
  const byName=n=>projects.find(p=>p.name===n);
  const findProject=qt=>{
    let best=null,score=0;
    for(const p of projects){let s=0;for(const t of p.toks)if(qt.some(q=>tokMatch(q,t)))s++;if(s>score){score=s;best=p}}
    return best;
  };
  return {projects,byName,findProject};
}

function createBrain({qa,content,cfg}){
  const K=content&&content.index?buildKnowledge(content,cfg):null;
  const V=K?createViews({esc,fmt,human,val,titleCase,sentenceCase,splitVals,PILL,fld,linksOf,anchor,renderParas}):null;
  const byQ=id=>{const q=qa.find(x=>x.id===id);return q?q.html:null};

  const chip=t=>`<button class="sam-chip" data-q="${esc(t)}">${esc(t)}</button>`;
  const follow=list=>list.length?`<div class="sam-follow">${list.map(chip).join('')}</div>`:'';
  function chipsFor(p,used){
    const T=p.title,pg=(p.item&&p.item.pages)||{},out=[];
    const page=[['encryption',`How is ${T} secured?`],['defense',`How does ${T} work?`],['chaos',`How does Chaos mode work?`],['abilities',`What are the piece abilities in ${T}?`],['how',`How does ${T} work?`],['features',`What features does ${T} have?`],['inspiration',`Why did you build ${T}?`],['story',`What's the story behind ${T}?`],['why',`Why does ${T} exist?`],['limits',`What are the limits of ${T}?`],['ai',`How did you use AI on ${T}?`],['architecture',`How is ${T} organised?`],['releases',`What's new in the latest version of ${T}?`],['audits',`Tell me about the ${T} audits`],['lessons',`What did you learn building ${T}?`]];
    const firstPage=page.find(([k])=>pg[k]&&k!==used);
    if(firstPage)out.push(firstPage[1]);
    if(used!=='tech'&&(fld(p.item,'STACK')||fld(p.item,'ENGINE')))out.push(`What is ${T} built with?`);
    if(used!=='links'&&linksOf(p.item).length)out.push(`Where can I get ${T}?`);
    else if(used!=='status')out.push(`What's the status of ${T}?`);
    const second=page.filter(([k])=>pg[k]&&k!==used&&(!firstPage||k!==firstPage[0]));
    if(out.length<3&&second.length)out.push(second[0][1]);
    if(out.length<3){const i=K.projects.findIndex(x=>x===p);const o=K.projects.filter(x=>x.item)[(K.projects.filter(x=>x.item).indexOf(p)+1)%K.projects.filter(x=>x.item).length];if(o&&o!==p)out.push(`Tell me about ${o.title}`)}
    return [...new Set(out)].slice(0,3);
  }

  function card(p,labels=CARD_FIELDS,max=5){
    const it=p.item,rows=[];
    for(const L of labels){const v=fld(it,L);if(v&&rows.length<max)rows.push(`<dt>${esc(human(L))}</dt><dd>${fmt(val(v))}</dd>`)}
    const links=linksOf(it).map(l=>anchor(l.href,human(l.t))).join(' · ');
    const foot=`<button class="sam-link" data-q="${esc('Tell me about '+p.title)}">Project page</button>${links?' · '+links:''}`;
    return `<div class="sam-card"><div class="sam-card-h"><strong>${esc(p.title)}</strong><span class="sam-pill">${esc(PILL[it.status]||human(it.status))}</span></div><div class="sam-card-sub">${fmt(V.fix(it.subtitle))}</div>${rows.length?`<dl class="sam-facts">${rows.join('')}</dl>`:''}<div class="sam-card-foot">${foot}</div></div>`;
  }
  const phrase=p=>STATUS_PHRASE[p.item.status]||'a project';

  function overview(p,lead=true){
    const L=lead?P(esc(fill(pick(['{T} is {sp} of mine.','Sure — {T}. It\'s {sp}.','{T} is one I\'m happy to talk about. It\'s {sp}.','Good one. {T} is {sp}.']),{T:p.title,sp:phrase(p)}).replace(/\.\.(?!\.)/g,'.'))):'';
    return L+V.projectCard(p);
  }
  function techAnswer(p){
    const it=p.item,stack=fld(it,'STACK'),engine=fld(it,'ENGINE'),pack=fld(it,'PACKAGING');
    let lead='';
    if(stack)lead=`${p.title} is built with ${joinList(splitVals(stack).map(x=>human(x,false)))}`+(pack?`, packaged for Android with ${human(pack,false)}`:'')+'.';
    else if(engine)lead=`${p.title} is built in ${joinList(splitVals(engine).map(x=>human(x,false)))}.`;
    const rest=['PLATFORM','3D','SERVICES','STORAGE','DESIGN','CRYPTO','ENTRY','LICENSE','MODES','GENRE','DESIGNED FOR'].filter(l=>fld(it,l));
    if(!lead&&!rest.length)return P(esc(`I haven't listed the tech details for ${p.title} yet.`))+card(p,['STATUS'],1);
    const rows=rest.slice(0,6).map(l=>{const v=fld(it,l);return `<dt>${esc(human(l))}</dt><dd>${fmt(COMMA_FIELDS.has(l)||l==='GENRE'?val(v):joinList(splitVals(v).map((x,i)=>human(x,i===0))))}</dd>`}).join('');
    return (lead?P(esc(lead)):P(esc(`Here's the technical side of ${p.title}:`)))+(rows?`<div class="sam-card"><dl class="sam-facts">${rows}</dl></div>`:'');
  }
  function statusAnswer(p){
    const it=p.item,st=it.status,f=fld(it,'STATUS');
    let extra=[];
    if(f){extra=splitVals(f).filter((x,i)=>!(i===0&&(x.includes(st)||st.includes(x)||/WORK IN PROGRESS/.test(x)&&st==='IN PROGRESS')));extra=extra.filter(x=>!/WORK IN PROGRESS/.test(x))}
    let s;
    if(st==='LIVE'){
      const where=splitVals((fld(it,'PLATFORM')||'')+' // '+(fld(it,'RELEASE')||'')).find(x=>/PLAY|ITCH|CURSEFORGE/i.test(x));
      s=`${p.title} is live${where?' on '+human(where,false):''}.`;
    }else s=`${p.title} is ${phrase(p)}${extra.length?' — '+joinList(extra.map(x=>human(x,false))):''}.`;
    const cur=(it.versions||[]).find(v=>v.status==='LIVE');
    const parts=[P(esc(s))];
    if(cur)parts.push(P(esc(`The current version is ${human(cur.v,false).replace(/^version /,'')} (${cur.note.replace(/\.\s+/,', ').replace(/\.$/,'')}).`)));
    const dl=fld(it,'DOWNLOADS');if(dl)parts.push(P(esc(`It's at ${dl} downloads so far.`)));
    return parts.join('');
  }
  function whenAnswer(p){
    const labels=['STARTED','BUILT','BUILT IN','BUILD TIME','ORIGIN'].filter(l=>fld(p.item,l));
    const vers=(p.item.versions||[]).map(v=>`<li><strong>${esc(human(v.v))}</strong> — ${fmt(v.note)}</li>`).join('');
    if(!labels.length&&!vers)return P(esc(`I haven't listed dates for ${p.title}.`));
    return P(esc(`Here's the timeline for ${p.title}:`))+(labels.length?`<div class="sam-card"><dl class="sam-facts">${labels.map(l=>`<dt>${esc(human(l))}</dt><dd>${fmt(val(fld(p.item,l)))}</dd>`).join('')}</dl></div>`:'')+(vers?`<ul class="sam-list">${vers}</ul>`:'');
  }
  function linksAnswer(p){
    const ls=linksOf(p.item);
    if(!ls.length)return P(esc(`There's no public link for ${p.title} yet — it's ${phrase(p).replace(/^an? /,'')}.`));
    return P(esc(pick([`You can find ${p.title} here:`,`Here's where to get ${p.title}:`])))+`<ul class="sam-list">${ls.map(l=>`<li>${anchor(l.href,human(l.t))}</li>`).join('')}</ul>`;
  }
  function mediaAnswer(p){
    const all=[...(p.item.media||[]),...(p.item.recordings||[])];
    const real=all.filter(m=>m.src);
    if(real.length)return P(esc(`${p.title} has ${real.length} screenshots and recordings.`))+`<ul class="sam-list">${real.map(m=>`<li>${esc(human(m.label))}</li>`).join('')}</ul>`;
    const labels=(p.item.media||[]).map(m=>human(m.label,false));
    return P(esc(`I haven't added the images for ${p.title} yet.`+(labels.length?` The project page has slots for ${andList(labels.slice(0,5))}.`:'')));
  }
  function downloadsAnswer(p){
    const dl=fld(p.item,'DOWNLOADS');
    return dl?P(esc(`${p.title} is at ${dl} downloads so far.`)):P(esc(`I don't have a download count listed for ${p.title}.`));
  }
  const LEADS={
    encryption:['Security was a big focus for {T}. Here\'s how it\'s protected:','Here\'s how {T} keeps files safe:'],
    entry:['Getting into {T} takes {n} steps:','{T} doesn\'t open like a normal app. Here\'s the entry sequence:'],
    audits:['About the audits for {T}:'],architecture:['Here\'s how {T} is organised:','Here\'s the structure behind {T}:'],
    releases:['Here\'s the release history for {T}:'],defense:['Here\'s how the defense in {T} works:'],
    limits:['I\'m upfront about the limits of {T}:','Honest answer — here are the limits of {T}:'],
    abilities:['Every piece in {T} has its own ability:'],chaos:['Here\'s how Chaos mode works in {T}:'],classic:['{T} also has a traditional mode:'],
    inspiration:['Here\'s where the idea for {T} came from:'],story:['Here\'s the story behind {T}:'],why:['Here\'s why {T} exists:'],
    how:['Here\'s how {T} works:'],features:['Here\'s what {T} can do:'],building:['Here\'s how {T} got built:'],
    ai:['Here\'s how I used AI on {T}:'],lessons:['Here\'s what building {T} taught me:'],journey:['Here\'s the path that led here:']
  };
  function renderPage(pg){
    const foot=pg.foot?P(fmt(pg.foot)):'';
    switch(pg.kind){
      case 'prose':return renderParas(pg.paras);
      case 'points':return `<ul class="sam-list">${pg.items.map(([a,b])=>`<li><strong>${fmt(titleCase(String(a).replace(/\s*\/\/\s*/g,': ')))}</strong> — ${fmt(b)}</li>`).join('')}</ul>${foot}`;
      case 'steps':return `<ol class="sam-list">${pg.items.map(([a,b])=>`<li><strong>${fmt(titleCase(String(a).replace(/^\d+\s*\/\/\s*/,'').replace(/\s*\/\/\s*/g,': ')))}</strong> — ${fmt(b)}</li>`).join('')}</ol>${foot}`;
      case 'tree':{
        const top=(pg.tree||[]).filter(x=>x&&typeof x==='object'&&x.d);
        const nm=x=>x.n?`${x.d} (${x.n} files)`:x.d;
        let line='';
        if(top.length===1&&top[0].c)line=`Inside ${top[0].d}: `+top[0].c.filter(x=>x&&x.d).map(nm).join(', ');
        else if(top.length)line='Top-level folders: '+top.map(nm).join(', ');
        return (pg.intro?P(fmt(pg.intro)):'')+(line?P(esc(line)):'');
      }
      case 'releases':return `<ul class="sam-list">${pg.items.map(r=>`<li><strong>Version ${esc(human(r.v,false))}</strong> — ${esc(r.title)}, ${esc(human(r.date))} · ${esc(human(r.status,false))}${r.notes&&r.notes.length?`<ul>${r.notes.map(x=>`<li>${fmt(x)}</li>`).join('')}</ul>`:''}</li>`).join('')}</ul>`;
      case 'locked':return P(fmt(pg.text));
      default:return '';
    }
  }
  function pageAnswer(p,key){
    const pg=p.item.pages[key],n=pg.items?pg.items.length:'';
    const L=P(esc(fill(pick(LEADS[key]||['Here\'s the part on {l} for {T}:']),{T:p.title,n,l:key})));
    return L+renderPage(pg);
  }

  function projectAnswer(p,n){
    if(!p.item){
      const classified=/CLASSIFIED/i.test(p.meta||'');
      return {html:P(esc(classified?`${p.title}? That one's classified. It's listed, but there's no page for it and I can't share details yet.`:`${p.title} is listed, but there's no page for it yet.`)),last:p.name};
    }
    const it=intentOf(n,p.item,p.toks);
    let html,used=it.k;
    switch(it.k){
      case 'tech':html=techAnswer(p);break;
      case 'status':html=statusAnswer(p);break;
      case 'when':html=whenAnswer(p);break;
      case 'links':html=linksAnswer(p);break;
      case 'media':html=mediaAnswer(p);break;
      case 'downloads':html=downloadsAnswer(p);break;
      case 'page':html=pageAnswer(p,it.key);used=it.key;break;
      case 'nopage':html=P(esc(`I haven't written up ${it.label} for ${p.title} yet, so here's the short version:`))+overview(p,false);used='overview';break;
      default:html=overview(p);used='overview';
    }
    return {html:html+follow(chipsFor(p,used)),last:p.name};
  }

  const projectChips=()=>K?K.projects.filter(p=>p.item).slice(0,3).map(p=>`Tell me about ${p.title}`):[];
  const GENERAL_CHIPS=['What have you built?','What skills do you have?','How can I contact you?','Why no degree?'];

  function listAnswer(n){
    const games=/\bgames?\b/.test(n),apps=/\b(apps?|android|mobile)\b/.test(n)&&!games;
    const text=p=>[p.title,p.item&&p.item.subtitle,p.desc,...((p.item&&p.item.fields)||[]).map(f=>f[1])].join(' ').toLowerCase();
    const keep=p=>games?/game|unity|minecraft|chess|arcade|platformer|shooter|roguelike/.test(text(p)):apps?/android|flutter|\bapp\b/.test(text(p)):true;
    const groups=K.projects.filter(p=>p.item&&keep(p));
    const wipOnly=WIP_RE.test(n),shipOnly=!wipOnly&&SHIP_RE.test(n);
    const shipped=wipOnly?[]:groups.filter(p=>p.folder.key==='nf-projects'),wip=shipOnly?[]:groups.filter(p=>p.folder.key!=='nf-projects');
    const lead=wipOnly?pick(['Here\'s what I\'m working on right now.','Here\'s what\'s cooking at the moment.']):shipOnly?pick(['Here\'s what I\'ve shipped so far.','These are the projects I\'ve released.']):games?'Here are the games I\'ve worked on:':apps?'Here are the apps I\'ve built:':pick(['Here\'s what I\'ve built so far.','Here\'s my work so far.']);
    let h=P(esc(lead));
    if(shipped.length)h+=`${wip.length?'<p class="sam-h">Shipped</p>':''}${V.listCards(shipped)}`;
    if(wip.length)h+=`${shipped.length?'<p class="sam-h">Work in progress</p>':''}${V.listCards(wip)}`;
    if(!shipped.length&&!wip.length)h+=P(esc('Nothing to show here yet.'));
    if(!games&&!apps&&!wipOnly&&!shipOnly&&K.projects.some(p=>!p.item&&/CLASSIFIED/i.test(p.meta||'')))h+=P(esc('There\'s also one project that\'s classified. I can\'t talk about it yet.'));
    return {html:h+follow(wipOnly?['What have you shipped?','Tell me about yourself']:shipOnly?['What are you working on?','Tell me about yourself']:GENERAL_CHIPS.filter(c=>c!=='What have you built?').slice(0,3))};
  }

  const SKILL_EXTRA={'c#':['csharp','c sharp'],'html & css':['html','css'],javascript:['js'],typescript:['ts'],'three.js & react three fiber':['threejs','r3f'],'git & github':['git'],'google play console & releases':['play console'],'android keystore':['keystore'],'ble / gatt':['ble','gatt','bluetooth'],'adaptive learning (irt, sm-2)':['irt','adaptive learning'],'app store optimization (aso)':['aso'],'minecraft bedrock add-ons':['addons','add ons','addon'],'ai-generated code validation':['code validation'],'offline-first design':['offline first','offline'],'manual testing':['testing'],'automated testing':['testing','unit tests'],'sqlite (local storage)':['sqlite']};
  const skillList=[];
  if(content&&content.skills)(content.skills.categories||[]).forEach(c=>c.skills.forEach(s=>{
    const al=new Set();const add=a=>{const x=norm(a).trim();if(x&&x!=='github')al.add(x)};
    add(s.name);s.name.toLowerCase().split(/\s*(?:&|\(|\)|,|\/)\s*/).forEach(add);(SKILL_EXTRA[s.name.toLowerCase()]||[]).forEach(add);
    skillList.push({s,cat:c,al:[...al]});
  }));
  const skillsIn=n=>{
    let best=0,hits=[];
    for(const k of skillList)for(const a of k.al)if(n.includes(' '+a+' ')){if(a.length>best){best=a.length;hits=[k]}else if(a.length===best&&!hits.includes(k))hits.push(k)}
    return hits;
  };
  const itemTitle=name=>{const p=K&&K.byName(name);return p?p.title:titleCase(name.replace(/-/g,' '))};
  function skillAnswer(hits){
    const blocks=hits.map(({s})=>{
      const proof=(s.proof||[]).map(x=>x.item?`<li><strong>${esc(itemTitle(x.item))}</strong> — ${esc(x.note)}</li>`:`<li>${esc(x.note)} (art gallery)</li>`).join('');
      return proof?`<p class="sam-h">${esc(s.name)}</p><ul class="sam-list">${proof}</ul>`:`<p class="sam-h">${esc(s.name)}</p>${P(esc('I list this as a skill, but I haven\'t attached a project as proof yet.'))}`;
    }).join('');
    const names=andList(hits.map(h=>h.s.name));
    const used=hits.some(h=>(h.s.proof||[]).length);
    const lead=used?pick([`Yes — here's where I've used ${names}.`,`Here's my experience with ${names}:`]):`${names} is on my skills list.`;
    const proj=[...new Set(hits.flatMap(h=>(h.s.proof||[]).map(x=>x.item)).filter(Boolean))].slice(0,3).map(i=>`Tell me about ${itemTitle(i)}`);
    return {html:P(esc(lead))+blocks+follow(proj)};
  }
  function skillsOverview(n){
    const cats=content.skills.categories;
    const want=[[/\blanguages?\b/,'languages'],[/\b(backend|services|server|cloud)\b/,'backend'],[/\bsecurity\b/,'security'],[/\b(testing|qa|release)\b/,'qa'],[/\b(design|art|assets?)\b/,'design'],[/\b(frameworks?|platforms?|engines?)\b/,'frameworks']].filter(([re])=>re.test(n)).map(x=>x[1]);
    const use=want.length?cats.filter(c=>want.includes(c.key)):cats;
    let h=P(esc(want.length?'Here you go.':pick(['Here\'s what I work with.','Here are the technologies I\'ve used across my projects.'])));
    h+=use.map(c=>`<p class="sam-h">${esc(titleCase(c.title))}</p>${P(esc(andList(c.skills.map(s=>s.name))+'.'))}`).join('');
    if(!want.length&&content.skills.practices)h+=`<p class="sam-h">How I work</p><ul class="sam-list">${content.skills.practices.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
    if(content.skills.disclaimer)h+=`<p class="sam-note">${esc(content.skills.disclaimer)}</p>`;
    return {html:h+follow(['Do you know Flutter?','What have you built with Unity?','How do you test your apps?'])};
  }

  const aboutSection=key=>content.about&&(content.about.sections||[]).find(s=>s.key===key);
  const fact=l=>{const f=content.about&&(content.about.facts||[]).find(x=>x[0]===l);return f?f[1]:null};
  function aboutAnswer(n){
    const A=content.about;
    const sec=[[/\b(how do you work|your (process|approach|method)|how i work|work process)\b/,'work',['Here\'s how I work.','Here\'s my process.']],[/\b(motivat\w*|drives you|what drives|passion|why do you (build|code|make))\b/,'drive',['Here\'s what drives me.']],[/\b(hobbies|hobby|free time|outside (of )?(work|development|coding)|for fun|interests|call of duty|honor of kings|gaming|do you (play|draw))\b/,'beyond',['Outside of building things:']],[/\b(what s next|future|plans|where do you see|goals?|next step)\b/,'next',['Here\'s what\'s next for me.']]].find(([re])=>re.test(n));
    if(sec){const s=aboutSection(sec[1]);if(s)return {html:P(esc(pick(sec[2])))+renderParas(s.paras)+follow(['What have you built?','What skills do you have?'])}}
    if(/\b(experience|work history|previous (jobs?|work)|worked (at|for)|employment|career)\b/.test(n)&&A.background&&A.background.experience){
      const li=A.background.experience.map(e=>`<li><strong>${esc(e.role)}</strong> at ${esc(e.org)} (${esc(human(e.dates))}) — ${esc(e.note)}</li>`).join('');
      return {html:P(esc('Here\'s my work history.'))+`<ul class="sam-list">${li}</ul>`+P(esc('Everything else on this page, I built on my own.'))+follow(['What have you built?','Why no degree?'])};
    }
    if(/\b(where (are you|do you live)|based|location|city|country|time ?zone)\b/.test(n)){
      const b=fact('BASE'),tz=fact('TIMEZONE');
      if(b)return {html:P(esc(`I'm based in ${titleCase(b)}.${tz?` My timezone is ${titleCase(tz)}.`:''}`))};
    }
    if(/\b(speak|spoken|tamil|hindi|bengali|native language)\b/.test(n)&&fact('LANGUAGES'))
      return {html:P(esc(`Here's how I'd put it: ${splitVals(fact('LANGUAGES')).map(x=>titleCase(x)).join(', ')}.`))};
    return {html:V.aboutCard(A)+follow(['What have you built?','What skills do you have?','How can I contact you?'])};
  }
  function contactAnswer(){
    const C=content.contact||{},A=content.about||{};
    const h=C.hire||{};
    const opp=h.opportunities&&h.opportunities.length?andList(h.opportunities):'';
    let html=P(esc(h.status==='open'&&opp?`I'm open to ${opp} work.${h.workModes&&h.workModes.length?` I work ${andList(h.workModes)}.`:''}`:'Here\'s how to reach me.'));
    const rows=[];
    if(C.email)rows.push(`<li>Email: <a class="sam-link" href="mailto:${esc(C.email)}">${esc(C.email)}</a></li>`);
    const links=[...(C.links?Object.entries(C.links).map(([k,v])=>[k==='googlePlay'?'Google Play':human(k),v]):[]),...((A.links||[]).map(l=>[human(l.label),l.href]))].filter(([,v])=>/^https?:\/\//.test(v));
    const seen=new Set();links.forEach(([l,v])=>{if(!seen.has(v)){seen.add(v);rows.push(`<li>${esc(l)}: ${anchor(v,v.replace(/^https?:\/\//,''))}</li>`)}});
    if(rows.length)html+=`<ul class="sam-list">${rows.join('')}</ul>`;
    return {html:html+follow(['What have you built?','Why no degree?'])};
  }
  const fallback=()=>({html:P(esc(pick(['I\'m not sure I have a good answer to that one.','That one\'s outside what I know.','Hmm, I don\'t have anything on that yet.'])+' Here\'s what I can help with:'))+follow(GENERAL_CHIPS)});
  const clarify=()=>({html:P(esc('Which project do you mean?'))+follow(projectChips())});

  const GREETING=`<p>Hello. Ask me about my projects, my skills, or why I have no degree, or pick a question from the sidebar. Type <code>/help</code> for the rest.</p>`;
  const MODEL=`<p><strong>S.A.M. (Scripted Answers Machine) System Specifications</strong></p><div class="sam-dev-card"><ul><li><strong>Model Architecture:</strong> Pure client-side JavaScript script engine (0 parameters)</li><li><strong>API Integration:</strong> None. No cloud AI calls, no network latency.</li><li><strong>Answers:</strong> Hand-written by VoidMonk, plus facts read from the portfolio content</li><li><strong>Script Author:</strong> VoidMonk</li></ul></div>`;
  const RULES=[
    [/^(hello|hi|hey)\b/,GREETING],
    [/what model|what api|are you real|are you ai|what is s\.?a\.?m\b/,MODEL],
    [/degree|college|universit|educat|school/,'no-degree'],
    [/\bagents?\b|replace you|replaced by/,'why-not-ai-agents'],
    [/why you|why should|should (we|i) hire|why hire|graduate|over someone/,'why-you-over-degree-ai'],
    [/workflow|ai[- ]assisted|\bai\b|vibe/,'ai-workflow'],
    [/fast learner|shallow/,'ai-workflow'],
    [/\bgap\b|between jobs|what did you do (during|in|between)/,'career-gap'],
    [/(left|leave|quit|quitting).*\bjob\b|\bjob\b.*(left|quit|months)|night shift|let go|fired/,'left-job-3-months'],
    [/unemploy|parents|will you leave/,'unemployed'],
    [/customer service|us client|healthcare/,'customer-service'],
    [/ownership|roadmap|code style/,'product-ownership'],
    [/unfinished|how many projects|finished projects/,'unfinished-projects'],
    [/fake|scripted|trust/,'fake-ai'],
    [/(your|is|are you).*english|english.*(professional|good|enough|fluent)|communicat/,'english']
  ];
  const interview=(low,skip)=>{const h=RULES.slice(2).find(([re,id])=>re.test(low)&&id!==skip);return h?h[1]:null};

  const SKILL_Q=/\b(know|knows|experience|use|used|using|worked?|work with|skill|skills|proficien\w*|familiar|comfortable|good at|can you|do you (code|program|write|build)|have you (used|worked|built|made)|built with|made with|projects? (with|using|in)|what (have|did) you (built|made))\b/;
  const WIP_RE=/\b(working on|in progress|wip|work in progress|currently (building|working))\b/;
  const SHIP_RE=/\b(shipped|released|published|launched)\b/;
  const LIST_RE=/\b(projects?|portfolio|what (have|did|do) you (built|build|made|make|created|create|work on)|apps?|games?|mods?|add ?ons?|your work)\b/;
  const SKILLS_RE=/\b(skills?|technolog\w*|tech stack|stack|what (can you (do|code)|do you (know|code))|languages?|frameworks?|tools)\b/;
  const CONTACT_RE=/\b(contact|e ?mail|reach you|get in touch|available|availability|freelance|open to (work|opportunit\w*)|work with you|can i hire|hire you|github|devpost|social|find you online)\b/;
  const ABOUT_RE=/\b(who are you|about you|about yourself|introduce|tell me about you|who is voidmonk|who s voidmonk|who is vignesh|who s vignesh|what do you do)\b/;
  const ABOUT_SEC=/\b(how do you work|your (process|approach|method)|how i work|work process|motivat\w*|drives you|what drives|passion|why do you (build|code|make)|hobbies|hobby|free time|outside (of )?(work|development|coding)|for fun|interests|call of duty|honor of kings|gaming|do you (play|draw)|what s next|future|plans|where do you see|goals?|next step|experience|work history|previous (jobs?|work)|worked (at|for)|employment|career|where (are you|do you live)|based|location|city|country|time ?zone|speak|spoken|tamil|hindi|bengali|native language)\b/;

  return {
    answer(q,ctx={}){
      const low=String(q).toLowerCase(),n=norm(q),toks=n.trim().split(' ');
      const ov=cfg&&Array.isArray(cfg.qa)&&cfg.qa.find(e=>(e.match||[]).some(m=>{const x=norm(m).trim();return x&&n.includes(' '+x+' ')}));
      if(ov)return {html:String(ov.answer||'').split(/\n{2,}/).map(t=>P(esc(t.trim()))).join('')+follow((ov.chips||[]).slice(0,3)),last:ctx.last};
      for(const [re,a] of RULES.slice(0,2))if(re.test(low))return {html:a,last:ctx.last};
      if(K){
        let p=K.findProject(toks);
        if(p)return projectAnswer(p,n);
        const last=ctx.last&&K.byName(ctx.last);
        if(last&&last.item&&!interview(low,PRON.test(n)?'ai-workflow':undefined)){
          const pi=intentOf(n,last.item,last.toks);
          const short=toks.length<=7&&(pi.k==='downloads'||pi.k==='media'||pi.k==='links'||pi.k==='status'||pi.k==='when'||pi.k==='page');
          if(PRON.test(n)&&pi.k!=='overview'&&pi.k!=='nopage'||short&&!skillsIn(n).length&&!CONTACT_RE.test(n))return projectAnswer(last,n);
        }
      }
      const id=interview(low);
      if(id){const html=byQ(id);if(html)return {html,last:ctx.last}}
      if(K){
        const hits=skillsIn(n);
        if(hits.length&&(SKILL_Q.test(n)||LIST_RE.test(n)||toks.length<=4))return skillAnswer(hits);
        if(content.about&&ABOUT_SEC.test(n))return aboutAnswer(n);
        if(LIST_RE.test(n)||WIP_RE.test(n)||SHIP_RE.test(n))return listAnswer(n);
        if(content.about&&ABOUT_RE.test(n))return aboutAnswer(n);
        if(content.skills&&SKILLS_RE.test(n))return skillsOverview(n);
        if((content.contact||content.about)&&CONTACT_RE.test(n))return contactAnswer();
      }
      if(K&&([LINKS_RE,DOWN_RE,MEDIA_RE,TECH_RE,STATUS_RE,WHEN_RE].some(re=>re.test(n))||PRON.test(n)&&PAGE_SYN.some(([re])=>re.test(n))))return clarify();
      return fallback();
    }
  };
}
export {createBrain,buildKnowledge,human,titleCase,norm};