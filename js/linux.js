// The Linux window: one terminal, booted as soon as the page opens.
import { createSeatback, uptime } from "/js/seatback.mjs";
import { chime, wake } from "/js/chime.js";

const $ = (id) => document.getElementById(id);
const touch = matchMedia("(pointer: coarse)").matches;
let belt = false;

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
    audio: wake, ding: chime, lamp: () => {}, setBelt: (on) => { belt = on; }, getBelt: () => belt, shake,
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
