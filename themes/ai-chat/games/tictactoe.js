const L8=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const win=b=>{for(const[a,c,d]of L8)if(b[a]&&b[a]===b[c]&&b[a]===b[d])return b[a];return b.includes(null)?null:'D'};
function mm(b,p){const w=win(b);if(w)return w==='O'?1:w==='X'?-1:0;let s=p==='O'?-2:2;for(let i=0;i<9;i++)if(!b[i]){b[i]=p;const v=mm(b,p==='O'?'X':'O');b[i]=null;s=p==='O'?Math.max(s,v):Math.min(s,v)}return s}
function samMove(b){let bi=-1,bs=-2;for(let i=0;i<9;i++)if(!b[i]){b[i]='O';const s=mm(b,'X');b[i]=null;if(s>bs){bs=s;bi=i}}b[bi]='O'}

export const tttHtml=()=>'<p>You are X, I am O. Your move.</p><div class="sam-board">'+Array.from({length:9},(_,i)=>`<button class="sam-cell" data-c="${i}" aria-label="Cell ${i+1}"></button>`).join('')+'</div><p class="sam-tstat">I play to win.</p>';

export function tttClick(k){
  const bd=k.closest('.sam-board'),all=k.closest('.sam-col')?.querySelectorAll('.sam-board');
  if(!bd||!all||bd!==all[all.length-1]||bd._o)return;
  const b=bd._b||(bd._b=Array(9).fill(null)),i=+k.dataset.c;
  if(b[i])return;
  b[i]='X';let w=win(b);
  if(!w){samMove(b);w=win(b)}
  bd.querySelectorAll('.sam-cell').forEach((c,j)=>{c.textContent=b[j]||'';c.disabled=!!b[j]||!!w});
  if(w){bd._o=1;bd.nextElementSibling.textContent=w==='D'?'Draw. Respectable.':w==='O'?'I win. It was scripted that way. Type /play for another round.':'You won? That is not in the script.'}
}