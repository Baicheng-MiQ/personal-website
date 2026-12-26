// Baicheng 98: taskbar, Start menu, clock and draggable windows for every page.
// A page can set <body data-app="Linux"> to show itself as the open window.
const LINKEDIN = "https://www.linkedin.com/in/baicheng-yin/", GITHUB = "https://github.com/Baicheng-MiQ";
const app = document.body.dataset.app;
const ext = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;

document.body.insertAdjacentHTML("beforeend", `
<nav id="menu" class="win" hidden aria-label="Start menu"><div class="side" aria-hidden="true">Baicheng 98</div><div>
  <a href="/#welcome">Welcome</a><a href="/#about">About me</a><a href="/#work">Work</a><a href="/#logbook">Logbook</a><hr>
  <a href="/linux">Linux <i>by unkernel</i></a><a href="/macos">Mac OS 8 <i>by Infinite Mac</i></a><hr>
  ${ext(LINKEDIN, "LinkedIn")}${ext(GITHUB, "GitHub")}<hr><a href="/#shutdown">Shut Down...</a></div></nav>
<div id="bar"><button id="start" aria-expanded="false" aria-controls="menu"><img src="/favicon.svg" alt="">Start</button>
  <div class="tasks">${app
    ? `<a class="btn" href="/">Baicheng Yin</a><span class="btn dn" aria-current="page">${app}</span>`
    : `<a class="btn opt" href="#welcome">Welcome</a><a class="btn" href="#about">About</a><a class="btn" href="#work">Work</a><a class="btn" href="#logbook">Logbook</a>`}</div>
  <div id="clock"></div></div>`);

const menu = document.getElementById("menu"), start = document.getElementById("start");
function openMenu(on) {
  menu.hidden = !on;
  start.classList.toggle("dn", on);
  start.setAttribute("aria-expanded", String(on));
}
start.addEventListener("click", (e) => { e.stopPropagation(); openMenu(menu.hidden); });
addEventListener("click", (e) => { if (!e.target.closest("#menu") || e.target.closest("a")) openMenu(false); });
addEventListener("blur", () => openMenu(false)); // a click inside the Mac's iframe
addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { openMenu(false); start.focus(); } });

const clock = document.getElementById("clock");
const tick = () => { clock.textContent = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); };
tick(); setInterval(tick, 5000);

// windows marked .pop can be dragged by the title bar
for (const w of document.querySelectorAll(".win.pop")) {
  const tb = w.querySelector(".tb"); let from = null, x = 0, y = 0;
  tb.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button,a")) return;
    from = [e.clientX - x, e.clientY - y]; tb.setPointerCapture(e.pointerId);
  });
  tb.addEventListener("pointermove", (e) => {
    if (!from) return;
    x = e.clientX - from[0]; y = e.clientY - from[1]; w.style.translate = `${x}px ${y}px`;
  });
  for (const t of ["pointerup", "pointercancel"]) tb.addEventListener(t, () => { from = null; });
}
