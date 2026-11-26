
import {
  buildBooks,
  renderPageToCanvas,
  renderCoverCanvas,
  renderBackCoverCanvas,
  renderInsideCoverCanvas,
  pageHotspot,
  DICE_PIP,
  CW,
  CH
} from './render.js';
import { go } from '../../core/router.js';
import { loadContent } from '../../core/content.js';

function loadScript(src){
  return new Promise((resolve,reject)=>{
    if(window.THREE){ resolve(); return; }
    const s=document.createElement('script');
    s.src=src;
    s.onload=resolve;
    s.onerror=reject;
    document.head.appendChild(s);
  });
}

function loadCss(){
  if(document.getElementById('med-theme-css'))return;
  const l=document.createElement('link');
  l.id='med-theme-css';
  l.rel='stylesheet';
  l.href=new URL('./theme.css',import.meta.url).href;
  document.head.appendChild(l);
}

function loadFonts(){
  return new Promise(resolve=>{
    if(document.getElementById('med-google-fonts')){ resolve(); return; }

    const l1=document.createElement('link');
    l1.rel='preconnect';
    l1.href='https://fonts.googleapis.com';
    document.head.appendChild(l1);

    const l2=document.createElement('link');
    l2.rel='preconnect';
    l2.href='https://fonts.gstatic.com';
    l2.crossOrigin='anonymous';
    document.head.appendChild(l2);

    const l=document.createElement('link');
    l.id='med-google-fonts';
    l.rel='stylesheet';
    l.href='https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700;900&family=Cinzel+Decorative:wght@700&family=MedievalSharp&family=EB+Garamond:ital,wght@0,400;0,600;0,700;1,400&display=swap';
    l.onload=resolve;
    l.onerror=resolve;
    document.head.appendChild(l);
    setTimeout(resolve,2500);
  });
}

function fontsReady(){
  if(!document.fonts || !document.fonts.load) return Promise.resolve();
  const probes=[
    '700 20px "Cinzel"',
    '600 20px "Cinzel"',
    '700 20px "Cinzel Decorative"',
    '20px "EB Garamond"',
    'italic 20px "EB Garamond"'
  ];
  return Promise.race([
    Promise.all(probes.map(f=>document.fonts.load(f))).catch(()=>{}),
    new Promise(r=>setTimeout(r,2500))
  ]);
}

export async function mount(root,{mode='free'}={}){
  loadCss();
  await Promise.all([
    loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'),
    loadFonts().then(fontsReady)
  ]);
  const THREE=window.THREE;

  let content=null;
  try{ content=await loadContent(); }catch(e){ console.warn('medieval: content unavailable', e); }
  const BOOKS=buildBooks(content);

  const ROMAN=['I','II','III','IV','V','VI'];
  const shelfHtml=BOOKS.map((b,i)=>`<button class="bk${i===0?' on':''}" style="--c:${b.coverColor}" aria-label="${b.shelfName}" title="${b.shelfName}"><span class="n">${ROMAN[i]||i+1}</span><span class="txt"><span class="t">${b.title}</span><span class="s">${b.tag}</span></span></button>`).join('');
  const arrow=d=>`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  root.innerHTML=`<div class="med-root">
    <div id="shelf">
      <div class="shelf-label">The Library</div>
      <div class="shelf-books">${shelfHtml}</div>
    </div>

    <div id="hint">Drag a leaf or tap to turn the page</div>

    <div id="med-bar">
      <button class="a" id="pv" aria-label="Previous page">${arrow('M15 18l-6-6 6-6')}</button>
      <div id="med-hud">
        <span class="hud-title">${BOOKS[0].title}</span>
        <span class="hud-page">Front Cover</span>
      </div>
      <button class="a" id="nx" aria-label="Next page">${arrow('M9 18l6-6-6-6')}</button>
    </div>
  </div>`;

  const medRoot=root.querySelector('.med-root');
  const nx=medRoot.querySelector('#nx');
  const pv=medRoot.querySelector('#pv');
  const shelf=medRoot.querySelector('#shelf');
  const hint=medRoot.querySelector('#hint');
  const hud=medRoot.querySelector('#med-hud');
  const hudTitle=hud.querySelector('.hud-title');
  const hudPage=hud.querySelector('.hud-page');

  const W = 3.0;
  const H = 4.2;
  const T = 0.08;
  const OV = 0.12;
  const GAP = 0.014;
  const PT = 0.007;
  const SEG = 28;
  const RIFFLE_SPEED = 2.2;
  const RIFFLE_TOTAL = 1100;
  const ARCH = 0.005;
  const PI = Math.PI;

  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), ss=t=>t*t*(3-2*t);

  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 2));
  renderer.outputEncoding=THREE.sRGBEncoding;

  const cvs=renderer.domElement;
  medRoot.prepend(cvs);

  const scene=new THREE.Scene();
  const cam=new THREE.PerspectiveCamera(32, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0xfff8ee, 0x8a7860, 0.85));
  const sun=new THREE.DirectionalLight(0xfff5e4, 0.95);
  sun.position.set(-6, 8, 9);
  scene.add(sun);

  const mkTex=canvas=>{
    const t=new THREE.CanvasTexture(canvas);
    t.encoding=THREE.sRGBEncoding;
    t.anisotropy=8;
    return t;
  };

  const COVER_CACHE=new Map();
  function getCovers(bookIdx){
    if(COVER_CACHE.has(bookIdx)) return COVER_CACHE.get(bookIdx);
    const b=BOOKS[bookIdx];
    const c={
      mFrontCover:new THREE.MeshStandardMaterial({ map:mkTex(renderCoverCanvas(b)), roughness:0.6 }),
      mBackCover:new THREE.MeshStandardMaterial({ map:mkTex(renderBackCoverCanvas(b)), roughness:0.6 }),
      mInsideCover:new THREE.MeshStandardMaterial({ map:mkTex(renderInsideCoverCanvas(b)), roughness:0.88 })
    };
    COVER_CACHE.set(bookIdx,c);
    return c;
  }

  const blankCanvas=document.createElement('canvas');
  blankCanvas.width=blankCanvas.height=8;
  { const bx=blankCanvas.getContext('2d'); bx.fillStyle='#f4ead3'; bx.fillRect(0,0,8,8); }
  const blankTex=mkTex(blankCanvas);

  const liveTex=new Map();
  function pageTexture(bookIdx,p){
    const k=bookIdx+':'+p;
    let t=liveTex.get(k);
    if(!t){ t=mkTex(renderPageToCanvas(BOOKS[bookIdx],p)); liveTex.set(k,t); }
    return t;
  }
  function releaseTexture(bookIdx,p){
    const k=bookIdx+':'+p;
    const t=liveTex.get(k);
    if(t){ t.dispose(); liveTex.delete(k); }
  }
  function releaseAllTextures(){
    for(const t of liveTex.values()) t.dispose();
    liveTex.clear();
  }

  const book = new THREE.Group();
  scene.add(book);

  let currentBookIndex = 0;
  let builtBookIndex = 0;
  let leaves = [];
  let spine = null;
  let N = 0, L = 0, fullD = 0;
  let zc = k => 0;

  function setLeafTex(o,on){
    if(o.cover || on===o.texOn) return;
    o.texOn=on;
    if(on){
      o.rMat.map=pageTexture(builtBookIndex,o.rP);
      o.vMat.map=pageTexture(builtBookIndex,o.vP);
    }else{
      o.rMat.map=blankTex;
      o.vMat.map=blankTex;
      releaseTexture(builtBookIndex,o.rP);
      releaseTexture(builtBookIndex,o.vP);
    }
    o.rMat.needsUpdate=o.vMat.needsUpdate=true;
  }

  let pending=[], pumping=false;
  function pump(){
    if(!pending.length){ pumping=false; return; }
    pumping=true;
    const o=pending.shift();
    if(active && leaves.includes(o)) setLeafTex(o,true);
    setTimeout(pump,16);
  }
  function syncLeafTextures(){
    if(!leaves.length) return;
    const fc=leaves.filter(l=>l.flipped).length;
    const c=fc-0.5;
    for(const o of leaves){
      if(o.cover) continue;
      const d=Math.abs(o.i-c);
      if(d<=1.01) setLeafTex(o,true);
      else if(d<=2.6){ if(!o.texOn && !pending.includes(o)) pending.push(o); }
      else if(d>4.6) setLeafTex(o,false);
    }
    if(!pumping && pending.length) pump();
  }

  function bend(o){
    const th = o.th;
    const pf = o.gf.attributes.position;
    const pb = o.gb.attributes.position;

    const amt = o.dir * 0.85 * Math.sin(th);

    const archAmt = ARCH * (1 - Math.sin(th));

    let x = 0, z = 0;
    for(let j=0; j<=SEG; j++){
      const u = j / SEG;
      const gutterDrop = archAmt * Math.exp(-u * 6.5);

      const a = th - amt * Math.pow(u, 1.4);
      if(j){
        const am = th - amt * Math.pow((j - 0.5)/SEG, 1.4);
        x += (W/SEG) * Math.cos(am);
        z += (W/SEG) * Math.sin(am);
      }

      const nx = -Math.sin(a) * PT / 2;
      const nz = Math.cos(a) * PT / 2;

      for(let r=0; r<2; r++){
        const y = r ? -H/2 : H/2;
        const k = r * (SEG + 1) + j;
        pf.setXYZ(k, x + nx, y, z + nz - gutterDrop);
        pb.setXYZ(k, x - nx, y, z - nz - gutterDrop);
      }
    }
    pf.needsUpdate = pb.needsUpdate = true;
    o.gf.computeVertexNormals();
    o.gb.computeVertexNormals();
  }

  function buildBook(bookIdx){
    for(const o of leaves){
      book.remove(o.pivot);
      if(o.gf) o.gf.dispose();
      if(o.gb) o.gb.dispose();
      if(o.rMat) o.rMat.dispose();
      if(o.vMat) o.vMat.dispose();
    }
    leaves = [];
    pending = [];
    releaseAllTextures();

    if(spine){ book.remove(spine); if(spine.geometry) spine.geometry.dispose(); spine = null; }

    builtBookIndex = bookIdx;
    const bookData = BOOKS[bookIdx];
    N = bookData.numLeaves;
    L = N + 2;

    zc = k => k === 0 ? T/2 : k <= N ? T + 0.004 + (k - 1) * GAP : T + 0.008 + (N - 1) * GAP + T/2;
    fullD = zc(L - 1) + T/2;

    const { mFrontCover, mBackCover, mInsideCover } = getCovers(bookIdx);

    for(let i=0; i<L; i++){
      const o = { i, th:0, v:0, dir:0, tgt:0, flipped:false, drag:false, texOn:false, spd:1, pivot:new THREE.Group() };

      if(i === 0){
        const bw = W + OV - 0.04;
        const boxMat = [mFrontCover, mFrontCover, mFrontCover, mFrontCover, mFrontCover, mInsideCover];
        const m = new THREE.Mesh(new THREE.BoxGeometry(bw, H + 2 * OV, T), boxMat);
        m.position.x = 0.04 + bw / 2;
        o.pivot.add(m);
        o.cover = true;
      } else if(i === L - 1){
        const bw = W + OV - 0.04;
        const boxMat = [mBackCover, mBackCover, mBackCover, mBackCover, mInsideCover, mBackCover];
        const m = new THREE.Mesh(new THREE.BoxGeometry(bw, H + 2 * OV, T), boxMat);
        m.position.x = 0.04 + bw / 2;
        o.pivot.add(m);
        o.cover = true;
      } else {
        o.rP = (i - 1) * 2;
        o.vP = (i - 1) * 2 + 1;
        o.rMat = new THREE.MeshStandardMaterial({ map: blankTex, roughness: 0.88, side: THREE.FrontSide });
        o.vMat = new THREE.MeshStandardMaterial({ map: blankTex, roughness: 0.88, side: THREE.BackSide });

        o.gf = new THREE.PlaneGeometry(W, H, SEG, 1);
        o.gb = new THREE.PlaneGeometry(W, H, SEG, 1);

        const uv = o.gb.attributes.uv;
        for(let k=0; k<uv.count; k++) uv.setX(k, 1 - uv.getX(k));

        const meshF = new THREE.Mesh(o.gf, o.rMat);
        const meshB = new THREE.Mesh(o.gb, o.vMat);
        meshF.frustumCulled = false;
        meshB.frustumCulled = false;

        o.pivot.add(meshF);
        o.pivot.add(meshB);
      }

      book.add(o.pivot);
      leaves.push(o);
    }

    spine = new THREE.Mesh(new THREE.BoxGeometry(0.12, H + 2 * OV, 1), mFrontCover);
    spine.position.set(-0.02, 0, -0.02);
    book.add(spine);

    updateHud();
  }

  function updateHud(){
    const bookData = BOOKS[currentBookIndex];
    hudTitle.textContent = bookData.title;

    const flippedCount = leaves.filter(l => l.flipped).length;
    if(flippedCount === 0){
      hudPage.textContent = 'Front Cover';
    } else if(flippedCount === 1){
      hudPage.textContent = 'Folio I · Title Page';
    } else if(flippedCount > 1 && flippedCount <= N){
      const leftPage = (flippedCount - 1) * 2;
      const rightPage = (flippedCount - 1) * 2 + 1;
      const pL = bookData.pages[leftPage - 1];
      const pR = bookData.pages[rightPage - 1];
      const folioL = pL ? pL.folio : leftPage;
      const folioR = pR ? pR.folio : rightPage;
      hudPage.textContent = `Folio ${folioL} — ${folioR}`;
    } else if(flippedCount === L - 1){
      hudPage.textContent = 'Endpaper · Inside Back';
    } else if(flippedCount === L){
      hudPage.textContent = 'Back Cover';
    }

    syncLeafTextures();
  }

  let pop = 0, popTarget = 0, camD = 14, mx = 0, my = 0, cx = 0, cy = 0, last = performance.now();
  let animId = null, active = true;
  let dive = null, handedOff = false, hovKey = '';

  buildBook(0);

  try{
    const saved = sessionStorage.getItem('vm-med-open');
    sessionStorage.removeItem('vm-med-open');
    if(saved){
      const [id, n] = saved.split(':');
      const bi = BOOKS.findIndex(b => b.id === id);
      if(bi >= 0){
        currentBookIndex = bi;
        if(bi !== 0) buildBook(bi);
        const k = Math.min(parseInt(n, 10) || 0, L - 1);
        leaves.forEach((l, i) => { if(i < k){ l.flipped = true; l.th = PI; } });
        if(k > 0) book.position.x = 0;
        [...shelf.querySelectorAll('.bk')].forEach((el, j) => el.classList.toggle('on', j === bi));
        updateHud();
      }
    }
  }catch(_){}

  function resize(){
    const w = medRoot.clientWidth || innerWidth;
    const h = medRoot.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  function frame(now){
    if(!active) return;
    const dt = Math.min((now - last)/1000, 1/30);
    last = now;

    for(const o of leaves){
      const w = (o.drag ? 16 : 8) * o.spd;
      const tg = o.drag ? o.tgt : (o.flipped ? PI : 0);
      o.v += (w * w * (tg - o.th) - 2 * w * o.v) * dt;
      o.th += o.v * dt;
      if(o.th < 0 || o.th > PI){ o.th = clamp(o.th, 0, PI); o.v = 0; }
      o.dir += (clamp((tg - o.th) * 2.5, -1, 1) - o.dir) * Math.min(1, dt * 12);
      const e = ss(o.th / PI);
      o.pivot.position.z = zc(L - 1 - o.i) * (1 - e) + zc(o.i) * e;

      if(o.cover) o.pivot.rotation.y = -o.th;
      else bend(o);
    }

    pop += (popTarget - pop) * (1 - Math.exp(-dt * 6));
    book.scale.setScalar(1 - 0.1 * pop);

    const f0 = leaves[0] ? leaves[0].th : 0;
    const fL = leaves[L - 1] ? leaves[L - 1].th : 0;
    const R = (W + OV) * Math.max(0, Math.cos(fL));
    const Lf = (W + OV) * Math.max(0, -Math.cos(f0));

    const targetX = -(R - Lf) / 2;
    book.position.x += (targetX - book.position.x) * Math.min(1, dt * 6);

    const frontClosed = Math.max(0, Math.cos(f0)) * Math.max(0, Math.cos(fL));
    const backClosed  = Math.max(0, -Math.cos(f0)) * Math.max(0, -Math.cos(fL));
    const cl = Math.max(frontClosed, backClosed);
    const d = T - 0.01 + (fullD - T + 0.01) * ss(cl);
    if(spine){
      spine.scale.z = d;
      spine.position.z = (d / 2) - 0.02;
    }

    const t = Math.tan(cam.fov * PI / 360);
    const need = Math.max((H + 2 * OV) * 1.4 / (2 * t), (R + Lf + 1.4) / cam.aspect / (2 * t));
    camD += (need - camD) * Math.min(1, dt * 3);
    cx += (mx * 0.8 - cx) * Math.min(1, dt * 3);
    cy += (my * 0.5 - cy) * Math.min(1, dt * 3);
    cam.position.set(cx, 0.9 - cy, camD);
    cam.lookAt(0, 0, 0);
    if(dive) diveStep();

    nx.classList.toggle('off', leaves.every(l => l.flipped));
    pv.classList.toggle('off', !leaves.some(l => l.flipped));

    renderer.render(scene, cam);
    animId = requestAnimationFrame(frame);
  }
  animId = requestAnimationFrame(frame);

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const hit = new THREE.Vector3();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.15);

  function local(e){
    const w = medRoot.clientWidth || innerWidth;
    const h = medRoot.clientHeight || innerHeight;
    const rect = cvs.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    ndc.set(clientX / w * 2 - 1, -(clientY / h) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    ray.ray.intersectPlane(plane, hit);
    return hit.x - book.position.x;
  }

  const used = () => { if(hint) hint.style.opacity = '0'; };

  const DIVE_MS = 1700, DIVE_DIR1 = new THREE.Vector3(0, 0, 1);

  function hotspot(e){
    if(isSwapping || dive || BOOKS[builtBookIndex].id !== 'itinerarium') return null;
    const top = leaves.find(l => !l.flipped);
    if(!top || top.rP == null || Math.abs(top.th) > 0.05) return null;
    local(e);
    const mesh = top.pivot.children[0];
    mesh.geometry.computeBoundingSphere();
    mesh.geometry.computeBoundingBox();
    const h = ray.intersectObject(mesh)[0];
    if(!h || !h.uv) return null;
    return pageHotspot(BOOKS[builtBookIndex], top.rP, h.uv.x * CW, (1 - h.uv.y) * CH);
  }

  function repaintHover(h){
    const b = BOOKS[builtBookIndex];
    if(b.id !== 'itinerarium') return;
    [0, 2].forEach(p => {
      const t = liveTex.get(builtBookIndex + ':' + p);
      if(!t) return;
      const hv = h ? (p === 0 && h.kind === 'realm' ? h.id : p === 2 && h.kind === 'dice' ? 'dice' : null) : null;
      t.image = renderPageToCanvas(b, p, { hover: hv });
      t.needsUpdate = true;
    });
  }

  function updateHover(e){
    if(g || dive) return;
    const h = hotspot(e), key = h ? h.kind + (h.id || '') : '';
    if(key === hovKey) return;
    hovKey = key;
    cvs.style.cursor = h ? 'pointer' : '';
    repaintHover(h);
  }

  function act(h){
    if(h.kind === 'dice') startDive();
    else if(h.kind === 'realm') go(h.id);
  }

  function startDive(){
    const top = leaves.find(l => !l.flipped);
    if(!top || dive) return;
    top.pivot.updateWorldMatrix(true, true);
    const pip = top.pivot.localToWorld(new THREE.Vector3(DICE_PIP.u * W, (DICE_PIP.v - 0.5) * H, PT));
    const fade = document.createElement('div');
    fade.id = 'med-dive-fade';
    fade.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:99';
    document.body.appendChild(fade);
    const p0 = cam.position.clone();
    dive = { t0: performance.now(), pip, fade, dir0: p0.clone().normalize(), d0: p0.length(), d1: 0.12, done: false };
    cam.near = 0.02;
    cam.updateProjectionMatrix();
    hovKey = ''; cvs.style.cursor = '';
    used();
  }

  function diveStep(){
    if(dive.done) return;
    const t = Math.min(1, (performance.now() - dive.t0) / DIVE_MS), e = t * t * (3 - 2 * t);
    const tgt = new THREE.Vector3().lerpVectors(new THREE.Vector3(0, 0, 0), dive.pip, e);
    const d = dive.d0 * Math.pow(dive.d1 / dive.d0, e);
    const dir = dive.dir0.clone().lerp(DIVE_DIR1, e).normalize();
    cam.position.copy(tgt).addScaledVector(dir, d);
    cam.lookAt(tgt);
    dive.fade.style.opacity = String(clamp((t - 0.5) / 0.45, 0, 1));
    if(t >= 1){
      dive.done = true;
      handedOff = true;
      try{ sessionStorage.setItem('vm-med-open', BOOKS[builtBookIndex].id + ':' + leaves.filter(l => l.flipped).length); }catch(_){}
      go('medieval-game');
      setTimeout(() => { const f = document.getElementById('med-dive-fade'); if(f && !document.querySelector('.gc-root')) f.remove(); }, 6000);
    }
  }

  const nextP = () => {
    if(isSwapping || dive) return;
    const o = leaves.find(l => !l.flipped);
    if(o){
      o.flipped = true;
      used();
      updateHud();
    }
  };

  const prevP = () => {
    if(isSwapping || dive) return;
    const o = [...leaves].reverse().find(l => l.flipped);
    if(o){
      o.flipped = false;
      used();
      updateHud();
    }
  };

  nx.onclick = nextP;
  pv.onclick = prevP;

  const onKey = e => {
    if(e.key === 'ArrowRight' || e.key === ' ') nextP();
    if(e.key === 'ArrowLeft') prevP();
  };
  window.addEventListener('keydown', onKey);

  let g = null;
  const onPointerDown = e => {
    if(isSwapping || dive) return;
    const x = local(e);
    if(Math.abs(hit.y) > H / 2 + OV) return;
    const o = x > 0 && x < W + OV ? leaves.find(l => !l.flipped) : x < 0 && x > -W - OV ? [...leaves].reverse().find(l => l.flipped) : null;
    if(!o) return;
    g = { o, x0: e.clientX, y0: e.clientY, moved: false, lx: x, lt: performance.now(), vx: 0 };
    g.tap = hotspot(e);
    o.drag = true;
    o.tgt = o.th;
    cvs.setPointerCapture(e.pointerId);
  };
  cvs.addEventListener('pointerdown', onPointerDown);

  const onPointerMove = e => {
    const w = medRoot.clientWidth || innerWidth;
    const h = medRoot.clientHeight || innerHeight;
    mx = e.clientX / w - 0.5;
    my = e.clientY / h - 0.5;
    updateHover(e);
    if(!g) return;
    if(Math.hypot(e.clientX - g.x0, e.clientY - g.y0) > 6) g.moved = true;
    const x = local(e);
    const n = performance.now();
    g.vx += ((x - g.lx) / Math.max(0.001, (n - g.lt) / 1000) - g.vx) * 0.4;
    g.lx = x;
    g.lt = n;
    if(g.moved) g.o.tgt = Math.acos(clamp(x / (W * 0.98), -1, 1));
  };
  window.addEventListener('pointermove', onPointerMove);

  const up = () => {
    if(!g) return;
    const o = g.o;
    o.drag = false;
    if(!g.moved){
      if(g.tap) act(g.tap);
      else o.flipped = !o.flipped;
    } else {
      const v = performance.now() - g.lt > 120 ? 0 : g.vx;
      o.flipped = v < -2.5 || (v <= 2.5 && (o.flipped ? o.th > PI * 0.7 : o.th > PI * 0.3));
    }
    g = null;
    used();
    updateHud();
  };
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);

  let isSwapping = false;
  let closeTimers = [];
  const later = (fn, ms) => { const id = setTimeout(fn, ms); closeTimers.push(id); return id; };

  function finishSwap(newIndex){
    currentBookIndex = newIndex;
    buildBook(currentBookIndex);
    book.position.x = -(W + OV) / 2;
    popTarget = 0;
    isSwapping = false;
  }

  function switchBook(newIndex){
    if(newIndex === currentBookIndex || isSwapping) return;
    isSwapping = true;
    used();

    [...shelf.querySelectorAll('.bk')].forEach((el, k) => el.classList.toggle('on', k === newIndex));

    const fc = leaves.filter(l => l.flipped).length;
    const closedOnFront = fc === 0, closedOnBack = fc === L;

    let toFlip = [], toBack = false;
    if(!closedOnFront && !closedOnBack){
      const pagesTotal = N * 2;
      const rightPage = 2 * fc - 1;
      toBack = rightPage >= pagesTotal / 2;
      toFlip = toBack ? leaves.filter(l => !l.flipped)
                      : [...leaves].reverse().filter(l => l.flipped);
    }
    const n = toFlip.length;
    const step = n > 1 ? clamp(RIFFLE_TOTAL / (n - 1), 60, 130) : 0;

    toFlip.forEach((l, k) => later(() => {
      l.spd = RIFFLE_SPEED;
      l.flipped = toBack;
      if(k === n - 1) popTarget = 0.5;
      updateHud();
    }, k * step));
    if(!n) popTarget = 0.5;

    const waitSettled = () => {
      if(!active) return;
      if(leaves.some(l => Math.abs(l.th - (l.flipped ? PI : 0)) > 0.04)){ requestAnimationFrame(waitSettled); return; }
      later(() => finishSwap(newIndex), 120);
    };
    later(waitSettled, n ? (n - 1) * step + 30 : 150);
  }

  const shelfBtns = shelf.querySelectorAll('.bk');
  shelfBtns.forEach((btn, i) => {
    btn.onclick = () => switchBook(i);
  });

  return function unmount(){
    active = false;
    pending = [];
    if(!handedOff){ const f = document.getElementById('med-dive-fade'); if(f) f.remove(); }
    closeTimers.forEach(clearTimeout);
    if(animId) cancelAnimationFrame(animId);
    window.removeEventListener('resize', resize);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    cvs.removeEventListener('pointerdown', onPointerDown);

    try {
      releaseAllTextures();
      blankTex.dispose();
      for(const c of COVER_CACHE.values()){
        [c.mFrontCover, c.mBackCover, c.mInsideCover].forEach(m => {
          if(m.map) m.map.dispose();
          m.dispose();
        });
      }
      COVER_CACHE.clear();
      renderer.dispose();
    } catch(_){}
  };
}