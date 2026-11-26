import {go} from '../../core/router.js';

let cssReady=null;
function loadCss(){
  if(cssReady)return cssReady;
  cssReady=new Promise(ok=>{
    if(document.getElementById('tm-tp-css')){ok();return}
    const l=document.createElement('link');
    l.id='tm-tp-css';
    l.rel='stylesheet';
    l.href=new URL('./theme-modal.css',import.meta.url).href;
    l.onload=ok;
    l.onerror=ok;
    document.head.appendChild(l);
  });
  return cssReady;
}

const THEMES=[
  {id:'terminal', name:'TERMINAL'},
  {id:'medieval', name:'MEDIEVAL'},
  {id:'retro-1994', name:'RETRO 1994'},
  {id:'ai-chat', name:'AI CHAT'},
];

export async function openThemeModal(R, currentTheme='terminal'){
  if(document.querySelector('.tm-tp-wrap'))return;
  await loadCss();
  if(document.querySelector('.tm-tp-wrap'))return;

  const current = (location.hash.replace(/^#\/?/,'').split('?')[0]) || currentTheme;

  const itemsHtml = THEMES.map(t => {
    const isActive = t.id === current;
    return `<button class="tm-tp-item ${isActive?'active':''}" type="button" data-theme="${t.id}">${t.name}</button>`;
  }).join('');

  document.body.insertAdjacentHTML('beforeend',`
    <div class="tm-tp-wrap" role="dialog" aria-modal="true" aria-label="Themes" tabindex="-1">
      <div class="tm-tp-dialog">
        <div class="tm-tp-head">
          <span class="tm-tp-title">THEMES</span>
          <button class="tm-tp-close" type="button" aria-label="Close">[ESC]</button>
        </div>
        <div class="tm-tp-list">
          ${itemsHtml}
        </div>
      </div>
    </div>
  `);

  const wrap=document.querySelector('.tm-tp-wrap');
  const dialog=wrap.querySelector('.tm-tp-dialog');
  const closeBtn=wrap.querySelector('.tm-tp-close');

  let closing=false;
  function close(){
    if(closing)return;
    closing=true;
    document.removeEventListener('keydown',onKeyDown);
    wrap.classList.add('tm-tp-out');
    setTimeout(()=>{
      wrap.remove();
      R?.querySelector('.tm-orb')?.focus({preventScroll:true});
    },120);
  }

  function onKeyDown(e){
    if(e.key==='Escape'){
      e.preventDefault();
      close();
    }
  }

  document.addEventListener('keydown',onKeyDown);
  closeBtn.addEventListener('click',close);

  wrap.addEventListener('click',e=>{
    if(!dialog.contains(e.target))close();
  });

  wrap.querySelectorAll('.tm-tp-item').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const themeId=btn.dataset.theme;
      close();
      if(themeId!==current){
        go(themeId);
      }
    });
  });

  wrap.focus();
}
