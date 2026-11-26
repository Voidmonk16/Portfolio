export function parse(){
  const h=location.hash.replace(/^#\/?/,'');
  const [name,q='']=h.split('?');
  return {name:name||'',mode:new URLSearchParams(q).get('mode')||'free'};
}
export function go(name,mode){location.hash='#/'+name+(mode?'?mode='+mode:'');}
export function start(onRoute){
  const run=()=>onRoute(parse());
  window.addEventListener('hashchange',run);
  run();
}