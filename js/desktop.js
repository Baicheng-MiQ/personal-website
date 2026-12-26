// Baicheng Air 98: taskbar, Start menu, cabin signs and draggable windows for every page.
// A page can set <body data-app="Linux"> to show itself as the open window.
import { chime } from "/js/chime.js";

const LINKEDIN = "https://www.linkedin.com/in/baicheng-yin/", GITHUB = "https://github.com/Baicheng-MiQ";
const app = document.body.dataset.app;
const ext = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;

document.body.insertAdjacentHTML("beforeend", `
<nav id="menu" class="win" hidden aria-label="Start menu"><div class="side" aria-hidden="true">Baicheng Air 98</div><div>
  <a href="/#welcome">Welcome aboard</a><a href="/#press">In the press</a><a href="/#about">About me</a><a href="/#work">Work</a><a href="/#logbook">Logbook</a><hr>
  <a href="/linux">Linux <i>by unkernel</i></a><a href="/macos">Mac OS 8 <i>by Infinite Mac</i></a><hr>
  ${ext(LINKEDIN, "LinkedIn")}${ext(GITHUB, "GitHub")}<hr><a href="/#shutdown">Shut Down...</a></div></nav>
<div id="bar"><button id="start" aria-expanded="false" aria-controls="menu"><img src="/favicon.svg" alt="">Start</button>
  <div class="tasks">${app
    ? `<a class="btn" href="/">Baicheng Yin</a><span class="btn dn" aria-current="page">${app}</span>`
    : `<a class="btn opt" href="#welcome">Welcome</a><a class="btn" href="#press">Press</a><a class="btn opt" href="#about">About</a><a class="btn" href="#work">Work</a><a class="btn" href="#logbook">Logbook</a>`}</div>
  <div id="tray"><button id="belt" title="Fasten seatbelt sign" aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 6h5v4H1zM10 7h5v2h-5zM6 5h4v6H6zM7 6v4h2V6z" fill-rule="evenodd"/></svg></button><button id="call" title="Call attendant"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 2h4v4H6zM4 7h8v1h1v5h-2v-3h-1v5H6v-5H5v3H3V8h1z"/></svg></button><span id="clock"></span></div></div>
<div id="balloon" role="status" hidden></div>`);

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

// cabin signs
const belt = document.getElementById("belt"), call = document.getElementById("call"), balloon = document.getElementById("balloon");
const REPLIES = [
  "The cabin crew have been notified. The cabin crew is Baicheng.",
  "Chicken is finished. Pasta is also finished.",
  "Yes, this aircraft always runs Windows 98.",
  "We are currently cruising at 1024 by 768.",
];
let reply = 0, hide = 0;
function say(text) {
  balloon.textContent = text; balloon.hidden = false;
  clearTimeout(hide); hide = setTimeout(() => { balloon.hidden = true; call.classList.remove("lit"); }, 5000);
}
call.addEventListener("click", () => { chime(); call.classList.add("lit"); say(REPLIES[reply++ % REPLIES.length]); });
belt.addEventListener("click", () => {
  const on = belt.getAttribute("aria-pressed") !== "true";
  belt.setAttribute("aria-pressed", String(on)); belt.classList.toggle("lit", on); chime(true);
  say(on ? "Please fasten your seatbelt." : "You are now free to move about the website.");
});

// windows marked .drag can be moved by the title bar and come to the front
const windows = document.querySelectorAll(".win.drag");
for (const w of windows) {
  const tb = w.querySelector(".tb"); let from = null, x = 0, y = 0;
  w.addEventListener("pointerdown", () => { for (const o of windows) o.style.zIndex = o === w ? 5 : 4; });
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
