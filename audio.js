/* 노트맨 키우기 — 사운드: 효과음 합성 + 챕터별 배경음악 (WebAudio, 파일 없음) */
window.NMAudio = (() => {
'use strict';

let ctx = null, master, sfxBus, bgmBus, noiseBuf;
let sfxOn = true, bgmOn = true;
const AC = window.AudioContext || window.webkitAudioContext;

function ensure() {
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? 1 : 0; sfxBus.connect(master);
    bgmBus = ctx.createGain(); bgmBus.gain.value = bgmOn ? 0.55 : 0; bgmBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {}); // interrupted: iOS (전화·다른 앱 소리 뒤)
  return ctx;
}
// 첫 터치에서 오디오 잠금 해제 (모바일 자동재생 정책).
// iOS Safari 는 손가락을 뗄 때(touchend·click)만 소리를 켤 수 있어서, pointerdown 만 들으면 아이폰은 계속 무음이었다.
const unlock = () => { ensure(); if (bgmOn) Music.start(); };
['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(ev => window.addEventListener(ev, unlock, { passive: true }));

// 기본 음 하나: 주파수 미끄러짐 + 짧은 엔벨로프
function tone(f, d = 0.08, { type = 'square', v = 0.12, to = null, at = 0, attack = 0.004, bus = null, detune = 0 } = {}) {
  const c = ensure(); if (!c) return;
  const t = c.currentTime + at;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(bus || sfxBus);
  o.start(t); o.stop(t + d + 0.02);
}
function noise(d = 0.08, { v = 0.15, f = 2000, q = 1, type = 'bandpass', at = 0, to = null, bus = null } = {}) {
  const c = ensure(); if (!c) return;
  const t = c.currentTime + at;
  const s = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noiseBuf;
  flt.type = type; flt.frequency.setValueAtTime(f, t); flt.Q.value = q;
  if (to) flt.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(flt).connect(g).connect(bus || sfxBus);
  s.start(t); s.stop(t + d + 0.02);
}
const note = n => 440 * 2 ** ((n - 69) / 12);

let lastHit = 0, lastCoin = 0, lastHurt = 0;
const Sfx = {
  hit(crit) {
    const now = performance.now(); if (now - lastHit < 55) return; lastHit = now;
    noise(0.07, { v: 0.22, f: 1800, to: 500, q: 0.8 });                 // 슥- (펜 긋는 소리)
    tone(crit ? 220 : 160 + Math.random() * 30, 0.09, { type: 'triangle', v: 0.28, to: 60 }); // 퍽
    if (crit) { tone(1320, 0.12, { type: 'square', v: 0.06, to: 1980 }); noise(0.12, { v: 0.18, f: 4000, type: 'highpass' }); }
  },
  coin() {
    const now = performance.now(); if (now - lastCoin < 80) return; lastCoin = now;
    tone(1568, 0.06, { type: 'square', v: 0.05 }); tone(2093, 0.12, { type: 'square', v: 0.05, at: 0.05 });
  },
  hurt() { const now = performance.now(); if (now - lastHurt < 180) return; lastHurt = now; tone(300, 0.12, { type: 'sawtooth', v: 0.08, to: 120 }); },
  click() { tone(880, 0.04, { type: 'triangle', v: 0.08 }); },
  buy() { tone(660 + Math.random() * 60, 0.05, { type: 'triangle', v: 0.1 }); tone(990, 0.06, { type: 'triangle', v: 0.07, at: 0.04 }); },
  skill() { noise(0.25, { v: 0.2, f: 600, to: 4000, q: 2 }); tone(330, 0.25, { type: 'sawtooth', v: 0.07, to: 990 }); },
  erase() { noise(0.45, { v: 0.3, f: 300, to: 3000, q: 0.7 }); tone(110, 0.4, { type: 'triangle', v: 0.25, to: 40 }); },
  heal() { [72, 76, 79, 84].forEach((n, i) => tone(note(n), 0.18, { type: 'sine', v: 0.12, at: i * 0.06 })); },
  boss() { // 두둥!
    tone(82, 0.5, { type: 'sawtooth', v: 0.18, to: 55 }); tone(87, 0.5, { type: 'sawtooth', v: 0.12, at: 0.28, to: 58 });
    noise(0.5, { v: 0.2, f: 200, type: 'lowpass' }); noise(0.4, { v: 0.15, f: 200, type: 'lowpass', at: 0.28 });
  },
  clear() { [72, 76, 79, 84, 88].forEach((n, i) => tone(note(n), 0.16, { type: 'square', v: 0.07, at: i * 0.07 })); },
  fail() { [67, 63, 60].forEach((n, i) => tone(note(n), 0.22, { type: 'triangle', v: 0.12, at: i * 0.16 })); },
  quest() { [79, 84, 91].forEach((n, i) => tone(note(n), 0.14, { type: 'square', v: 0.07, at: i * 0.08 })); },
  scribble() { for (let i = 0; i < 6; i++) noise(0.06, { v: 0.12, f: 1500 + Math.random() * 1500, at: i * 0.12 }); },
  // 등급 공개: 등급이 높을수록 길고 화려하게
  reveal(r) {
    const seq = [[72, 76, 79], [72, 76, 79, 84], [71, 74, 79, 83, 86], [72, 76, 79, 84, 88, 91], [72, 76, 79, 84, 88, 91, 96]][r];
    seq.forEach((n, i) => { tone(note(n), 0.25, { type: 'square', v: 0.07, at: i * 0.08 }); tone(note(n - 12), 0.25, { type: 'triangle', v: 0.1, at: i * 0.08 }); });
    if (r >= 3) { noise(1.2, { v: 0.12, f: 6000, type: 'highpass', at: seq.length * 0.08 }); tone(note(96), 0.8, { type: 'sine', v: 0.08, at: seq.length * 0.08 }); }
  },
  // 강화: 성공은 단계가 높을수록 높은 음, 등급 상승은 팡파르, 하락은 내려가는 음
  enhOk(n = 0) { const b = 72 + Math.min(19, Math.floor(n / 5)); tone(note(b), 0.07, { type: 'square', v: 0.07 }); tone(note(b + 7), 0.1, { type: 'square', v: 0.07, at: 0.06 }); noise(0.08, { v: 0.08, f: 5000, at: 0.02 }); },
  enhTier(t = 1) { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone(note(n + Math.min(5, t)), 0.2, { type: i % 2 ? 'square' : 'triangle', v: 0.09, at: i * 0.07 })); noise(0.5, { v: 0.14, f: 800, to: 7000, q: 0.8 }); tone(note(96), 0.5, { type: 'sine', v: 0.08, at: 0.5 }); },
  enhDown() { [70, 66, 61].forEach((n, i) => tone(note(n), 0.14, { type: 'sawtooth', v: 0.07, at: i * 0.09 })); noise(0.2, { v: 0.1, f: 400, at: 0.05 }); },
  talk() { tone(note(79), 0.03, { type: 'triangle', v: 0.05 }); tone(note(84), 0.03, { type: 'triangle', v: 0.04, at: 0.05 }); },
  levelUp() { tone(note(84), 0.08, { type: 'square', v: 0.06 }); tone(note(91), 0.12, { type: 'square', v: 0.06, at: 0.06 }); },
};

// ───────────────────────── 배경음악 ─────────────────────────
// 챕터마다 조성·진행이 다른 8마디 루프를 시드로 생성한다.
const KEYS = [60, 62, 57, 64, 65, 55, 59];
const PROGS = [[0, 7, 9, 5], [0, 5, 7, 5], [9, 5, 0, 7], [0, 9, 5, 7]];
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
const hash = (a, b = 0, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const Music = {
  playing: false, chapter: 0, step: 0, nextT: 0, timer: null, boss: false,
  tempo: 116,
  start() {
    if (this.playing || !bgmOn) return;
    const c = ensure(); if (!c) return;
    this.playing = true; this.nextT = c.currentTime + 0.1;
    this.timer = setInterval(() => this.tick(), 90);
  },
  stop() { this.playing = false; clearInterval(this.timer); this.timer = null; },
  setChapter(i) { if (i !== this.chapter) { this.chapter = i; this.step = 0; } },
  setBoss(b) { this.boss = b; },
  tick() {
    if (!ctx || document.hidden) return;
    if (this.nextT < ctx.currentTime - 0.1) this.nextT = ctx.currentTime + 0.05; // 다른 탭에 있다 돌아오면 밀린 음을 한꺼번에 몰아 치지 않고 지금부터
    const spb = 60 / (this.boss ? this.tempo + 24 : this.tempo) / 2; // 8분음표 길이
    while (this.nextT < ctx.currentTime + 0.35) {
      this.play(this.step, this.nextT, spb);
      this.nextT += spb; this.step = (this.step + 1) % 64;
    }
  },
  play(step, t, spb) {
    const ch = this.chapter, key = KEYS[ch % KEYS.length] - (this.boss ? 3 : 0);
    const prog = PROGS[ch % PROGS.length], bar = Math.floor(step / 8), beat = step % 8;
    const root = key + prog[bar % 4] - 12;
    const at = t - ctx.currentTime;
    // 베이스: 박마다
    if (beat % 2 === 0) tone(note(root - 12 + (beat === 4 ? 7 : 0)), spb * 1.6, { type: 'triangle', v: 0.22, at, bus: bgmBus });
    // 하이햇
    noise(0.03, { v: beat % 2 ? 0.05 : 0.08, f: 8000, type: 'highpass', at, bus: bgmBus });
    if (beat === 4 || (this.boss && beat === 0)) noise(0.12, { v: 0.12, f: 1200, at, bus: bgmBus }); // 스네어
    if (beat === 0) tone(90, 0.12, { type: 'sine', v: 0.3, to: 40, at, bus: bgmBus }); // 킥
    // 멜로디: 펜타토닉, 쉼표 섞기 (두 번째 4마디는 살짝 변주)
    const r = hash(ch * 7 + 3, bar % 4, beat + (bar >= 4 ? 100 : 0));
    if (r > 0.3) {
      const idx = Math.floor(hash(ch * 11 + 5, bar % 4, beat) * PENTA.length);
      const n = key + 12 + PENTA[idx] + (prog[bar % 4] > 6 ? -3 : 0);
      tone(note(n), spb * (r > 0.85 ? 1.8 : 0.9), { type: 'square', v: 0.055, at, bus: bgmBus, attack: 0.01 });
      tone(note(n), spb * 0.9, { type: 'triangle', v: 0.05, at, bus: bgmBus, detune: 8 });
    }
  },
};

return {
  sfx: Sfx, music: Music,
  setSfx(on) { sfxOn = on; if (sfxBus) sfxBus.gain.value = on ? 1 : 0; },
  setBgm(on, start = true) { bgmOn = on; if (bgmBus) bgmBus.gain.value = on ? 0.55 : 0; if (on && start) Music.start(); else if (!on) Music.stop(); },
};
})();
