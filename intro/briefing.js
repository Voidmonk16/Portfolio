
function runWorkLoading(){
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = reduce ? 4000 : 11000;
  const VM_TOUR_MINUTES = window.__vmTourMinutes || 3;
  const core = loadingScreen.querySelector(".loading-core");
  const lines = [
    "Hey… thanks for visiting my portfolio.",
    "Since you chose Work Related, you might be in a hurry and only need the professional side — so let me guide you through it.",
    "Sit back and relax while I give you a short tour.",
    "Don't worry, this will only take about " + VM_TOUR_MINUTES + " minutes — for your convenience."
  ];
  const showAt = reduce ? [0, 0, 0, 0] : [1400, 3600, 6200, 8000];

  const box = document.createElement("div");
  box.className = "briefing";
  box.setAttribute("aria-live", "polite");
  lines.forEach(l => { const p = document.createElement("p"); p.textContent = l; box.appendChild(p); });
  const skip = document.createElement("button");
  skip.className = "briefing-skip"; skip.type = "button"; skip.textContent = "SKIP BRIEFING ›";
  core.append(box, skip);

  loadingScreen.classList.add("work");
  loadingScreen.style.setProperty("--bar-dur", Math.max(2, duration / 1000 - 1.3) + "s");
  loadingScreen.querySelector(".loading-system").textContent = "VOIDMONK // GUIDED BRIEFING";
  loadingScreen.querySelector(".loading-status span").textContent = "PREPARING BRIEFING // LOADING PROFESSIONAL DATA";

  options.style.transition = "opacity .3s";
  options.style.opacity = "0";
  welcome.classList.remove("show");
  welcome.classList.add("hide");

  let done = false, timer = null;
  const finish = () => {
    if (done) return;
    done = true;
    clearInterval(timer);
    loadingPercent.textContent = "100%";
    showDestination("WORK RELATED HOME");
  };
  skip.addEventListener("click", finish);

  setTimeout(() => {
    options.style.visibility = "hidden";
    loadingScreen.classList.add("active");
    loadingScreen.setAttribute("aria-hidden", "false");
    const started = performance.now();
    [...box.children].forEach((p, i) => setTimeout(() => p.classList.add("show"), showAt[i]));
    timer = setInterval(() => {
      const progress = Math.min(100, Math.round(((performance.now() - started) / duration) * 100));
      loadingPercent.textContent = String(progress).padStart(2, "0") + "%";
      if (progress >= 100) finish();
    }, 40);
  }, 380);
}