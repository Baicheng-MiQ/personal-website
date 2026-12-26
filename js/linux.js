// The Linux window: one terminal, booted as soon as the page opens.
import { createSeatback, uptime } from "/js/seatback.mjs";

const $ = (id) => document.getElementById(id);
const touch = matchMedia("(pointer: coarse)").matches;
let audio = null, belt = false;

function wake() {
  try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {}
}
function ding(single) {
  wake(); if (!audio) return;
  for (const [hz, at] of single ? [[880, 0]] : [[880, 0], [660, .42]]) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
    o.frequency.value = hz;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.18, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + 1.4);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 1.5);
  }
}
function shake() { const w = $("vmwin"); w.classList.remove("shake"); void w.offsetWidth; w.classList.add("shake"); }

function onState(s, info) {
  $("power").textContent = s === "off" ? "Power on" : "Power off";
  $("power").disabled = s === "boot";
  $("restart").disabled = s !== "on";
  $("state").textContent = s === "on" ? "Running" : s === "boot" ? "Starting" : "Powered off";
  if (s === "on") $("spec").textContent = `Linux 7.3.8, Alpine 3.24, ${info.memoryMiB} MB, booted in ${(info.bootMs / 1000).toFixed(1)} s`;
}

const vm = await createSeatback({
  el: $("term"), fontSize: innerWidth < 700 ? 16 : 20, inlineProgress: true, focusOnBoot: !touch,
  hooks: {
    audio: wake, ding, lamp: () => {}, setBelt: (on) => { belt = on; }, getBelt: () => belt, shake,
    gui: () => location.assign("/"), mac: () => location.assign("/macos"),
  },
  onState,
});
vm.bios();
vm.powerOn();

$("power").addEventListener("click", () => (vm.state === "on" ? vm.stop("powered off") : vm.powerOn()));
$("restart").addEventListener("click", () => vm.restart());
for (const b of document.querySelectorAll("[data-cmd]")) b.addEventListener("click", () => vm.run(b.dataset.cmd));
setInterval(() => { if (vm.state === "on") $("state").textContent = `Running ${uptime(vm.upSince)}`; }, 1000);
