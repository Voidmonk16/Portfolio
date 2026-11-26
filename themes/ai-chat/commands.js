import {esc} from './render.js';
import {tttHtml} from './games/tictactoe.js';
import {startMatrix} from './eggs/matrix.js';

const HELP=`<p>Ask me about:</p><ul><li>My projects, e.g. <code>What is Cipher Compass?</code></li><li>My skills, e.g. <code>Do you know Flutter?</code></li><li>How to reach me, why I have no degree, or the questions in the sidebar</li></ul><p>Or try a command:</p><ul><li><code>/calc 12*(3+4)</code> for quick maths</li><li><code>/play</code> to challenge me at tic-tac-toe</li><li><code>/format</code>, <code>/encode</code>, <code>/regex</code>, <code>/palette</code> developer tools</li><li><code>/theme gemini</code> or <code>/theme default</code> to change the chat style, <code>/theme terminal</code> to leave</li></ul>`;

const rest=q=>q.replace(/^\S+\s*/,'').trim();

const OK='#7ed321',BAD='#ff6b6b';
const f=(card,k)=>card.querySelector(`[data-d="${k}"]`);

function formatCard(q){
  const init=rest(q)||'{"name":"S.A.M.","version":1.1,"status":"ready","features":["play","calc","matrix","format","encode","regex","palette"]}';
  return `<p><strong>JSON &amp; Code Formatter</strong></p>
  <div class="sam-dev-card" data-w="fmt">
    <label>Input JSON / Code</label>
    <textarea data-d="in" spellcheck="false">${esc(init)}</textarea>
    <div class="sam-dev-btns"><button class="sam-dev-btn" data-act="fmt-format">Format JSON</button><button class="sam-dev-btn" data-act="fmt-minify">Minify JSON</button><button class="sam-dev-btn" data-act="fmt-copy">Copy Output</button></div>
    <label>Formatted Output</label>
    <pre data-d="out"></pre>
  </div>`;
}
function encodeCard(q){
  return `<p><strong>Base64 &amp; Cryptographic Encoder</strong></p>
  <div class="sam-dev-card" data-w="enc">
    <label>Input String</label>
    <input type="text" data-d="in" value="${esc(rest(q)||'Hello Developer')}" spellcheck="false">
    <label>Base64 Encoded</label>
    <pre data-d="b64"></pre>
    <label>SHA-256 Hash (Web Crypto API)</label>
    <pre data-d="sha"></pre>
  </div>`;
}
function regexCard(q){
  const arg=rest(q);
  let p='[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}',s='Contact me at hello@example.com for inquiries.';
  if(arg.includes('/')){const parts=arg.split('/');p=parts[0]||p;s=parts.slice(1).join('/')||s}
  return `<p><strong>Interactive Regex Tester</strong></p>
  <div class="sam-dev-card" data-w="reg">
    <label>Regex Pattern (JavaScript Expression)</label>
    <input type="text" data-d="p" value="${esc(p)}" spellcheck="false">
    <label>Test Target Text</label>
    <textarea data-d="s" spellcheck="false">${esc(s)}</textarea>
    <label>Live Matches Preview</label>
    <div class="sam-reg-out" data-d="out"></div>
  </div>`;
}
const TOKENS=[['Background','--bg'],['Sidebar','--side'],['Surface / Input','--input'],['Active / Hover','--hover'],['Text Color','--text'],['Muted Text','--mute']];
function paletteCard(){
  return `<p><strong>Design System &amp; Color Token Palette</strong></p>
  <p class="sam-note">Click any swatch to copy its CSS variable name.</p>
  <div class="sam-swatch-grid">${TOKENS.map(([n,k])=>`<button class="sam-swatch" data-act="copy-token" data-token="${k}" title="Click to copy ${k}"><span class="sam-swatch-color" style="background:var(${k})"></span><span class="sam-swatch-name">${n}</span><span class="sam-swatch-code">${k}</span></button>`).join('')}</div>`;
}

function runFormat(card,minify){
  const out=f(card,'out');
  try{out.textContent=JSON.stringify(JSON.parse(f(card,'in').value),null,minify?0:2);out.style.color=OK}
  catch(e){out.textContent='[JSON Syntax Error]: '+e.message;out.style.color=BAD}
}
async function runEncodes(card){
  const val=f(card,'in').value,b64=f(card,'b64'),sha=f(card,'sha');
  try{b64.textContent=btoa(unescape(encodeURIComponent(val)))}catch{b64.textContent='Encoding error'}
  if(!val){sha.textContent='';return}
  try{
    const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(val));
    sha.textContent=Array.from(new Uint8Array(h)).map(b=>b.toString(16).padStart(2,'0')).join('');
  }catch{sha.textContent='Crypto SHA-256 unavailable'}
}
function runRegex(card){
  const p=f(card,'p').value,text=f(card,'s').value,out=f(card,'out');
  if(!p){out.innerHTML=esc(text);return}
  try{
    const rx=new RegExp(p,'g');let res='',last=0,m;
    while((m=rx.exec(text))!==null){
      res+=esc(text.substring(last,m.index))+`<span class="sam-dev-match">${esc(m[0])}</span>`;
      last=rx.lastIndex;if(!m[0].length)break;
    }
    res+=esc(text.substring(last));
    out.innerHTML=res||'<span class="sam-note">(No matches found)</span>';
  }catch(e){out.innerHTML=`<span style="color:${BAD}">[Regex Error]: ${esc(e.message)}</span>`}
}

export function devClick(act,el){
  if(act==='copy-token'){navigator.clipboard?.writeText(el.dataset.token).catch(()=>{});return true}
  if(!act.startsWith('fmt-'))return false;
  const card=el.closest('.sam-dev-card');if(!card)return true;
  if(act==='fmt-copy'){const o=f(card,'out').textContent;if(o)navigator.clipboard?.writeText(o).catch(()=>{});return true}
  runFormat(card,act==='fmt-minify');return true;
}
export function devInput(el){
  const card=el.closest?.('.sam-dev-card');if(!card)return;
  if(card.dataset.w==='enc')runEncodes(card);
  if(card.dataset.w==='reg')runRegex(card);
}
export function initDev(scope){
  scope.querySelectorAll('.sam-dev-card').forEach(card=>{
    const w=card.dataset.w;
    if(w==='fmt'&&!f(card,'out').textContent)runFormat(card);
    if(w==='enc'&&!f(card,'b64').textContent)runEncodes(card);
    if(w==='reg'&&!f(card,'out').innerHTML)runRegex(card);
  });
}


export function eggCommands({R,say,later,setChatTheme,getChatTheme,switchInterface}){
  const prank=()=>{
    const n=[...R.querySelectorAll('[data-sam="hist"] .sam-nav')];
    n.forEach((e,i)=>later(()=>e.classList.add('gone'),600+i*450));
    later(()=>{n.forEach(e=>e.classList.remove('gone'));say('<p>Just kidding. Nothing was deleted. VoidMonk would never script that.</p>')},600+n.length*450+1400);
    return '<p>Deleting all conversations…</p>';
  };
  const cmds={
    help:()=>HELP,
    play:()=>tttHtml(),
    calc:q=>{
      const e=rest(q);
      if(!e||!/^[\d+\-*/().%^\s]+$/.test(e))return '<p>Try <code>/calc 12*(3+4)</code>. Numbers and + - * / % ^ ( ) only.</p>';
      try{const v=Function('"use strict";return ('+e.replace(/\^/g,'**')+')')();if(!Number.isFinite(v))throw 0;return `<p><code>${e}</code> = <strong>${+v.toFixed(10)}</strong></p>`}
      catch{return '<p>That does not compute, and I was scripted to say so politely.</p>'}
    },
    matrix:()=>startMatrix(R)?'<p>Wake up, explorer. Click anywhere or press Esc to leave.</p>':'<p>Reduced motion is on, so the rain stays off. The joke is still scripted.</p>',
    sudo:()=>'<p>Nice try. You are not in the sudoers file. This incident will be reported to VoidMonk.</p>',
    rm:prank,
    format:formatCard,
    encode:encodeCard,
    decode:encodeCard,
    regex:regexCard,
    palette:paletteCard,
    theme:q=>{
      const a=rest(q).toLowerCase();
      if(a==='gemini')return setChatTheme('gemini');
      if(a==='default'||a==='dark')return setChatTheme('default');
      const face={terminal:'terminal',medieval:'medieval',retro:'retro-1994','retro-1994':'retro-1994'}[a];
      if(face){switchInterface(face);return `<p>Switching to the <strong>${face}</strong> interface…</p>`}
      return setChatTheme(getChatTheme()==='gemini'?'default':'gemini');
    }
  };
  const out={};
  for(const k in cmds)out[k]=out['/'+k]=cmds[k];
  return out;
}