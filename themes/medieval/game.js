
import { drawDieFace } from './dieface.js';

const THREE_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

function loadScript(src){
  return new Promise((resolve, reject) => {
    if(window.THREE){ resolve(); return; }
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
}

function loadCss(){
  if(document.getElementById('med-theme-css')) return;
  const l = document.createElement('link');
  l.id = 'med-theme-css'; l.rel = 'stylesheet';
  l.href = new URL('./theme.css', import.meta.url).href;
  document.head.appendChild(l);
  if(!document.getElementById('gc-css')){
    const st = document.createElement('style');
    st.id = 'gc-css'; st.textContent = GC_CSS;
    document.head.appendChild(st);
  }
}

function loadFonts(){
  return new Promise(resolve => {
    if(document.getElementById('med-google-fonts')){ resolve(); return; }
    const l = document.createElement('link');
    l.id = 'med-google-fonts'; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700;900&family=Cinzel+Decorative:wght@700&family=MedievalSharp&family=EB+Garamond:ital,wght@0,400;0,600;0,700;1,400&display=swap';
    l.onload = resolve; l.onerror = resolve;
    document.head.appendChild(l);
    setTimeout(resolve, 2500);
  });
}

const GC_CSS = `
.gc-root .gc-dock{position:fixed;left:0;right:0;bottom:calc(46px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;z-index:3}
.gc-root .gc-dock *{pointer-events:auto}
.gc-root .gc-roll-out{min-height:20px;color:var(--gold);font-weight:700;font-size:14px;letter-spacing:.1em;text-shadow:0 2px 6px rgba(0,0,0,.7)}
.gc-root .gc-roll{padding:9px 26px;border-radius:18px;background:rgba(20,3,6,.78);border:1px solid rgba(212,175,55,.5);color:var(--gold);font:700 12px "Cinzel",Georgia,serif;letter-spacing:.14em;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.5);transition:all .22s ease}
.gc-root .gc-roll:hover:not(:disabled){border-color:var(--gold);color:#fff5db;box-shadow:0 0 12px rgba(212,175,55,.45),0 4px 16px rgba(0,0,0,.6);transform:scale(1.05)}
.gc-root .gc-roll:disabled{opacity:.5;cursor:default}
.gc-root .gc-turn{position:fixed;top:calc(56px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);display:flex;gap:10px;align-items:center;padding:5px 16px;border-radius:16px;background:rgba(20,3,6,.7);border:1px solid rgba(212,175,55,.3);font-size:11px;letter-spacing:.12em;white-space:nowrap;pointer-events:none;z-index:3}
.gc-root .gc-turn .dot{width:9px;height:9px;border-radius:50%;box-shadow:0 0 8px currentColor}
.gc-root .gc-turn .pos{opacity:.7}
.gc-root .gc-win{position:fixed;inset:0;display:none;place-items:center;background:rgba(10,1,3,.62);z-index:10}
.gc-root .gc-win.show{display:grid}
.gc-root .gc-panel{text-align:center;padding:28px 38px;border-radius:12px;background:rgba(20,3,6,.94);border:1px solid var(--gold);box-shadow:0 0 30px rgba(212,175,55,.35)}
.gc-root .gc-panel h2{margin:0 0 6px;color:var(--gold);font-size:24px;letter-spacing:.14em}
.gc-root .gc-panel p{margin:0 0 18px;opacity:.85;letter-spacing:.05em}
.gc-root .gc-dock,.gc-root .gc-turn,.gc-root #hint,.gc-root #med-hud,.gc-root .med-return-btn{transition:opacity .8s ease}
.gc-root.gc-intro .gc-dock,.gc-root.gc-intro .gc-turn,.gc-root.gc-intro #hint,.gc-root.gc-intro #med-hud,.gc-root.gc-intro .med-return-btn{opacity:0;pointer-events:none}
`;

export async function mount(root){
  if(!document.getElementById('gc-css')){ const st = document.createElement('style'); st.id = 'gc-css'; st.textContent = GC_CSS; document.head.appendChild(st); }
  loadCss();
  await Promise.all([loadScript(THREE_SRC), loadFonts()]);
  const THREE = window.THREE;

  root.innerHTML = `<div class="med-root gc-root">
    <a href="#/medieval" class="med-return-btn" aria-label="Return to the Library">LIBRARY</a>
    <div id="med-hud"><span class="hud-title">GYAN CHAUPAR</span><span class="hud-sep">\u2756</span><span class="hud-page">Snakes &amp; Ladders</span></div>
    <div class="gc-turn"><span class="dot" id="turnDot"></span><span id="turnTxt">YOUR TURN</span><span class="pos" id="pos"></span></div>
    <div class="gc-win" id="win"><div class="gc-panel"><h2 id="winTitle"></h2><p id="winSub"></p><button class="gc-roll" id="again">PLAY AGAIN</button></div></div>
    <div class="gc-dock"><div class="gc-roll-out" id="rollOut"></div><button class="gc-roll" id="rollBtn">ROLL DICE</button></div>
    <div id="hint">Drag to turn \u00b7 Scroll or pinch to zoom</div>
  </div>`;
  const medRoot = root.querySelector('.gc-root');
  let alive = true, rafId = 0, intro = null;
  const NOOP = () => ({ style: {}, classList: { add(){}, remove(){} }, addEventListener(){} });

const LADDERS=[[2,23],[8,29],[13,33],[21,42],[28,76],[38,59],[51,67],[57,83],[71,91]];
const SNAKES=[[32,10],[36,6],[44,22],[48,26],[62,18],[69,50],[88,24],[95,56],[97,78],[99,80]];

const W=1024,H=1280,GX=62,GY=300,CS=90;
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const R=rng(7);
function cc(n){const i=n-1,row=Math.floor(i/10),k=i%10,col=row%2===0?k:9-k;return[GX+(col+.5)*CS,GY+(9-row+.5)*CS]}

function drawBoard(){
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  let g=x.createRadialGradient(W/2,H/2,100,W/2,H/2,820);
  g.addColorStop(0,'#eab34c');g.addColorStop(.7,'#d9962f');g.addColorStop(1,'#b8741f');
  x.fillStyle=g;x.fillRect(0,0,W,H);
  for(let i=0;i<9000;i++){x.fillStyle=`rgba(${R()<.5?'90,40,10':'255,230,150'},${R()*.09})`;x.fillRect(R()*W,R()*H,R()*3+1,R()*3+1)}
  for(let i=0;i<14;i++){const px=R()*W,py=R()*H,r=40+R()*120,s=x.createRadialGradient(px,py,0,px,py,r);s.addColorStop(0,'rgba(110,50,10,.12)');s.addColorStop(1,'rgba(110,50,10,0)');x.fillStyle=s;x.fillRect(px-r,py-r,r*2,r*2)}
  const wl=(x1,y1,x2,y2,col,w)=>{x.strokeStyle=col;x.lineWidth=w;x.lineCap='round';x.beginPath();x.moveTo(x1,y1);const n=10;for(let i=1;i<=n;i++){const t=i/n,j=i<n?1:0;x.lineTo(x1+(x2-x1)*t+(R()-.5)*2.4*j,y1+(y2-y1)*t+(R()-.5)*2.4*j)}x.stroke()};
  x.strokeStyle='#b3261a';x.lineWidth=5;x.strokeRect(14,14,W-28,H-28);x.lineWidth=3;x.strokeRect(46,46,W-92,H-92);
  for(let t=0;t<2;t++){const L=t?W-40:20;for(let y=60;y<H-50;y+=16){x.fillStyle=(y/16)%2?'#2a0d0a':'#b3261a';x.beginPath();x.arc(L+10,y,4,0,7);x.fill()}}
  for(let t=0;t<2;t++){const T=t?H-40:20;for(let xx=60;xx<W-50;xx+=16){x.fillStyle=(xx/16)%2?'#2a0d0a':'#b3261a';x.beginPath();x.arc(xx,T+10,4,0,7);x.fill()}}
  for(let r=0;r<10;r++)for(let k=0;k<10;k++)if((r+k)%2){x.fillStyle='rgba(150,45,20,.08)';x.fillRect(GX+k*CS,GY+r*CS,CS,CS)}
  for(let i=0;i<=10;i++){wl(GX+i*CS,GY,GX+i*CS,GY+10*CS,'#b3261a',3);wl(GX,GY+i*CS,GX+10*CS,GY+i*CS,'#b3261a',3)}
  x.strokeStyle='#2a0d0a';x.lineWidth=3;x.strokeRect(GX-3,GY-3,10*CS+6,10*CS+6);
  x.font='600 15px Georgia,serif';x.textBaseline='top';
  for(let n=1;n<=100;n++){const[cx,cy]=cc(n);x.fillStyle='rgba(80,18,10,.8)';x.fillText(n,cx-CS/2+6,cy-CS/2+5)}
  LADDERS.forEach(([a,b])=>{const[x1,y1]=cc(a),[x2,y2]=cc(b),dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy),nx=-dy/L*9,ny=dx/L*9;
    for(let s=-1;s<=1;s+=2){x.strokeStyle='#8f1a10';x.lineWidth=6;x.beginPath();x.moveTo(x1+nx*s,y1+ny*s);x.lineTo(x2+nx*s,y2+ny*s);x.stroke();x.strokeStyle='#d6402a';x.lineWidth=3;x.stroke()}
    x.strokeStyle='#8f1a10';x.lineWidth=4;for(let d=22;d<L-10;d+=26){const t=d/L;x.beginPath();x.moveTo(x1+dx*t-nx,y1+dy*t-ny);x.lineTo(x1+dx*t+nx,y1+dy*t+ny);x.stroke()}});
  SNAKES.forEach(([h,tl],si)=>{const[x1,y1]=cc(h),[x2,y2]=cc(tl),dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy),nx=-dy/L,ny=dx/L,ph=si*1.7,pts=[];
    for(let i=0;i<=90;i++){const t=i/90,o=Math.sin(t*Math.PI*(2+L/260)+ph)*20*(.25+.75*Math.sin(t*Math.PI));pts.push([x1+dx*t+nx*o,y1+dy*t+ny*o,2+11*Math.pow(1-t,.6)])}
    x.lineCap='round';for(let i=1;i<pts.length;i++){x.strokeStyle='#150807';x.lineWidth=pts[i][2];x.beginPath();x.moveTo(pts[i-1][0],pts[i-1][1]);x.lineTo(pts[i][0],pts[i][1]);x.stroke()}
    x.fillStyle='rgba(212,175,55,.55)';for(let i=6;i<85;i+=7){x.beginPath();x.arc(pts[i][0],pts[i][1],1.6,0,7);x.fill()}
    const a=Math.atan2(pts[1][1]-pts[0][1],pts[1][0]-pts[0][0])+Math.PI;
    x.save();x.translate(pts[0][0],pts[0][1]);x.rotate(a);x.fillStyle='#150807';x.beginPath();x.ellipse(0,0,15,10,0,0,7);x.fill();
    x.strokeStyle='#c4261a';x.lineWidth=2;x.beginPath();x.moveTo(15,0);x.lineTo(26,0);x.lineTo(30,-4);x.moveTo(26,0);x.lineTo(30,4);x.stroke();
    x.fillStyle='#f3d27a';x.beginPath();x.arc(4,-4,2.2,0,7);x.arc(4,4,2.2,0,7);x.fill();x.restore()});
  const temple=(sx,base,w,h,col,tiers)=>{const ink='#2a0d0a',gl='#e8c25a';x.lineWidth=2;x.strokeStyle=ink;
    for(let s=0;s<3;s++){const pw=w+18-s*7;x.fillStyle=s%2?'#b8741f':'#caa04a';x.fillRect(sx-pw/2,base-5*(s+1),pw,5);x.strokeRect(sx-pw/2,base-5*(s+1),pw,5)}
    const by=base-15;x.fillStyle=col;x.fillRect(sx-w/2,by-h,w,h);x.strokeRect(sx-w/2,by-h,w,h);
    x.fillStyle=gl;for(let i=0;i<=4;i++){const px=sx-w/2+i*(w-5)/4;x.fillRect(px,by-h,5,h);x.strokeRect(px,by-h,5,h)}
    x.fillStyle=ink;x.beginPath();x.moveTo(sx-w*.13,by);x.lineTo(sx-w*.13,by-h*.5);x.arc(sx,by-h*.5,w*.13,Math.PI,0);x.lineTo(sx+w*.13,by);x.fill();
    x.fillStyle=gl;x.fillRect(sx-w/2-4,by-h-5,w+8,6);x.strokeRect(sx-w/2-4,by-h-5,w+8,6);
    let ty=by-h-5,tw=w+2;
    for(let t=0;t<tiers;t++){const th=Math.max(10,h*.45),nw=tw*.74;x.fillStyle=t%2?gl:col;x.beginPath();x.moveTo(sx-tw/2,ty);x.lineTo(sx-nw/2,ty-th);x.lineTo(sx+nw/2,ty-th);x.lineTo(sx+tw/2,ty);x.closePath();x.fill();x.stroke();
      x.fillStyle=ink;for(let d=-1;d<=1;d++){x.beginPath();x.arc(sx+d*tw*.2,ty-1,2.2,Math.PI,0);x.fill()}
      x.fillStyle=gl;x.fillRect(sx-nw/2-2,ty-th-3,nw+4,4);x.strokeRect(sx-nw/2-2,ty-th-3,nw+4,4);ty-=th+3;tw=nw}
    x.fillStyle=gl;x.beginPath();x.ellipse(sx,ty-3,tw*.42,4,0,0,7);x.fill();x.stroke();x.beginPath();x.arc(sx,ty-11,5,0,7);x.fill();x.stroke();
    x.beginPath();x.moveTo(sx,ty-16);x.lineTo(sx,ty-28);x.stroke();x.fillStyle='#c4261a';x.beginPath();x.moveTo(sx,ty-28);x.lineTo(sx+11,ty-24);x.lineTo(sx,ty-20);x.fill()};
  const shrine=(sx,base,w,h,col)=>{x.fillStyle=col;x.fillRect(sx-w/2,base-h,w,h);x.strokeStyle='#2a0d0a';x.lineWidth=2;x.strokeRect(sx-w/2,base-h,w,h);
    x.beginPath();x.moveTo(sx-w/2-3,base-h);x.quadraticCurveTo(sx,base-h-w*.95,sx+w/2+3,base-h);x.closePath();x.fill();x.stroke();
    x.fillStyle='#2a0d0a';x.beginPath();x.arc(sx,base-h*.4,w*.16,Math.PI,0);x.fillRect(sx-w*.16,base-h*.4,w*.32,h*.4);x.fill();
    x.strokeStyle='#2a0d0a';x.beginPath();x.moveTo(sx,base-h-w*.5);x.lineTo(sx,base-h-w*.5-12);x.stroke()};
  for(let k=0;k<10;k++){const sx=GX+(k+.5)*CS;if(k===4||k===5)continue;temple(sx,GY-4,34,26,k%2?'#2f6a60':'#c4261a',2)}




  x.fillStyle='#e8c25a';x.strokeStyle='#2a0d0a';x.lineWidth=4;x.beginPath();x.arc(512,50,100,.08*Math.PI,.92*Math.PI);x.arc(512,26,92,.92*Math.PI,.08*Math.PI,true);x.closePath();x.fill();x.stroke();
  temple(512,GY-4,100,56,'#c4261a',2);
  {const[cx,cy]=cc(100);x.fillStyle='#2a0d0a';x.beginPath();x.arc(cx+8,cy+6,24,0,7);x.fill();x.fillStyle='#e8b04a';x.beginPath();x.arc(cx+16,cy+2,20,0,7);x.fill()}
  const figure=(fx,m)=>{x.save();x.translate(fx,0);x.scale(m,1);
    x.fillStyle='#f0d9a0';x.strokeStyle='#b3261a';x.lineWidth=3;x.beginPath();x.moveTo(-26,95);x.lineTo(26,95);x.lineTo(78,235);x.lineTo(-78,235);x.closePath();x.fill();x.stroke();
    x.fillStyle='rgba(179,38,26,.7)';for(let yy=115;yy<230;yy+=14)for(let xx=-60;xx<=60;xx+=14){const lim=26+(yy-95)*.37;if(Math.abs(xx)<lim-6){x.beginPath();x.arc(xx+((yy/14)%2)*7,yy,2,0,7);x.fill()}}
    x.fillStyle='#f0d9a0';x.beginPath();x.arc(0,72,22,0,7);x.fill();x.stroke();
    x.fillStyle='#2a0d0a';x.beginPath();x.arc(0,66,22,Math.PI,0);x.fill();x.beginPath();x.arc(-8,74,2,0,7);x.arc(8,74,2,0,7);x.fill();
    x.strokeStyle='#c4261a';x.lineWidth=4;x.beginPath();x.moveTo(-18,50);x.lineTo(-10,30);x.lineTo(0,42);x.lineTo(10,30);x.lineTo(18,50);x.stroke();
    x.strokeStyle='#b3261a';x.lineWidth=4;x.beginPath();x.moveTo(24,105);x.lineTo(62,60);x.stroke();x.fillStyle='#2f6a60';x.fillRect(54,38,14,32);
    x.restore()};

  x.fillStyle='#2a0d0a';[[90,120],[110,200],[320,110],[330,190],[700,120],[690,200],[940,150],[910,60]].forEach(([lx,ly])=>{x.beginPath();x.ellipse(lx,ly,12,6,R()*3,0,7);x.fill()});
  [[330,150,-.15],[690,150,.15]].forEach(([fx,fy,rt])=>{x.save();x.translate(fx,fy);x.rotate(rt);x.fillStyle='#c4261a';x.fillRect(-45,-9,90,18);x.restore()});
  x.fillStyle='#2e4a40';x.fillRect(GX,GY+10*CS+14,10*CS,48);x.strokeStyle='#2a0d0a';x.lineWidth=3;x.strokeRect(GX,GY+10*CS+14,10*CS,48);
  x.fillStyle='rgba(212,175,55,.45)';for(let k=0;k<60;k++)x.fillRect(GX+14+k*14.8,GY+10*CS+28,6,3+R()*10);
  const v=x.createRadialGradient(W/2,H/2,300,W/2,H/2,860);v.addColorStop(0,'rgba(60,20,0,0)');v.addColorStop(1,'rgba(60,20,0,.35)');x.fillStyle=v;x.fillRect(0,0,W,H);
  return c;
}

function woodCanvas(base,dark){const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d'),r=rng(3);x.fillStyle=base;x.fillRect(0,0,512,512);
  for(let i=0;i<140;i++){x.strokeStyle=`rgba(${dark},${.08+r()*.18})`;x.lineWidth=1+r()*3;x.beginPath();let y=r()*512;x.moveTo(0,y);for(let xx=0;xx<=512;xx+=64){y+=(r()-.5)*8;x.lineTo(xx,y)}x.stroke()}
  for(let i=0;i<5;i++){x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,i*102+2,512,2)}return c}

const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
medRoot.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x1a0205);scene.fog=new THREE.Fog(0x1a0205,18,42);
const camera=new THREE.PerspectiveCamera(42,1,.1,100);
const maxAniso=renderer.capabilities.getMaxAnisotropy();
const tex=(cv,rep)=>{const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=maxAniso;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep)}return t};

const table=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.MeshStandardMaterial({map:tex(woodCanvas('#4a2312','20,8,4'),4),roughness:.85}));
table.rotation.x=-Math.PI/2;table.receiveShadow=true;scene.add(table);
const cloth=new THREE.Mesh(new THREE.BoxGeometry(11.5,.03,13.5),new THREE.MeshStandardMaterial({color:0x5c0c17,roughness:1}));
cloth.position.y=.015;cloth.receiveShadow=true;scene.add(cloth);
const frame=new THREE.Mesh(new THREE.BoxGeometry(8.5,.2,10.5),new THREE.MeshStandardMaterial({map:tex(woodCanvas('#2e1209','10,3,1'),1),roughness:.6}));
frame.position.y=.13;frame.castShadow=frame.receiveShadow=true;scene.add(frame);
const paper=new THREE.MeshStandardMaterial({map:tex(drawBoard()),roughness:.9});
const side=new THREE.MeshStandardMaterial({color:0x8a5a1e,roughness:.9});
const board=new THREE.Mesh(new THREE.BoxGeometry(8,.1,10),[side,side,paper,side,side,side]);
board.position.y=.28;board.castShadow=board.receiveShadow=true;scene.add(board);
const BOARD_TOP=.33;
const gold=new THREE.MeshStandardMaterial({color:0xd4af37,metalness:.85,roughness:.3});
[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>{const s=new THREE.Mesh(new THREE.SphereGeometry(.14,16,12),gold);s.position.set(sx*4.25,.26,sz*5.25);s.castShadow=true;scene.add(s)});

const flames=[];
function candle(px,pz){const g=new THREE.Group();
  const wax=new THREE.Mesh(new THREE.CylinderGeometry(.18,.2,1.2,20),new THREE.MeshStandardMaterial({color:0xf1e2bf,roughness:.7}));wax.position.y=.6;wax.castShadow=true;g.add(wax);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.42,.5,.12,24),gold);base.position.y=.06;g.add(base);
  const fl=new THREE.Mesh(new THREE.SphereGeometry(.09,12,10),new THREE.MeshBasicMaterial({color:0xffc861}));fl.scale.y=1.7;fl.position.y=1.32;g.add(fl);
  const L=new THREE.PointLight(0xffa850,1.1,16,1.6);L.position.y=1.5;L.castShadow=true;L.shadow.mapSize.set(1024,1024);g.add(L);
  g.position.set(px,0,pz);scene.add(g);flames.push({fl,L,ph:Math.random()*9})}
candle(-5.6,-5.4);candle(5.6,-5.4);
scene.add(new THREE.AmbientLight(0x6a3a2a,.55));
const rim=new THREE.DirectionalLight(0xffd9a0,.35);rim.position.set(4,12,8);scene.add(rim);

const sq=n=>{const[px,py]=cc(n);return new THREE.Vector3((px/W-.5)*8,BOARD_TOP,(py/H-.5)*10)};
function makePiece(team){
  const g=new THREE.Group(),V=(a)=>a.map(p=>new THREE.Vector2(p[0],p[1]));
  const enamel=new THREE.MeshStandardMaterial({color:team,roughness:.3,metalness:.25});
  const glow=new THREE.MeshStandardMaterial({color:team,roughness:.2,metalness:.3,emissive:team,emissiveIntensity:.5});
  const add=(geo,mat,y,x=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;g.add(m);return m};
  add(new THREE.LatheGeometry(V([[0,0],[.25,0],[.265,.025],[.23,.065],[.18,.085],[0,.085]]),32),gold,0);
  const ring=add(new THREE.TorusGeometry(.215,.02,10,32),enamel,.075);ring.rotation.x=Math.PI/2;
  add(new THREE.LatheGeometry(V([[0,.08],[.17,.08],[.135,.17],[.1,.3],[.088,.38],[.115,.42],[0,.42]]),32),enamel,0);
  const belt=add(new THREE.TorusGeometry(.125,.016,8,28),gold,.2);belt.rotation.x=Math.PI/2;
  const col=add(new THREE.TorusGeometry(.105,.02,8,28),gold,.41);col.rotation.x=Math.PI/2;
  add(new THREE.SphereGeometry(.088,20,16),gold,.5);
  add(new THREE.CylinderGeometry(.1,.092,.05,20,1,true),gold,.575).material=gold.clone();
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2,px=Math.cos(a)*.09,pz=Math.sin(a)*.09;
    add(new THREE.ConeGeometry(.022,.09,8),gold,.64,px,pz);add(new THREE.SphereGeometry(.016,8,8),glow,.695,px,pz)}
  add(new THREE.OctahedronGeometry(.04),glow,.55,0,.09).scale.y=1.4;
  g.children.forEach(c=>{if(c.material===gold)c.material=gold});
  g.userData.sq=1;return g}
const pieces={player:makePiece(0xc4261a),ai:makePiece(0x1f5fd1)};
Object.values(pieces).forEach(p=>scene.add(p));
function placePieces(){const same=pieces.player.userData.sq===pieces.ai.userData.sq;
  [['player',-1],['ai',1]].forEach(([k,s])=>{const p=pieces[k];p.position.copy(sq(p.userData.sq));if(same)p.position.x+=s*.17})}
placePieces();

const FACE_UP={1:[0,1,0],6:[0,-1,0],3:[1,0,0],4:[-1,0,0],2:[0,0,1],5:[0,0,-1]};
function faceMat(n){const c=document.createElement('canvas');c.width=c.height=n===1?512:256;drawDieFace(c.getContext('2d'),c.width,n);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=maxAniso;return new THREE.MeshStandardMaterial({map:t,roughness:.45})}
const dice=new THREE.Mesh(new THREE.BoxGeometry(.6,.6,.6),[3,4,1,6,2,5].map(faceMat));
const DICE_Y=.33,DICE_Z=6.1,UPV=new THREE.Vector3(0,1,0);
dice.position.set(0,DICE_Y,DICE_Z);dice.castShadow=dice.receiveShadow=true;dice.userData.value=1;scene.add(dice);
let rolling=null;
function rollDice(who='player'){if(rolling)return rolling;
  const val=1+Math.floor(Math.random()*6),sp=dice.position.clone(),qs=dice.quaternion.clone();
  const qt=new THREE.Quaternion().setFromAxisAngle(UPV,Math.random()*Math.PI*2).multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...FACE_UP[val]),UPV));
  const axis=new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize(),spins=(3+Math.random()*2)*Math.PI*2;
  const tx=(Math.random()-.5)*2,tz=DICE_Z+(Math.random()-.5)*.5,dur=1500;
  const btn=$('rollBtn'),out=$('rollOut');btn.disabled=true;out.textContent='';
  rolling=new Promise(res=>{const t0=performance.now();(function step(now){
    const t=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-t,3);
    dice.position.set(sp.x+(tx-sp.x)*e,DICE_Y+(1-t)*.25+Math.abs(Math.sin(t*Math.PI*3))*Math.pow(1-t,2)*1.5,sp.z+(tz-sp.z)*e);
    dice.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(axis,(1-e)*spins)).multiply(qs.clone().slerp(qt,e));
    if(t<1)requestAnimationFrame(step);else{dice.userData.value=val;rolling=null;out.textContent=(who==='ai'?'AI ROLLED ':'YOU ROLLED ')+val;res(val)}})(t0)});
  return rolling}
document.getElementById('rollBtn').addEventListener('click',()=>playerRoll());
{const rc=new THREE.Raycaster(),m=new THREE.Vector2();let dn=null;const de=renderer.domElement;
  de.addEventListener('pointerdown',e=>{dn=[e.clientX,e.clientY]});
  de.addEventListener('pointerup',e=>{if(!dn||Math.hypot(e.clientX-dn[0],e.clientY-dn[1])>6)return;m.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);rc.setFromCamera(m,camera);if(rc.intersectObject(dice).length)playerRoll()})}

const JUMPS=new Map();LADDERS.forEach(([a,b])=>JUMPS.set(a,b));SNAKES.forEach(([h,t])=>JUMPS.set(h,t));
const G={turn:'player',busy:false,over:false};
const $=id=>document.getElementById(id)||NOOP(),sleep=ms=>new Promise(r=>setTimeout(r,ms)),ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const slotPos=(who,n)=>{const p=sq(n),o=pieces[who==='player'?'ai':'player'];if(o.userData.sq===n)p.x+=who==='player'?-.17:.17;return p};
function tween(p,to,dur,arc,sway=0){return new Promise(res=>{const f=p.position.clone(),t0=performance.now();(function s(now){
  const t=Math.min(1,(now-t0)/dur),e=ease(t);
  p.position.set(f.x+(to.x-f.x)*e+Math.sin(t*Math.PI*3)*sway*(1-t),f.y+(to.y-f.y)*e+Math.sin(t*Math.PI)*arc,f.z+(to.z-f.z)*e);
  if(t<1)requestAnimationFrame(s);else res()})(t0)})}
const settle=()=>Promise.all(['player','ai'].map(k=>tween(pieces[k],slotPos(k,pieces[k].userData.sq),160,0)));
function updateUI(){
  $('turnTxt').textContent=G.over?'GAME OVER':G.turn==='player'?'YOUR TURN':'AI IS ROLLING…';
  $('turnDot').style.background=$('turnDot').style.color=G.turn==='player'?'#d6402a':'#3b7bea';
  $('pos').textContent='YOU '+pieces.player.userData.sq+' · AI '+pieces.ai.userData.sq;
  $('rollBtn').disabled=G.over||G.busy||G.turn!=='player'}
const playerRoll=()=>takeTurn('player');
async function takeTurn(who){
  if(G.busy||G.over||G.turn!==who)return;G.busy=true;updateUI();
  const val=await rollDice(who),p=pieces[who],out=$('rollOut');let pos=p.userData.sq;await sleep(300);
  if(pos+val<=100){
    for(let i=1;i<=val;i++){p.userData.sq=pos+i;await tween(p,slotPos(who,pos+i),230,.3);updateUI()}
    pos+=val;await settle();
    if(JUMPS.has(pos)){const dest=JUMPS.get(pos),up=dest>pos;
      out.textContent+=up?' · LADDER! UP TO '+dest:' · SNAKE! DOWN TO '+dest;await sleep(450);
      p.userData.sq=dest;await tween(p,slotPos(who,dest),up?900:1100,up?.9:.1,up?0:.18);pos=dest;await settle();updateUI()}
  }else{out.textContent+=' · NEEDS EXACT ROLL';await sleep(800)}
  if(pos===100){win(who);return}
  G.turn=who==='player'?'ai':'player';G.busy=false;updateUI();
  if(G.turn==='ai'){await sleep(1000);takeTurn('ai')}}
async function win(who){G.over=true;G.busy=false;updateUI();const p=pieces[who];
  for(let i=0;i<3;i++)await tween(p,p.position.clone(),380,.55);
  $('winTitle').textContent=who==='player'?'YOU WIN':'THE AI WINS';
  $('winSub').textContent=who==='player'?'You reached the crescent first.':'The blue knight reached the crescent first.';$('win').classList.add('show')}
function newGame(){G.turn='player';G.busy=false;G.over=false;pieces.player.userData.sq=pieces.ai.userData.sq=1;
  $('win').classList.remove('show');$('rollOut').textContent='';settle();updateUI()}
$('again').addEventListener('click',newGame);updateUI();

const cam={theta:0,phi:.85,r:15.5,tr:15.5};
const el=renderer.domElement,ptrs=new Map();let pinch=0;
function fit(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();cam.tr=w/h<.75?22:w/h<1.1?17.5:15.5;if(!fit.done){cam.r=cam.tr;fit.done=1}}
window.addEventListener('resize',fit);fit();
el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);if(ptrs.size===2){const[a,b]=[...ptrs.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1])}});
el.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p||intro)return;
  if(ptrs.size===1){cam.theta-=(e.clientX-p[0])*.006;cam.phi=Math.min(1.35,Math.max(.25,cam.phi-(e.clientY-p[1])*.005))}
  ptrs.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptrs.size===2){const[a,b]=[...ptrs.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);cam.r=Math.min(24,Math.max(7,cam.r*(pinch/d)));pinch=d}});
['pointerup','pointercancel'].forEach(t=>el.addEventListener(t,e=>ptrs.delete(e.pointerId)));
el.addEventListener('wheel',e=>{e.preventDefault();if(intro)return;cam.r=Math.min(24,Math.max(7,cam.r*(1+e.deltaY*.001)))},{passive:false});

const clock=new THREE.Clock();
function frameLoop(){if(!alive)return;rafId=requestAnimationFrame(frameLoop);const t=clock.getElapsedTime();
  Object.values(pieces).forEach((p,i)=>{p.rotation.y=t*.7+i*2});
  flames.forEach(f=>{const k=1+Math.sin(t*9+f.ph)*.08+Math.sin(t*23+f.ph)*.05;f.L.intensity=1.1*k;f.fl.scale.set(k,1.7*k,k)});
  const fp=new THREE.Vector3(Math.sin(cam.theta)*Math.sin(cam.phi)*cam.r,Math.cos(cam.phi)*cam.r,Math.cos(cam.theta)*Math.sin(cam.phi)*cam.r);
  if(intro)introStep(fp);else{camera.position.copy(fp);camera.lookAt(0,0,0)}
  renderer.render(scene,camera)}

const INTRO_MS=1700;
{const fadeEl=document.getElementById('med-dive-fade');
 if(fadeEl){intro={t0:performance.now(),fade:fadeEl};fadeEl.style.opacity='1';medRoot.classList.add('gc-intro');camera.up.set(0,0,-1);camera.near=.02;camera.updateProjectionMatrix()}}
function introStep(fp){
  const t=Math.min(1,(performance.now()-intro.t0)/INTRO_MS),e=t*t*(3-2*t);
  const tgt=new THREE.Vector3(0,DICE_Y+.3,DICE_Z).lerp(new THREE.Vector3(0,0,0),e);
  const d1=fp.length(),d0=.1,d=d0*Math.pow(d1/d0,e);
  const dir=new THREE.Vector3(0,1,0).lerp(fp.clone().normalize(),e).normalize();
  camera.position.copy(tgt).addScaledVector(dir,d);camera.lookAt(tgt);
  intro.fade.style.opacity=String(1-Math.min(1,t/.35));
  if(t>=1)endIntro()}
function endIntro(){camera.up.set(0,1,0);camera.near=.1;camera.updateProjectionMatrix();intro.fade.remove();intro=null;medRoot.classList.remove('gc-intro')}
frameLoop();

window.GC={THREE,scene,camera,LADDERS,SNAKES,BOARD_TOP,pieces,placePieces,dice,rollDice,G,takeTurn,newGame,
  squareToWorld(n){const[px,py]=cc(n);return new THREE.Vector3((px/W-.5)*8,BOARD_TOP,(py/H-.5)*10)}};

  return function unmount(){
    alive = false;
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', fit);
    const f = document.getElementById('med-dive-fade'); if(f) f.remove();
    try{
      scene.traverse(o => {
        if(o.geometry) o.geometry.dispose();
        const m = o.material;
        (Array.isArray(m) ? m : m ? [m] : []).forEach(mm => { if(mm.map) mm.map.dispose(); mm.dispose(); });
      });
      renderer.dispose();
    }catch(_){}
    delete window.GC;
  };
}