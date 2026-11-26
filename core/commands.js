import {getVisits, fetchVisits} from '../shared/visitor-counter.js';

const THEMES=['terminal','retro-1994','ai-chat'];
let U=null,CODES={},loading=null;

export function loadUniversal(){
  if(loading)return loading;
  const base=new URL('../content/',import.meta.url);
  const get=f=>fetch(new URL(f,base)).then(r=>r.ok?r.json():null).catch(()=>null);
  loading=Promise.all([get('universal.json'),get('codenames.json')])
    .then(([u,c])=>{U=u||{};CODES=(c&&c.codes)||{};return true});
  return loading;
}

const fill=(s,v)=>String(s).replace(/\{(\w+)\}/g,(m,k)=>k in v?v[k]:m);
const norm=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');

function say(id,theme,vars,extra){
  const e=U[id],t=e&&e[theme];
  if(t==null)return null;
  return Object.assign({lines:(Array.isArray(t)?t:[t]).map(l=>fill(l,vars||{}))},extra);
}

export function helpLines(theme){const r=U&&say('help',theme);return r?r.lines:[]}

export function universal(raw,theme){
  if(!U||!THEMES.includes(theme))return null;
  const text=norm(raw);if(!text)return null;
  const slash=text[0]==='/',bare=slash?text.slice(1):text;

  if(slash){
    const c=bare.match(/^codename--(.+)$/);
    if(c){const code=c[1].trim(),msg=CODES[code];return msg?say('codename',theme,{msg,code}):say('codename-unknown',theme,{code})}
    const v=bare.match(/^view(?: (.+))?$/);
    if(v){
      const id=(v[1]||'').trim();
      if(!id)return say('view-usage',theme);
      const url=(U['view-links']||{})[id];
      return url?say('view',theme,{id},{open:url}):say('view-missing',theme,{id});
    }
  }

  for(const id in U){
    const e=U[id];
    if(!e||typeof e!=='object'||Array.isArray(e)||!Array.isArray(e.triggers))continue;
    const exact=e.triggers.includes(bare)&&(slash||!e.nav||theme!=='ai-chat');
    const chatty=theme==='ai-chat'&&(e['ai-triggers']||[]).some(p=>text.includes(p)&&text.length<=p.length+12);
    if(!exact&&!chatty)continue;
    if(e.needs==='count'){
      const n=getVisits();
      if(n!=null)return say(id,theme,{n:n.toLocaleString('en-US')});
      return fetchVisits().then(cnt=>cnt==null?say(e.else,theme):say(id,theme,{n:cnt.toLocaleString('en-US')}));
    }
    const extra={};
    if(e.nav)extra.nav=e.nav;
    if(theme==='ai-chat'&&e['ai-ask'])extra.ask=e['ai-ask'];
    return say(id,theme,{},extra);
  }
  return null;
}