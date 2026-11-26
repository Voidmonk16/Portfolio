let stop=null;
export const stopMatrix=()=>{if(stop)stop()};

export function startMatrix(R){
  if(stop||matchMedia('(prefers-reduced-motion:reduce)').matches)return false;
  const d=document.createElement('div');d.className='sam-fx';d.innerHTML='<canvas></canvas>';R.appendChild(d);
  const c=d.firstChild,x=c.getContext('2d');
  c.width=R.clientWidth||innerWidth;c.height=R.clientHeight||innerHeight;
  const y=Array(Math.floor(c.width/16)).fill(0).map(()=>Math.random()*-50);
  const t=setInterval(()=>{
    x.fillStyle='rgba(0,0,0,.08)';x.fillRect(0,0,c.width,c.height);
    x.fillStyle='#35f06b';x.font='15px monospace';
    y.forEach((v,i)=>{x.fillText(String.fromCharCode(0x30A0+Math.random()*96),i*16,v*16);y[i]=v*16>c.height&&Math.random()>.975?0:v+1});
  },45);
  const k=e=>{if(e.key==='Escape')end()};
  const to=setTimeout(()=>end(),9000);
  function end(){clearInterval(t);clearTimeout(to);removeEventListener('keydown',k);d.remove();stop=null}
  addEventListener('keydown',k);d.addEventListener('click',end);
  stop=end;return true;
}