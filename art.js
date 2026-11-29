/* 노트맨 키우기 — 아트: 아이콘(SVG), 크레용 질감, 배경, 캐릭터, 이펙트 */
window.NMArt = (() => {
'use strict';

const INK = '#232a4d';
const hash = (a, b = 0, c = 0) => {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const lerp = (a, b, t) => a + (b - a) * t;

// ───────────────────────── SVG 아이콘 ─────────────────────────
const S = (body, vb = 24) => `<svg viewBox="0 0 ${vb} ${vb}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const PENCIL = '<path d="M5 19l1.2-4.6L15.8 4.8a2.2 2.2 0 013.1 0l.3.3a2.2 2.2 0 010 3.1L9.6 17.8z" fill="#ffd23f"/><path d="M15.8 4.8l3.4 3.4" /><path d="M5 19l1.2-4.6 3.4 3.4z" fill="#ffd9b8"/><path d="M14 6.6l3.4 3.4" stroke-width="1.5"/>';
const ICONS = {
  gold: S('<circle cx="12" cy="12" r="9" fill="#ffd23f"/><circle cx="12" cy="12" r="5.5" stroke-width="1.6"/><path d="M8 7.5a6 6 0 013-1.6" stroke="#fff" stroke-width="1.8"/>'),
  ink: S('<path d="M8 9h8v10a2 2 0 01-2 2h-4a2 2 0 01-2-2z" fill="#4c8dff"/><path d="M9.5 5h5v4h-5z" fill="#232a4d"/><path d="M12 12.5c-1.4 1.8-1.4 3.4 0 4 1.4-.6 1.4-2.2 0-4z" fill="#fff" stroke-width="1.2"/>'),
  gem: S('<path d="M6 4h12l4 5-10 12L2 9z" fill="#6ee7ff"/><path d="M2 9h20M9 4l-2 5 5 12 5-12-2-5" stroke-width="1.4"/><path d="M8 6l-1 2" stroke="#fff"/>'),
  atk: S(PENCIL),
  hp: S('<path d="M12 20s-8-4.6-8-10.2A4.3 4.3 0 0112 7a4.3 4.3 0 018 2.8C20 15.4 12 20 12 20z" fill="#ff5a5f"/><path d="M7.5 9.5a2 2 0 011.8-1.6" stroke="#fff"/>'),
  regen: S('<rect x="3" y="8" width="18" height="8" rx="4" fill="#ffd9b8" transform="rotate(-35 12 12)"/><rect x="9" y="9.5" width="6" height="5" rx="1" fill="#fff" transform="rotate(-35 12 12)" stroke-width="1.4"/><path d="M11.3 11.2h.1M12.8 12.7h.1" stroke-width="2.2"/>'),
  spd: S('<path d="M4 6l6 6-6 6" stroke="#4c8dff" stroke-width="3"/><path d="M12 6l6 6-6 6" stroke-width="3"/>'),
  crit: S('<circle cx="12" cy="12" r="9" fill="#fff"/><circle cx="12" cy="12" r="6" fill="#ff5a5f"/><circle cx="12" cy="12" r="2.6" fill="#fff"/>'),
  cd: S('<path d="M12 2l2.4 5.6 6-1.4-3.5 5 4.6 3.9-6-.1L14 21l-2-5.6L10 21l-1.5-6-6 .1 4.6-3.9-3.5-5 6 1.4z" fill="#ff9f43"/>'),
  goldup: S('<path d="M7 9c-2 3-3 5-3 7.5C4 19.5 7 21 12 21s8-1.5 8-4.5c0-2.5-1-4.5-3-7.5z" fill="#c8915a"/><path d="M8 5h8l-1.5 4h-5z" fill="#c8915a"/><path d="M12 12v6M10 13.5c0-1 4-1 4 .8s-4 .6-4 2.4 4 1 4 0" stroke="#ffd23f" stroke-width="1.6"/>'),
  grow: S('<circle cx="12" cy="12" r="9.5" fill="#3ccf7a"/><path d="M12 17V7M7.5 11.5L12 7l4.5 4.5" stroke="#fff" stroke-width="2.8"/>'),
  gear: S('<path d="M12 3l8 3v5c0 5-3.5 8.6-8 10-4.5-1.4-8-5-8-10V6z" fill="#4c8dff"/><path d="M12 7v10M8 11h8" stroke="#fff" stroke-width="2.4"/>'),
  skill: S('<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="#9b6bff"/><path d="M9 9.5l1-.1" stroke="#fff"/>'),
  rebirth: S('<path d="M3 5.5C6 4 9 4 12 6c3-2 6-2 9-.5V19c-3-1.5-6-1.5-9 .5-3-2-6-2-9-.5z" fill="#ff7eb6"/><path d="M12 6v13.5"/><path d="M15.5 3v7l1.5-1.2L18.5 10V3.5" fill="#ffd23f" stroke-width="1.5"/>'),
  shop: S('<path d="M5 8h14l-1.2 11.2a2 2 0 01-2 1.8H8.2a2 2 0 01-2-1.8z" fill="#ff9f43"/><path d="M9 10V6.5a3 3 0 016 0V10"/><path d="M9 13.5h.1M15 13.5h.1" stroke-width="2.6"/>'),
  quest: S('<path d="M6 4h11a2 2 0 012 2v13a2 2 0 01-2 2H8a2 2 0 01-2-2z" fill="#fff4cc"/><path d="M4 6a2 2 0 014 0v2H4z" fill="#e8c77a"/><path d="M10 9h6M10 12.5h6M10 16h4"/>'),
  settings: S('<path d="M12 2.8l1.6 2.3 2.8-.5.7 2.7 2.6 1.2-.9 2.6 1.6 2.3-2.4 1.5.1 2.8-2.8.2-1.3 2.5L12 19.6l-2.4 1.8-1.3-2.5-2.8-.2.1-2.8-2.4-1.5 1.6-2.3-.9-2.6 2.6-1.2.7-2.7 2.8.5z" fill="#cfd6e6"/><circle cx="12" cy="12" r="3.2" fill="#fff"/>'),
  draw: S(PENCIL),
  crown: S('<path d="M3 18l1.5-11 5 5L12 5l2.5 7 5-5L21 18z" fill="#ffd23f"/><path d="M3 18h18v2.5H3z" fill="#ff9f43"/>'),
  bookmark: S('<path d="M7 3h10v18l-5-4-5 4z" fill="#ff5a5f"/><path d="M12 7l.9 1.9 2 .2-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.2z" fill="#fff" stroke-width="1"/>'),
  rush: S(PENCIL + '<path d="M2 8h4M3 12h3M1.5 4.5h3" stroke-width="1.8"/>'),
  erase: S('<rect x="3" y="7" width="18" height="10" rx="2.5" fill="#ff9ec4" transform="rotate(-25 12 12)"/><path d="M5.5 16.5l7.5-3.5" transform="rotate(0)" stroke-width="1.4"/><rect x="11.5" y="8" width="8" height="10" rx="2" fill="#7fb7ff" transform="rotate(-25 12 12)"/>'),
  hl: S('<path d="M14.5 3.5l6 6-8.5 8.5-6-6z" fill="#fff05a"/><path d="M6 12l6 6-2 2H5l-1.5-1.5v-3.5z" fill="#232a4d"/><path d="M3.5 20.5h6" stroke="#fff05a" stroke-width="3"/>'),
  heal: S('<circle cx="12" cy="12" r="9.5" fill="#3ccf7a"/><path d="M12 7v10M7 12h10" stroke="#fff" stroke-width="3.2"/>'),
  weapon: S('<path d="M14 3h7v7L10 21l-2-2-2 2-3-3 2-2-2-2z" fill="#cfd6e6"/><path d="M6 14l4 4" /><path d="M16 5l-7 7" stroke="#fff"/>'),
  hat: S('<path d="M5 17c0-5 2-9 7-9s7 4 7 9z" fill="#9b6bff"/><path d="M2.5 17.5h19v2.5h-19z" fill="#9b6bff"/><path d="M8.5 13h7" stroke="#ffd23f" stroke-width="2.4"/>'),
  armor: S('<path d="M8 3l4 2 4-2 5 3-2 5-2-1v11H7V10l-2 1-2-5z" fill="#ff9f43"/><path d="M12 5v16" stroke-width="1.4"/>'),
  pet: S('<path d="M5 9l-1-5 4.5 3M19 9l1-5-4.5 3" fill="#9b6bff"/><ellipse cx="12" cy="14" rx="8.5" ry="7" fill="#c6adff"/><circle cx="9" cy="13" r="1.3" fill="#232a4d" stroke="none"/><circle cx="15" cy="13" r="1.3" fill="#232a4d" stroke="none"/><path d="M10.5 16.5q1.5 1.2 3 0" stroke-width="1.6"/>'),
  dungeon: S('<path d="M4 21V9l2-2 2 2v-4l4-3 4 3v4l2-2 2 2v12z" fill="#cfd6e6"/><path d="M10 21v-5a2 2 0 014 0v5" fill="#232a4d"/><path d="M4 9h4M16 9h4M8 5h8" stroke-width="1.5"/>'),
  piggy: S('<ellipse cx="12" cy="13" rx="9" ry="7" fill="#ff9ec4"/><path d="M9.5 6.5h5" stroke-width="2.5"/><ellipse cx="18.5" cy="13" rx="2.6" ry="2.2" fill="#ffc2dc"/><circle cx="14" cy="11" r="1.1" fill="#232a4d" stroke="none"/><path d="M7 19v2M15 19v2M6 8L5 5l3.5 2" />'),
  codex: S('<path d="M5 3h12a2 2 0 012 2v16H7a2 2 0 01-2-2z" fill="#ff5a5f"/><path d="M5 19a2 2 0 012-2h12"/><circle cx="12" cy="10" r="3.2" fill="#fff"/><circle cx="12.6" cy="10" r="1.2" fill="#232a4d" stroke="none"/>'),
  finger: S('<path d="M9 11V4.5a1.6 1.6 0 013.2 0V10l.3-1.2a1.5 1.5 0 012.9.6v1.4l.2-.6a1.5 1.5 0 012.8.9v1l.2-.3a1.4 1.4 0 012.5 1.1c-.3 3.4-1 6-3.3 8.1H10.5c-1.7-1.6-3.5-4-4.6-6.2a1.6 1.6 0 012.6-1.8z" fill="#fff" stroke-width="1.8"/>'),
  face: S('<circle cx="12" cy="13" r="8.5" fill="#fff"/><path d="M4.5 10.5Q12 5 19.5 10l-.4 2.4Q12 8 4.6 12.8z" fill="#ff5a5f" stroke-width="1.6"/><path d="M4.6 10.8L1.5 9.5l.5 3.5 2.6-.8" fill="#ff5a5f" stroke-width="1.4"/><ellipse cx="13.5" cy="13.8" rx="1.1" ry="1.5" fill="#232a4d" stroke="none"/><ellipse cx="17" cy="13.8" rx="1.1" ry="1.5" fill="#232a4d" stroke="none"/><path d="M13.6 17.3q1.6 1.2 3.2 0" stroke-width="1.5"/>'),
  bucket: S('<path d="M5 10l7-7 7 7-7 7z" fill="#cfd6e6"/><path d="M5 10h14" /><path d="M19 13c0 0 2.5 3 2.5 4.6a2.5 2.5 0 01-5 0C16.5 16 19 13 19 13z" fill="#4c8dff"/>'),
  mirror: S('<path d="M12 2v20" stroke-dasharray="2 2.5"/><path d="M9 6L3 18h6z" fill="#ff7eb6"/><path d="M15 6l6 12h-6z" fill="#ffd2e6"/>'),
  redo: S('<path d="M15 4l5 5-5 5" stroke-width="2.6"/><path d="M20 9h-9.5a5.5 5.5 0 000 11H15" stroke-width="2.6"/>'),
  gallery: S('<rect x="3" y="4" width="18" height="16" rx="2.5" fill="#fff"/><circle cx="9" cy="10" r="2.2" fill="#ffd23f"/><path d="M3 17l5-4 4 3 3-2 6 4v1a1.5 1.5 0 01-1.5 1.5h-15A1.5 1.5 0 013 18.5z" fill="#3ccf7a"/><path d="M17 3l1 2 2 .3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1L14 5.3l2-.3z" fill="#ff5a8a" stroke-width="1"/>'),
  sound: S('<path d="M4 9h4l5-4v14l-5-4H4z" fill="#cfd6e6"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>'),
  vib: S('<rect x="7" y="3" width="10" height="18" rx="2.5" fill="#cfd6e6"/><path d="M3 8v8M21 8v8M11 18h2"/>'),
  close: S('<path d="M6 6l12 12M18 6L6 18" stroke-width="3"/>'),
  undo: S('<path d="M9 4L4 9l5 5" stroke-width="2.6"/><path d="M4 9h9.5a5.5 5.5 0 010 11H9" stroke-width="2.6"/>'),
  trash: S('<path d="M5 7h14l-1.2 13a2 2 0 01-2 1.8H8.2a2 2 0 01-2-1.8z" fill="#cfd6e6"/><path d="M3 7h18M9 7V4h6v3M10 11v6M14 11v6"/>'),
  share: S('<circle cx="18" cy="5.5" r="2.8" fill="#4c8dff"/><circle cx="6" cy="12" r="2.8" fill="#4c8dff"/><circle cx="18" cy="18.5" r="2.8" fill="#4c8dff"/><path d="M8.5 10.7l7-3.9M8.5 13.3l7 3.9"/>'),
  eraser: S('<rect x="3" y="7" width="18" height="10" rx="2.5" fill="#ff9ec4" transform="rotate(-25 12 12)"/><rect x="11.5" y="8" width="8" height="10" rx="2" fill="#7fb7ff" transform="rotate(-25 12 12)"/>'),
  lock: S('<rect x="5" y="10" width="14" height="11" rx="2.5" fill="#cfd6e6"/><path d="M8 10V7a4 4 0 018 0v3"/>'),
  play: S('<path d="M7 4.5v15l12-7.5z" fill="#3ccf7a"/>'),
  gift: S('<rect x="3.5" y="9" width="17" height="12" rx="1.5" fill="#ff5a5f"/><rect x="2.5" y="6.5" width="19" height="4" rx="1" fill="#ff7eb6"/><path d="M12 6.5V21"/><path d="M12 6.5C10 2.5 6.5 3.5 7.5 6.5M12 6.5c2-4 5.5-3 4.5 0" />'),
  calendar: S('<rect x="3" y="5" width="18" height="16" rx="2.5" fill="#fff"/><path d="M3 10h18" /><path d="M3 7.5a2.5 2.5 0 012.5-2.5h13A2.5 2.5 0 0121 7.5V10H3z" fill="#ff5a5f"/><path d="M8 3v4M16 3v4M9 15l2 2 4-4" stroke-width="2.2"/>'),
  boost: S('<path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="#ffd23f"/>'),
  moon: S('<path d="M20 14.5A8.5 8.5 0 119.5 4a7 7 0 0010.5 10.5z" fill="#ffd23f"/>'),
};
const icon = (name, cls = '') => `<i class="svgi ${cls}">${ICONS[name] || ''}</i>`;

// ───────────────────────── 크레용 질감 ─────────────────────────
const patternCache = new Map();
function crayon(c, color, dens = 1) {
  const key = color + dens;
  let pat = patternCache.get(key);
  if (!pat) {
    const o = document.createElement('canvas');
    o.width = o.height = 64;
    const x = o.getContext('2d');
    x.fillStyle = color; x.globalAlpha = 0.72; x.fillRect(0, 0, 64, 64);
    x.strokeStyle = color; x.lineCap = 'round';
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70 * dens; i++) {
      x.globalAlpha = 0.25 + r() * 0.6;
      x.lineWidth = 1 + r() * 2.2;
      const px = r() * 96 - 16, py = r() * 96 - 16, L = 8 + r() * 18;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + L, py - L * 0.8); x.stroke();
    }
    // 종이 결 (밝은 반점)
    x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 40; i++) { x.globalAlpha = 0.25 * r(); x.fillRect(r() * 64, r() * 64, 1 + r() * 2, 1 + r() * 2); }
    pat = c.createPattern(o, 'repeat');
    patternCache.set(key, pat);
  }
  return pat;
}

// 스케치 선: 같은 경로를 살짝 어긋나게 두 번 그어 손그림 느낌
function sketch(c, pts, { w = 3, color = INK, seed = 1, fr = 0, closed = false, j = 1.2, fill = null, two = true } = {}) {
  const pass = k => {
    c.beginPath();
    pts.forEach(([x, y], i) => {
      const dx = (hash(seed, i, fr + k * 31) - 0.5) * j * 2, dy = (hash(seed + 7, i, fr + k * 31) - 0.5) * j * 2;
      i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy);
    });
    if (closed) c.closePath();
  };
  if (fill) { pass(0); c.fillStyle = fill; c.fill(); }
  c.strokeStyle = color; c.lineCap = 'round'; c.lineJoin = 'round';
  c.lineWidth = w; pass(0); c.stroke();
  if (two) { c.lineWidth = w * 0.45; c.globalAlpha *= 0.7; pass(1); c.stroke(); c.globalAlpha /= 0.7; }
}
function circlePts(x, y, rx, ry, seed, fr, amp = 0.05, N = 22) {
  const pts = [];
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2, k = 1 + (hash(seed, i, fr) - 0.5) * amp * 2;
    pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]);
  }
  return pts;
}
function curve(x1, y1, cx, cy, x2, y2, n = 8) {
  const p = [];
  for (let i = 0; i <= n; i++) { const t = i / n; p.push([lerp(lerp(x1, cx, t), lerp(cx, x2, t), t), lerp(lerp(y1, cy, t), lerp(cy, y2, t), t)]); }
  return p;
}
function shadow(c, x, y, rx) {
  c.save(); c.fillStyle = 'rgba(35,42,77,.18)';
  c.beginPath(); c.ellipse(x, y, rx, rx * 0.22, 0, 0, Math.PI * 2); c.fill(); c.restore();
}

// ───────────────────────── 챕터 배경 ─────────────────────────
const THEMES = [
  { n: '수학 노트', paper: '#fdf8ec', line: '#cfdcf3', hill: '#bfe3a6', hill2: '#9fd48a', ground: '#8bcf6e', sky: '#e9f4ff', glyphs: ['+', '×', '÷', 'π', '√', '=', '%'], gc: '#4c8dff' },
  { n: '국어 노트', paper: '#fdf4e4', line: '#ead5b5', hill: '#f3cf93', hill2: '#e7b56e', ground: '#d9a45c', sky: '#fff3dd', glyphs: ['가', '나', 'ㅎ', '글', '말', '!', '?'], gc: '#ff9f43' },
  { n: '과학 노트', paper: '#f1f9f3', line: '#c2e2cc', hill: '#a7e0d0', hill2: '#79cdb6', ground: '#5cc2a0', sky: '#e5fbf3', glyphs: ['H₂O', '⚛', 'E=mc²', '+', '−', 'Na', 'O₂'], gc: '#2ec4b6' },
  { n: '영어 노트', paper: '#f5f5fd', line: '#d3d4f3', hill: '#c7c6f5', hill2: '#a9a7ee', ground: '#8f8be3', sky: '#eeeeff', glyphs: ['A', 'B', 'C', 'Hi!', 'abc', 'Z', 'OK'], gc: '#9b6bff' },
  { n: '음악 오선지', paper: '#fcf8ff', line: '#e0cff2', hill: '#f2c6e4', hill2: '#e7a4d2', ground: '#d985be', sky: '#fdefff', glyphs: ['♪', '♫', '♩', '♬', '𝄞', '♭', '♯'], gc: '#ff7eb6' },
  { n: '미술 스케치북', paper: '#fffaf1', line: '#f1e2c8', hill: '#ffd6a1', hill2: '#ffbf75', ground: '#f5a54a', sky: '#fff4e0', glyphs: ['★', '✿', '♥', '◆', '●', '▲', '~'], gc: '#ff5a5f' },
  { n: '비밀 일기장', paper: '#fff4f4', line: '#f3cccc', hill: '#ffc9c9', hill2: '#ffaaaa', ground: '#f08a8a', sky: '#fff0f0', glyphs: ['♥', '☆', '♡', '✧', '☾', '♥', '✦'], gc: '#ff5a5f' },
];
const theme = i => THEMES[i % THEMES.length];

function drawWorld(c, { W, H, G, K, bg, chapterIdx, t, erased = 0 }) {
  // 도트 배경: 모든 것을 격자 한 칸(s) 단위로 찍는다. 노트 한 권 = 한 세계 (종이·줄·여백선 → 해 → 구름 → 낙서 글자 → 먼 언덕 → 가까운 언덕·소품 → 땅)
  const th = theme(chapterIdx), s = pxSize(K), cw = Math.ceil(W / s), gh = Math.round(G / s), ch = Math.ceil(H / s);
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x * s, y * s, w * s, h * s); };
  const fr2 = Math.floor(t * 2) % 2;
  // 종이: 위는 하늘빛, 아래는 종이색 (네 단)
  for (let i = 0; i < 4; i++) R(0, Math.round(gh * i / 4), cw, Math.ceil(gh / 4) + 1, mix(th.sky, th.paper, i / 3));
  for (let y = 9; y < gh; y += 8) R(0, y, cw, 1, th.line);            // 줄
  R(12, 0, 1, gh, 'rgba(244,163,163,.55)');                          // 빨간 여백선
  // 해 (광선 2프레임)
  const sx = cw - 22, sy = 22;
  disc(c, s, sx, sy, 9, '#ffb300'); disc(c, s, sx, sy, 8, '#ffd23f'); disc(c, s, sx - 2, sy - 2, 4, '#ffe680');
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + (fr2 ? 0.39 : 0), r1 = 11, r2 = 14 + (i % 2); for (let r = r1; r <= r2; r++) R(Math.round(sx + Math.cos(a) * r), Math.round(sy + Math.sin(a) * r), 1, 1, '#ffb300'); }
  // 구름 (0.08x)
  for (let i = -1; i < 5; i++) {
    const span = 64, off = Math.floor(bg * 0.08 / s), id = Math.floor(off / span) + i, x = id * span - off + Math.round(hash(id, 3) * 20), y = 8 + Math.round(hash(id, 4) * 16);
    [[0, 2, 7], [7, 0, 8], [15, 2, 6]].forEach(([dx, dy, r]) => disc(c, s, x + dx, y + dy + 1, r, '#c9d6ee', 0.62));
    [[0, 2, 7], [7, 0, 8], [15, 2, 6]].forEach(([dx, dy, r]) => disc(c, s, x + dx, y + dy, r, '#ffffff', 0.62));
  }
  // 챕터 낙서 글자 (0.25x): 작은 화면에 그려 도트로 보인다
  c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = -1; i < 6; i++) {
    const span = 40, off = Math.floor(bg * 0.25 / s), id = Math.floor(off / span) + i, x = (id * span - off + Math.round(hash(id, 11) * 16)) * s, y = (gh - 32 - Math.round(hash(id, 12) * 22)) * s;
    c.font = `${Math.round((9 + hash(id, 15) * 5)) * s}px Jua, sans-serif`; c.globalAlpha = 0.3; c.fillStyle = th.gc;
    c.fillText(th.glyphs[Math.floor(hash(id, 13) * th.glyphs.length)], x, y);
  }
  c.restore();
  // 언덕: 칸마다 높이를 정해 계단 모양으로. 윗선은 진하게, 안쪽은 가로 줄무늬 그늘
  const hill = (par, col, h, seed) => {
    const off = Math.floor(bg * par / s), dk = tone(col, -0.14), lt = tone(col, 0.12);
    for (let x = 0; x < cw; x++) {
      const wx = x + off, y = Math.round(gh - h * (0.55 + 0.45 * Math.sin(wx / (h * 0.9) + seed)) - 4 * Math.sin(wx / 9 + seed * 2));
      R(x, y, 1, gh - y, col); R(x, y, 1, 1, dk); R(x, y + 1, 1, 1, lt);
      if ((wx + y) % 4 === 0) R(x, y + 4 + ((wx * 7) % 5), 1, 1, dk);
    }
  };
  hill(0.2, th.hill, 24, 9);
  hill(0.45, th.hill2, 13, 21);
  // 소품 (0.45x): 나무·소나무·연필 울타리·지우개 바위
  for (let i = -1; i < 6; i++) {
    const span = 46, off = Math.floor(bg * 0.45 / s), id = Math.floor(off / span) + i, kind = Math.floor(hash(id, 30) * 5);
    if (kind === 4) continue;
    const x = id * span - off + Math.round(hash(id, 31) * 20), y = gh - 3;
    if (kind === 0) { R(x - 1, y - 7, 2, 8, '#8a5a3c'); R(x - 1, y - 7, 1, 8, '#6b432b'); disc(c, s, x, y - 11, 6, tone(th.ground, -0.22)); disc(c, s, x - 1, y - 12, 5, tone(th.ground, -0.08)); R(x - 3, y - 13, 1, 1, '#ff5a5f'); R(x + 2, y - 10, 1, 1, '#ff5a5f'); R(x - 1, y - 9, 1, 1, '#ff5a5f'); }
    else if (kind === 1) { R(x, y - 4, 1, 5, '#8a5a3c'); for (let k = 0; k < 3; k++) for (let r = 0; r < 5 - k; r++) R(x - r, y - 5 - k * 4 + r - 3, r * 2 + 1, 1, tone(th.ground, -0.18 - k * 0.05)); }
    else if (kind === 2) { for (let k = 0; k < 3; k++) { const px = x + k * 4; R(px, y - 6, 2, 7, '#ffd23f'); R(px, y - 6, 1, 7, '#e0a81f'); R(px, y - 7, 2, 1, '#f2c48d'); R(px, y - 8, 1, 1, OUT); R(px, y, 2, 1, '#ff8fb0'); } R(x - 1, y - 3, 12, 1, '#8a5a3c'); }
    else { R(x - 3, y - 3, 7, 4, '#ff9ec4'); R(x - 3, y - 3, 7, 1, '#ffc4dc'); R(x + 1, y - 3, 3, 4, '#7fb7ff'); R(x - 3, y, 7, 1, tone('#ff9ec4', -0.2)); }
  }
  // 땅: 윗줄은 외곽선, 그 아래 밝은 띠, 점점이 그늘
  const off = Math.floor(bg / s), gd = tone(th.ground, -0.16), gl = tone(th.ground, 0.14);
  R(0, gh, cw, ch - gh + 1, th.ground); R(0, gh, cw, 1, OUT); R(0, gh + 1, cw, 1, gl);
  for (let x = 0; x < cw; x++) { const wx = x + off; if (hash(wx, 2) > 0.7) R(x, gh + 3 + Math.floor(hash(wx, 3) * (ch - gh - 4)), 1 + Math.floor(hash(wx, 4) * 2), 1, gd); }
  // 풀·꽃 (땅과 같은 속도)
  for (let i = -1; i < cw / 9 + 2; i++) {
    const id = Math.floor(off / 9) + i, x = id * 9 - off + Math.round(hash(id, 5) * 4);
    if (hash(id, 6) < 0.45) continue;
    R(x, gh - 2, 1, 2, OUT); R(x + 2, gh - 3, 1, 3, OUT); R(x + 4, gh - 2, 1, 2, OUT);
    if (hash(id, 8) < 0.22) { const fc = ['#ff5a5f', '#ffd23f', '#ffffff', '#ff7eb6'][Math.floor(hash(id, 9) * 4)]; R(x + 2, gh - 6, 1, 3, OUT); R(x + 1, gh - 6, 3, 1, fc); R(x + 2, gh - 7, 1, 3, fc); R(x + 2, gh - 6, 1, 1, '#ffd23f'); }
  }
  // 조약돌
  for (let i = -1; i < cw / 24 + 2; i++) {
    const id = Math.floor(off / 24) + i, x = id * 24 - off + Math.round(hash(id, 41) * 14), y = gh + 6 + Math.round(hash(id, 42) * Math.max(1, ch - gh - 10));
    if (y > ch - 2) continue;
    R(x, y, 4, 2, 'rgba(255,255,255,.4)'); R(x, y + 2, 4, 1, 'rgba(35,42,77,.3)');
  }
  // 지워진 노트 (스테이지 70 이후): 군데군데 지우개 자국
  if (erased > 0) for (let i = 0; i < Math.min(16, 4 + erased * 2); i++) {
    const id = i * 13, x = Math.round(((hash(id, 51) * (cw + 60)) - (bg * 0.3 / s)) % (cw + 60) + cw + 60) % (cw + 60) - 30, y = Math.round(hash(id, 52) * (gh - 6)), w = 8 + Math.round(hash(id, 53) * 14);
    c.globalAlpha = 0.55; R(x, y, w, 3, th.paper); R(x + 2, y + 3, w - 3, 2, th.paper); c.globalAlpha = 1;
  }
}
function mix(a, b, f) { const p = hexRgb(a), q = hexRgb(b); return rgbHex(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f); }
function disc(c, s, cx, cy, r, col, squash = 1) { // 격자에 찍는 원 (squash: 세로 납작하게)
  c.fillStyle = col; const ry = Math.max(1, Math.round(r * squash));
  for (let y = -ry; y <= ry; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - (y / (ry + 0.3)) ** 2)) * r); c.fillRect((cx - w) * s, (cy + y) * s, (w * 2 + 1) * s, s); }
}

// ───────────────────────── 노트맨 ─────────────────────────
// 도트 노트맨: 캐릭터도, 내가 그린 장비도 같은 픽셀 격자 위에 올린다
//  · 그린 그림(192px)은 pixelate()로 도트 스프라이트가 된다 (칸마다 가장 많은 색 · 어두운 외곽선 · 위쪽 밝게/아래쪽 어둡게)
//  · 착용 규칙: 갑옷 = 옷 자체. 입으면 기본 옷(러닝·반바지) 픽셀은 하나도 남지 않고, 그림이 비는 곳은 갑옷 색으로 채운다. 소매·바지도 갑옷 색
//  · 모자는 머리 위(머리 원 기준), 무기는 손(손잡이 기준), 얼굴 그림은 머리 전체를 대신한다
// 좌표: 스프라이트 1픽셀 = 옛 좌표 PXU 단위. 발바닥 y=0, 오른쪽을 본다
const PXU = 2.4;
const HEAD_C = [0, -27], HEAD_R = 9.5;          // 머리 원 (스프라이트 픽셀)
const N_WEAPON = 30, N_HAT = 36, N_ARMOR = 22, N_FACE = 28, N_PET = 24;
const HERO_R = HEAD_R * PXU, HERO_HY = HEAD_C[1] * PXU, HAT_R = 0.25;
const BODY = { neck: -19 * PXU, hip: -19 * PXU + 0.55 * N_ARMOR * PXU };
const TORSO_D = `M ${-7 * PXU},${-19 * PXU} L ${7 * PXU},${-19 * PXU} L ${7 * PXU},${-7 * PXU} L ${-7 * PXU},${-7 * PXU} Z`;
const OUT = '#2a2238';
const PAL = {
  o: OUT, h: '#3c4488', H: '#6f7ad6', d: '#272c5e', s: '#ffd9b8', S: '#eeb18c', w: '#ffffff', g: '#cdd5e6',
  e: '#2a2238', i: '#4c8dff', p: '#ff9aa8', m: '#b8404a', b: '#5b7be0', B: '#3f58b4', r: '#ff5a5f', R: '#c93a45',
  y: '#ffd23f', Y: '#e0a81f', k: '#ff8fb0', t: '#f2c48d', a: '#8a93a8', x: '#fffdf6', q: '#f4efe2', Q: '#d6cfbf',
};
const STARTER = ['w', 'g', 'b', 'B'];            // 기본 옷 색 (갑옷을 입으면 화면에 남으면 안 되는 색)
const SPR = {
  head: [
    '..........oo........',
    '.........ohho.......',
    '.....oooohhoooo.....',
    '...oohhhhhhhhhhoo...',
    '..ohhHHHhhhhhhhhho..',
    '.ohhHHhhhhhhhhhhhho.',
    '.ohHhhhhhhhhhhhhhho.',
    'ohhhhhhhhhhhhhhhhhho',
    'ohhhhhhhhhhhhhhhhhho',
    'ohhhhdhhhdhhhhdhhhho',
    'ohhhdsdhdssdhdssdhho',
    'ohhdsssdsssssssssdho',
    'ohhdssssssssssssssho',
    '.ohdssxeesssxeessso.',
    '.ohdsseeessseeessso.',
    '.ohSssiiesssiiessso.',
    '..oSppssssmmssppo...',
    '..oSSsssssssssso....',
    '...ooSSSsssssoo.....',
    '.....oooooooo.......',
  ],
  torso: [ // 14×12: 그린 갑옷이 들어갈 자리 (갑옷 그림 22칸 중 가운데 14×12칸)
    '...oooooooo...',
    '..owwwwwwwwo..',
    '.owwwwwwwwwgo.',
    'owwwwwwwwwwggo',
    'owwwwwwwwwwggo',
    'owwwwwwwwwwggo',
    'owwwwwwwwwgggo',
    'owwwwwwwwwgggo',
    'obbbbbbbbbbBBo',
    'obbbbbbbbbbBBo',
    'obbbbbbbbbBBBo',
    '.oooooooooooo.',
  ],
  leg: [
    'osSo.',
    'osSo.',
    'osSo.',
    'osSo.',
    'oqQo.',
    'orrro',
    'orrRo',
    'ooooo',
  ],
  pencil: [
    '..o..',
    '.oeo.',
    '.oto.',
    'ottto',
    'oyyYo', 'oyyYo', 'oyyYo', 'oyyYo', 'oyyYo', 'oyyYo', 'oyyYo', 'oyyYo', 'oyyYo',
    'oaaao',
    'okkko',
    '.ooo.',
  ],
};
ICONS.face = `<svg viewBox="-1 -1 22 22" shape-rendering="crispEdges">${SPR.head.map((row, j) => [...row].map((ch, i) => (ch === '.' ? '' : `<rect x="${i}" y="${j}" width="1.02" height="1.02" fill="${PAL[ch]}"/>`)).join('')).join('')}</svg>`;
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const rgbHex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const tone = (hex, f) => { const [r, g, b] = hexRgb(hex); return f < 0 ? rgbHex(r * (1 + f), g * (1 + f), b * (1 + f)) : rgbHex(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f); };
function mkCanvas(w, h) { const o = document.createElement('canvas'); o.width = w; o.height = h; return o; }
const bakeCache = new Map();
function bake(name, swap) { // 글자 지도 → 캔버스 (swap: 글자별 색 바꾸기)
  const key = name + (swap ? JSON.stringify(swap) : '');
  let cv = bakeCache.get(key); if (cv) return cv;
  const rows = SPR[name]; cv = mkCanvas(rows[0].length, rows.length); const x = cv.getContext('2d');
  rows.forEach((row, j) => { if (row.length !== rows[0].length) console.error('sprite row width', name, j); [...row].forEach((ch, i) => { if (ch === '.') return; x.fillStyle = (swap && swap[ch]) || PAL[ch] || '#f0f'; x.fillRect(i, j, 1, 1); }); });
  bakeCache.set(key, cv); return cv;
}
// ── 그림 → 도트 ──
const pixCache = new WeakMap();
// 자동 보정: 가이드를 벗어난 그림을 제자리로 (원본 그림은 그대로 두고, 입힐 때만 옮기거나 줄인다)
//  무기 = 손잡이 점에서 멀면, 그림에서 손잡이 점에 가장 가까운 끝을 손잡이로 당긴다
//  모자 = 너무 크면 줄이고, 머리 위에 떠 있거나 옆으로 치우치면 머리에 얹는다 (얼굴까지 덮는 투구는 그대로)
//  갑옷 = 너무 크면 줄이고, 몸통에서 치우치면 몸통 가운데로
function fitXform(src, slot) {
  const M = 64, t = mkCanvas(M, M), x = t.getContext('2d', { willReadFrequently: true });
  x.drawImage(src, 0, 0, M, M);
  const d = x.getImageData(0, 0, M, M).data;
  let x0 = M, x1 = -1, y0 = M, y1 = -1, nd = 9, nx = 0, ny = 0;
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    if (d[(j * M + i) * 4 + 3] < 110) continue;
    x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j);
    const u = (i + 0.5) / M, v = (j + 0.5) / M, dd = Math.hypot(u - 0.2, v - 0.8); if (dd < nd) { nd = dd; nx = u; ny = v; }
  }
  if (x1 < 0) return null;
  const bx0 = x0 / M, bx1 = (x1 + 1) / M, by0 = y0 / M, by1 = (y1 + 1) / M, w = bx1 - bx0, h = by1 - by0, cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2;
  let sc = 1, px = cx, py = cy, tx = cx, ty = cy; // (px,py) 를 기준으로 sc 배 한 뒤 그 점을 (tx,ty) 로
  if (slot === 'weapon') { if (nd <= 0.085) return null; px = nx; py = ny; tx = 0.2; ty = 0.8; }
  else if (slot === 'hat') {
    sc = Math.min(1, 0.78 / w, 0.72 / h); px = cx; py = by1; tx = cx; ty = by1;
    if (sc < 1) { tx = 0.5; ty = 0.62; } else { if (by1 < 0.53) ty = 0.58; if (Math.abs(cx - 0.5) > 0.12) tx = 0.5; }
  } else if (slot === 'armor') {
    sc = Math.min(1, 0.8 / w, 0.76 / h);
    if (sc < 1 || Math.hypot(cx - 0.5, cy - 0.41) > 0.14) { tx = 0.5; ty = 0.41; }
  } else return null;
  if (sc === 1 && tx === px && ty === py) return null;
  return { sc, ox: tx - px * sc, oy: ty - py * sc };
}
function pixelate(src, n, slot) {
  if (!src) return null;
  src = src.raw || src;
  let m = pixCache.get(src); if (!m) { m = new Map(); pixCache.set(src, m); }
  const ck = n + (slot || ''); const ver = src.__v || 0; let e = m.get(ck);
  if (e && e.ver === ver) return e;
  const SS = 6, t = mkCanvas(n * SS, n * SS), tx = t.getContext('2d', { willReadFrequently: true });
  const fx = slot && !window.NM_NO_FIT ? fitXform(src, slot) : null, T = n * SS;
  if (fx) tx.setTransform(fx.sc, 0, 0, fx.sc, fx.ox * T, fx.oy * T);
  tx.drawImage(src, 0, 0, T, T); tx.setTransform(1, 0, 0, 1, 0, 0);
  const d = tx.getImageData(0, 0, n * SS, n * SS).data, col = new Array(n * n).fill(null), hist = new Map();
  for (let cy = 0; cy < n; cy++) for (let cx = 0; cx < n; cx++) {
    const bk = new Map(); let on = 0;
    for (let y = 0; y < SS; y++) for (let x = 0; x < SS; x++) {
      const k = ((cy * SS + y) * n * SS + cx * SS + x) * 4; if (d[k + 3] < 110) continue; on++;
      const q = (d[k] >> 4) << 8 | (d[k + 1] >> 4) << 4 | (d[k + 2] >> 4), b = bk.get(q) || [0, 0, 0, 0];
      b[0]++; b[1] += d[k]; b[2] += d[k + 1]; b[3] += d[k + 2]; bk.set(q, b);
    }
    if (on < SS * SS * 0.17) continue;
    let best = null; for (const b of bk.values()) if (!best || b[0] > best[0]) best = b;
    const c3 = [best[1] / best[0], best[2] / best[0], best[3] / best[0]]; col[cy * n + cx] = c3;
    const q = (c3[0] >> 5) << 6 | (c3[1] >> 5) << 3 | (c3[2] >> 5), h = hist.get(q) || [0, 0, 0, 0]; h[0]++; h[1] += c3[0]; h[2] += c3[1]; h[3] += c3[2]; hist.set(q, h);
  }
  if (slot !== 'face') {
    // 검정에 가까운 색은 외곽선과 섞여 사라지므로 강철빛(어두운 남색)으로 올린다
    for (let i = 0; i < col.length; i++) { const c3 = col[i]; if (c3 && c3[0] * 0.3 + c3[1] * 0.59 + c3[2] * 0.11 < 78) col[i] = [c3[0] * 0.45 + 70, c3[1] * 0.45 + 78, c3[2] * 0.45 + 118]; }
    // 가는 선으로만 그린 그림은 도트로 바꾸면 실처럼 가늘어진다: 칸이 적으면 한 칸 두껍게
    const filled = col.reduce((a, c) => a + (c ? 1 : 0), 0);
    if (filled && filled < n * n * 0.05) {
      const src2 = col.slice();
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        if (src2[y * n + x]) continue;
        const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => (x + dx < 0 || y + dy < 0 || x + dx >= n || y + dy >= n ? null : src2[(y + dy) * n + x + dx])).find(Boolean);
        if (nb) col[y * n + x] = nb;
      }
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= n || y >= n ? null : col[y * n + x]);
  const cv = mkCanvas(n + 2, n + 2), x2 = cv.getContext('2d');
  for (let y = -1; y <= n; y++) for (let x = -1; x <= n; x++) {
    const c3 = at(x, y);
    if (c3) {
      const lit = !at(x, y - 1) || !at(x - 1, y), dim = !at(x, y + 1) || !at(x + 1, y);
      const f = lit && !dim ? 0.2 : dim && !lit ? -0.2 : 0;
      x2.fillStyle = tone(rgbHex(...c3), f);
    } else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) x2.fillStyle = OUT;
    else continue;
    x2.fillRect(x + 1, y + 1, 1, 1);
  }
  // 주된 색 (갑옷 색): 너무 어두운 선 색은 뺀다
  let dom = null; for (const h of hist.values()) { const lum = (h[1] * 0.3 + h[2] * 0.59 + h[3] * 0.11) / h[0]; if (lum < 50) continue; if (!dom || h[0] > dom[0]) dom = h; }
  const base = dom ? rgbHex(dom[1] / dom[0], dom[2] / dom[0], dom[3] / dom[0]) : '#9aa3b5';
  e = { ver, cv, n, col, at, fixed: !!fx, base, dk: tone(base, -0.24), lt: tone(base, 0.25), empty: !col.some(Boolean) };
  m.set(ck, e); return e;
}
// 갑옷을 입은 몸통: 기본 옷 칸을 전부 갑옷으로 바꾼다 (그림이 있는 칸은 그림, 없는 칸은 갑옷 색)
const wornCache = new WeakMap();
function wornTorso(ar) {
  let cv = wornCache.get(ar); if (cv && cv.ver === ar.ver) return cv;
  const rows = SPR.torso, W = rows[0].length, H = rows.length, PADX = 7, PADY = 6;
  cv = mkCanvas(W + PADX * 2, H + PADY * 2); cv.ver = ar.ver; cv.ox = PADX + 7; cv.oy = PADY;
  const x = cv.getContext('2d');
  const ax = i => i - 7 + ar.n / 2, ay = j => j + Math.round(0.2 * ar.n); // 몸통 칸 → 갑옷 그림 칸 (목 = 그림의 0.2)
  const body = (i, j) => (i >= 0 && j >= 0 && i < W && j < H ? rows[j][i] : '.');
  for (let j = -PADY; j < H + PADY; j++) for (let i = -PADX; i < W + PADX; i++) {
    const ch = body(i, j), a = ar.at(ax(i), ay(j));
    let colr = null;
    if (STARTER.includes(ch)) colr = a ? tone(rgbHex(...a), ch === 'g' || ch === 'B' ? -0.16 : 0) : (ch === 'g' || ch === 'B' ? ar.dk : ch === 'b' ? tone(ar.base, -0.1) : ar.base);
    else if (ch === 'o') colr = OUT;
    else if (a) colr = rgbHex(...a);                                   // 몸 밖으로 나온 그림 (어깨 장식 등)
    else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => body(i + dx, j + dy) === '.' && ar.at(ax(i + dx), ay(j + dy)))) colr = OUT;
    if (colr) { x.fillStyle = colr; x.fillRect(i + PADX, j + PADY, 1, 1); }
  }
  wornCache.set(ar, cv); return cv;
}
// ── 강화 이펙트 (등급 1~10): 장비 실루엣을 등급 색으로 번지게 하고, 반짝이·불티를 도트로 뿌린다 ──
const TIER_COL = ['#bfe3ff', '#4c8dff', '#3ccf7a', '#9b6bff', '#ffd23f', '#ff9f43', '#ff5a5f', '#ff7eb6'];
const RAINBOW = ['#ff5a5f', '#ff9f43', '#ffd23f', '#3ccf7a', '#4c8dff', '#9b6bff'];
const tierCol = (tier, t) => (tier >= 9 ? RAINBOW[Math.floor(t * 6) % 6] : TIER_COL[tier - 1]);
const silCache = new WeakMap();
function silhouette(cv, color) { // 같은 모양을 한 색으로
  let m = silCache.get(cv); if (!m || m.ver !== cv.ver) { m = new Map(); m.ver = cv.ver; silCache.set(cv, m); }
  let o = m.get(color); if (o) return o;
  o = mkCanvas(cv.width, cv.height); const x = o.getContext('2d');
  x.drawImage(cv, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, o.width, o.height);
  m.set(color, o); return o;
}
// 장비 뒤에 깔리는 빛: 등급이 오를수록 두껍고, 5등급부터 맥박처럼 뛴다
function tierGlow(x, cv, dx, dy, tier, t) {
  if (!tier) return;
  const sil = silhouette(cv, tierCol(tier, t)), pulse = tier >= 5 && Math.floor(t * 5) % 2 ? 1 : 0, r = (tier >= 7 ? 2 : 1) + pulse, a0 = x.globalAlpha;
  x.globalAlpha = a0 * (tier >= 3 ? 0.85 : 0.6);
  for (let oy = -r; oy <= r; oy++) for (let ox = -r; ox <= r; ox++) if ((ox || oy) && Math.abs(ox) + Math.abs(oy) <= r + (r > 1 ? 1 : 0)) x.drawImage(sil, dx + ox, dy + oy);
  x.globalAlpha = a0;
}
// 장비 위에 뿌리는 도트: 반짝이(십자) → 4등급부터 위로 오르는 불티 → 9등급부터 무지개
function tierSparks(x, w, h, dx, dy, tier, t, seed) {
  if (!tier) return;
  const n = 1 + Math.ceil(tier * 0.8);
  for (let k = 0; k < n; k++) {
    const ph = t * (1.6 + (k % 3) * 0.5) + k * 0.37 + seed, step = Math.floor(ph), fr = ph - step;
    const rx = hash(seed + k, step, 3), ry = hash(seed + k, step, 7);
    const px = Math.round(dx + rx * w), py = Math.round(dy + ry * h - (tier >= 4 ? fr * 5 : 0));
    const col = tier >= 9 ? RAINBOW[(k + step) % 6] : k % 3 === 0 ? '#ffffff' : tierCol(tier, t);
    x.fillStyle = col;
    if (fr < 0.7) { x.fillRect(px, py, 1, 1); if (fr > 0.2 && fr < 0.5 && (k % 2 === 0 || tier >= 6)) { x.fillRect(px - 1, py, 3, 1); x.fillRect(px, py - 1, 1, 3); } }
  }
}
// ── 무기 강화 효과 (등급이 오를수록 쌓인다) ──
//  1 빛 테두리·반짝이  2 불꽃이 칼날을 타고 오름  3 휘두를 때 잔상  4 번개  5 뒤에서 도는 광선
//  6 불꽃이 커짐  7 주위를 도는 구슬 + 잔상 3겹  8 칼끝 섬광  9 무지개  10 빛 고리
function plot(x, x0, y0, x1, y1, col) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); x.fillStyle = col; for (let k = 0; k <= n; k++) x.fillRect(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), 1, 1); }
function weaponGeo(wp) { // 손잡이에서 가장 먼 칸 = 칼끝 (그림 좌표, 손잡이 기준)
  if (wp.geo) return wp.geo;
  const gx = 0.2 * wp.n, gy = 0.8 * wp.n; let best = 0, tx = wp.n * 0.5, ty = -wp.n * 0.5;
  for (let y = 0; y < wp.n; y++) for (let x = 0; x < wp.n; x++) if (wp.at(x, y)) { const d = Math.hypot(x + 0.5 - gx, y + 0.5 - gy); if (d > best) { best = d; tx = x + 0.5 - gx; ty = y + 0.5 - gy; } }
  return (wp.geo = { tx, ty });
}
function weaponPt(wp, hx, hy, ang, f, off = 0) { // 칼날 위의 점 (f: 0 손잡이 ~ 1 칼끝, off: 칼날에 수직으로 벗어난 칸)
  const g = weaponGeo(wp), L = Math.hypot(g.tx, g.ty) || 1, lx = g.tx * f + (-g.ty / L) * off, ly = g.ty * f + (g.tx / L) * off, c = Math.cos(ang), s = Math.sin(ang);
  return [hx + lx * c - ly * s, hy + lx * s + ly * c];
}
function weaponFxBack(x, wp, hx, hy, ang, T, t, swing, wx, wy) {
  const col = tierCol(T, t);
  if (T >= 10) { // 빛 고리
    const [cx, cy] = weaponPt(wp, hx, hy, ang, 0.6), r = 10 + (Math.floor(t * 6) % 2);
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2 + t * 2; x.fillStyle = RAINBOW[(i + Math.floor(t * 8)) % 6]; x.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1); if (i % 4 === 0) x.fillRect(Math.round(cx + Math.cos(a) * (r + 2)), Math.round(cy + Math.sin(a) * (r + 2)), 1, 1); }
  }
  if (T >= 5) { // 광선
    const [cx, cy] = weaponPt(wp, hx, hy, ang, 0.6), n = T >= 8 ? 10 : 8, a0 = x.globalAlpha; x.globalAlpha = a0 * 0.55;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.floor(t * 10) * 0.12, len = 6 + (i % 2) * 4 + (T >= 8 ? 3 : 0); plot(x, cx + Math.cos(a) * 3, cy + Math.sin(a) * 3, cx + Math.cos(a) * len, cy + Math.sin(a) * len, T >= 9 ? RAINBOW[i % 6] : col); }
    x.globalAlpha = a0;
  }
  if (T >= 3 && swing > 0.02) { // 잔상
    const sil = silhouette(wp.cv, col), a0 = x.globalAlpha;
    [[0.3, 0.5], [0.6, 0.3], T >= 7 ? [0.9, 0.18] : null].forEach(g => { if (!g) return; x.save(); x.translate(Math.round(hx), Math.round(hy)); x.rotate(ang - g[0]); x.globalAlpha = a0 * g[1]; x.drawImage(sil, wx, wy); x.restore(); });
    x.globalAlpha = a0;
  }
}
function weaponFxFront(x, wp, hx, hy, ang, T, t) {
  const col = tierCol(T, t), a0 = x.globalAlpha;
  if (T >= 2) { // 칼날을 타고 오르는 불꽃
    const n = Math.round(3 + T * 1.6);
    for (let k = 0; k < n; k++) {
      const ph = t * (1.8 + (k % 3) * 0.45) + k * 0.31, step = Math.floor(ph), fr = ph - step;
      const [bx, by] = weaponPt(wp, hx, hy, ang, 0.15 + 0.85 * hash(k, step, 1), (hash(k, step, 2) - 0.5) * 3);
      const px = Math.round(bx + (hash(k, step, 4) - 0.5) * 2), py = Math.round(by - fr * (4 + T * 0.6)), big = T >= 6 && fr < 0.45 ? 2 : 1;
      x.globalAlpha = a0 * (1 - fr * 0.9); x.fillStyle = fr < 0.25 ? '#ffffff' : T >= 9 ? RAINBOW[(k + step) % 6] : col; x.fillRect(px, py, big, big);
      if (T >= 6 && fr < 0.3) { x.fillStyle = '#fff6c2'; x.fillRect(px, py + big, 1, 1); }
    }
    x.globalAlpha = a0;
  }
  if (T >= 4) { // 번개
    const step = Math.floor(t * 12);
    for (let b = 0; b < (T >= 7 ? 2 : 1); b++) if ((step + b * 2) % 3 === 0) {
      let [px, py] = weaponPt(wp, hx, hy, ang, 0.3 + 0.7 * hash(step, b, 11)); const dir = hash(step, b, 12) * Math.PI * 2;
      for (let sgm = 0; sgm < 3; sgm++) { const a = dir + (hash(step, b, 13 + sgm) - 0.5) * 2.2, nx = px + Math.cos(a) * 3.5, ny = py + Math.sin(a) * 3.5; plot(x, px, py, nx, ny, sgm ? col : '#ffffff'); px = nx; py = ny; }
    }
  }
  if (T >= 7) { // 주위를 도는 구슬
    const [cx, cy] = weaponPt(wp, hx, hy, ang, 0.55), m = T >= 9 ? 3 : 2;
    for (let i = 0; i < m; i++) { const a = t * 4.5 + i * Math.PI * 2 / m, ox = Math.round(cx + Math.cos(a) * 9), oy = Math.round(cy + Math.sin(a) * 4); x.fillStyle = T >= 9 ? RAINBOW[(i * 2 + Math.floor(t * 6)) % 6] : col; x.fillRect(ox - 1, oy - 1, 3, 3); x.fillStyle = '#ffffff'; x.fillRect(ox, oy, 1, 1); }
  }
  if (T >= 8) { // 칼끝 섬광
    const [tx, ty] = weaponPt(wp, hx, hy, ang, 1), r = 2 + (Math.floor(t * 8) % 3), X = Math.round(tx), Y = Math.round(ty);
    x.fillStyle = col; x.fillRect(X - r, Y, r * 2 + 1, 1); x.fillRect(X, Y - r, 1, r * 2 + 1);
    x.fillStyle = '#ffffff'; x.fillRect(X - 1, Y, 3, 1); x.fillRect(X, Y - 1, 1, 3);
  }
}
// ── 방어구 강화 효과: 몸 주변의 오라 (본 화면의 격자에 직접, 노트맨 뒤/앞으로 나눠 그린다) ──
//  1 옅은 불꽃 오라 → 등급마다 높고 진해짐  3 두 겹  5 발밑 빛 기둥  7 허리를 도는 고리  9 무지개  10 가장 크게
function auraBack(c, x, G, s, T, t) {
  if (!T) return;
  const X0 = Math.round(x / s), Y0 = Math.round(G / s), step = Math.floor(t * 8), a0 = c.globalAlpha, H = 30 + T * 3, half = 13 + Math.ceil(T / 2);
  // 불꽃 모양 오라: 바깥 겹(등급 색) → 안쪽 겹(밝은 색) → 꼭대기 테두리(진하게)
  for (const [layer, wMul, hMul, al] of T >= 3 ? [[0, 1, 1, 0.42], [1, 0.66, 0.8, 0.5]] : [[0, 1, 1, 0.38]]) {
    const w = Math.round(half * wMul);
    for (let i = -w; i <= w; i++) {
      const shape = Math.sqrt(Math.max(0, 1 - (i / (w + 1)) ** 2)), h = Math.max(1, Math.round(H * hMul * shape * (0.7 + 0.3 * hash(i + layer * 40, step, 3))));
      const col = tierCol(T, t + i * 0.05);
      c.fillStyle = layer ? tone(col, 0.55) : col; c.globalAlpha = a0 * al;
      c.fillRect((X0 + i) * s, (Y0 - h) * s, s, h * s);
      if (!layer) { c.globalAlpha = a0 * 0.9; c.fillRect((X0 + i) * s, (Y0 - h) * s, s, s); // 불꽃 가장자리
        if (hash(i, step, 5) > 0.7) c.fillRect((X0 + i) * s, (Y0 - h - 2 - Math.round(hash(i, step, 6) * 4)) * s, s, s); } // 떨어져 나가는 불티
    }
  }
  if (T >= 5) { const n = T >= 8 ? 7 : 5; for (let i = 0; i < n; i++) { const ph = (t * 1.4 + i / n) % 1, cx = X0 + Math.round((i - (n - 1) / 2) * 5), cy = Y0 - Math.round(ph * (T >= 8 ? 46 : 34)); c.globalAlpha = a0 * (1 - ph) * 0.9; c.fillStyle = '#ffffff'; c.fillRect(cx * s, cy * s, s, s * (2 + (i % 2))); } }
  if (T >= 7) auraRing(c, X0, Y0, s, T, t, false);
  c.globalAlpha = a0;
}
function auraFront(c, x, G, s, T, t) { if (T >= 7) auraRing(c, Math.round(x / s), Math.round(G / s), s, T, t, true); }
function auraRing(c, X0, Y0, s, T, t, front) { // 허리를 도는 고리: 뒤쪽 반은 노트맨 뒤에, 앞쪽 반은 앞에
  const n = T >= 9 ? 16 : 12, a0 = c.globalAlpha;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + t * 3, sy = Math.sin(a); if ((sy > 0) !== front) continue;
    c.globalAlpha = a0 * (front ? 1 : 0.6); c.fillStyle = i % 3 === 0 ? '#ffffff' : tierCol(T, t + i * 0.1); c.fillRect((X0 + Math.round(Math.cos(a) * 17)) * s, (Y0 - 14 + Math.round(sy * 3)) * s, s * (i % 3 === 0 ? 2 : 1), s); }
  c.globalAlpha = a0;
}
// 픽셀 선 (팔): 어두운 테두리 → 색
function pline(x, x1, y1, x2, y2, w, color) {
  const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) * 2 + 1;
  for (const [ww, cc] of [[w + 2, OUT], [w, color]]) { x.fillStyle = cc; for (let k = 0; k <= n; k++) { const px = x1 + (x2 - x1) * k / n, py = y1 + (y2 - y1) * k / n; x.fillRect(Math.round(px - ww / 2), Math.round(py - ww / 2), ww, ww); } }
}
function hand(x, hx, hy, col) { x.fillStyle = OUT; x.fillRect(Math.round(hx) - 2, Math.round(hy) - 2, 5, 5); x.fillStyle = col; x.fillRect(Math.round(hx) - 1, Math.round(hy) - 1, 3, 3); x.fillStyle = tone(col, -0.14); x.fillRect(Math.round(hx) + 1, Math.round(hy), 1, 2); }
function bbox(p) { let x0 = p.n, x1 = 0, y0 = p.n, y1 = 0; for (let y = 0; y < p.n; y++) for (let x = 0; x < p.n; x++) if (p.at(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x: x0, y: y0, w: Math.max(1, x1 - x0 + 1), h: Math.max(1, y1 - y0 + 1) }; }
// ── 내 얼굴: 머리카락과 머리 모양은 노트맨 그대로, 그린 눈·코·입·안경·수염만 얼굴에 얹는다 ──
// 그리기 판의 동그라미(중심 0.5,0.5 반지름 0.34)가 노트맨 머리 원(반지름 약 9.5칸)에 맞는다
const FACE_BLANK = { x: PAL.s, e: PAL.s, i: PAL.s, p: PAL.s, m: PAL.s };
const faceCache = new WeakMap();
// 머리 색 바꾸기: 머리카락 글자(h 바탕·H 빛·d 그늘)만 바꿔 굽는다 (bake 캐시는 바꾼 색 조합별로)
const headSw = (hair, extra) => (hair || extra ? Object.assign({}, extra || {}, hair || {}) : undefined);
function faceHead(face, hair) {
  if (!face) return null;
  const src = face.raw || face, ver = src.__v || 0, hk = hair ? hair.h : '';
  let e = faceCache.get(src); if (e && e.ver === ver && e.hk === hk) return e.cv;
  const fc = pixelate(src, N_FACE, 'face'), rows = SPR.head, base = bake('head', headSw(hair, FACE_BLANK));
  const cv = mkCanvas(20, 20), x = cv.getContext('2d'); x.drawImage(base, 0, 0);
  const near = (c3, h, d) => { const q = hexRgb(h); return Math.abs(c3[0] - q[0]) + Math.abs(c3[1] - q[1]) + Math.abs(c3[2] - q[2]) < d; };
  let onFace = 0;
  for (let fj = 0; fj < N_FACE; fj++) for (let fi = 0; fi < N_FACE; fi++) {
    const c3 = fc.at(fi, fj); if (!c3) continue;
    const i = fi - 4, j = fj - 3; if (i < 0 || j < 0 || i >= 20 || j >= 20) continue;
    const ch = rows[j][i]; if (ch === '.' || ch === 'o') continue;              // 머리 밖, 윤곽선은 그대로
    if (Math.min(c3[0], c3[1], c3[2]) > 222 || near(c3, '#ffd2b0', 60) || near(c3, PAL.s, 60)) continue; // 흰 종이·살색 칠은 피부로 본다
    const lum = c3[0] * 0.3 + c3[1] * 0.59 + c3[2] * 0.11;
    x.fillStyle = lum < 90 ? OUT : rgbHex(...c3); x.fillRect(i, j, 1, 1);
    if ('sSpmeix'.includes(ch)) onFace++;
  }
  const out = onFace >= 3 ? cv : null; // 얼굴 안에 그린 게 거의 없으면 기본 얼굴을 쓴다
  faceCache.set(src, { ver, hk, cv: out }); return out;
}
// 머리만 잘라 아이콘으로 (상단 레벨 표시 · 장비 탭)
function headIcon(face, size = 80, hair = null) {
  const cv = mkCanvas(size, size), x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
  x.drawImage(faceHead(face, hair) || bake('head', headSw(hair)), Math.round(size * 0.05), Math.round(size * 0.05), Math.round(size * 0.9), Math.round(size * 0.9));
  return cv.toDataURL();
}
const pxSize = K => Math.max(1, Math.round(K * (window.NM_HERO_SCALE || 1.12) * PXU));
const BW = 140, BH = 104, OX = 52, OY = 82; // 조립용 작은 화면과 그 안의 발바닥 위치
let hb = null;
function composeHero({ t, walking, ph, swing, dead, flash, imgs, face, drawDefaultWeapon, tiers, blankFace, hair }) {
  const TR = tiers || {};
  if (!hb) hb = mkCanvas(BW, BH);
  const x = hb.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, BW, BH); x.imageSmoothingEnabled = false;
  x.translate(OX, OY);
  const ar = imgs.armor ? pixelate(imgs.armor, N_ARMOR, 'armor') : null, worn = ar && !ar.empty ? ar : null;
  const sleeve = worn ? worn.base : PAL.s, sleeveB = worn ? worn.dk : PAL.S;
  let ang;
  if (swing > 0) { const q = 1 - swing; ang = q < 0.3 ? -0.8 * (q / 0.3) : -0.8 + 2.2 * ((q - 0.3) / 0.7); }
  else ang = Math.sin(t * 2.2) * 0.08;
  const wf = walking ? Math.floor(((ph % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 2)) : -1;
  const bob = walking ? (wf % 2 ? -1 : 0) : (Math.floor(t * 2.2) % 2 ? 1 : 0);   // 걷기: 통통 / 서기: 숨쉬기
  const lean = swing > 0 && ang > 0.3 ? 1 : swing > 0 && ang < -0.3 ? -1 : 0;
  // 다리
  const legX = wf < 0 ? [-5, 1] : [[-7, 3], [-5, 1], [-3, -1], [-5, 1]][wf], legY = wf < 0 ? [0, 0] : [[0, -1], [0, 0], [-1, 0], [0, 0]][wf];
  const pant = worn ? { s: worn.dk, S: tone(worn.dk, -0.15) } : null;                  // 갑옷을 입으면 긴 바지
  x.drawImage(bake('leg', { s: pant ? tone(worn.dk, -0.12) : PAL.S, S: pant ? tone(worn.dk, -0.28) : tone(PAL.S, -0.12), r: PAL.R, R: tone(PAL.R, -0.15), q: PAL.Q, Q: tone(PAL.Q, -0.12) }), legX[0], -8 + legY[0]);
  x.drawImage(bake('leg', pant || undefined), legX[1], -8 + legY[1]);
  // 뒷팔
  const sw = walking ? (wf === 0 ? 2 : wf === 2 ? -2 : 0) : 0;
  pline(x, -6 + lean, -16 + bob, -8 + lean - sw, -10 + bob, 2, sleeveB); hand(x, -8 + lean - sw, -9 + bob, PAL.S);
  // 몸통 (갑옷 = 옷)
  if (worn) { const wt = wornTorso(worn); x.drawImage(wt, -wt.ox + lean, -19 + bob - wt.oy); }
  else x.drawImage(bake('torso'), -7 + lean, -19 + bob);
  // 앞팔 + 무기 (젖힐 때는 머리 뒤)
  const frontArm = () => {
    const a = ang < 0 ? 0.95 + ang * 3.2 : 0.95 - ang * 0.35;
    const sx = 6 + lean, sy = -16 + bob, hx = sx + Math.cos(a) * 7, hy = sy + Math.sin(a) * 7;
    pline(x, sx, sy, hx, hy, 2, sleeve);
    const wp = imgs.weapon ? pixelate(imgs.weapon, N_WEAPON, 'weapon') : null;
    const WT = wp && !wp.empty ? TR.weapon || 0 : 0; let wfx = null;
    if (WT) weaponFxBack(x, wp, hx, hy, ang, WT, t, swing, -Math.round(0.2 * N_WEAPON) - 1, -Math.round(0.8 * N_WEAPON) - 1);
    x.save(); x.translate(Math.round(hx), Math.round(hy)); x.rotate(ang);
    if (wp && !wp.empty) { const wx = -Math.round(0.2 * N_WEAPON) - 1, wy = -Math.round(0.8 * N_WEAPON) - 1; tierGlow(x, wp.cv, wx, wy, TR.weapon, t); x.drawImage(wp.cv, wx, wy); if (TR.weapon) { const bb = wp.bb || (wp.bb = bbox(wp)); tierSparks(x, bb.w, bb.h, wx + 1 + bb.x, wy + 1 + bb.y, TR.weapon, t, 5); } wfx = wp; }
    else { x.rotate(0.75); x.drawImage(bake('pencil'), -2, -13); }
    x.restore();
    if (WT && wfx) weaponFxFront(x, wp, hx, hy, ang, WT, t);
    hand(x, hx, hy, PAL.s);
  };
  if (ang < -0.25) frontArm();
  // 머리
  const hx0 = lean, hy0 = bob;
  const fh = face ? faceHead(face, hair) : null;
  if (fh || blankFace) { x.drawImage(fh || bake('head', headSw(hair, FACE_BLANK)), -10 + hx0, -38 + hy0); if (swing > 0.3 || flash > 0) { x.fillStyle = OUT; x.fillRect(hx0, -22 + hy0, 2, 2); } }
  else {
    x.drawImage(bake('head', headSw(hair)), -10 + hx0, -38 + hy0);
    const ex = [-4 + hx0, 2 + hx0], ey = -25 + hy0; // 눈 3×3
    if (dead > 0 || flash > 0 || (t % 3.4) < 0.12) { // 감은 눈
      x.fillStyle = PAL.s; ex.forEach(e => x.fillRect(e, ey, 3, 3)); x.fillStyle = OUT; ex.forEach(e => x.fillRect(e, ey + 1, 3, 1));
      if (dead > 0) ex.forEach(e => { x.fillRect(e, ey, 1, 1); x.fillRect(e + 2, ey, 1, 1); x.fillRect(e, ey + 2, 1, 1); x.fillRect(e + 2, ey + 2, 1, 1); });
    }
    if (swing > 0.3 || flash > 0) { x.fillStyle = PAL.m; x.fillRect(hx0, -22 + hy0, 2, 2); x.fillStyle = OUT; x.fillRect(hx0, -23 + hy0, 2, 1); }
  }
  const ht = imgs.hat ? pixelate(imgs.hat, N_HAT, 'hat') : null;
  if (ht && !ht.empty) { const tx = HEAD_C[0] - N_HAT / 2 - 1 + hx0, ty = HEAD_C[1] - Math.round(0.75 * N_HAT) - 1 + hy0; tierGlow(x, ht.cv, tx, ty, TR.hat, t); x.drawImage(ht.cv, tx, ty); if (TR.hat) { const bb = ht.bb || (ht.bb = bbox(ht)); tierSparks(x, bb.w, bb.h, tx + 1 + bb.x, ty + 1 + bb.y, TR.hat, t, 23); } }
  if (ang >= -0.25) frontArm();
  if (flash > 0) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,70,80,.5)'; x.fillRect(0, 0, BW, BH); x.globalCompositeOperation = 'source-over'; }
  return hb;
}
function drawHero(c, o) {
  const { x, G, K, t, dead, buff, hpFrac, setColor } = o, s = pxSize(K);
  if (setColor) { // 색 세트 오라
    c.save(); c.globalAlpha = 0.35 + Math.sin(t * 4) * 0.1; c.fillStyle = setColor;
    c.beginPath(); c.ellipse(x, G + 2, 40 * K, 9 * K, 0, 0, 7); c.fill();
    c.globalAlpha = 0.6; c.strokeStyle = setColor; c.lineWidth = 3 * K;
    for (let i = 0; i < 3; i++) { const yy = G - ((t * 50 + i * 40) % 120) * K, xx = x + (i - 1) * 22 * K; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy - 8 * K); c.stroke(); }
    c.restore();
  }
  shadow(c, x, G + 2, 22 * K);
  if (buff > 0) {
    c.save(); c.globalAlpha = 0.28 + Math.sin(t * 12) * 0.08; c.fillStyle = '#fff05a';
    c.beginPath(); c.ellipse(x, G - 22 * s, 16 * s, 26 * s, 0, 0, 7); c.fill(); c.restore();
  }
  const AT = o.tiers && !(dead > 0) ? o.tiers.armor || 0 : 0;
  c.save(); auraBack(c, x, G, s, AT, t); c.restore();
  const buf = composeHero(o);
  c.save(); c.imageSmoothingEnabled = false;
  c.translate(Math.round(x / s) * s, Math.round(G / s) * s);
  if (dead > 0) { c.globalAlpha = 0.45 + 0.4 * Math.sin(t * 22); c.rotate(-0.25); }
  c.drawImage(buf, -OX * s, -OY * s, BW * s, BH * s);
  c.restore();
  c.save(); auraFront(c, x, G, s, AT, t); c.restore();
  if (dead <= 0 && hpFrac < 0.999) bar(c, x, G + 5 * K, 44 * K, 7 * K, hpFrac, '#3ccf7a');
}
// 그리기 판 가이드용: 맨몸 노트맨을 흐리게 (pad 좌표계, 1픽셀 = px)
function heroGhost(c, x0, y0, px, alpha = 0.22, blankFace = false, hair = null) {
  const buf = composeHero({ t: 1, walking: false, ph: 0, swing: 0, dead: 0, flash: 0, imgs: {}, face: null, blankFace, hair });
  c.save(); c.globalAlpha = alpha; c.imageSmoothingEnabled = false; c.drawImage(buf, x0 - OX * px, y0 - OY * px, BW * px, BH * px); c.restore();
}
function bar(c, cx, y, w, h, frac, color) {
  c.save();
  c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2;
  roundRect(c, cx - w / 2, y, w, h, h / 2); c.fill();
  c.fillStyle = frac < 0.3 ? '#ff5a5f' : color;
  if (frac > 0) { roundRect(c, cx - w / 2, y, Math.max(h, w * frac), h, h / 2); c.fill(); }
  roundRect(c, cx - w / 2, y, w, h, h / 2); c.stroke();
  c.restore();
}
function roundRect(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function drawPencil(c) {
  c.save(); c.rotate(-0.8);
  sketch(c, [[-4, -40], [4, -40], [4, -6], [-4, -6]], { w: 2.2, closed: true, seed: 5, fill: '#ffd23f' });
  sketch(c, [[-4, -40], [0, -50], [4, -40]], { w: 2.2, closed: true, seed: 6, fill: '#ffd9b8' });
  c.fillStyle = INK; c.beginPath(); c.moveTo(-1.4, -46.5); c.lineTo(0, -50); c.lineTo(1.4, -46.5); c.fill();
  sketch(c, [[-4, -8], [4, -8], [4, 0], [-4, 0]], { w: 2.2, closed: true, seed: 7, fill: '#ff9ec4' });
  c.restore();
}

// 펫: 그리기 판의 (0.5, 0.55)가 펫 중심. 둥실둥실 + 발사 반동
function drawPet(c, img, x, y, K, t, kick) {
  const p = pixelate(img, N_PET), s = pxSize(K), bob = Math.floor(t * 3) % 2;
  c.save();
  c.fillStyle = 'rgba(35,42,77,.12)'; c.beginPath(); c.ellipse(x, y + 46 * K, 16 * K, 4 * K, 0, 0, 7); c.fill();
  c.imageSmoothingEnabled = false;
  if (p && !p.empty) c.drawImage(p.cv, Math.round((x - kick * 5 * K) / s - N_PET / 2 - 1) * s, Math.round(y / s - N_PET * 0.55 - 1 + bob) * s, (N_PET + 2) * s, (N_PET + 2) * s);
  c.restore();
}

// 황금 종이비행기 (탭 이벤트)
function drawPlane(c, x, y, K, t) {
  c.save(); c.translate(x, y); c.scale(K, K); c.rotate(Math.sin(t * 2.2) * 0.12);
  c.globalAlpha = 0.35; c.fillStyle = '#ffd23f';
  c.beginPath(); c.arc(0, 0, 30 + Math.sin(t * 8) * 4, 0, 7); c.fill(); c.globalAlpha = 1;
  sketch(c, [[-26, -4], [28, 0], [-26, 12], [-14, 2]], { w: 3, closed: true, seed: 3, fill: crayon(c, '#ffd23f') });
  sketch(c, [[-14, 2], [28, 0], [-18, 20]], { w: 3, closed: true, seed: 4, fill: '#ffb300' });
  for (let i = 0; i < 3; i++) { const yy = -8 + i * 8; c.strokeStyle = 'rgba(35,42,77,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-36 - i * 4, yy); c.lineTo(-48 - i * 6, yy); c.stroke(); }
  [[18, -16], [-6, -20], [26, 16]].forEach(([sx, sy], i) => { const s = 3 + Math.sin(t * 9 + i) * 2; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(sx, sy - s); c.lineTo(sx + s * 0.4, sy); c.lineTo(sx, sy + s); c.lineTo(sx - s * 0.4, sy); c.fill(); });
  c.restore();
}

// ───────────────────────── 몬스터 ─────────────────────────
const MON = [
  { n: '잉크 방울', c: '#4c8dff' }, { n: '가시 낙서', c: '#ff5a5f' }, { n: '종이 유령', c: '#cfd6e6' },
  { n: '볼펜 박쥐', c: '#9b6bff' }, { n: '지우개 골렘', c: '#ff9ec4' }, { n: '압정 벌레', c: '#ffd23f' },
  { n: '황금 저금통', c: '#ff9ec4' },
];
// 챕터마다 몬스터 색상을 돌려 같은 종류도 새롭게 보이게 한다
const hueCache = new Map();
function shiftHue(hex, deg) {
  if (!deg) return hex;
  const key = hex + deg; if (hueCache.has(key)) return hueCache.get(key);
  let r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let h = 0, s = 0;
  if (d) {
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  h = (h + deg) % 360;
  const f = n => { const k = (n + h / 30) % 12, a2 = s * Math.min(l, 1 - l); return Math.round(255 * (l - a2 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
  const out = '#' + f(0) + f(8) + f(4);
  hueCache.set(key, out);
  return out;
}
const BOSS_NAMES = ['시그마 대왕', '맞춤법 마왕', '비커 드래곤', '알파벳 킹', '불협화음', '물감 괴수', '잠금 자물쇠'];
// ───────────────────────── 도트 몬스터 · 보스 ─────────────────────────
// 모양은 격자에 직접 찍는다 (원·다각형·선을 칸 단위로 채움 → 외곽선 → 위·왼쪽 밝게 / 아래·오른쪽 어둡게 → 얼굴은 손으로 놓은 픽셀).
// 반지름 R(스프라이트 픽셀)마다 새로 찍으므로 크기가 달라도 격자가 어긋나지 않는다. 노트맨과 같은 외곽선 색 · 같은 빛 방향
const monCache = new Map();
function monSprite(kind, R, color, variant, frame) {
  const key = [kind, R, color, variant, frame].join('|');
  let sp = monCache.get(key); if (sp) return sp;
  const S = R * 4 + 10, C = S >> 1, g = new Array(S * S).fill(null);
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < S && y < S) g[y * S + x] = c; };
  const get = (x, y) => (x < 0 || y < 0 || x >= S || y >= S ? null : g[y * S + x]);
  const each = fn => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) fn(x, y, (x + 0.5 - C) / R, (y + 0.5 - C) / R); };
  const disc = (cx, cy, rx, ry, c) => each((x, y, u, v) => { if (((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 <= 1) set(x, y, c); });
  const rect = (x1, y1, x2, y2, c) => each((x, y, u, v) => { if (u >= x1 && u <= x2 && v >= y1 && v <= y2) set(x, y, c); });
  const poly = (pts, c) => each((x, y, u, v) => { let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > v) !== (yj > v) && u < (xj - xi) * (v - yi) / (yj - yi) + xi) ins = !ins; } if (ins) set(x, y, c); });
  const line = (x1, y1, x2, y2, th, c) => each((x, y, u, v) => { const dx = x2 - x1, dy = y2 - y1, k = Math.max(0, Math.min(1, ((u - x1) * dx + (v - y1) * dy) / (dx * dx + dy * dy))); if (Math.hypot(u - x1 - dx * k, v - y1 - dy * k) <= th / 2) set(x, y, c); });
  const crescent = (cx, cy, rx, ry, from, to) => each((x, y, u, v) => { if (get(x, y) === from && ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 > 1) set(x, y, to); }); // 타원 밖의 from 칸을 그늘색으로
  const only = (from, fn) => { const keep = g.slice(); fn(); for (let i = 0; i < g.length; i++) if (keep[i] !== from && g[i] !== keep[i]) g[i] = keep[i]; }; // from 칸 위에만 덧칠
  const B = color, D = tone(color, -0.24), L = tone(color, 0.32), GOLD = '#ffc83d', GOLD_D = '#d99a1e';
  const crown = y => { poly([[-0.52, y], [-0.6, y - 0.52], [-0.27, y - 0.26], [0, y - 0.64], [0.27, y - 0.26], [0.6, y - 0.52], [0.52, y]], GOLD); rect(-0.52, y - 0.14, 0.52, y + 0.02, GOLD_D); disc(0, y - 0.3, 0.09, 0.09, '#ff5a5f'); };
  let face = [0, 0, 1]; // 얼굴 중심(정규 좌표)과 크기 배율
  const crowned = kind[0] === 'm' && kind.endsWith('c'), base = crowned ? kind.slice(0, -1) : kind; // 'm0c' = 왕관 쓴 대장
  switch (base) {
    case 'm0': // 잉크 방울
      poly([[-0.5, -0.35], [0.12, -1.45], [0.55, -0.3]], B); disc(0, 0.15, 0.98, 0.86, B); crescent(-0.14, 0.02, 0.98, 0.9, B, D); disc(-0.42, -0.25, 0.16, 0.24, L); face = [-0.08, 0.18, 1]; break;
    case 'm1': // 가시 낙서
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.3, a1 = a - 0.26, a2 = a + 0.26; poly([[Math.cos(a1) * 0.7, Math.sin(a1) * 0.7], [Math.cos(a) * 1.28, Math.sin(a) * 1.28], [Math.cos(a2) * 0.7, Math.sin(a2) * 0.7]], D); }
      disc(0, 0, 0.84, 0.84, B); crescent(-0.14, -0.14, 0.84, 0.84, B, D); disc(-0.36, -0.4, 0.15, 0.12, L); face = [-0.06, 0.02, 0.95]; break;
    case 'm2': // 종이 유령
      disc(0, -0.2, 0.92, 0.9, B); rect(-0.92, -0.2, 0.92, 0.7, B); [-0.62, 0, 0.62].forEach(x => disc(x, 0.72, 0.31, 0.34 + (frame ? 0.06 : 0), B));
      crescent(-0.16, -0.1, 0.9, 1.5, B, D); for (const y of [-0.62, -0.3]) only(B, () => rect(0.1, y, 0.62, y + 0.07, '#b9c6e4')); face = [-0.12, -0.12, 1]; break;
    case 'm3': { // 볼펜 박쥐
      const up = frame ? -0.55 : 0.25;
      [-1, 1].forEach(s => poly([[s * 0.45, -0.25], [s * 1.75, -0.35 + up], [s * 1.45, 0.05 + up * 0.4], [s * 1.6, 0.5 + up * 0.5], [s * 1.0, 0.3], [s * 0.45, 0.42]], D));
      poly([[-0.62, -0.5], [-0.5, -1.15], [-0.18, -0.68]], B); poly([[0.62, -0.5], [0.5, -1.15], [0.18, -0.68]], B);
      disc(0, 0, 0.74, 0.74, B); crescent(-0.12, -0.12, 0.74, 0.74, B, D); disc(-0.3, -0.34, 0.13, 0.1, L); face = [-0.05, 0.02, 0.9]; break;
    }
    case 'm4': // 지우개 골렘
      rect(-1.2, -0.25, -0.86, 0.5, D); rect(0.86, -0.25, 1.2, 0.5, D); rect(-0.7, 0.85, -0.22, 1.12, D); rect(0.22, 0.85, 0.7, 1.12, D);
      rect(-0.9, -0.95, 0.9, 0.92, B); rect(-0.9, 0.2, 0.9, 0.92, '#7fb7ff'); rect(0.52, -0.95, 0.9, 0.2, D); rect(0.52, 0.2, 0.9, 0.92, '#5a94e6');
      rect(-0.9, 0.14, 0.9, 0.24, '#ffffff'); rect(-0.74, -0.8, -0.3, -0.7, L); face = [-0.12, -0.38, 0.95]; break;
    case 'm5': // 압정 벌레
      rect(-0.09, -1.25, 0.09, -0.4, '#aab3c8'); disc(0, -1.3, 0.34, 0.2, '#ff5a5f');
      [-0.6, 0, 0.6].forEach(x => rect(x - 0.1, 0.75, x + 0.1, 1.1 + (frame && x ? 0.06 : 0), D));
      disc(0, 0.2, 1, 0.74, B); crescent(-0.14, 0.06, 1, 0.76, B, D); disc(-0.45, -0.12, 0.2, 0.1, L); face = [-0.1, 0.2, 0.95]; break;
    case 'm6': // 황금 저금통
      [-0.6, -0.2, 0.3, 0.68].forEach(x => rect(x - 0.13, 0.55, x + 0.13, 1.05, D));
      poly([[0.3, -0.7], [0.55, -1.2], [0.8, -0.62]], B); disc(0.98, -0.1, 0.2, 0.2, D);
      disc(0, 0, 1.12, 0.86, B); crescent(-0.14, -0.12, 1.12, 0.88, B, D); disc(-0.3, -0.5, 0.26, 0.1, L);
      rect(-0.22, -0.9, 0.3, -0.8, OUT); disc(0.04, -1.2 - (frame ? 0.14 : 0), 0.2, 0.2, GOLD);
      disc(-1.02, 0.1, 0.3, 0.26, tone(color, 0.45)); face = [-0.3, -0.08, 0.8]; break;
    case 'b0': { // 시그마 대왕
      disc(0, 0.1, 1, 0.9, B); rect(-0.75, 0.6, 0.75, 1, B); crescent(-0.12, 0, 1, 1.4, B, D); disc(-0.5, -0.4, 0.18, 0.14, L);
      const W = '#ffffff'; only(B, () => { line(-0.2, 0.35, 0.5, 0.35, 0.13, W); line(-0.2, 0.35, 0.15, 0.62, 0.13, W); line(0.15, 0.62, -0.2, 0.9, 0.13, W); line(-0.2, 0.9, 0.5, 0.9, 0.13, W); });
      crown(-0.72); face = [-0.12, -0.2, 0.85]; break;
    }
    case 'b1': // 맞춤법 마왕
      [-1, 1].forEach(s => poly([[s * 0.5, -0.1], [s * 1.5, -0.6], [s * 1.25, 0.1], [s * 1.45, 0.55], [s * 0.6, 0.45]], '#5a1f3a'));
      poly([[-0.75, -0.55], [-0.95, -1.3], [-0.32, -0.8]], '#3a1528'); poly([[0.75, -0.55], [0.95, -1.3], [0.32, -0.8]], '#3a1528');
      disc(0, 0.05, 0.95, 0.92, B); crescent(-0.12, -0.06, 0.95, 0.94, B, D); disc(-0.42, -0.45, 0.16, 0.12, L);
      only(B, () => { line(-0.3, 0.62, -0.08, 0.84, 0.13, '#ffffff'); line(-0.08, 0.84, 0.4, 0.4, 0.13, '#ffffff'); });
      crown(-0.8); face = [-0.1, -0.12, 0.85]; break;
    case 'b2': // 비커 드래곤
      poly([[-0.32, -0.75], [-0.5, -1.35], [-0.08, -0.95]], '#2e8f57'); poly([[0.32, -0.75], [0.5, -1.35], [0.08, -0.95]], '#2e8f57');
      disc(0, -0.38, 0.72, 0.6, B); crescent(-0.1, -0.44, 0.72, 0.6, B, D); disc(-0.34, -0.66, 0.13, 0.1, L);
      poly([[-0.62, 0.05], [0.62, 0.05], [1.0, 1.05], [-1.0, 1.05]], '#d6f3ff'); poly([[-0.78, 0.5], [0.78, 0.5], [1.0, 1.05], [-1.0, 1.05]], '#5fd68f');
      rect(-0.74, -0.02, 0.74, 0.1, '#eefaff'); only('#d6f3ff', () => rect(-0.5, 0.16, -0.4, 0.44, '#ffffff'));
      only('#5fd68f', () => { disc(-0.4, 0.78, 0.1, 0.1, '#b9f5cf'); disc(0.3, 0.7, 0.08, 0.08, '#b9f5cf'); rect(0.5, 0.5, 1.0, 1.05, '#3fb873'); });
      face = [-0.08, -0.36, 0.72]; break;
    case 'b3': // 알파벳 킹
      poly([[-1.05, 1.05], [-0.22, -1.0], [0.22, -1.0], [1.05, 1.05], [0.52, 1.05], [0.36, 0.6], [-0.36, 0.6], [-0.52, 1.05]], B);
      crescent(-0.3, 0, 0.75, 3, B, D); poly([[-0.2, 0.28], [0, -0.2], [0.2, 0.28]], OUT); only(B, () => rect(-0.3, -0.8, -0.2, -0.3, L));
      crown(-0.98); face = [-0.02, -0.5, 0.6]; break;
    case 'b4': // 불협화음
      rect(0.42, -1.25, 0.62, 0.5, D); poly([[0.62, -1.25], [1.3, -0.72], [1.15, -0.2], [0.62, -0.72]], D);
      disc(-0.15, 0.42, 0.88, 0.64, B); crescent(-0.27, 0.32, 0.88, 0.66, B, D); disc(-0.6, 0.14, 0.16, 0.1, L);
      [[-1.25, -0.5], [-0.95, -0.95]].forEach(([x, y]) => { line(x, y, x + 0.18, y - 0.22, 0.09, '#ffd23f'); line(x + 0.18, y - 0.22, x + 0.02, y - 0.38, 0.09, '#ffd23f'); });
      face = [-0.22, 0.42, 0.78]; break;
    case 'b5': // 물감 괴수
      [[-0.62, 0.85, 0.24, 0.36], [-0.05, 0.9, 0.2, 0.42], [0.55, 0.82, 0.26, 0.3]].forEach(([x, y, a, b]) => disc(x, y, a, b + (frame ? 0.05 : 0), B));
      disc(0, -0.05, 1.02, 0.88, B); crescent(-0.14, -0.16, 1.02, 0.9, B, D);
      only(B, () => { disc(-0.5, -0.45, 0.36, 0.3, '#ffd23f'); disc(0.5, -0.5, 0.26, 0.22, '#4c8dff'); disc(0.3, 0.48, 0.24, 0.18, '#3ccf7a'); disc(-0.66, 0.3, 0.16, 0.14, '#9b6bff'); });
      face = [-0.06, 0, 0.9]; break;
    case 'b6': // 잠금 자물쇠
      disc(0, -0.42, 0.66, 0.82, '#aab3c8'); disc(0, -0.42, 0.38, 0.56, null); rect(-1, -0.2, 1, 1.2, null);
      rect(-0.9, -0.2, 0.9, 1.02, B); rect(-0.9, -0.2, -0.8, -0.1, null); rect(0.8, -0.2, 0.9, -0.1, null); rect(-0.9, 0.92, -0.8, 1.02, null); rect(0.8, 0.92, 0.9, 1.02, null);
      rect(0.52, -0.2, 0.9, 1.02, D); rect(-0.74, -0.08, 0.3, 0.0, L);
      disc(0, 0.56, 0.17, 0.17, OUT); poly([[-0.1, 0.6], [0.1, 0.6], [0.16, 0.92], [-0.16, 0.92]], OUT);
      face = [-0.1, 0.14, 0.72]; break;
    case 'b7': // 지우개 바람 (스테이지 70 이후의 보스): 큰 지우개 + 휘몰아치는 바람 줄
      line(-1.55, -0.75, -1.1, -0.95, 0.1, '#ffffff'); line(-1.6, -0.2, -1.15, -0.3, 0.1, '#ffffff'); line(-1.5, 0.45, -1.15, 0.3, 0.1, '#ffffff');
      line(1.15, -0.9, 1.6, -0.7, 0.1, '#ffffff'); line(1.15, 0.1, 1.55, 0.25 + (frame ? 0.1 : 0), 0.1, '#ffffff');
      rect(-1.0, -0.72, 1.0, 0.78, B); rect(-1.0, 0.22, 1.0, 0.78, '#7fb7ff'); rect(0.58, -0.72, 1.0, 0.22, D); rect(0.58, 0.22, 1.0, 0.78, '#5a94e6');
      rect(-1.0, 0.15, 1.0, 0.26, '#ffffff'); rect(-0.84, -0.6, -0.3, -0.5, L);
      disc(-0.7, 1.02, 0.14, 0.1, '#ffffff'); disc(0.1, 1.08, 0.1, 0.08, '#ffffff'); disc(0.75, 1.0, 0.13, 0.09, '#ffffff'); // 지우개 가루
      face = [-0.14, -0.2, 0.95]; break;
    case 'warn': disc(0, 0, 1, 1, '#ff3b45'); rect(-0.16, -0.62, 0.16, 0.14, '#ffffff'); rect(-0.16, 0.34, 0.16, 0.64, '#ffffff'); face = null; break;
  }
  // 얼굴: 흰자 + 눈동자(왼쪽 = 노트맨 쪽을 본다) + 화난 눈썹 + 송곳니 입. 모두 정해진 픽셀 수
  const fpx = [];
  if (crowned) { // 대장: 몸 꼭대기에 작은 왕관
    let top = S; for (let y = 0; y < S && top === S; y++) for (let x = 0; x < S; x++) if (g[y * S + x]) { top = y; break; }
    const tv = (top + 0.5 - C) / R; poly([[-0.4, tv + 0.16], [-0.46, tv - 0.3], [-0.2, tv - 0.08], [0, tv - 0.42], [0.2, tv - 0.08], [0.46, tv - 0.3], [0.4, tv + 0.16]], GOLD); rect(-0.4, tv + 0.02, 0.4, tv + 0.16, GOLD_D);
  }
  if (face && base !== 'b6') {
    const [fu, fv, fs] = face, fx = Math.round(C + fu * R), fy = Math.round(C + fv * R);
    const ew = Math.max(2, Math.round(R * 0.26 * fs)), eh = Math.max(3, Math.round(R * 0.34 * fs)), gap = Math.max(1, Math.round(R * 0.12 * fs));
    [[fx - gap - ew, ew + 1], [fx + gap, ew]].forEach(([ex, w], i) => {
      const ey = fy - eh;
      for (let y = 0; y < eh; y++) for (let x = 0; x < w; x++) fpx.push([ex + x, ey + y, '#ffffff']);
      const pw = Math.max(1, Math.ceil(w / 2)), ph = Math.max(2, Math.ceil(eh * 0.6));
      for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) fpx.push([ex + x, ey + eh - ph + y, OUT]);
      for (let x = -1; x <= w; x++) fpx.push([ex + x, ey - 1 - (i ? (x > w / 2 ? 1 : 0) : (x < w / 2 ? 1 : 0)), OUT]); // 눈썹
    });
    const mw = Math.max(3, Math.round(R * 0.5 * fs)), my = fy + Math.max(2, Math.round(R * 0.16 * fs)), mh = Math.max(1, Math.round(R * 0.14 * fs)), mx = fx - (mw >> 1);
    for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) fpx.push([mx + x, my + y, OUT]);
    if (mw >= 4) { fpx.push([mx + 1, my, '#ffffff']); fpx.push([mx + mw - 2, my, '#ffffff']); }
  } else if (base === 'b6') { // 자물쇠: 눈만 (입은 열쇠 구멍)
    const fx = Math.round(C + face[0] * R), fy = Math.round(C + face[1] * R), ew = Math.max(2, Math.round(R * 0.2)), eh = Math.max(3, Math.round(R * 0.26));
    [fx - ew - 2, fx + 3].forEach((ex, i) => { for (let y = 0; y < eh; y++) for (let x = 0; x < ew; x++) fpx.push([ex + x, fy - eh + y, y >= eh - 2 && x < Math.ceil(ew / 2) ? OUT : '#ffffff']); for (let x = -1; x <= ew; x++) fpx.push([ex + x, fy - eh - 1 - (i ? (x > ew / 2 ? 1 : 0) : (x < ew / 2 ? 1 : 0)), OUT]); });
  }
  const cv = mkCanvas(S, S), x2 = cv.getContext('2d');
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const c0 = get(x, y);
    if (c0) {
      if (variant === 'erased' && hash(x >> 1, y >> 1, 77) > 0.74) continue; // 지워진 낙서: 군데군데 지우개 자국으로 비어 있다
      if (variant === 'hit') x2.fillStyle = '#ffffff';
      else if (variant === 'aura') x2.fillStyle = color;
      else { const lit = !get(x, y - 1) || !get(x - 1, y), dim = !get(x, y + 1) || !get(x + 1, y); x2.fillStyle = c0 === OUT ? OUT : tone(c0, lit && !dim ? 0.18 : dim && !lit ? -0.18 : 0); }
    } else if (get(x - 1, y) || get(x + 1, y) || get(x, y - 1) || get(x, y + 1)) x2.fillStyle = variant === 'aura' ? color : OUT;
    else continue;
    x2.fillRect(x, y, 1, 1);
  }
  if (!variant || variant === 'erased') fpx.forEach(([x, y, c]) => { if (get(x, y)) { x2.fillStyle = c; x2.fillRect(x, y, 1, 1); } });
  sp = { cv, S, C }; monCache.set(key, sp); return sp;
}
const BOSS_COLORS = ['#4c8dff', '#d63a55', '#3ccf7a', '#ff9f43', '#9b6bff', '#ff5a5f', '#ffc83d', '#ff9ec4'];
function drawMonster(c, e, { G, K, t, heroX, chapter = 0 }) {
  const m = MON[e.type], r = e.r, s = pxSize(K), R = Math.max(5, Math.round(r * K / s));
  const hop = e.moving ? Math.abs(Math.sin(t * 9 + e.seed)) * 8 : 0;
  const fly = e.type === 3 && !e.boss ? 22 + Math.sin(t * 5 + e.seed) * 5 : 0;
  const x = e.x + (e.kb || 0) * 14 * K - (e.lunge || 0) * 12 * K;
  shadow(c, x, G + 2, r * K * (fly ? 0.7 : 1));
  const bid = e.boss ? (e.bossId != null ? e.bossId % 8 : chapter % 7) : -1;
  const kind = e.boss && !e.captain ? 'b' + bid : 'm' + e.type + (e.captain ? 'c' : '');
  const color = e.boss && !e.captain ? BOSS_COLORS[bid] : e.elite ? '#ffd23f' : (e.type === 6 ? m.c : shiftHue(m.c, (chapter % 7) * 47));
  const frame = Math.floor(t * (e.type === 3 ? 8 : 3) + (e.seed % 7)) % 2;
  const pale = e.erased && !e.boss ? mix(color, '#ffffff', 0.5) : color;
  const sp = monSprite(kind, R, pale, e.hitT > 0 ? 'hit' : e.erased && !e.boss ? 'erased' : '', frame);
  // 격자에 맞춘 위치: 발바닥이 땅(G), 통통 뛰기·밀려남·돌진은 모두 정수 칸
  const px = Math.round(x / s), py = Math.round((G - hop * K - fly * K) / s) - R + (frame && !fly ? 1 : 0);
  c.save(); c.imageSmoothingEnabled = false;
  let dy = 0;
  if (e.die) { const p = 1 - e.die / 0.35; c.globalAlpha = p < 0.34 ? 1 : p < 0.67 ? 0.6 : 0.3; dy = -Math.round(p * 5); } // 쓰러짐: 3단계로 흐려지며 떠오름
  const flip = heroX > e.x;
  const blit = (spr, ox, oy) => { if (flip) { c.save(); c.translate((px + ox) * s * 2, 0); c.scale(-1, 1); } c.drawImage(spr.cv, (px + ox - spr.C) * s, (py + oy + dy - spr.C) * s, spr.S * s, spr.S * s); if (flip) c.restore(); };
  if ((e.boss || e.elite) && !e.die) { // 오라: 같은 실루엣을 한 칸씩 밀어 깜빡인다
    const au = monSprite(kind, R, e.boss ? '#ff5a5f' : '#ffb300', 'aura', frame), a0 = c.globalAlpha;
    c.globalAlpha = Math.floor(t * 6) % 2 ? 0.55 : 0.3;
    [[-1, 0], [1, 0], [0, -1], [0, 1], [-2, 0], [2, 0], [0, -2]].forEach(([ox, oy]) => blit(au, ox, oy));
    c.globalAlpha = a0;
  }
  blit(sp, 0, 0);
  c.restore();
  const cyS = (py - R * 0.2) * s, topS = (py - R * 1.5) * s;
  if (e.tele > 0) { // 보스 강타 예고: 붉은 테 + 느낌표 (격자에 맞춘 도트)
    const au = monSprite(kind, R, '#ff3b45', 'aura', frame);
    c.save(); c.imageSmoothingEnabled = false; c.globalAlpha = Math.floor(t * 10) % 2 ? 0.7 : 0.35;
    [[-2, 0], [2, 0], [0, -2], [0, 2], [-3, 0], [3, 0], [0, -3]].forEach(([ox, oy]) => blit(au, ox, oy));
    c.globalAlpha = 1; blit(sp, 0, 0);
    const w = monSprite('warn', Math.max(4, Math.round(R * 0.36)), '#ff3b45', '', 0), wy = Math.floor(t * 10) % 2;
    c.drawImage(w.cv, (px + Math.round(R * 1.15) - w.C) * s, (py - Math.round(R * 1.2) - wy - w.C) * s, w.S * s, w.S * s);
    c.restore();
  }
  if (e.stun > 0) { // 스턴: 머리 위를 도는 별 (칸 단위)
    c.save(); c.fillStyle = '#ffd23f';
    for (let i = 0; i < 3; i++) { const a2 = t * 6 + i * 2.1, sx = px + Math.round(Math.cos(a2) * R * 0.8), sy = Math.round(topS / s) + Math.round(Math.sin(a2) * R * 0.2); c.fillStyle = OUT; c.fillRect((sx - 2) * s, (sy - 1) * s, 5 * s, 3 * s); c.fillRect((sx - 1) * s, (sy - 2) * s, 3 * s, 5 * s); c.fillStyle = '#ffd23f'; c.fillRect((sx - 1) * s, sy * s, 3 * s, s); c.fillRect(sx * s, (sy - 1) * s, s, 3 * s); }
    c.restore();
  }
  if (!e.die && !e.boss && !e.noBar && e.hp < e.max) bar(c, px * s, (py - R * 1.6) * s - 4 * K, 34 * K, 6 * K, e.hp / e.max, '#ff5a5f');
}

// ───────────────────────── 이펙트 ─────────────────────────
function drawFx(c, fx, K) {
  const p = 1 - fx.life / fx.max;
  c.save();
  switch (fx.type) {
    case 'slash': {
      c.translate(fx.x, fx.y);
      c.globalAlpha = 1 - p;
      const r = (34 + p * 14) * K * (fx.crit ? 1.35 : 1);
      c.lineCap = 'round';
      c.strokeStyle = INK; c.lineWidth = (fx.crit ? 11 : 8) * K * (1 - p * 0.6);
      c.beginPath(); c.arc(-r * 0.4, 0, r, -1.1 + p * 0.3, 0.9 + p * 0.3); c.stroke();
      c.strokeStyle = fx.crit ? '#ffd23f' : '#ffffff'; c.lineWidth = (fx.crit ? 7 : 5) * K * (1 - p * 0.6);
      c.beginPath(); c.arc(-r * 0.4, 0, r, -1.05 + p * 0.3, 0.85 + p * 0.3); c.stroke();
      break;
    }
    case 'burst': {
      c.translate(fx.x, fx.y); c.rotate(fx.rot);
      const s = (fx.crit ? 26 : 16) * K * (0.6 + p * 0.8);
      c.globalAlpha = 1 - p * p;
      const pts = [];
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = i % 2 ? s * 0.45 : s; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      sketch(c, pts, { w: 2.5 * K, closed: true, seed: fx.seed, fill: fx.crit ? '#ff9f43' : '#fff05a', two: false });
      break;
    }
    case 'ring': {
      c.globalAlpha = 1 - p;
      c.strokeStyle = fx.color; c.lineWidth = 6 * K * (1 - p);
      c.beginPath(); c.arc(fx.x, fx.y, fx.r * K * (0.2 + p), 0, 7); c.stroke();
      break;
    }
    case 'stamp': {
      c.translate(fx.x, fx.y); c.rotate(-0.12);
      const inT = Math.min(1, (fx.max - fx.life) / 0.18);
      const s = inT < 1 ? 2.2 - 1.2 * inT : 1;
      c.scale(s, s);
      c.globalAlpha = fx.life < 0.3 ? fx.life / 0.3 : 1;
      c.font = `${Math.round(fx.size * K)}px Jua, sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = c.measureText(fx.text).width + 30 * K, h = fx.size * K * 1.35;
      c.fillStyle = 'rgba(255,255,255,.92)'; c.strokeStyle = fx.color; c.lineWidth = 5 * K;
      roundRect(c, -w / 2, -h / 2, w, h, 12 * K); c.fill(); c.stroke();
      c.lineWidth = 2 * K; roundRect(c, -w / 2 + 6 * K, -h / 2 + 6 * K, w - 12 * K, h - 12 * K, 8 * K); c.stroke();
      c.fillStyle = fx.color; c.fillText(fx.text, 0, 2 * K);
      if (fx.sub) { c.font = `${Math.round(fx.size * 0.42 * K)}px Jua, sans-serif`; c.lineJoin = 'round'; c.lineWidth = 5 * K; c.strokeStyle = '#fff'; c.strokeText(fx.sub, 0, h / 2 + 16 * K); c.fillStyle = INK; c.fillText(fx.sub, 0, h / 2 + 16 * K); }
      break;
    }
  }
  c.restore();
}
function drawNumber(c, f, K) {
  const age = f.max - f.life;
  const pop = age < 0.1 ? 1 + (1 - age / 0.1) * 0.8 : 1;
  c.save();
  c.globalAlpha = Math.min(1, f.life * 3);
  c.translate(f.x, f.y); c.scale(pop, pop);
  c.font = `${Math.round(f.size * K)}px Jua, sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = 6 * K; c.strokeStyle = INK; c.strokeText(f.text, 0, 0);
  c.lineWidth = 2.5 * K; c.strokeStyle = '#fff'; c.strokeText(f.text, 0, 0);
  c.fillStyle = f.color; c.fillText(f.text, 0, 0);
  c.restore();
}
function drawCoin(c, x, y, r, t) {
  const sx = Math.abs(Math.cos(t * 10));
  c.save(); c.translate(x, y); c.scale(Math.max(0.25, sx), 1);
  c.fillStyle = '#ffd23f'; c.strokeStyle = INK; c.lineWidth = 2;
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke();
  c.lineWidth = 1.4; c.beginPath(); c.arc(0, 0, r * 0.55, 0, 7); c.stroke();
  c.restore();
}

return { HERO_R, HERO_HY, HAT_R, BODY, TORSO_D, pixelate, heroGhost, headIcon, faceHead, pxSize, PXU, N_WEAPON, N_HAT, N_ARMOR, N_FACE, N_PET, STARTER_COLORS: STARTER.map(k => PAL[k]), INK, ICONS, icon, drawPet, drawPlane, THEMES, theme, MON, BOSS_NAMES, crayon, sketch, circlePts, drawWorld, drawHero, drawMonster, drawFx, drawNumber, drawCoin, drawPencil, bar, roundRect };
})();
