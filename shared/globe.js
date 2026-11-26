const WORLD='https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';
const TOPO='https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js';
const EARTH='https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-blue-marble.jpg';
const AUTO=.3,TILT0=.22;
const MARK={lat:10.79,lon:78.26};
const TEX=384,EW=1024,EH=512;
const TAU=Math.PI*2;
let world=null,loading=null,earth=null,earthLoading=null;
const loadScript=src=>new Promise((ok,no)=>{if(window.topojson)return ok();const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)});
const loadWorld=()=>loading||(loading=loadScript(TOPO).then(()=>fetch(WORLD)).then(r=>r.json()).then(t=>{world=topojson.feature(t,t.objects.countries)}).catch(()=>{}));
const rgb=h=>{h=h.trim();if(h[0]!=='#')return[255,255,255];if(h.length===4)h='#'+[...h.slice(1)].map(c=>c+c).join('');const n=parseInt(h.slice(1),16);return[n>>16,(n>>8)&255,n&255]};
const palette=()=>{const s=getComputedStyle(document.body);return{fg:rgb(s.getPropertyValue('--fg')),ac:rgb(s.getPropertyValue('--accent')),bg:rgb(s.getPropertyValue('--bg'))}};
const A=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;

export const preloadEarth=()=>earthLoading||(earthLoading=new Promise(ok=>{
  const img=new Image();img.crossOrigin='anonymous';
  img.onload=()=>{
    try{
      const c=document.createElement('canvas');c.width=EW;c.height=EH;
      const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(img,0,0,EW,EH);
      const px=new Uint32Array(x.getImageData(0,0,EW,EH).data.buffer);
      earth={px};ok(true);
    }catch(_){ok(false)}
  };
  img.onerror=()=>ok(false);img.src=EARTH;
}));

const ROWS=new Int16Array(4096);
for(let i=0;i<4096;i++){const y=i/2047.5-1;ROWS[i]=Math.min(EH-1,Math.floor((.5-Math.asin(Math.max(-1,Math.min(1,y)))/Math.PI)*EH))}
function atan2f(y,x){
  const ax=Math.abs(x),ay=Math.abs(y),mx=ax>ay?ax:ay,mn=ax>ay?ay:ax;if(mx===0)return 0;
  const a=mn/mx,s=a*a;let r=((-0.0464964749*s+0.15931422)*s-0.327622764)*s*a+a;
  if(ay>ax)r=1.57079637-r;if(x<0)r=3.14159274-r;return y<0?-r:r;
}

function makeEarth(){
  const off=document.createElement('canvas');off.width=off.height=TEX;
  const octx=off.getContext('2d'),img=octx.createImageData(TEX,TEX),out=new Uint32Array(img.data.buffer);
  const N=TEX*TEX,idx=new Int32Array(N),nxA=new Float32Array(N),nyA=new Float32Array(N),nzA=new Float32Array(N),
        row=new Int16Array(N),lon=new Float32Array(N),lit=new Uint16Array(N);
  let cnt=0,tabTilt=NaN;
  {const R=TEX/2;
    for(let sy=0;sy<TEX;sy++)for(let sx=0;sx<TEX;sx++){
      const nx=(sx+.5-R)/R,ny=(R-sy-.5)/R,n2=nx*nx+ny*ny;if(n2>=1)continue;
      const nz=Math.sqrt(1-n2);
      idx[cnt]=sy*TEX+sx;nxA[cnt]=nx;nyA[cnt]=ny;nzA[cnt]=nz;
      lit[cnt]=Math.round((.42+.58*nz)*256);
      cnt++;
    }}
  function build(tilt){
    const ct=Math.cos(tilt),sn=Math.sin(tilt);
    for(let k=0;k<cnt;k++){
      const y=nyA[k]*ct+nzA[k]*sn,z=-nyA[k]*sn+nzA[k]*ct;
      row[k]=ROWS[((y+1)*2047.5)|0];
      lon[k]=atan2f(nxA[k],z);
    }
    tabTilt=tilt;
  }
  return{canvas:off,render(ang,tilt){
    if(!(Math.abs(tilt-tabTilt)<=1e-4))build(tilt);
    const px=earth.px;
    for(let k=0;k<cnt;k++){
      let u=(lon[k]-ang)/TAU+.5;u-=Math.floor(u);
      const ti=row[k]*EW+((u*EW)|0),p=px[ti];
      const l=lit[k];
      let r=((p&255)*l)>>8,g=(((p>>8)&255)*l)>>8,b=(((p>>16)&255)*l)>>8;
      out[idx[k]]=0xff000000|((b>255?255:b)<<16)|((g>255?255:g)<<8)|(r>255?255:r);
    }
    octx.putImageData(img,0,0);
  }};
}

export function startGlobe(cv,opts={}){
  loadWorld();
  const ctx=cv.getContext('2d');let W=0,pal=palette(),raf=0,last=performance.now(),dead=false,down=false,ew=null;
  const st=opts.state||(opts.state={});
  if(st.ang==null)st.ang=0;if(st.tilt==null)st.tilt=TILT0;st.vel=st.vel||0;if(st.idle==null)st.idle=2;if(st.mix==null)st.mix=0;
  const fit=()=>{const d=Math.min(devicePixelRatio||1,2);W=cv.clientWidth;cv.width=cv.height=Math.round(W*d);ctx.setTransform(d,0,0,d,0,0)};
  fit();const ro=new ResizeObserver(fit);ro.observe(cv);
  const mo=new MutationObserver(()=>{pal=palette()});mo.observe(document.body,{attributes:true,attributeFilter:['class']});
  const R=()=>W*.42,C=()=>W/2;
  const P=(la,lo)=>{const a=la*Math.PI/180,b=lo*Math.PI/180+st.ang,x=Math.cos(a)*Math.sin(b),y=Math.sin(a),z=Math.cos(a)*Math.cos(b),ct=Math.cos(st.tilt),sn=Math.sin(st.tilt);
    return{x:C()+R()*x,y:C()-R()*(y*ct-z*sn),z:y*sn+z*ct}};
  const line=(pts,style,w)=>{ctx.strokeStyle=style;ctx.lineWidth=w;ctx.beginPath();let pen=false;for(const[la,lo]of pts){const p=P(la,lo);if(p.z<0){pen=false;continue}pen?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);pen=true}ctx.stroke()};
  function frame(t){
    if(dead)return;raf=requestAnimationFrame(frame);
    const dt=Math.min(.05,(t-last)/1000);last=t;if(document.hidden||!W)return;
    if(!down){st.idle+=dt;st.ang+=(st.vel+(st.idle>1.5?AUTO:0))*dt;st.vel*=Math.pow(.04,dt);
      if(st.idle>1.5)st.tilt+=(TILT0-st.tilt)*(1-Math.pow(.3,dt))}
    if(st.real&&!earth)preloadEarth();
    const goal=st.real&&earth?1:0;
    st.mix=Math.max(0,Math.min(1,st.mix+Math.sign(goal-st.mix)*dt/.6));
    const mix=st.mix;
    const c=C(),r=R();ctx.clearRect(0,0,W,W);
    const atm=ctx.createRadialGradient(c,c,r*.9,c,c,r*1.18);atm.addColorStop(0,A(pal.fg,.07*(1-mix)));atm.addColorStop(1,A(pal.fg,0));
    ctx.fillStyle=atm;ctx.beginPath();ctx.arc(c,c,r*1.18,0,7);ctx.fill();
    const sph=ctx.createRadialGradient(c-r*.25,c-r*.25,r*.05,c,c,r);sph.addColorStop(0,A(pal.fg,.012));sph.addColorStop(1,A(pal.bg,.92));
    ctx.fillStyle=sph;ctx.beginPath();ctx.arc(c,c,r,0,7);ctx.fill();
    if(mix>0&&earth){
      if(!ew)ew=makeEarth();
      ew.render(st.ang,st.tilt);
      ctx.save();ctx.globalAlpha=mix;ctx.beginPath();ctx.arc(c,c,r,0,7);ctx.clip();
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(ew.canvas,c-r,c-r,r*2,r*2);ctx.restore();
      const rim=ctx.createRadialGradient(c,c,r*.985,c,c,r*1.04);rim.addColorStop(0,`rgba(110,170,255,${(.22*mix).toFixed(3)})`);rim.addColorStop(1,'rgba(110,170,255,0)');
      ctx.fillStyle=rim;ctx.beginPath();ctx.arc(c,c,r*1.04,0,7);ctx.fill();
    }
    if(mix<1){
      ctx.globalAlpha=1-mix;
      for(let la=-75;la<=75;la+=30)line(Array.from({length:121},(_,i)=>[la,-180+i*3]),A(pal.fg,.1),.6);
      for(let lo=-180;lo<180;lo+=30)line(Array.from({length:61},(_,i)=>[-90+i*3,lo]),A(pal.fg,.1),.6);
      if(world)for(const f of world.features){const g=f.geometry,polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
        for(const poly of polys)for(const ring of poly)line(ring.map(q=>[q[1],q[0]]),A(pal.fg,.8),.9)}
      line(Array.from({length:181},(_,i)=>[0,-180+i*2]),A(pal.fg,.28),1);
      ctx.globalAlpha=1;
    }
    ctx.strokeStyle=A(pal.fg,.4*(1-mix));ctx.lineWidth=1;ctx.beginPath();ctx.arc(c,c,r,0,7);ctx.stroke();
    const m=P(MARK.lat,MARK.lon);
    if(m.z>0&&Math.floor(t/750)%2===0){const pulse=6+2.5*Math.abs(Math.sin(t/500));
      ctx.strokeStyle=A(pal.ac,.55);ctx.lineWidth=1;ctx.beginPath();ctx.arc(m.x,m.y,pulse,0,7);ctx.stroke();
      ctx.beginPath();ctx.moveTo(m.x-9,m.y);ctx.lineTo(m.x+9,m.y);ctx.moveTo(m.x,m.y-9);ctx.lineTo(m.x,m.y+9);ctx.stroke();
      ctx.fillStyle=A(pal.ac,1);ctx.beginPath();ctx.arc(m.x,m.y,3,0,7);ctx.fill()}
  }
  let cleanup=()=>{};
  if(opts.interactive){
    let px=0,py=0,lt=0;
    cv.style.touchAction='none';cv.style.cursor='grab';
    const onDown=e=>{down=true;px=e.clientX;py=e.clientY;lt=performance.now();st.vel=0;st.idle=0;try{cv.setPointerCapture(e.pointerId)}catch(_){}cv.style.cursor='grabbing'};
    const onMove=e=>{if(!down)return;const k=1/R(),dx=e.clientX-px,dy=e.clientY-py,now=performance.now();px=e.clientX;py=e.clientY;
      st.ang+=dx*k;st.tilt=Math.max(-1,Math.min(1,st.tilt+dy*k));st.vel=dx*k/Math.max(.008,(now-lt)/1000);lt=now;st.idle=0;cv.dataset.rot=st.ang.toFixed(3)};
    const onUp=()=>{if(!down)return;down=false;cv.style.cursor='grab';st.vel=Math.max(-4,Math.min(4,st.vel))};
    cv.addEventListener('pointerdown',onDown);cv.addEventListener('pointermove',onMove);cv.addEventListener('pointerup',onUp);cv.addEventListener('pointercancel',onUp);
    cleanup=()=>{cv.removeEventListener('pointerdown',onDown);cv.removeEventListener('pointermove',onMove);cv.removeEventListener('pointerup',onUp);cv.removeEventListener('pointercancel',onUp)};
  }
  raf=requestAnimationFrame(frame);
  return()=>{cleanup();dead=true;cancelAnimationFrame(raf);ro.disconnect();mo.disconnect()};
}