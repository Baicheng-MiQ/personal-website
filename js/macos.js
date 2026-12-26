// The Mac window. The emulator and Mac OS come from infinitemac.org in an
// iframe; this site only serves Baicheng HD, a 2 MB HFS disk (tools/mac-disk).
const MAC = "https://infinitemac.org";
const DISK = (location.protocol === "https:" ? location.origin : "https://www.yinbaicheng.com") + "/mac/baicheng-hd-v4.dsk";
const SETTLE = 3000;    // from the menu bar appearing to the disk's window being open
const GIVE_UP = 90000;  // treat the desktop as ready even if it was never recognised

const $ = (id) => document.getElementById(id);
const stage = $("stage"), glass = $("glass"), touch = matchMedia("(pointer: coarse)").matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let frame = null, state = "off", timer = 0, seen = false, paused = false, queue = Promise.resolve();

const [W, H] = [[1024, 768], [800, 600], [640, 480]].find(([w, h]) => w <= stage.clientWidth && h <= stage.clientHeight) || [640, 480];
$("spec").textContent = `Mac OS 8.1, Quadra 650, ${W} x ${H}`;
const fit = () => glass.style.setProperty("--k", Math.max(.1, Math.min(1, (stage.clientWidth - 8) / W, (stage.clientHeight - 8) / H)).toFixed(4));
new ResizeObserver(fit).observe(stage); fit();

function setState(s, note) {
  state = s;
  $("state").textContent = note || { off: "Powered off", load: "Loading", boot: "Starting up", on: paused ? "Paused" : "Running" }[s];
}
function start() {
  const d = new Date(), two = (n) => String(n).padStart(2, "0");
  const day = d.getMonth() === 1 ? Math.min(28, d.getDate()) : d.getDate();
  const q = new URLSearchParams({
    disk: "Mac OS 8.1", machine: "Quadra 650", infinite_hd: "true", auto_pause: "true",
    screen_update_messages: "true", screen_update_interval: "1500",
    date: `1998-${two(d.getMonth() + 1)}-${two(day)}`, disk_url: DISK,
  });
  frame = document.createElement("iframe");
  Object.assign(frame, { title: "Mac OS 8.1, emulated by Infinite Mac", allow: "cross-origin-isolated; autoplay; fullscreen", width: W, height: H, src: `${MAC}/embed?${q}` });
  glass.replaceChildren(frame);
  clearTimeout(timer); seen = false; paused = false; $("pause").textContent = "Pause";
  setState("load");
}
// The menu bar is the first thing the Finder draws: a light, neutral strip
// where the start-up screen was lilac.
function hasMenuBar({ data, width }) {
  let light = 0;
  for (let i = 3 * width * 4, end = i + width * 4; i < end; i += 4) if (data[i] > 200 && Math.abs(data[i] - data[i + 2]) < 10) light++;
  return light > width * .8;
}
function ready(ms) {
  clearTimeout(timer);
  timer = setTimeout(() => { if (state === "boot") setState("on"); }, ms);
}
const post = (type, extra) => frame.contentWindow.postMessage({ type, ...extra }, MAC);
addEventListener("message", (e) => {
  if (!frame || e.source !== frame.contentWindow || e.origin !== MAC || !e.data) return;
  if (e.data.type === "emulator_loaded") {
    setState("boot");
    ready(GIVE_UP);
    if (!touch) frame.focus();
  } else if (e.data.type === "emulator_screen") {
    if (state === "boot" && !seen && hasMenuBar(e.data)) { seen = true; ready(SETTLE); }
  } else if (e.data.type === "emulator_exited") setState("off");
  else if (e.data.type === "emulator_error") setState("err", "Error: " + String(e.data.error || "unknown").slice(0, 80));
});

// The buttons type on the Mac's keyboard: select the disk, open it, select the
// file by its first letters, open it. Every document is read-only, so quitting
// SimpleText never asks to save.
async function key(code) { post("emulator_key_down", { code }); await sleep(40); post("emulator_key_up", { code }); await sleep(30); }
async function chord(mods, code) {
  for (const m of mods) { post("emulator_key_down", { code: m }); await sleep(40); }
  await key(code);
  for (const m of [...mods].reverse()) { post("emulator_key_up", { code: m }); await sleep(40); }
  await sleep(80);
}
const type = async (text) => { for (const c of text) await key("Key" + c.toUpperCase()); await sleep(250); };
async function open(prefix) {
  const me = frame;
  if (paused) pause(false);
  while (state !== "on") { await sleep(300); if (me !== frame || state === "err" || state === "off") return; }
  await chord(["MetaLeft"], "KeyQ"); await sleep(1100);
  await chord(["MetaLeft", "ShiftLeft"], "ArrowUp"); await sleep(250);
  await type("baicheng"); await chord(["MetaLeft"], "KeyO"); await sleep(1300);
  await type(prefix); await chord(["MetaLeft"], "KeyO");
  if (!touch) frame.focus();
}
function pause(on) {
  paused = on; post(on ? "emulator_pause" : "emulator_unpause");
  $("pause").textContent = on ? "Resume" : "Pause";
  if (state === "on") setState("on");
}
for (const b of document.querySelectorAll("[data-open]")) b.addEventListener("click", () => { queue = queue.then(() => open(b.dataset.open)).catch(() => {}); });
$("pause").addEventListener("click", () => { if (state === "on" || state === "boot") pause(!paused); });
$("restart").addEventListener("click", () => { queue = Promise.resolve(); start(); });
start();
