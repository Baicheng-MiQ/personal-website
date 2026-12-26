// Homepage: turns scrolling into the camera. p is how far the pinned scene has
// been scrolled, in screen heights:
//   0      Welcome             0.05 to 1.25  camera moves into the monitor
//   1.3    BBC News            2.45          UCL opens on top
//   3.7    Notepad opens       3.8 to 5.4    the story types itself, then the boarding pass
//   6.05   night falls         6.65 to 10.8  one project at a time
const $ = (id) => document.getElementById(id), all = (s) => [...document.querySelectorAll(s)];
const stage = $("stage"), flight = $("flight"), set = $("set");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (x) => Math.min(1, Math.max(0, x)), seg = (p, a, b) => clamp((p - a) / (b - a)), ease = (t) => t * t * (3 - 2 * t);
const LENGTH = 10.8, PRESS = 1.3, UCL = 2.45, ABOUT = 3.7, TYPED = 5.55, DUSK = 6.05, FIRST = 6.65, EACH = 1.03;

// addresses the previous version of this site used
const MOVED = { "#terminal": "/linux", "#mac": "/macos" };
if (MOVED[location.hash]) location.replace(MOVED[location.hash]);

// split the story into words, keeping the eyes as one of them
const words = [];
for (const n of [...document.querySelector("#story p").childNodes]) {
  if (n.nodeType !== 3) { n.classList.add("w"); words.push(n); continue; }
  const f = document.createDocumentFragment();
  for (const t of n.textContent.split(/(\s+)/)) {
    if (!/\S/.test(t)) { f.append(t); continue; }
    const s = document.createElement("span");
    s.className = "w"; s.textContent = t; words.push(s); f.append(s);
  }
  n.replaceWith(f);
}

const items = all("#magazine .item"), notes = all("#notes article"), screens = all(".ch"), tasks = all(".tasks .btn");
// where the monitor's glass sits inside each render: left, top, right, bottom
const RENDER = {
  wide: { ratio: 1.6, glass: [.5, .16764, .83266, .56683] },
  tall: { ratio: 1200 / 2100, glass: [.20051, .19026, .79949, .44696] },
};
const tall = matchMedia("(max-aspect-ratio: 1/1)");
let W, H, cam, work = -1, minimised = false;

function size() {
  W = stage.clientWidth; H = stage.clientHeight;
  const { ratio, glass: [x0, y0, x1, y1] } = RENDER[tall.matches ? "tall" : "wide"];
  const w = Math.max(W, H * ratio), h = w / ratio;
  // cover the window without letting the crop cut into the monitor
  const x = tall.matches ? (W - w) / 2 : Math.min(0, Math.max(W - w, W - w * (x1 + .075)));
  const y = tall.matches ? 0 : Math.min(0, Math.max(H - h, (H - h) * .35));
  for (const s of [set, $("set2")]) Object.assign(s.style, { width: w + "px", height: h + "px", left: x + "px", top: y + "px" });
  for (const s of all(".scr")) Object.assign(s.style, { left: x0 * 100 + "%", top: y0 * 100 + "%", width: (x1 - x0) * 100 + "%", height: (y1 - y0) * 100 + "%" });
  const sw = (x1 - x0) * w, sh = (y1 - y0) * h, cx = x + x0 * w + sw / 2, cy = y + y0 * h + sh / 2;
  cam = { cx, cy, zoom: Math.max(W / sw, H / sh) * 1.02 };
  set.style.transformOrigin = `${cx - x}px ${cy - y}px`;
  // the wallpaper lines up exactly with the picture on the glass at full zoom
  const ww = sw * cam.zoom, wh = sh * cam.zoom;
  Object.assign($("world").style, { width: ww + "px", height: wh + "px", left: (W - ww) / 2 + "px", top: (H - wh) / 2 + "px" });
  draw();
}

const show = (el, on) => { el.style.visibility = on ? "visible" : "hidden"; el.style.opacity = on ? 1 : 0; };
const where = () => clamp(-flight.getBoundingClientRect().top / (H * LENGTH)) * LENGTH;

function draw() {
  const p = where(), night = p > ABOUT;
  const z = night || calm ? 0 : ease(seg(p, .05, 1.25));
  set.style.transform = z ? `translate(${(W / 2 - cam.cx) * z}px,${(H / 2 - cam.cy) * z}px) scale(${cam.zoom ** z})` : "none";
  $("inner").style.opacity = night ? 0 : ease(seg(p, .5, 1.05));
  $("screens").style.visibility = night ? "visible" : "hidden";
  $("night").style.opacity = night ? 1 : 0;
  $("world").style.opacity = seg(p, 1.2, 1.27) * (1 - ease(seg(p, DUSK, DUSK + .55)));
  show($("hello"), p < .12 && !minimised);
  show($("prompt"), p < .12 && video.hidden);
  if ($("belt").getAttribute("aria-pressed") !== "true") $("belt").classList.toggle("lit", p > .05 && p < 1.25);
  const second = p >= UCL;
  show($("press"), p > PRESS && p < ABOUT - .05);
  $("ucl").hidden = !second; $("bbc").classList.toggle("back", second);
  items.forEach((e, i) => e.classList.toggle("on", i === +second));
  $("pressnext").hash = second ? "about" : "press2";
  show($("me"), p > ABOUT && p < DUSK + .05);
  $("pass").classList.toggle("y", p > TYPED - .1 && p < DUSK + .05);
  if (p > .2) stopVideo();
  const n = Math.round(seg(p, ABOUT + .1, TYPED - .15) * words.length);
  words.forEach((w, i) => { w.classList.toggle("y", i < n); w.classList.toggle("cur", i === n - 1 && n < words.length); });
  work = p < FIRST ? -1 : Math.min(notes.length - 1, Math.floor((p - FIRST) / EACH));
  notes.forEach((e, i) => e.classList.toggle("y", i === work));
  screens.forEach((e, i) => e.classList.toggle("y", night && i === Math.max(0, work)));
  const at = $("shutdown").getBoundingClientRect().top < H / 2 ? -1 : $("logbook").getBoundingClientRect().top < H / 2 ? 4 : p > DUSK ? 3 : p > ABOUT ? 2 : p > .6 ? 1 : 0;
  tasks.forEach((t, i) => t.classList.toggle("dn", i === at));
}

// ---------- moving around ----------
let run = 0;
const stopGlide = () => { run++; };
for (const t of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(t, stopGlide, { passive: true, capture: true });
const jump = (p) => { scrollTo({ top: flight.offsetTop + p * H, behavior: "instant" }); draw(); };
function glide(to, ms, fn = ease) {
  const me = ++run, from = where(), t0 = performance.now();
  return new Promise((done) => requestAnimationFrame(function step(t) {
    if (me !== run) return;
    const k = clamp((t - t0) / ms);
    jump(from + (to - from) * fn(k));
    if (k < 1) requestAnimationFrame(step); else done();
  }));
}
async function go(name) {
  stopGlide();
  if (name === "welcome") { minimised = false; jump(0); }
  else if (name === "about") {
    if (calm) return jump(TYPED);
    jump(ABOUT + .05); glide(TYPED, 2800, (t) => t);
  } else if (name === "press") {
    if (where() < 1.2 && !calm) glide(PRESS + .15, 1900); else jump(PRESS + .15);
  } else if (name === "press2") jump(UCL + .1);
  else if (/^work/.test(name)) jump(FIRST + EACH * ((+name.slice(4) || 1) - .72));
  else $(name)?.scrollIntoView({ behavior: "instant" });
}
// #dutyfree, #log and #passenger are names from the previous version
const ALIAS = { log: "logbook", dutyfree: "logbook", passenger: "about", flight: "welcome" };
const fromHash = () => { const h = location.hash.slice(1); return ALIAS[h] || h; };
addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"],a[href^="/#"]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  const hash = a.getAttribute("href").replace("/", "");
  history.replaceState(null, "", hash === "#welcome" ? "/" : hash);
  go(hash.slice(1));
});
addEventListener("hashchange", () => { if (MOVED[location.hash]) location.replace(MOVED[location.hash]); else if (location.hash) go(fromHash()); });
$("minimise").addEventListener("click", () => { minimised = true; draw(); });

// ---------- eyes follow the pointer ----------
const eyes = all(".eyes");
addEventListener("pointermove", (e) => {
  for (const el of eyes) {
    const r = el.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    const d = Math.max(1, Math.hypot(x, y)), f = Math.min(1, d / 160) / d;
    el.style.setProperty("--ex", (x * f).toFixed(2)); el.style.setProperty("--ey", (y * f).toFixed(2));
  }
}, { passive: true });

// ---------- the safety video: inside the monitor, with sound, only when asked ----------
const video = $("video"), play = $("play"), label = play.lastChild;
function stopVideo() {
  if (video.hidden) return;
  video.pause(); video.hidden = true; label.data = "Safety video"; play.classList.remove("on"); draw();
}
function toggleVideo() {
  if (!video.hidden) return stopVideo();
  video.hidden = false; video.currentTime = 0; label.data = "Stop video"; play.classList.add("on"); draw();
  video.play().catch(stopVideo);
}
for (const el of [play, $("prompt"), video]) el.addEventListener("click", toggleVideo);
video.addEventListener("ended", stopVideo);

let frame = 0;
addEventListener("scroll", () => { frame ||= requestAnimationFrame(() => { frame = 0; draw(); }); }, { passive: true });
// phones resize the window as their toolbar hides; ignore those small changes
addEventListener("resize", () => { if (stage.clientWidth !== W || Math.abs(stage.clientHeight - H) > 120) size(); });
size();
if (fromHash()) go(fromHash());
