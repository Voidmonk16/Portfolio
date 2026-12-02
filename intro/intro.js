
/* =========================================================
   BUILD HONEYCOMB TRANSITION
   ========================================================= */
const svg = document.getElementById("hexSvg");

function buildHexTransition(){
  svg.innerHTML = "";

  const w = window.innerWidth;
  const h = window.innerHeight;
  const size = Math.max(22, Math.min(42, w / 36));
  const dx = size * 1.72;
  const dy = size * 1.49;
  const cols = Math.ceil(w / dx) + 4;
  const rows = Math.ceil(h / dy) + 5;
  const cx = w / 2;
  const cy = h / 2;
  const maxD = Math.hypot(w * .5, h * .5);

  const ns = "http://www.w3.org/2000/svg";

  for(let r=-2;r<rows;r++){
    for(let c=-2;c<cols;c++){
      const x = c * dx + ((r & 1) ? dx/2 : 0) - dx;
      const y = r * dy - dy;
      const points=[];
      for(let k=0;k<6;k++){
        const a=(Math.PI/3)*k - Math.PI/6;
        points.push(`${x + size*Math.cos(a)},${y + size*Math.sin(a)}`);
      }

      const poly=document.createElementNS(ns,"polygon");
      poly.setAttribute("points",points.join(" "));
      poly.setAttribute("class","hexCell");

      const d=Math.hypot(x-cx,y-cy);
      const normalized=Math.min(1,d/maxD);
      const delay=(normalized * 0.30).toFixed(3)+"s";
      const outDelay=((1-normalized)*0.11).toFixed(3)+"s";
      const opacity=(0.28 + (1-normalized)*0.72).toFixed(2);
      poly.style.setProperty("--delay",delay);
      poly.style.setProperty("--outDelay",outDelay);
      poly.style.setProperty("--hexOpacity",opacity);
      svg.appendChild(poly);
    }
  }
}

buildHexTransition();
window.addEventListener("resize",buildHexTransition);

function clock(){
  const d=new Date();
  document.getElementById("time").textContent =
    [d.getHours(),d.getMinutes(),d.getSeconds()]
      .map(x=>String(x).padStart(2,"0")).join(":");
}
clock();
setInterval(clock,1000);

const dark=document.getElementById("dark");
const light=document.getElementById("light");

dark.onclick=()=>{
  document.body.classList.remove("light");
  document.querySelector('meta[name="theme-color"]').content="#080b0c";
  dark.classList.add("active");
  light.classList.remove("active");
};

light.onclick=()=>{
  document.body.classList.add("light");
  document.querySelector('meta[name="theme-color"]').content="#eef2f5";
  light.classList.add("active");
  dark.classList.remove("active");
};

const access=document.getElementById("access");
const hex=document.getElementById("hexTransition");
const launch=document.getElementById("launch");

const frame=document.getElementById("frame");
const title=document.getElementById("title");
const titleWrap=document.getElementById("titleWrap");
const subtitle=document.getElementById("subtitle");
const welcome=document.getElementById("welcome");
const options=document.getElementById("options");

function wait(ms){
  return new Promise(resolve=>setTimeout(resolve,ms));
}

async function launchSequence(){

  access.classList.add("gone");

  await wait(420);

  hex.classList.add("active");

  await wait(760);

  launch.classList.add("visible");

  await wait(60);

  hex.classList.add("reverse");

  await wait(360);

  hex.classList.remove("active","reverse");

  ["hud1","hud2","hud3","hud4"].forEach(id=>{
    document.getElementById(id).classList.add("live");
  });

  await wait(250);
  frame.classList.add("on");

  await wait(350);
  title.classList.add("on");

  await wait(700);
  subtitle.classList.add("on");

  await wait(1900);

  titleWrap.classList.add("exit");

  await wait(120);
  subtitle.classList.add("exit");

  await wait(360);

  welcome.classList.add("show");

  await wait(1000);

  options.classList.add("show");
}

document.getElementById("accessBtn").addEventListener("click",launchSequence);

const loadingScreen=document.getElementById("loadingScreen");
const loadingPercent=document.getElementById("loadingPercent");
let loadingTimer=null;

function showDestination(label){
  window.dispatchEvent(new CustomEvent("vm:enter",{detail:{route:label.indexOf("WORK")>=0?"work":"explore"}}));
}

function runExploreLoading(){
  options.style.transition="opacity .3s";
  options.style.opacity="0";
  welcome.classList.remove("show");
  welcome.classList.add("hide");

  setTimeout(()=>{
    options.style.visibility="hidden";
    loadingScreen.classList.add("active");
    loadingScreen.setAttribute("aria-hidden","false");

    const started=performance.now();
    const duration=3400;

    loadingTimer=setInterval(()=>{
      const elapsed=performance.now()-started;
      const progress=Math.min(100,Math.round((elapsed/duration)*100));
      loadingPercent.textContent=String(progress).padStart(2,"0")+"%";

      if(progress>=100){
        clearInterval(loadingTimer);
        loadingTimer=null;
        showDestination("EXPLORE HOME");
      }
    },40);
  },380);
}

document.querySelectorAll(".choice:not(#accessBtn)").forEach(button=>{
  button.addEventListener("click",()=>{
    const route=button.dataset.route;
    if(route==="explore"){
      runExploreLoading();
    }else{
      runWorkLoading();
    }
  });
});
