export function createViews(H){
  const {esc,fmt,human,val,titleCase,sentenceCase,splitVals,PILL,fld,linksOf,anchor,renderParas}=H;
  const P=t=>`<p>${t}</p>`;
  const fix=s=>{s=String(s==null?'':s);return s===s.toUpperCase()&&/[A-Z]/.test(s)?titleCase(s):s};
  const pill=it=>it&&it.status?`<span class="sam-pill">${esc(PILL[it.status]||human(it.status))}</span>`:'';
  const ask=(label,q)=>`<button class="sam-link" data-q="${esc(q)}">${esc(label)}</button>`;

  function projectCard(p){
    const it=p.item;
    const rows=(it.fields||[]).filter(r=>Array.isArray(r)&&r[1]!=null).map(([k,v])=>`<dt>${esc(human(k))}</dt><dd>${fmt(val(v))}</dd>`).join('');
    const vers=(it.versions||[]).length
      ?`<p class="sam-h">Versions</p><ul class="sam-list">${it.versions.map(v=>`<li><strong>${esc(human(v.v))}</strong>${v.status?` <span class="sam-note">[${esc(human(v.status,false))}]</span>`:''}${v.note?` \u2014 ${fmt(v.note)}`:''}</li>`).join('')}</ul>`:'';
    const links=linksOf(it).map(l=>anchor(l.href,human(l.t))).join(' \u00b7 ');
    return `<div class="sam-card"><div class="sam-card-h"><strong>${esc(p.title)}</strong>${pill(it)}</div>`
      +(it.subtitle?`<div class="sam-card-sub">${fmt(fix(it.subtitle))}</div>`:'')
      +(it.description?P(fmt(it.description)):'')
      +(rows?`<dl class="sam-facts">${rows}</dl>`:'')+vers
      +(links?`<div class="sam-card-foot">${links}</div>`:'')+`</div>`;
  }

  function listCards(list){
    return list.map(p=>{
      const it=p.item,desc=p.desc||'';
      return `<div class="sam-card"><div class="sam-card-h"><strong>${esc(p.title)}</strong>${pill(it)}</div>`
        +(it.subtitle?`<div class="sam-card-sub">${fmt(fix(it.subtitle))}</div>`:'')
        +(desc&&desc!==it.subtitle?P(esc(desc)):'')
        +`<div class="sam-card-foot">${ask('Details','Tell me about '+p.title)}</div></div>`;
    }).join('');
  }

  function aboutCard(A){
    const intro=A.intro||{},introSec=(A.sections||[]).find(s=>s.key==='intro');
    const paras=intro.paras||(introSec&&introSec.paras)||[];
    const title=intro.title||'',sub=intro.subtitle||A.headline||'';
    const secs=(A.sections||[]).filter(s=>s!==introSec&&s.title&&(s.paras||[]).length);
    const facts=(A.facts||[]).filter(r=>Array.isArray(r)&&r[1]!=null).map(([k,v])=>`<dt>${esc(human(k==='BASE'?'Based in':k))}</dt><dd>${esc(splitVals(v).map(x=>titleCase(x)).join(' \u00b7 '))}</dd>`).join('');
    return (title?`<p class="sam-h">${fmt(fix(title))}</p>`:'')
      +(sub?`<p class="sam-note">${fmt(fix(sub))}</p>`:'')
      +renderParas(paras)
      +secs.map(s=>`<p class="sam-h">${fmt(fix(s.title))}</p>${renderParas(s.paras)}`).join('')
      +(facts?`<div class="sam-card"><dl class="sam-facts">${facts}</dl></div>`:'');
  }

  return {projectCard,listCards,aboutCard,fix};
}