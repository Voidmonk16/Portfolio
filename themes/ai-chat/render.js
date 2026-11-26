
export const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

const ICONS={
  side:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
  new:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  up:'<path d="M12 19V5M5 12l7-7 7 7"/>',
  copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/>',
  up2:'<path d="M7 11v9H4v-9zM7 11l4-8a2 2 0 012 2v4h6a2 2 0 012 2l-1.5 7a2 2 0 01-2 1.5H7"/>',
  dn2:'<path d="M17 13V4h3v9zM17 13l-4 8a2 2 0 01-2-2v-4H5a2 2 0 01-2-2l1.5-7A2 2 0 016.5 4H17"/>'
};
export const icon=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

export const ACTS=`<div class="sam-acts"><button class="sam-ibtn" data-act="copy" aria-label="Copy">${icon('copy')}</button><button class="sam-ibtn" aria-label="Good response">${icon('up2')}</button><button class="sam-ibtn" aria-label="Bad response">${icon('dn2')}</button></div>`;
export const aMsg=h=>`<div class="sam-msg sam-a"><div class="sam-b">${h}${ACTS}</div></div>`;

export const histHtml=(chats,cur)=>`<div class="sam-s-lbl">Recent</div>`+chats.map(c=>`<button class="sam-nav ${c.id===cur?'on':''}" data-id="${c.id}">${esc(c.title)}</button>`).join('');

export const emptyHtml=(greeting,chips)=>`<div class="sam-empty"><div class="sam-mark sam-big">S</div><h1>${esc(greeting)}, explorer</h1><p class="sam-sub">What do you want to know about VoidMonk?</p><div class="sam-chips">${chips.map(c=>`<button class="sam-chip" data-chip="${c.id}">${esc(c.title)}</button>`).join('')}</div></div>`;

export const shell=()=>`<div class="sam-root">
  <div class="sam-app">
    <aside class="sam-side" data-sam="side">
      <div class="sam-s-top"><div class="sam-mark">S</div><button class="sam-ibtn" data-act="close-side" aria-label="Close sidebar">${icon('side')}</button></div>
      <button class="sam-nav" data-act="new-chat">${icon('new')}New chat</button>
      <button class="sam-nav" data-act="focus-input">${icon('search')}Search chats</button>
      <div class="sam-hist" data-sam="hist"></div>
      <div class="sam-s-foot">Scripted Answers Machine<br>Every answer is written by VoidMonk.</div>
    </aside>
    <div class="sam-scrim" data-act="close-side" aria-hidden="true"></div>
    <main class="sam-main">
      <div class="sam-top">
        <button class="sam-ibtn" data-act="open-side" aria-label="Open sidebar">${icon('side')}</button>
        <div class="sam-title">S.A.M. <small>v1.1</small></div>
        <div class="sam-top-actions"><button class="sam-ibtn" data-act="settings-open" aria-label="Settings">${icon('settings')}</button></div>
      </div>
      <div class="sam-scroll" data-sam="scroll"><div class="sam-col" data-sam="col"></div></div>
      <div class="sam-comp"><div class="sam-box">
        <textarea data-sam="in" rows="1" placeholder="Ask anything" aria-label="Ask anything"></textarea>
        <button class="sam-send" data-sam="send" aria-label="Send message">${icon('up')}</button>
      </div></div>
    </main>
  </div>
  <div class="sam-modal-bg" data-sam="modal"><div class="sam-modal" role="dialog" aria-modal="true" aria-label="Settings">
    <div class="sam-modal-head"><h2>Settings</h2><button class="sam-ibtn" data-act="settings-close" aria-label="Close settings">✕</button></div>
    <div class="sam-modal-row"><span>Chat style</span><select class="sam-modal-select" data-sam="style" aria-label="Chat style"><option value="default">Default Dark</option><option value="gemini">Gemini</option></select></div>
    <div class="sam-modal-row"><span>Interface</span><select class="sam-modal-select" data-sam="iface" aria-label="Interface"><option value="ai-chat">AI Chat</option><option value="terminal">Terminal</option><option value="medieval">Medieval</option><option value="retro-1994">Retro 1994</option></select></div>
  </div></div>
</div>`;