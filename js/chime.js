// The cabin chime: two soft sine tones. Browsers only allow sound after a click.
let audio = null;
export function wake() {
  try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {}
}
export function chime(single) {
  wake(); if (!audio) return;
  for (const [hz, at] of single ? [[880, 0]] : [[880, 0], [660, .42]]) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
    o.frequency.value = hz;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.18, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + 1.4);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 1.5);
  }
}
