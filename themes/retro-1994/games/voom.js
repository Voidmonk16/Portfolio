export const VoidGame=(()=>{
const S=100;
const MAP=[
"##################################",
"#......##........#....k###########",
"#......##...b....#.....###########",
"#..GG..##........D.....###########",
"#..GG..D.........#..#..###########",
"#..GG..##...a....#.....###########",
"#..s...##........#..u..###########",
"#h.....##...o....#..v..###########",
"####D########K####################",
"#......##..............###########",
"#..P...##..............###########",
"#......Sr#....c............a#....#",
"#.m....##..............#....D....#",
"#....h.##............a.#....#..b.#",
"#......##.............m#....#....#",
"##################X###############"
];
const ZC=[[96,110,170],[128,88,176],[52,138,150]];
const rgb=(c,f)=>'rgb('+c.map(v=>Math.round(v*f)).join()+')';
const TY={a:{hp:30,sp:90,rg:520,kp:260,c:'#7a4fb0',sc:1,rd:30},b:{hp:45,sp:70,rg:700,kp:330,c:'#1fa89c',sc:1,rd:30},c:{hp:70,sp:200,rg:75,kp:0,c:'#d04a8c',sc:1.25,rd:38},o:{hp:15,rd:18}};
const OY=230;
const WP={
 2:{n:'PISTOL',a:'b',d:12,cd:.4,pl:1,sp:1.2,sn:[180,.12,'sawtooth',.2,-140],mz:-215,my:-14,art:[[0,-10,-30,40,42,260,'#8a86a8'],[0,-14,-170,24,24,60,'#4a4668'],[0,45,70,44,90,70,'#3a2d66'],[0,75,150,96,100,120,'#c9b3ea'],[0,115,250,120,90,110,'#5b4a9a']]},
 3:{n:'SHOTGUN',a:'s',d:11,cd:.95,pl:7,sp:7,sn:[110,.3,'sawtooth',.3,-90],mz:-240,my:-10,art:[[-17,-10,-60,28,28,330,'#8a86a8'],[17,-10,-60,28,28,330,'#8a86a8'],[0,28,-10,70,34,120,'#6b4a8a'],[0,50,-10,100,26,100,'#c9b3ea'],[0,20,130,70,60,130,'#454066'],[0,50,230,60,70,110,'#3a2d66'],[0,100,260,130,90,100,'#5b4a9a']]},
 4:{n:'CHAINGUN',a:'b',d:10,cd:.11,pl:1,sp:3.5,sn:[220,.07,'square',.15,-120],mz:-225,my:-8,art:[[-30,-8,-70,24,24,300,'#8a86a8'],[0,-8,-70,24,24,300,'#8a86a8'],[30,-8,-70,24,24,300,'#8a86a8'],[0,25,110,110,70,160,'#454066'],[0,70,190,96,90,120,'#c9b3ea'],[0,110,260,130,80,100,'#5b4a9a']]},
 5:{n:'ROCKETS',a:'r',d:0,cd:.85,pl:1,sp:0,rk:1,sn:[90,.4,'sawtooth',.3,-40],mz:-220,my:-5,art:[[0,-5,-20,110,100,340,'#9a96b8'],[0,-5,-195,76,66,40,'#17122c'],[0,60,100,50,70,70,'#3a2d66'],[0,85,190,110,100,120,'#c9b3ea'],[0,120,265,134,80,100,'#5b4a9a']]}};
const shade=(h,f)=>{const n=parseInt(h.slice(1),16);return 'rgb('+[n>>16&255,n>>8&255,n&255].map(v=>Math.min(255,Math.round(v*f))).join()+')'};
const FIG='<div class="fg"><i class="l1"></i><i class="l2"></i><i class="a1"></i><i class="a2"></i><i class="tr"></i><i class="hd"><b></b><b></b></i></div>';
const sn=Math.sin,cs=Math.cos,rad=d=>d*Math.PI/180,rnd=(a,b)=>a+Math.random()*(b-a),cell=x=>Math.floor(x/S);
let ac;
const snd=(f,d,t='square',v=.15,s=0)=>{try{ac=ac||new AudioContext();const n=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=t;o.frequency.setValueAtTime(f,n);if(s)o.frequency.exponentialRampToValueAtTime(Math.max(20,f+s),n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g);g.connect(ac.destination);o.start();o.stop(n+d)}catch(e){}};

function start(host,onExit,auto){
  const root=document.createElement('div');root.id='vg';
  root.innerHTML=`<div class="vw"><div class="wd"></div></div><div class="vig"></div><div class="xh"></div><div class="fx df"></div><div class="fx pf"></div><div class="mg"></div>
  <div class="gn"><div class="gm"><div class="gi"></div></div></div>
  <div class="hud"><div class="hc"><small>AMMO</small><b id="ha">0</b></div><div class="hc"><small>HEALTH</small><b id="hh">100%</b></div>
  <div class="hc"><small>ARMS</small><div class="ag">${[2,3,4,5,6,7].map(n=>`<span data-n="${n}">${n}</span>`).join('')}</div></div>
  <div class="hc fc"><div class="fa"><i></i><i></i><i></i></div></div>
  <div class="hc"><small>ARMOR</small><b id="hr">0%</b></div><div class="hc keys"><span></span></div>
  <div class="hc tl"><div>BULL <span id="tb"></span></div><div>SHEL <span id="ts"></span></div><div>ROCK <span id="tr"></span></div></div></div>
  <div class="ov"></div>`;
  host.append(root);
  const $=s=>root.querySelector(s),wd=$('.wd'),vw=$('.vw'),gn=$('.gn'),gm=$('.gm'),gi=$('.gi'),ov=$('.ov'),fa=$('.fa');
  const D=(c,p=wd)=>{const e=document.createElement('div');e.className=c;p.append(e);return e};
  const G=MAP.map(r=>[...r]),H=G.length,Wd=G[0].length,doors={},E=[],PK=[],PJ=[];
  const P={x:0,z:0,a:0,hp:100,ar:0,key:0,w:2,own:{2:1},am:{b:50,s:0,r:0}};
  let fl,U=1,kills=0,totK=0,items=0,totI=0,secrets=0,t0=0,state='title',cool=0,fire=0,gt=0,bobT=0,bx=0,by=0,pz=600,raf,last=0,flT=0;
  const keys={};
  const st=(c,r)=>{const ch=(G[r]||[])[c];return ch==null||ch==='#'||ch==='X'};
  const dr=(c,r)=>doors[r*100+c];
  function box(c,r){const ch=(G[r]||[])[c];if(ch==null||ch==='#'||ch==='X')return[c*S,r*S,c*S+S,r*S+S];
    const d=dr(c,r);if(!d||(d.open&&performance.now()-d.t>800))return 0;
    return d.ew?[c*S+S/2-8,r*S,c*S+S/2+8,r*S+S]:[c*S,r*S+S/2-8,c*S+S,r*S+S/2+8]}
  const hit=(x,z)=>{for(let r=cell(z-8);r<=cell(z+8);r++)for(let c=cell(x-8);c<=cell(x+8);c++){const b=box(c,r);if(b&&x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3])return 1}return 0};
  function push(o,k){for(let r=cell(o.z-k);r<=cell(o.z+k);r++)for(let c=cell(o.x-k);c<=cell(o.x+k);c++){const b=box(c,r);if(!b)continue;
    const nx=Math.max(b[0],Math.min(o.x,b[2])),nz=Math.max(b[1],Math.min(o.z,b[3])),dx=o.x-nx,dz=o.z-nz,d2=dx*dx+dz*dz;
    if(d2>=k*k)continue;
    if(d2>1e-6){const d=Math.sqrt(d2),p=(k-d)/d;o.x+=dx*p;o.z+=dz*p}
    else{const l=o.x-b[0],rt=b[2]-o.x,t=o.z-b[1],bt=b[3]-o.z,m=Math.min(l,rt,t,bt);
      if(m===l)o.x=b[0]-k;else if(m===rt)o.x=b[2]+k;else if(m===t)o.z=b[1]-k;else o.z=b[3]+k}}}
  function sep(o,k){const L=o===P?E:E.concat(P);for(const e of L){if(e===o||e.dead)continue;const rr=k+(e===P?30:e.rd);
    let dx=o.x-e.x,dz=o.z-e.z,d=Math.hypot(dx,dz);if(d>=rr)continue;if(d<.01){dx=1;dz=0;d=1}const p=(rr-d)/d;o.x+=dx*p;o.z+=dz*p}}
  function move(o,dx,dz,k){o.x+=dx;o.z+=dz;sep(o,k);push(o,k);push(o,k)}
  const zone=(c,r)=>r>=9&&c>=10?2:(c>=9&&r<=8?1:0);

  const quad=(cl,w,h,tf,bg)=>{const e=D('q '+cl);e.style.cssText=`width:${w}px;height:${h}px;transform:${tf} translate(-50%,-50%);${bg||''}`;return e};
  for(let tr=0;tr*4<H;tr++)for(let tc=0;tc*4<Wd;tc++){
    const w=Math.min(4,Wd-tc*4)*S,h=Math.min(4,H-tr*4)*S,cx=tc*4*S+w/2,cz=tr*4*S+h/2;
    quad('fl3',w+1,h+1,`translate3d(${cx}px,50px,${cz}px) rotateX(90deg)`);quad('ce',w+1,h+1,`translate3d(${cx}px,-50px,${cz}px) rotateX(90deg)`)}
  const face=(x,z,rot,col,cl)=>quad('w '+cl,S+1,101,`translate3d(${x}px,0,${z}px) rotateY(${rot}deg)`,`background-color:${col}`);
  const DIR=[[0,-1,180,0,1],[0,1,0,1,.62],[-1,0,-90,0,.8],[1,0,90,1,.7]];
  for(let r=0;r<H;r++)for(let c=0;c<Wd;c++){
    const ch=G[r][c],x=(c+.5)*S,z=(r+.5)*S;
    if(ch==='#'||ch==='X'){
      for(const [dx,dz,rot,far,f] of DIR){const nc=c+dx,nr=r+dz;if(nc<0||nr<0||nc>=Wd||nr>=H||st(nc,nr))continue;
        const px=dx?(c+far)*S:x,pz2=dz?(r+far)*S:z;
        face(px,pz2,rot,ch==='X'?rgb([230,150,20],f):rgb(ZC[zone(nc,nr)],f),ch==='X'?'ex':'')}}
    else if(ch==='G'){quad('goo',S,S,`translate3d(${x}px,49px,${z}px) rotateX(90deg)`)}
    else if(ch==='P'){P.x=x;P.z=z;G[r][c]='.'}
    else if('abco'.includes(ch)){addE(ch,x,z);G[r][c]='.';if(ch!=='o')totK++}
    else if('hmvksur'.includes(ch)){addPK(ch,x,z);G[r][c]='.';totI++}
  }
  for(let r=0;r<H;r++)for(let c=0;c<Wd;c++){const ch=G[r][c];if('DKS'.includes(ch)){
    const ew=st(c,r-1)&&st(c,r+1),o=quad('dw',S+1,101,`translate3d(${(c+.5)*S}px,0,${(r+.5)*S}px) rotateY(${ew?90:0}deg)`);
    doors[r*100+c]={c,r,ch,ew,el:D('dr '+ch,o),open:0,t:0}}}
  function addE(t,x,z){const T=TY[t],el=D('bb');el.innerHTML=t==='o'?'<div class="br"></div>':FIG;
    if(t!=='o'){el.style.setProperty('--k',T.c);el.style.setProperty('--sc',T.sc)}
    E.push({t,x,z,hp:T.hp,st:'i',cd:1,el,y:t==='o'?24:8,dead:0,rd:T.rd,sd:1,tm:0})}
  function addPK(ch,x,z){const el=D('bb'),icon={h:'ph',m:'pm',v:'pv',k:'pkk',s:'pw ws',u:'pw wu',r:'pw wr'}[ch]||'pw';el.innerHTML=`<div class="pk ${icon}"></div>`;PK.push({ch,x,z,el,y:ch==='h'||ch==='k'?34:36})}

  const bbt=o=>{o.el.style.transform=`translate3d(${o.x}px,${o.y}px,${o.z}px) rotateY(${-P.a}deg)`};
  const msg=t=>{const m=$('.mg');m.textContent=t;clearTimeout(msg.t);msg.t=setTimeout(()=>m.textContent='',2500)};
  const flash=(c,a)=>{const f=$('.'+c);f.style.transition='none';f.style.opacity=a;void f.offsetWidth;f.style.transition='opacity .35s';f.style.opacity=0};
  const face2=c=>{fa.classList.add(c);if(c==='o')setTimeout(()=>fa.classList.remove('o'),350)};
  const fx=(x,z)=>{const e=D('bb');e.innerHTML='<div class="bl"></div>';bbt({el:e,x,z,y:10});setTimeout(()=>e.remove(),480)};
  function setGun(){const w=WP[P.w];gi.innerHTML='';
    for(const [x,y,z,bw,bh,d,c] of w.art){const yy=y+OY;
      for(const [fw,fh,t,f] of [[bw,bh,`translate3d(${x}px,${yy}px,${z+d/2}px)`,.8],[bw,bh,`translate3d(${x}px,${yy}px,${z-d/2}px)`,.6],[d,bh,`translate3d(${x-bw/2}px,${yy}px,${z}px) rotateY(90deg)`,1],[d,bh,`translate3d(${x+bw/2}px,${yy}px,${z}px) rotateY(90deg)`,.7],[bw,d,`translate3d(${x}px,${yy-bh/2}px,${z}px) rotateX(90deg)`,1.3],[bw,d,`translate3d(${x}px,${yy+bh/2}px,${z}px) rotateX(90deg)`,.5]]){
        const q=D('f',gi);q.style.cssText=`width:${fw}px;height:${fh}px;background:${shade(c,f)};transform:${t} translate(-50%,-50%)`}}
    fl=D('fl',gi);fl.style.transform=`translate3d(0,${w.my+OY}px,${w.mz}px) translate(-50%,-50%)`}
  function cast(x,z,a,max,ents){const dx=sn(rad(a)),dz=-cs(rad(a));for(let d=4;d<max;d+=6){const px=x+dx*d,pz2=z+dz*d;if(hit(px,pz2))return{d};if(ents)for(const e of E)if(!e.dead&&Math.hypot(e.x-px,e.z-pz2)<(e.t==='o'?20:26))return{d,e}}return{d:max}}
  const los=(a,b)=>{const d=Math.hypot(b.x-a.x,b.z-a.z);return cast(a.x,a.z,Math.atan2(b.x-a.x,-(b.z-a.z))*180/Math.PI,d,0).d>=d-1};
  const aim=(a,b)=>Math.atan2(b.x-a.x,-(b.z-a.z))*180/Math.PI;

  function hurtP(d){if(state!=='play')return;const ab=Math.min(P.ar,d/3);P.ar-=ab;P.hp-=d-ab;flash('df',.5);face2('o');snd(150,.2,'sawtooth',.2,-80);
    if(P.hp<=0){P.hp=0;state='dead';fa.classList.add('d');document.exitPointerLock&&document.exitPointerLock();show('dead')}}
  function hurtE(e,d){if(e.dead)return;e.hp-=d;
    if(e.t==='o'){if(e.hp<=0){e.dead=1;e.el.style.display='none';blast(e.x,e.z,170,80)}return}
    e.st='c';e.el.classList.add('pn');setTimeout(()=>e.el.classList.remove('pn'),120);
    if(e.hp<=0){e.dead=1;e.el.classList.remove('walk','atk');e.el.classList.add('dead');kills++;snd(200,.5,'sawtooth',.2,-170)}}
  function blast(x,z,r,dm){fx(x,z);snd(70,.6,'sawtooth',.35,-50);
    for(const e of E){if(e.dead)continue;const d=Math.hypot(e.x-x,e.z-z);if(d<r)hurtE(e,dm*(1-d/r)+1)}
    const d=Math.hypot(P.x-x,P.z-z);if(d<r)hurtP(Math.ceil(dm*.5*(1-d/r)))}
  function mkPJ(x,z,a,own,rk){const el=D('bb');el.innerHTML=`<div class="pj${rk?' rk':''}"></div>`;PJ.push({x,z,a,own,el,y:0,sp:rk?520:260})}
  function shoot(){
    let w=WP[P.w];
    if(P.am[w.a]<1){const alt=[4,3,2,5].find(n=>P.own[n]&&P.am[WP[n].a]>0);if(alt){P.w=alt;setGun()}return}
    if(cool>0)return;P.am[w.a]--;cool=w.cd;
    gi.classList.remove('k');void gi.offsetWidth;gi.classList.add('k');
    if(!w.rk){fl.classList.add('on');clearTimeout(flT);flT=setTimeout(()=>fl.classList.remove('on'),60)}
    snd(...w.sn);
    if(w.rk)mkPJ(P.x,P.z,P.a,1,1);
    else for(let i=0;i<w.pl;i++){const h=cast(P.x,P.z,P.a+rnd(-w.sp,w.sp),2400,1);if(h.e)hurtE(h.e,w.d)}
    for(const e of E)if(!e.dead&&e.st==='i'&&e.t!=='o'&&Math.hypot(e.x-P.x,e.z-P.z)<900&&los(e,P))e.st='c';
  }
  function use(){const a=rad(P.a);
    for(const d of[40,85]){const c=cell(P.x+sn(a)*d),r=cell(P.z-cs(a)*d),ch=(G[r]||[])[c];
      if(ch==='X'){win();return}
      const k=dr(c,r);
      if(k&&!k.open){
        if(k.ch==='K'&&!P.key){msg('You need the teal keycard');snd(100,.2);return}
        k.open=1;k.t=performance.now();k.el.style.transform='translateY(-98%)';snd(90,.5,'triangle',.15,40);
        if(k.ch==='S'){secrets++;msg('You found a secret!')}return}}}
  function pickups(){
    for(let i=PK.length-1;i>=0;i--){const p=PK[i];if(Math.hypot(P.x-p.x,P.z-p.z)>42)continue;let ok=1,t='';
      switch(p.ch){
        case'h':if(P.hp>=100)ok=0;else{P.hp=Math.min(100,P.hp+25);t='Picked up a medkit'}break;
        case'm':P.am.b=Math.min(200,P.am.b+20);t='Picked up a clip';break;
        case'v':if(P.ar>=100)ok=0;else{P.ar=Math.min(100,P.ar+50);t='Picked up armor'}break;
        case'k':P.key=1;t='Picked up the teal keycard';$('.keys span').classList.add('on');break;
        case's':P.own[3]=1;P.am.s=Math.min(50,P.am.s+8);P.w=3;setGun();t='You got the shotgun!';break;
        case'u':P.own[4]=1;P.am.b=Math.min(200,P.am.b+30);P.w=4;setGun();t='You got the chaingun!';break;
        case'r':P.own[5]=1;P.am.r=Math.min(50,P.am.r+5);P.w=5;setGun();t='You got the rocket launcher!';break}
      if(ok){p.el.remove();PK.splice(i,1);items++;msg(t);flash('pf',.35);snd(600,.1,'square',.1,300)}}}

  function think(dt){for(const e of E){if(e.dead||e.t==='o')continue;const T=TY[e.t],dx=P.x-e.x,dz=P.z-e.z,d=Math.hypot(dx,dz)||1;
    if(e.st==='i'){if(d<1100&&los(e,P)){e.st='c';snd(120,.15,'square',.1,60)}else continue}
    e.cd-=dt;let walk=0;
    if(d>T.kp){const x0=e.x,z0=e.z,v=T.sp*dt;move(e,dx/d*v,dz/d*v,T.rd);walk=1;
      if(Math.hypot(e.x-x0,e.z-z0)<v*.4){move(e,-dz/d*e.sd*v,dx/d*e.sd*v,T.rd);e.tm+=dt;if(e.tm>1.2){e.sd=-e.sd;e.tm=0}}}
    if(e.cd<=0&&d<T.rg&&los(e,P)){
      if(e.t==='a'){if(Math.random()<.6)hurtP(Math.floor(rnd(3,9)));snd(170,.1,'sawtooth',.12,-100);e.cd=1.1}
      else if(e.t==='b'){mkPJ(e.x,e.z,aim(e,P),0,0);snd(300,.25,'sawtooth',.1,-200);e.cd=2.2}
      else{hurtP(12);e.cd=.8}
      e.el.classList.add('atk');setTimeout(()=>e.el.classList.remove('atk'),220)}
    e.el.classList.toggle('walk',!!walk)}}

  function tick(dt){
    cool-=dt;
    const run=keys.ShiftLeft||keys.ShiftRight?1.45:1,f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0);
    P.a+=((keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0))*150*dt;
    const a=rad(P.a),vx=sn(a)*f+cs(a)*s,vz=-cs(a)*f+sn(a)*s,m=Math.hypot(vx,vz);
    if(m){move(P,vx/m*290*run*dt,vz/m*290*run*dt,30);bobT+=dt*10*run;bx=cs(bobT)*10;by=Math.abs(sn(bobT))*14}else{bx*=.8;by*=.8}
    if(fire||keys.ControlLeft||keys.KeyF)shoot();
    if((G[cell(P.z)]||[])[cell(P.x)]==='G'){gt+=dt;if(gt>.5){gt=0;hurtP(4)}}
    for(let i=PJ.length-1;i>=0;i--){const p=PJ[i];p.x+=sn(rad(p.a))*p.sp*dt;p.z-=cs(rad(p.a))*p.sp*dt;let hitp=hit(p.x,p.z);
      if(p.own){for(const e of E)if(!e.dead&&Math.hypot(e.x-p.x,e.z-p.z)<34)hitp=1}
      else if(Math.hypot(P.x-p.x,P.z-p.z)<30){hitp=1;hurtP(18)}
      if(hitp){if(p.own)blast(p.x,p.z,150,90);else fx(p.x,p.z);p.el.remove();PJ.splice(i,1)}}
    think(dt);pickups();
  }
  const A=[...root.querySelectorAll('.ag span')],tb=$('#tb'),ts=$('#ts'),tr=$('#tr'),ha=$('#ha'),hh=$('#hh'),hr=$('#hr');
  function draw(){
    wd.style.transform=`translateZ(${pz}px) rotateY(${P.a}deg) translate3d(${-P.x}px,0,${-P.z}px)`;
    for(const o of E)bbt(o);for(const o of PK)bbt(o);for(const o of PJ)bbt(o);
    gm.style.transform=`translate(${bx}px,${by}px) scale3d(${U},${U},${U})`;
    ha.textContent=P.am[WP[P.w].a];hh.textContent=Math.ceil(P.hp)+'%';hr.textContent=Math.ceil(P.ar)+'%';
    tb.textContent=P.am.b+'/200';ts.textContent=P.am.s+'/50';tr.textContent=P.am.r+'/50';
    A.forEach(s=>{const n=+s.dataset.n;s.className=(P.own[n]?'on':'')+(n===P.w?' cur':'')});
    fa.classList.toggle('h',P.hp<50&&P.hp>0);
  }
  function frame(t){raf=requestAnimationFrame(frame);const dt=Math.min(.05,(t-last)/1000||0);last=t;if(state==='play')tick(dt);draw()}
  function fit(){const h=vw.clientHeight;pz=h/2/Math.tan(rad(30));vw.style.perspective=pz+'px';U=h/700;gn.style.perspective=(h*2.5)+'px'}

  const ctrl='<p><em>W A S D</em> move &middot; <em>arrows</em> or <em>mouse</em> turn &middot; <em>Click / Ctrl / F</em> fire &middot; <em>Space / E</em> use door &middot; <em>2-5</em> weapons &middot; <em>Shift</em> run &middot; <em>Esc</em> pause</p>';
  function show(k){ov.classList.remove('hide');
    const T=(Date.now()-t0)/1000|0;
    const likeState=()=>{try{return{count:Math.max(0,parseInt(localStorage.getItem('voom.likes')||'0',10)||0),liked:localStorage.getItem('voom.liked')==='1'}}catch(e){return{count:0,liked:0}}};
    const L=likeState();
    const screens={
      title:`<h1>VooM</h1><p>Find the <em>teal keycard</em>, unlock the door, hit the <em>exit switch</em>.</p>${ctrl}<p><em>${matchMedia('(pointer:coarse)').matches?'Keyboard required':'Click to start'}</em></p>`,
      pause:`<h1>PAUSED</h1>${ctrl}<p><em>Click to resume</em> &middot; <em>Q</em> to quit</p>`,
      dead:`<h1>YOU DIED</h1><p>Press <em>R</em> to restart &middot; <em>Q</em> to quit</p>`,
      won:`<div class="end-screen"><p class="end-kicker">VOOM // MISSION REPORT</p><h1>THE END</h1><div class="end-stats">KILLS <em>${kills}/${totK}</em> &nbsp; ITEMS <em>${items}/${totI}</em> &nbsp; SECRETS <em>${secrets}/1</em> &nbsp; TIME <em>${Math.floor(T/60)}:${String(T%60).padStart(2,'0')}</em></div><p class="end-message">This is just an Easter egg game.<br>If it gets 1,000 likes, I’ll make a full version.</p><button class="like-button" type="button" ${L.liked?'disabled':''}>${L.liked?'♥ THANKS FOR THE LIKE':'♥ LIKE VOOM'} <span>${L.count}</span></button><p class="like-note">Likes are saved in this browser.</p><p class="end-controls">Press <em>R</em> to play again &nbsp;·&nbsp; <em>Q</em> to quit</p></div>`
    };
    ov.innerHTML=screens[k];
    const like=ov.querySelector('.like-button');
    if(like)like.addEventListener('click',()=>{const S=likeState();if(S.liked)return;S.liked=1;S.count++;try{localStorage.setItem('voom.likes',String(S.count));localStorage.setItem('voom.liked','1')}catch(e){}like.disabled=true;like.innerHTML=`♥ THANKS FOR THE LIKE <span>${S.count}</span>`});
  }  function begin(){if(matchMedia('(pointer:coarse)').matches&&!auto)return;ov.classList.add('hide');if(!t0)t0=Date.now();state='play';
    try{const p=root.requestPointerLock&&root.requestPointerLock();p&&p.catch&&p.catch(()=>{})}catch(e){}}
  function win(){state='won';document.exitPointerLock&&document.exitPointerLock();snd(500,.4,'square',.12,300);show('won')}
  const pause=()=>{if(state==='play'){state='pause';show('pause')}};
  function restart(){stop();start(host,onExit,1)}
  function stop(){cancelAnimationFrame(raf);document.removeEventListener('keydown',kd);document.removeEventListener('keyup',ku);document.removeEventListener('mousemove',mm);document.removeEventListener('pointerlockchange',pl);removeEventListener('resize',fit);document.exitPointerLock&&document.exitPointerLock();root.remove()}
  const kd=e=>{keys[e.code]=1;
    if(/^(Arrow|Space)/.test(e.code))e.preventDefault();
    if(state==='play'){if(e.code==='Space'||e.code==='KeyE')use();if(e.code==='Escape'||e.code==='KeyP')pause();
      const n=+e.code.slice(5);if(/^Digit[2-5]$/.test(e.code)&&P.own[n]&&P.w!==n){P.w=n;setGun()}}
    else if(state==='title'&&(e.code==='Enter'||e.code==='Space'))begin();
    else if(state==='pause'&&(e.code==='Enter'))begin();
    if(e.code==='KeyR'&&(state==='dead'||state==='won'))restart();
    if(e.code==='KeyQ'&&state!=='play'&&state!=='title'||e.code==='KeyQ'&&state==='title'){stop();onExit&&onExit()}};
  const ku=e=>{keys[e.code]=0};
  const mm=e=>{if(document.pointerLockElement===root&&state==='play')P.a+=e.movementX*.12};
  const pl=()=>{if(document.pointerLockElement!==root&&state==='play')pause()};
  root.addEventListener('mousedown',e=>{if(e.button!==0)return;if(state==='title'||state==='pause')begin();else if(state==='play')fire=1});
  root.addEventListener('mouseup',()=>fire=0);
  document.addEventListener('keydown',kd);document.addEventListener('keyup',ku);document.addEventListener('mousemove',mm);document.addEventListener('pointerlockchange',pl);addEventListener('resize',fit);
  setGun();fit();show('title');if(auto)begin();raf=requestAnimationFrame(frame);
  return{stop};
}
return{start};
})();
