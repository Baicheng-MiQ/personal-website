// Seatback Linux: one xterm.js terminal and one unkernel VM (Linux 7.3.8 in
// WebAssembly, Alpine 3.24 with Python 3.14), shared by the homepage's
// terminal mode and /linux. The page passes hooks for its own cabin (chime,
// seatbelt sign, attendant light, turbulence, back to the GUI).
import { Terminal } from "/vm/xterm-6.0.0/xterm.mjs";
import { FitAddon } from "/vm/xterm-6.0.0/addon-fit.mjs";

const UK = "/vm/unkernel-0.3.0/web.mjs";
export const DISTRO = "/vm/distros/alpine-3.24.4-python3.14.erofs";
const dec = new TextDecoder();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const C = (c, s) => `\x1b[${c}m${s}\x1b[0m`;

// The host page's cabin. One VM per page, so module-level is fine.
let H = {};
let beltLocal = false;
const ding = (single) => { try { H.ding && H.ding(single); } catch {} };
const lamp = () => { try { H.lamp && H.lamp(); } catch {} };
const getBelt = () => (H.getBelt ? !!H.getBelt() : beltLocal);
const setBelt = (on) => { beltLocal = on; try { H.setBelt && H.setBelt(on); } catch {} };
const shake = () => { try { H.shake && H.shake(); } catch {} };

/* ---------- /cabin: onboard documents, mounted read-only ---------- */
const CABIN = {
  "welcome.txt": `WELCOME ABOARD FLIGHT BY-2025

You are logged in to a real Linux 7.3.8 kernel, compiled to
WebAssembly and running in your browser tab. No server is involved.
The userland is Alpine Linux 3.24 for ARM64, run by a JIT that
lives inside the kernel. This aircraft has no network.

Python 3.14 is on board: python3, or python3 /cabin/autopilot.py.

Try: crew, meal, takeoff, chime, call-attendant, seatbelt,
turbulence, wifi. Or any Linux command you like.
`,
  "safety-card.txt": `SAFETY INFORMATION · LINUX 7.3.8 (WASM) · KEEP IN SEAT POCKET

1. This seat is a sandbox. Everything runs in your browser tab.
   Nothing you do here can reach your computer or the internet.
2. In the event of a kernel panic, reload the page. Your seat will
   be returned to its upright position.
3. Ctrl-C is the emergency brake. It works on most programs.
   It does not work on the meal service.
4. There is no Wi-Fi on this flight. apk and pip will look for a
   network and find only clouds. Python 3.14 is already on board.
5. Smoking is not permitted in the lavatory or in /tmp.
6. Your lifejacket is under your seat. /dev/null is under
   everyone's seat.
7. Changes to the file system stay in memory and are lost on
   landing. Please take all personal belongings with you.
`,
  "duty-free.txt": `DUTY FREE · THINGS BAICHENG HAS BUILT

Ash                  AI therapy at Slingshot AI. Not for sale.
MotionInput EyeGaze  Control a computer with your eyes and a webcam.
                     Featured by BBC News and UCL News.
Calmify.ai           AI for mental health, 2023. Retired.
SeeMenu              Reads a menu and explains it with AI.
                     https://github.com/Baicheng-MiQ/SeeMenu
Jury Sim             Predicts jury behaviour. 3rd of 50 at
                     Entrepreneur First. github.com/Baicheng-MiQ/jury-sim
Swarmy               Several agents, one shared problem.
TACO Pressure Index  https://taco.yinbaicheng.com
MemoryHub            Two wins at Hacksara, Samsara's hackathon.
In-flight Linux      You are using it.
`,
  "press.txt": `IN-FLIGHT MAGAZINE

BBC News      https://www.bbc.co.uk/news/articles/cyxen4v97dro
BBC Click     https://www.youtube.com/watch?v=LRuSoooK7qw
UCL News      https://www.ucl.ac.uk/news/2024/apr/ai-enhanced-touchless-computing-helps-users-take-control-their-gaming-experience
UCL Careers   https://www.ucl.ac.uk/study/case-studies/2026/dec/tech-good-how-ucl-careers-helped-computer-science-alum-launch-his-ai-career
`,
  "about-this-aircraft.txt": `ABOUT THIS AIRCRAFT

Kernel    Linux 7.3.8 compiled to WebAssembly by unkernel (pithings).
          Syscalls, scheduler, memory management and file systems
          run as compiled code, with a real MMU.
Userland  Alpine Linux 3.24 for aarch64. Programs are unmodified ARM64
          binaries, run by kwemu, a JIT inside the kernel.
Python    3.14 from Alpine's own packages, installed by apk when the
          image was built, with precompiled .pyc files.
Disk      /vm/distros/alpine-3.24.4-python3.14.erofs on this website,
          18 MiB, read on demand with HTTP range requests. A boot
          reads the first 2 MiB; Python's start-up files come next.
          Changes stay in memory.
/cabin    These files. Served by the page over 9p, read-only.
Commands  crew, meal, takeoff and friends are JavaScript functions
          on the page that the guest runs as ordinary programs.
Network   None. Airplane mode.
Licences  Kernel and emulator GPL-2.0, SDK MIT. Source:
          https://github.com/pithings/unkernel (v0.3.0-261211-8c60aa6)
`,
  "autopilot.py": `"""Autopilot for flight BY-2025.

Python, inside Linux, inside WebAssembly, inside your browser tab.
"""
import math
import platform
import time

LHR = (51.4700, -0.4543)
ROUTES = {
    "JFK New York": (40.6413, -73.7781),
    "PVG Shanghai": (31.1443, 121.8083),
    "HND Tokyo": (35.5494, 139.7798),
    "SFO San Francisco": (37.6213, -122.3790),
    "SYD Sydney": (-33.9399, 151.1753),
}


def great_circle_km(a, b):
    (la1, lo1), (la2, lo2) = [(math.radians(x), math.radians(y)) for x, y in (a, b)]
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * 6371.0 * math.asin(math.sqrt(h))


print(f"Autopilot engaged: Python {platform.python_version()} on {platform.machine()}, Linux {platform.release()}")
print()
print(f"{'London Heathrow to':<20}{'km':>8}{'hours':>8}")
for name, pos in ROUTES.items():
    km = great_circle_km(LHR, pos)
    print(f"{name:<20}{km:>8,.0f}{km / 870:>8.1f}")

t = time.perf_counter()
total = sum(i * i for i in range(100_000))
ms = (time.perf_counter() - t) * 1000
print()
print(f"Summed 100,000 squares in {ms:.0f} ms: {total:,}")
print("Next destination: 1,000,000,000 minds. ETA: working on it.")
`,
  crew: {
    "baicheng.txt": `BAICHENG YIN · CABIN CREW

Role     Product Engineer, Ash by Slingshot AI, London
Before   Software Engineer, Samsara (intern 2024, full time 2025-2026)
School   BSc Computer Science, UCL, 2025
Known    MotionInput EyeGaze (BBC News, UCL News)
Route    London -> 1,000,000,000 minds
Web      https://www.yinbaicheng.com
         https://www.linkedin.com/in/baicheng-yin/
         https://github.com/Baicheng-MiQ
`,
  },
};

/* ---------- host commands: page functions the guest runs as programs ---------- */
// Word-wrap text that may hold colour codes, to the guest terminal's width.
const vis = (s) => s.replace(/\x1b\[[0-9;]*m/g, "").length;
function wrap(text, width, first = "  ", rest = first) {
  const out = []; let line = "";
  for (const w of text.split(" ")) {
    const pad = out.length ? rest : first;
    if (line && vis(pad + line) + 1 + vis(w) > width) { out.push(pad + line); line = w; }
    else line = line ? line + " " + w : w;
  }
  out.push((out.length ? rest : first) + line);
  return out;
}
const width = (ctx) => Math.max(30, Math.min(64, (ctx.cols || 80) - 1));
const row = (ctx, k, v) => wrap(v, width(ctx), `  ${C("90", k.padEnd(7))} `, " ".repeat(10));

const CMDS = {
  welcome: (ctx) => [
    "",
    C("1;33", "  WELCOME ABOARD FLIGHT BY-2025"),
    "",
    ...wrap(`You are logged in to a real ${C("1", "Linux 7.3.8")} kernel, compiled to WebAssembly and running in this tab. Userland: ${C("1", "Alpine 3.24")} for ARM64, run by a JIT. Network: ${C("33", "none")}, this is airplane mode.`, width(ctx)),
    "",
    `  ${C("36", "crew")}       who is flying this thing`,
    `  ${C("36", "meal")}       chicken or pasta`,
    `  ${C("36", "takeoff")}    please remain seated`,
    `  ${C("36", "ls /cabin")}  onboard documents`,
    `  ${C("36", "python3")}    Python 3.14, already on board`,
    ...(H.gui ? [`  ${C("36", "startx")}     back to the GUI`] : []),
    ...(H.mac ? [`  ${C("36", "mac")}        Mac OS 8.1, one seat over`] : []),
    ...wrap(`${C("36", "chime")}  ${C("36", "seatbelt")}  ${C("36", "turbulence")}  ${C("36", "wifi")}`, width(ctx)),
    "",
  ].join("\n") + "\n",

  crew: (ctx) => [
    "",
    `  ${C("1;33", "BAICHENG YIN")} ${C("90", "· cabin crew")}`,
    ...row(ctx, "role", "Product Engineer, Ash by Slingshot AI"),
    ...row(ctx, "base", "London"),
    ...row(ctx, "before", "Software Engineer, Samsara (2024-2026)"),
    ...row(ctx, "school", "UCL Computer Science, 2025"),
    ...row(ctx, "known", "MotionInput EyeGaze (BBC News, UCL News)"),
    ...row(ctx, "route", "London -> 1,000,000,000 minds"),
    ...row(ctx, "links", "linkedin.com/in/baicheng-yin"),
    `${" ".repeat(10)}github.com/Baicheng-MiQ`,
    "",
  ].join("\n") + "\n",

  chime: () => { ding(); return C("1;36", "  ding ... dong") + "\n"; },

  "call-attendant": () => {
    lamp(); ding(true);
    const n = 37 + Math.floor(Math.random() * 40);
    return `${C("1;35", "Call registered.")} You are number ${n} in the queue.\nEstimated wait: until the seatbelt sign goes off.\n`;
  },

  seatbelt: ({ args }) => {
    const a = (args[0] || "").toLowerCase();
    setBelt(a === "on" ? true : a === "off" ? false : !getBelt()); ding(true);
    return getBelt()
      ? `${C("1;33", "FASTEN SEATBELT")} sign is on. Please return to your seat.\n`
      : "The seatbelt sign is off. You may now move about the file system.\n";
  },

  turbulence: async () => {
    shake(); setBelt(true); await sleep(1000);
    return "We are going through some light turbulence.\nPlease keep your hands inside the terminal.\n";
  },

  wifi: () => [
    `${C("1;31", "Wi-Fi is not available on this flight.")}`,
    "This machine has no network card (see: ip link).",
    "Everything here runs inside your browser tab.",
    "",
  ].join("\n"),

  mac: async () => {
    if (!H.mac) return "mac: no Mac on this aircraft.\n";
    setTimeout(() => H.mac(), 700);
    return [
      `${C("90", "mac: Quadra 650, Mac OS 8.1, emulated by Infinite Mac (infinitemac.org)")}`,
      `${C("1;36", "Changing seats.")} This shell keeps running; ${C("36", ">_ Terminal")} brings you back.`,
      "",
    ].join("\n");
  },

  startx: async () => {
    if (!H.gui) return "startx: no display. You are already looking at one.\n";
    setTimeout(() => H.gui(), 700);
    return [
      `${C("90", "xinit: starting the cabin GUI")}`,
      `${C("90", "xinit: theme Windows 98, dreamcore edition")}`,
      `${C("1;36", "Switching to GUI.")} This shell keeps running; ${C("36", ">_ Terminal")} brings you back.`,
      "",
    ].join("\n");
  },

  meal: async (ctx) => {
    const w = ctx.stdout.getWriter();
    await w.write(`${C("1;36", "Chicken or pasta?")} `);
    let ans = "";
    if (ctx.isTTY.stdin) {
      const r = ctx.stdin.getReader();
      const { value } = await r.read();
      r.releaseLock();
      ans = value ? dec.decode(value).trim().toLowerCase() : "";
    } else await w.write("\n");
    let msg;
    if (/chick/.test(ans)) msg = "Sorry, we just ran out of chicken. Pasta it is.";
    else if (/past/.test(ans)) msg = "Sorry, the last pasta went to row 11. Chicken it is.";
    else if (!ans) msg = "No answer. You are getting whatever is left. It is the pasta.";
    else msg = `"${ans.slice(0, 30)}" is not on the menu. You are getting the pasta.`;
    await w.write(msg + "\n");
    w.releaseLock();
  },

  takeoff: async (ctx) => {
    const w = ctx.stdout.getWriter();
    if (!ctx.isTTY.stdout) { await w.write("Taxi. V1. Rotate. Positive rate. Gear up.\n"); w.releaseLock(); return; }
    const P = [
      " __",
      " \\ \\______________",
      "  \\  o o o o o o  `-.",
      "  <____BY-2025______.-'",
      "      `--/_/",
    ];
    const pw = Math.max(...P.map((l) => l.length));
    const cols = Math.max(36, ctx.cols || 80);
    const H = 10;
    const frames = Math.max(8, cols - pw - 2);
    const lift = Math.floor(frames * 0.45);
    const say = (x) => x < lift * 0.5 ? "Taxiing to runway 27L" : x < lift ? "V1" : x < lift + 6 ? "Rotate" : "Positive rate. Gear up.";
    await w.write("\x1b[?25l" + "\n".repeat(H));
    try {
      for (let x = 0; x <= frames && !ctx.signal.aborted; x++) {
        const up = x < lift ? 0 : Math.min(H - P.length - 2, Math.floor((x - lift) / 4));
        const top = H - 1 - P.length - up;
        let s = `\x1b[${H}A`;
        for (let r = 0; r < H; r++) {
          let line = "";
          if (r === 0) line = C("90", say(x));
          else if (r === H - 1) line = C("90", "=".repeat(cols - 1));
          else if (r >= top && r < top + P.length) line = (" ".repeat(x) + P[r - top]).slice(0, cols - 1);
          s += "\r\x1b[2K" + line + "\n";
        }
        await w.write(s);
        await sleep(45);
      }
    } finally { await w.write("\x1b[?25h").catch(() => {}); }
    if (!ctx.signal.aborted) { ding(true); await w.write(`${C("1;36", "We have reached cruising altitude.")} Enjoy the flight.\n`); }
    w.releaseLock();
  },
};

/* ---------- the machine ---------- */
const STAGES = {
  worker: "Boarding the worker thread", compile: "Compiling the kernel", compiled: "Kernel compiled",
  memory: "Allocating guest memory", instantiate: "Starting the engines", start: "Running /init",
};
const esc = (s) => String(s).replace(/[<&]/g, (c) => (c === "<" ? "&lt;" : "&amp;"));

function loadCss() {
  if (document.querySelector("link[data-xterm-css]")) return;
  const l = document.createElement("link");
  l.rel = "stylesheet"; l.href = "/vm/xterm-6.0.0/xterm.css"; l.dataset.xtermCss = "";
  document.head.append(l);
}

/**
 * createSeatback({ el, fontSize, hooks, inlineProgress, focusOnBoot, onProgress, onState, onError, onExit })
 *   el              element the terminal fills
 *   hooks           { audio, ding(single), lamp, setBelt(on), getBelt, shake, gui }
 *   inlineProgress  write boot progress and errors into the terminal itself
 *   onState(s)      "off" | "boot" | "on"
 *   onError(e)      { title, detail, problems }
 *   onExit(r)       the kernel stopped on its own (r: { kind, reason, code })
 */
export async function createSeatback(opts) {
  const { el, fontSize = 20, inlineProgress = false, focusOnBoot = true } = opts;
  H = opts.hooks || {};
  loadCss();
  try { await document.fonts.load(`${fontSize}px "VT323"`); } catch {}
  const term = new Terminal({
    fontFamily: '"VT323", ui-monospace, Menlo, Consolas, monospace',
    fontSize, lineHeight: 1.05, cursorBlink: true, scrollback: 5000,
    theme: {
      background: "#0b1030", foreground: "#dfe7ff", cursor: "#ffe27a", cursorAccent: "#0b1030",
      selectionBackground: "#3a4a9a",
      black: "#1b1d33", red: "#ff6b8b", green: "#7ee0a1", yellow: "#ffe27a", blue: "#8fb4ff", magenta: "#d7a8ff", cyan: "#8de6ff", white: "#dfe7ff",
      brightBlack: "#7078a0", brightRed: "#ff9ab0", brightGreen: "#a8f0c0", brightYellow: "#fff0a8", brightBlue: "#b8d0ff", brightMagenta: "#e8c8ff", brightCyan: "#b8f2ff", brightWhite: "#ffffff",
    },
  });
  const fit = new FitAddon();
  term.loadAddon(fit);
  term.open(el);

  let vm = null, state = "off", sawPrompt = false, tail = "", queue = [], upSince = 0, info = {}, dl = false, boots = 0;

  const refit = () => {
    if (!el.isConnected || el.clientWidth < 40 || el.clientHeight < 40) return;
    try { fit.fit(); if (vm) vm.resize(term.cols, term.rows); } catch {}
  };
  refit();
  new ResizeObserver(refit).observe(el);

  const setState = (s) => { state = s; try { opts.onState && opts.onState(s, info); } catch {} };
  const fail = (e) => {
    if (inlineProgress) {
      term.write(`\r\n${C("1;31", e.title)}\r\n`);
      if (e.detail) term.write(`${C("31", e.detail)}\r\n`);
      for (const p of e.problems || []) term.write(`${C("90", "  · " + p)}\r\n`);
      term.write(`${C("90", "Press Enter to try again.")}\r\n`);
    }
    try { opts.onError && opts.onError(e); } catch {}
  };

  term.onData((d) => { if (vm) vm.write(d); else if (state === "off" && d === "\r") powerOn(); });

  function bios() {
    term.reset();
    term.write([
      C("90", "BAICHENG AIR SEATBACK BIOS v2.0  (C) 2026"),
      C("90", "Seat ............ 12A"),
      C("90", "CPU ............. your browser"),
      C("90", "Network ......... none (airplane mode)"),
      "",
    ].join("\r\n"));
  }

  function progress(p) {
    try { opts.onProgress && opts.onProgress(p); } catch {}
    if (!inlineProgress) return;
    if (p.stage === "download" && p.total) {
      const n = 24, k = Math.round((n * p.loaded) / p.total);
      term.write(`\r\x1b[2K${C("90", "Loading kernel ")}[${"#".repeat(k)}${".".repeat(n - k)}] ${(p.loaded / 1048576).toFixed(1)}/${(p.total / 1048576).toFixed(1)} MiB`);
      dl = true;
    } else if (STAGES[p.stage]) {
      if (dl) { term.write("\r\n"); dl = false; }
      term.write(C("90", STAGES[p.stage] + "...") + "\r\n");
    }
  }

  function onOut(b) {
    term.write(b);
    if (sawPrompt) return;
    tail = (tail + dec.decode(b, { stream: true })).slice(-300);
    if (tail.includes("⇒") || /[$#] $/.test(tail)) greet();
  }

  function greet() {
    if (sawPrompt) return;
    sawPrompt = true;
    setTimeout(async () => {
      if (!vm) return;
      vm.write("welcome\n");
      for (const c of queue.splice(0)) { await sleep(700); if (vm) vm.write(c + "\n"); }
    }, 200);
  }

  async function powerOn() {
    if (state !== "off") return;
    try { H.audio && H.audio(); } catch {}
    setState("boot");
    if (inlineProgress && boots > 0) term.write(`\r\n${C("90", "Rebooting...")}\r\n`);
    let uk;
    try { uk = await import(UK); }
    catch (e) { setState("off"); return fail({ title: "Could not load the kernel.", detail: String((e && e.message) || e) }); }
    const sup = await uk.checkSupport().catch((e) => ({ ok: false, problems: [String(e)] }));
    if (!sup.ok) {
      setState("off");
      return fail({
        title: "Your browser needs JavaScript Promise Integration (JSPI).",
        detail: "It works in Chrome or Edge 137+, Firefox 153+, Safari 27+ on macOS, and any browser on iOS or iPadOS 27.",
        problems: sup.problems || [], unsupported: true,
      });
    }
    const iso = self.crossOriginIsolated === true;
    const cpus = iso ? Math.max(1, Math.min(2, Math.floor((navigator.hardwareConcurrency || 2) / 2))) : 1;
    if (!inlineProgress) term.reset();
    sawPrompt = false; tail = ""; boots++;
    const t0 = performance.now();
    try {
      vm = await uk.createKernel({
        distro: DISTRO, worker: iso, cpus,
        consoleSize: { cols: term.cols, rows: term.rows },
        onOutput: onOut, onProgress: progress,
        log: (m) => console.debug("[unkernel]", m),
        mounts: { "/cabin": { fs: new uk.MemoryFs(CABIN), readOnly: true } },
        commands: CMDS,
      });
    } catch (e) {
      vm = null; setState("off");
      return fail({ title: "The kernel did not start.", detail: String((e && e.message) || e) + " Reloading the page usually helps. On a phone, close other tabs to free memory." });
    }
    info = { bootMs: performance.now() - t0, memoryMiB: vm.memoryMiB, cpus, isolated: iso };
    upSince = performance.now();
    setState("on");
    setTimeout(() => { if (vm && !sawPrompt) greet(); }, 4000);
    const me = vm;
    me.exited.then((r) => {
      if (vm !== me) return;
      vm = null; queue = [];
      term.write(`\r\n${C("33", `[ landed: ${r.kind}${r.reason ? " · " + r.reason : ""} ]`)}\r\n`);
      if (inlineProgress) term.write(`${C("90", "Press Enter to fly again.")}\r\n`);
      try { opts.onExit && opts.onExit(r); } catch {}
      setState("off");
    });
    if (focusOnBoot) term.focus();
  }

  function run(cmd) {
    if (vm && state === "on" && sawPrompt) { vm.write("\x15" + cmd + "\n"); if (focusOnBoot) term.focus(); }
    else { queue.push(cmd); powerOn(); }
  }

  async function stop(reason) {
    const me = vm; if (!me) return;
    vm = null; queue = [];
    await me.stop({ reason }).catch(() => {});
    term.write(`\r\n${C("33", `[ ${reason} ]`)}\r\n`);
    setState("off");
  }

  return {
    term, bios, powerOn, run, stop, refit,
    restart: async () => { await stop("restarting"); return powerOn(); },
    focus: () => term.focus(),
    get state() { return state; },
    get info() { return info; },
    get upSince() { return upSince; },
  };
}

export const uptime = (since) => {
  const s = Math.floor((performance.now() - since) / 1000);
  return [s / 3600, (s / 60) % 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, "0")).join(":");
};
export { esc };
