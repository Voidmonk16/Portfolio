
/* ---- THE TEXT. tone: 'pos' = green, 'neg' = red, none = normal theme colours ---- */
const FACTS={
  wire:{
    left:[
      {k:'01',t:'Earth has a magnetic tail',b:'Earth’s magnetic field stretches millions of kilometres away from the planet, forming a magnetotail that trails behind us as solar wind pushes against it. We live inside an invisible structure extending far beyond the Moon.'},
      {k:'02',t:'You are travelling through space right now',b:'Earth orbits the Sun at roughly 107,000 km/h, while the Sun carries our entire solar system around the Milky Way at roughly 220 km/s. Even standing still, you are part of an extraordinary cosmic journey.'}
    ],
    right:[
      {k:'03',t:'Our entire world can disappear into a pixel',b:'From about 6 billion kilometres away, Earth appeared as a tiny, pale-blue speck in Voyager 1’s famous photograph. Every human life, civilisation and conflict existed within that single point of light.'},
      {k:'04',t:'Our atmosphere is astonishingly thin',b:'Compared with Earth\'s diameter, the atmosphere is a remarkably slender envelope. Most of the air we breathe is concentrated in the lowest layers, leaving an immense, hostile vacuum just beyond our protective sky.'}
    ]
  },
  real:{
    left:[
      {k:'01',tone:'pos',t:'You exist during an extraordinary window',b:'You were born in an age when humanity can photograph distant galaxies, map the human genome, explore other worlds and see Earth from space. For most of human history, these wonders were unimaginable. You get to live when the universe is becoming visible to us.'},
      {k:'02',tone:'pos',t:'2.17 Million Discovered Stories',b:'Earth has given humanity more than 2.17 million scientifically described species to discover, study, and name. Yet the living world still holds countless secrets waiting to be uncovered. You were born in an age when we can explore the deepest oceans, examine life at a microscopic scale, and discover organisms never documented before. Even after centuries of exploration, Earth is not done surprising us.'}
    ],
    right:[
      {k:'03',tone:'neg',t:'Some species vanish before we even discover them.',b:'Scientists estimate that many species remain undescribed, especially among insects, fungi and other less-studied organisms. Habitat destruction can erase species before science has named or understood them. We may be losing forms of life whose existence we never even knew to mourn.'},
      {k:'04',tone:'neg',t:'The Age of Unfinished Intelligence',b:'We have mapped the planet, split the atom, decoded DNA, and built machines capable of learning. Yet we still draw imaginary lines across the Earth, wage wars over territory and power, and let millions live without food, shelter, or basic dignity. Humanity has reached extraordinary heights of intelligence, but poverty persists, borders divide us, and politics turns people against one another. Perhaps the most horrifying thing about our civilisation is not how little we know, but how much we understand—and how much suffering we still allow.'}
    ]
  }
};

const CAPTION='i took sometime to design what i need so why not make it useful...so i added some facts that i love about our home..';

const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const RING=1.4;
const MIN_W=150;
const MIN_VW=900,MIN_VH=520;

let cssReady=null;
function loadCss(){
  if(cssReady)return cssReady;
  cssReady=new Promise(ok=>{
    const l=document.createElement('link');
    l.id='tm-gx-css';l.rel='stylesheet';l.href=new URL('./globe-text.css',import.meta.url).href;
    l.addEventListener('load',ok);l.addEventListener('error',ok);setTimeout(ok,2000);
    document.head.appendChild(l);
  });
  return cssReady;
}

export function mountGlobeText(page,cv){
  const R=page.closest('.tm-root')||document.documentElement;
  const sp=()=>parseFloat(getComputedStyle(R).getPropertyValue('--tm-speed'))||1;
  const T=ms=>Math.round(ms/sp());

  const root=document.createElement('div');root.className='tm-gtext';
  const meas=document.createElement('div');meas.className='tm-gx-m';meas.setAttribute('aria-hidden','true');
  const tog=document.createElement('button');tog.className='tm-gx-tog';tog.type='button';tog.setAttribute('aria-pressed','false');
  const dia=document.createElement('i'),cap=document.createElement('span');
  dia.setAttribute('aria-hidden','true');cap.className='tm-gx-cap';cap.textContent=CAPTION;tog.append(dia,cap);
  root.appendChild(meas);page.append(root,tog);

  let mode='wire',isOpen=false,shown=false,swapT=0,resizeT=0,ready=loadCss();
  root.classList.add('tm-gx-off');

  const cache=new Map();
  const wordW=(cls,w)=>{
    const key=cls+'|'+w;let v=cache.get(key);
    if(v==null){const s=document.createElement('span');s.className='tm-gx-l '+cls;s.style.cssText='position:static;display:inline-block;visibility:hidden';s.textContent=w;meas.appendChild(s);v=s.getBoundingClientRect().width;s.remove();cache.set(key,v)}
    return v;
  };
  const spaceW=cls=>wordW(cls,'a a')-wordW(cls,'aa');
  const lineH=cls=>{
    const key='lh|'+cls;let v=cache.get(key);
    if(v==null){const s=document.createElement('span');s.className='tm-gx-l '+cls;s.style.cssText='position:static;display:inline-block;visibility:hidden';s.textContent='Ag';meas.appendChild(s);
      v=Math.round(parseFloat(getComputedStyle(s).lineHeight)||s.getBoundingClientRect().height);s.remove();cache.set(key,v)}
    return v;
  };

  function build(anim,delayMs){
    root.querySelectorAll('.tm-gx-l').forEach(n=>n.remove());
    const vw=page.clientWidth,vh=page.clientHeight;
    if(vw<MIN_VW||vh<MIN_VH)return;
    const cr=cv.getBoundingClientRect(),pr=page.getBoundingClientRect();
    const cx=cr.left-pr.left+cr.width/2,cy=cr.top-pr.top+cr.height/2;
    const rc=cr.width*.42*RING;
    const pad=Math.max(14,Math.min(40,vw*.03)),maxW=Math.min(vw*.3,600),mid=28,top=84,bot=vh-70;

    function span(side,y,lh){
      const dy=(y<=cy&&cy<=y+lh)?0:Math.min(Math.abs(y-cy),Math.abs(y+lh-cy));
      const half=dy<rc?Math.sqrt(rc*rc-dy*dy):0;
      if(side==='L'){const x1=cx-Math.max(half,mid);return{x0:Math.max(pad,x1-maxW),x1}}
      const x0=cx+Math.max(half,mid);return{x0,x1:Math.min(vw-pad,x0+maxW)};
    }

    function flow(side,facts,y0,g){
      const lines=[];let y=y0,bottom=y0,guard=0;
      const put=(cls,tone,text,gap,wrap)=>{
        const lh=lineH(cls),sw=spaceW(cls),words=wrap?text.split(/\s+/):[text];let i=0;
        while(i<words.length&&guard++<400){
          const s=span(side,y,lh),room=s.x1-s.x0;
          if(room<MIN_W){y+=lh;continue}
          let line=words[i],w=wordW(cls,words[i]);i++;
          while(i<words.length){const add=sw+wordW(cls,words[i]);if(w+add>room-2)break;line+=' '+words[i];w+=add;i++}
          lines.push({side,cls,tone,text:line,x0:s.x0,x1:s.x1,y,lh});y+=lh;bottom=y;
        }
        y+=gap;
      };
      facts.forEach((f,n)=>{
        put('tm-gx-tag',f.tone,'// '+f.k,2,false);
        put('tm-gx-ttl',f.tone,f.t,6,true);
        put('tm-gx-bd',f.tone,f.b,n<facts.length-1?g:0,true);
      });
      return{lines,bottom};
    }

    function column(side,facts){
      const G0=24,span=Math.min(bot-top,rc*1.8);
      let g=G0,y0=cy-span/2,res=flow(side,facts,y0,g);
      for(let it=0;it<5&&facts.length>1;it++){
        const h=res.bottom-y0,ng=Math.max(G0,Math.min(400,g+(span-h)/(facts.length-1)));
        if(Math.abs(ng-g)<1)break;
        g=ng;res=flow(side,facts,y0,g);
      }
      const h=res.bottom-y0;
      if(h<span-3){y0=Math.max(top,cy-h/2);res=flow(side,facts,y0,g)}
      else if(h>span+3){y0=Math.max(top,Math.min(cy-h/2,bot-h));res=flow(side,facts,y0,G0)}
      return res.lines;
    }

    const F=FACTS[mode],all=[...column('L',F.left),...column('R',F.right)];
    root.classList.toggle('tm-gx-anim',!!anim&&!reduce);
    root.style.setProperty('--gx-d',(delayMs||0)+'ms');
    const idx={L:0,R:0},frag=document.createDocumentFragment();
    for(const l of all){
      const d=document.createElement('div');
      d.className='tm-gx-l '+l.cls+' tm-gx-'+l.side+(l.tone?' tm-gx-'+l.tone:'');
      d.style.cssText=`left:${l.x0.toFixed(1)}px;top:${l.y.toFixed(1)}px;width:${(l.x1-l.x0).toFixed(1)}px;height:${l.lh}px;line-height:${l.lh}px;--i:${idx[l.side]++}`;
      d.textContent=l.text;frag.appendChild(d);
    }
    root.appendChild(frag);
  }

  function setShown(v){
    if(v===shown)return;shown=v;tog.setAttribute('aria-pressed',String(v));
    if(v){
      root.classList.remove('tm-gx-anim');void root.offsetWidth;
      if(!reduce){root.style.setProperty('--gx-d','0ms');root.classList.add('tm-gx-anim')}
      root.classList.remove('tm-gx-off');
    }else root.classList.add('tm-gx-off');
  }
  tog.addEventListener('click',()=>setShown(!shown));
  document.addEventListener('keydown',e=>{
    if(!isOpen||e.ctrlKey||e.metaKey||e.altKey||e.key.toLowerCase()!=='t')return;
    if(/^(input|textarea|select)$/i.test(e.target.tagName))return;
    setShown(!shown);
  });
  addEventListener('resize',()=>{if(!isOpen)return;clearTimeout(resizeT);resizeT=setTimeout(()=>build(false),150)});

  return{
    async open(){isOpen=true;await ready;if(document.fonts&&document.fonts.ready)await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,800))]);
      if(isOpen)build(true,T(900))},
    close(){isOpen=false;setShown(false);clearTimeout(swapT);root.classList.remove('tm-gx-swap');root.querySelectorAll('.tm-gx-l').forEach(n=>n.remove())},
    setMode(m){
      if(m===mode)return;mode=m;if(!isOpen)return;
      clearTimeout(swapT);root.classList.add('tm-gx-swap');
      swapT=setTimeout(()=>{build(true,T(80));root.classList.remove('tm-gx-swap')},reduce?0:T(260));
    }
  };
}