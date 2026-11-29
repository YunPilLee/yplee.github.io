/* 노트맨 키우기 — 내가 그린 장비로 싸우는 방치형 RPG */
(() => {
'use strict';

// ───────────────────────── 유틸 ─────────────────────────
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const hash = (a, b = 0, c = 0) => {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const UNITS = ['', 'K', 'M', 'B', 'T'];
function fmt(n) {
  if (!isFinite(n)) return '∞';
  if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : String(Math.floor(n));
  const e = Math.floor(Math.log10(n) / 3);
  let unit;
  if (e < UNITS.length) unit = UNITS[e];
  else { const k = e - UNITS.length; unit = String.fromCharCode(97 + Math.floor(k / 26) % 26) + String.fromCharCode(97 + k % 26); }
  const v = n / 10 ** (e * 3);
  return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)) + unit;
}
const pct = v => (v * 100 < 10 ? (v * 100).toFixed(1) : Math.round(v * 100)) + '%';
function fmtTime(sec) {
  sec = Math.floor(sec);
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return h ? `${h}시간 ${m}분` : m ? `${m}분 ${s}초` : `${s}초`;
}
// 이모지는 아이콘이 아니다(stageshow craft.md): 알려진 이모지는 게임 SVG 아이콘으로, 나머지는 지운다
const EMOJI_ICON = { '💎': 'gem', '🖋️': 'ink', '🖋': 'ink', '📕': 'codex', '🎨': 'draw', '🏆': 'crown', '🎉': 'crown', '✨': 'skill', '📖': 'rebirth', '✈️': 'boost',
  '👕': 'armor', '🎁': 'gift', '📅': 'calendar', '📜': 'quest', '✅': 'quest', '🤝': 'pet', '😊': 'face', '📥': 'share', '📋': 'share', '✏️': 'draw', '🎬': 'play', '♥': 'hp' };
const EMOJI_RE = /\p{Extended_Pictographic}\uFE0F?/gu;
function iconize(text) {
  return esc(text).replace(EMOJI_RE, m => EMOJI_ICON[m] || EMOJI_ICON[m.replace('\uFE0F', '')] ? window.NMArt.icon(EMOJI_ICON[m] || EMOJI_ICON[m.replace('\uFE0F', '')]) : '').replace(/^\s+/, '');
}
// 결과 창이 열려 있을 때 뒤에서 생긴 알림은 창이 닫힌 뒤에 보여 준다 (창 안에서 누른 버튼의 알림은 바로)
let toastHeld = [], modalTapAt = 0;
function toast(msg) {
  const m = document.getElementById('modal');
  if (m && !m.classList.contains('hidden') && performance.now() - modalTapAt > 600) { if (toastHeld.length < 4) toastHeld.push(msg); return; }
  const d = document.createElement('div');
  d.innerHTML = iconize(msg);
  $('#toast').appendChild(d);
  setTimeout(() => d.remove(), 2300);
}

// ───────────────────────── 밸런스 ─────────────────────────
const KILLS_PER_STAGE = 10, BOSS_TIME = 30, DRAW_COST = 10, INV_CAP = 40, OFFLINE_MAX = 8 * 3600;
const REBIRTH_STAGE = 80;
// 환생 선물: 새 노트를 펼칠 때마다 생기는 것 (환생 탭에 사다리로 보여 준다)
const REB_PERKS = [
  { id: 'rainbow', n: 1, ic: 'draw', t: '무지개 펜', d: '그을수록 색이 바뀌는 펜. 색감 점수가 쑥 올라요' },
  { id: 'auto', n: 1, ic: 'grow', t: '자동 성장', d: '골드가 모이면 능력치를 알아서 올려요' },
  { id: 'ff4', n: 2, ic: 'boost', t: '빨리 넘기기 ×4', d: '이미 그린 페이지를 4배로 넘겨요' },
  { id: 'stamp', n: 3, ic: 'draw', t: '도장 붓', d: '별·하트·동그라미·반짝이를 콕콕 찍어 꾸며요' },
  { id: 'bp2', n: 4, ic: 'weapon', t: '새 무기 도면: 자·붓', d: '자는 치명타 확률, 붓은 골드 획득 확정' },
  { id: 'ink', n: 5, ic: 'ink', t: '잉크 절약', d: '장비 그리기 잉크 10 → 7' },
  { id: 'hair', n: 6, ic: 'face', t: '머리 색 바꾸기', d: '내 노트맨 머리카락 색 8가지' },
  { id: 'end', n: 7, ic: 'rebirth', t: '비밀 일기장 마지막 장', d: '노트맨 이야기의 끝' },
];
const perkOn = id => (S.rebirths || 0) >= REB_PERKS.find(p => p.id === id).n;
const perkN = id => REB_PERKS.find(p => p.id === id).n;
const drawCost = () => (perkOn('ink') ? 7 : DRAW_COST); // 잉크 절약 (환생 5회 선물)
// 머리 색 (환생 6회 선물): 머리카락 세 글자(h 바탕·H 빛·d 그늘)를 바꾼다. 0번은 기본 남색
const HAIRS = [
  { n: '남색', sw: null }, { n: '갈색', sw: { h: '#7a4a2e', H: '#b07a4f', d: '#4f2e1b' } },
  { n: '검정', sw: { h: '#2f3140', H: '#5d6178', d: '#191a24' } }, { n: '금발', sw: { h: '#d9a632', H: '#ffe07a', d: '#9c7416' } },
  { n: '빨강', sw: { h: '#c8423d', H: '#f07a6a', d: '#84251f' } }, { n: '분홍', sw: { h: '#ef6fa8', H: '#ffb3d4', d: '#b04679' } },
  { n: '초록', sw: { h: '#2f9e5c', H: '#6fd394', d: '#1d6a3c' } }, { n: '은발', sw: { h: '#aab2c8', H: '#eef1f8', d: '#727b94' } },
];
const myHair = () => (perkOn('hair') && S.hair ? HAIRS[S.hair].sw : null);
const mHP = s => 8 * 1.25 ** (s - 1);
const mATK = s => 1.2 * 1.2 ** (s - 1);
const gk = s => 1.5 * 1.2 ** (s - 1);

const RAR = [
  { n: '일반', m: 1 }, { n: '희귀', m: 1.6 }, { n: '영웅', m: 2.6 }, { n: '전설', m: 4.2 }, { n: '신화', m: 7 },
];
const COLORS = [
  { hex: '#232a4d', name: '검정', el: '먹', adj: '새까만', desc: '공격력' },
  { hex: '#ff4b4b', name: '빨강', el: '화염', adj: '불타는', desc: '치명타 피해' },
  { hex: '#3b82f6', name: '파랑', el: '빙결', adj: '얼어붙은', desc: '공격 속도' },
  { hex: '#22b566', name: '초록', el: '독', adj: '끈적한', desc: '골드 획득' },
  { hex: '#ffb800', name: '노랑', el: '번개', adj: '찌릿한', desc: '치명타 확률' },
  { hex: '#8b5cf6', name: '보라', el: '암흑', adj: '어둠의', desc: '스킬 피해' },
];
const SLOTS = {
  weapon: { n: '무기', ic: 'weapon', noun: '낙서검', coef: 0.08, hint: '빨간 점(손)에서 뻗어나가게 무기를 그려요. 크게, 여러 색으로 그릴수록 강해져요!' },
  hat: { n: '모자', ic: 'hat', noun: '낙서모자', coef: 0.05, hint: '노트맨 머리 위에 모자를 그려요. 치명타 확률도 올라가요!' },
  armor: { n: '갑옷', ic: 'armor', noun: '낙서갑옷', coef: 0.09, hint: '노트맨 몸통 위에 갑옷을 그려요. 체력 재생도 올라가요!' },
  pet: { n: '펫', ic: 'pet', noun: '낙서펫', coef: 0.08, unlock: 8, hint: '노트맨을 따라다니며 잉크 구슬을 쏘는 펫을 그려요. 동그라미 안에 꽉 차게!' },
};
const PET_RATE = 1.2; // 펫 공격 간격(초)
const petMult = it => (itemMain(it) - 1) * 0.25 + 0.2; // 펫 1발 = 공격력 × petMult
const SLOT_KEYS = Object.keys(SLOTS);

// 노트맨 레벨: 처치 경험치로 오르고 공격력·체력 +2%/레벨 (환생해도 유지)
const expNeed = L => Math.floor(10 * L ** 1.5);
const lvMul = () => 1 + 0.02 * (S.hlv - 1);
const atkAt = l => (5 + 3 * l) * 1.05 ** l;
const hpAt = l => (60 + 20 * l) * 1.045 ** l;
const UPG = [
  { k: 'atk', ic: 'atk', tc: '#fff4c2', n: '공격력', base: 10, g: 1.105, val: l => fmt(atkAt(l)) },
  { k: 'hp', ic: 'hp', tc: '#ffe0e1', n: '체력', base: 10, g: 1.1, val: l => fmt(hpAt(l)) },
  { k: 'regen', ic: 'regen', tc: '#ffeede', n: '체력 재생', base: 20, g: 1.13, max: 200, val: l => pct(0.01 + 0.002 * l) + '/초' },
  { k: 'spd', ic: 'spd', tc: '#e3edff', n: '공격 속도', base: 50, g: 1.2, max: 70, val: l => (1 + 0.03 * l).toFixed(2) + '회/초' },
  { k: 'crit', ic: 'crit', tc: '#ffe0e1', n: '치명타 확률', base: 100, g: 1.17, max: 90, val: l => pct(0.05 + 0.005 * l) },
  { k: 'cd', ic: 'cd', tc: '#ffecd9', n: '치명타 피해', base: 100, g: 1.13, val: l => pct(1.5 + 0.1 * l) },
  { k: 'gold', ic: 'goldup', tc: '#fff4c2', n: '골드 획득', base: 200, g: 1.2, val: l => '+' + pct(0.05 * l) },
];
UPG.forEach(u => { u.cost = l => u.base * u.g ** l; });

const SKILLS = [
  { id: 'rush', ic: 'rush', tc: '#fff4c2', n: '연필 난타', unlock: 3, cd: 8, desc: '앞의 적을 5연타 (각 250% 피해)' },
  { id: 'erase', ic: 'erase', tc: '#ffe3ef', n: '지우개 폭풍', unlock: 10, cd: 15, desc: '화면의 모든 적에게 800% 피해' },
  { id: 'hl', ic: 'hl', tc: '#fffbd0', n: '형광펜 각성', unlock: 20, cd: 30, desc: '8초간 공격 속도 2배, 공격력 1.5배' },
  { id: 'heal', ic: 'heal', tc: '#dcf7e7', n: '반창고', unlock: 35, cd: 25, desc: '최대 체력의 40% 즉시 회복' },
];
const SKILL_MAX = 20;
// 스킬 레벨별 효과 (레벨 0 = 기본)
const skillPow = {
  rush: l => 2.5 * (1 + 0.2 * l),     // 1타 배율
  erase: l => 8 * (1 + 0.25 * l),     // 배율
  hl: l => 8 + 0.4 * l,               // 지속 시간(초)
  heal: l => 0.4 + 0.02 * l,          // 회복 비율
};
const skillDesc = (id, l) => ({
  rush: `앞의 적을 5연타 (각 ${pct(skillPow.rush(l))} 피해)`,
  erase: `화면의 모든 적에게 ${pct(skillPow.erase(l))} 피해`,
  hl: `${skillPow.hl(l).toFixed(1)}초간 공격 속도 2배, 공격력 1.5배`,
  heal: `최대 체력의 ${pct(skillPow.heal(l))} 즉시 회복`,
}[id]);
const skillCost = (id, l) => 300 * 2.6 ** l * (SKILLS.findIndex(s => s.id === id) + 1);

// ───────────────────────── 상태 / 저장 ─────────────────────────
const SAVE_KEY = 'noteman.save.v1';
const VERSION = '2.12.0';
function fresh() {
  return {
    v: 1, gold: 0, ink: 30, gems: 50,
    stage: 1, kills: 0, maxStage: 1, best: 1, farming: false,
    lv: Object.fromEntries(UPG.map(u => [u.k, 0])),
    items: [], eq: { weapon: null, hat: null, armor: null, pet: null },
    marks: 0, rebirths: 0,
    auto: { rush: true, erase: true, hl: true, heal: true },
    sound: true, lastSeen: Date.now(), freeAt: 0, daily: '', boostUntil: 0,
    tutorial: 0, nextId: 1, stats: { kills: 0, draws: 0 }, vibrate: true, bgm: true, themeDay: '', hlv: 1, exp: 0, nick: '', up: { day: '', n: 0 }, look: { weapon: null, hat: null, armor: null, pet: null }, avatar: '', avatarAsked: 0, skLv: { rush: 0, erase: 0, hl: 0, heal: 0 }, codex: { m: {}, b: {} }, dg: { day: '', gold: 2, ink: 2, adGold: false, adInk: false },
    cnt: {}, mq: { i: 0, base: 0 }, dq: { day: '', prog: {}, claimed: [] },
  };
}
let S = load();
S.best = Math.max(S.best || 1, S.maxStage);
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const d = JSON.parse(raw), f = fresh();
      return { ...f, ...d, lv: { ...f.lv, ...d.lv }, eq: { ...f.eq, ...d.eq }, auto: { ...f.auto, ...d.auto }, stats: { ...f.stats, ...d.stats },
        cnt: { ...f.cnt, ...d.cnt }, mq: { ...f.mq, ...d.mq }, dq: { ...f.dq, ...d.dq }, dg: { ...f.dg, ...d.dg }, look: { ...f.look, ...d.look }, skLv: { ...f.skLv, ...d.skLv }, codex: { m: { ...(d.codex || {}).m }, b: { ...(d.codex || {}).b } } };
    }
  } catch (e) { console.warn(e); }
  return fresh();
}
let saveWarned = false, noSave = false;
function save() {
  if (noSave) return;
  S.lastSeen = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }
  catch (e) { if (!saveWarned) { toast('저장 공간이 부족해요! 보관함을 정리해주세요'); saveWarned = true; } }
}

// ───────────────────────── 사운드 ─────────────────────────
// 사운드는 audio.js(NMAudio)가 합성한다
const AU = window.NMAudio;
const Snd = {
  hit: crit => AU.sfx.hit(crit),
  coin: () => AU.sfx.coin(),
};

const vib = p => { if (S.vibrate && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /* 무시 */ } };

// ───────────────────────── 광고 (보상형) ─────────────────────────
// 네이티브 앱(Capacitor)에서는 window.NotemanNative.showRewarded(label) → Promise<boolean> 을 주입해 AdMob 등과 연결한다.
// 웹에서는 광고 자리만 잠깐 보여주고 보상을 지급한다.
const Ads = {
  busy: false,
  async rewarded(label) {
    if (this.busy) return false;
    this.busy = true;
    try {
      const native = window.NotemanNative;
      if (native && native.showRewarded) return !!(await native.showRewarded(label));
      return await new Promise(res => {
        const d = document.createElement('div');
        d.className = 'ad-sim';
        d.innerHTML = `<div>${window.NMArt.icon('play')} 광고 자리<br><b>${esc(label)}</b><br><small>스토어 버전에서는 보상형 광고가 재생돼요</small></div>`;
        document.body.appendChild(d);
        setTimeout(() => { d.remove(); res(true); }, 1500);
      });
    } catch (e) { return false; } finally { this.busy = false; }
  },
};

// ───────────────────────── 챕터 ─────────────────────────
const chapterNo = s => Math.floor((s - 1) / 10) + 1;

// ───────────────────────── 퀘스트 ─────────────────────────
// hint: 퀘스트 진행 중 강조할 UI (draw = 그리기 버튼, 나머지 = 탭 이름)
const MAIN_Q = [
  { t: '첫 무기 그리기', k: 'drawWeapon', n: 1, rw: { ink: 10 }, hint: 'draw' },
  { t: '공격력 Lv.5 달성', k: 'lv.atk', n: 5, rw: { gems: 10 }, hint: 'grow' },
  { t: '몬스터 20마리 처치', k: 'kills', n: 20, rw: { ink: 5 } },
  { t: '내 노트맨 얼굴 그리기', k: 'face', n: 1, rw: { gems: 20 }, hint: 'face' },
  { t: '체력 Lv.5 달성', k: 'lv.hp', n: 5, rw: { gems: 10 }, hint: 'grow' },
  { t: '스테이지 3 도달', k: 'best', n: 3, rw: { gems: 20 } },
  { t: '모자 그리기', k: 'drawHat', n: 1, rw: { ink: 10 }, hint: 'draw' },
  { t: '갑옷 그리기', k: 'drawArmor', n: 1, rw: { ink: 10 }, hint: 'draw' },
  { t: '스테이지 5 도달', k: 'best', n: 5, rw: { gems: 20 } },
  { t: '장비 강화 1회', k: 'enhance', n: 1, rw: { gems: 15 }, hint: 'gear' },
  { t: '공격 속도 Lv.10 달성', k: 'lv.spd', n: 10, rw: { gems: 20 }, hint: 'grow' },
  { t: '스테이지 10 도달', k: 'best', n: 10, rw: { gems: 30 } },
  { t: '펫 그리기', k: 'drawPet', n: 1, rw: { ink: 15, gems: 20 }, hint: 'draw' },
  { t: '스킬 10회 사용', k: 'skill', n: 10, rw: { ink: 10 } },
  { t: '치명타 확률 Lv.10 달성', k: 'lv.crit', n: 10, rw: { gems: 20 }, hint: 'grow' },
  { t: '장비 5개 그리기', k: 'draws', n: 5, rw: { ink: 20 }, hint: 'draw' },
  { t: '스테이지 20 도달', k: 'best', n: 20, rw: { gems: 40 } },
  { t: '내 장비 자랑하기', k: 'share', n: 1, rw: { gems: 30 }, hint: 'gear' },
  { t: '등급 도전 1회', k: 'enchant', n: 1, rw: { ink: 15 }, hint: 'gear' },
  { t: '스테이지 30 도달', k: 'best', n: 30, rw: { gems: 50 } },
  { t: '스테이지 40 도달', k: 'best', n: 40, rw: { gems: 50 } },
  { t: '스테이지 60 도달', k: 'best', n: 60, rw: { gems: 60 } },
  { t: '스테이지 80 도달 (환생 해금)', k: 'best', n: 80, rw: { gems: 80 } },
  { t: '환생 1회', k: 'rebirths', n: 1, rw: { gems: 100, ink: 30 }, hint: 'rebirth' },
];
// 목록이 끝난 뒤: 그때의 상태를 보고 의미 있는 목표를 만들어 저장한다 (이미 이룬 "최고 스테이지 50" 같은 빈 퀘스트 대신)
// 순서: 그리기(바로 할 수 있음) → 장비 강화 → 최고 기록 경신 → 환생 → 사냥
function genQuest(i) {
  const j = i - MAIN_Q.length;
  let kind = ['draws', 'enhance', 'best', 'rebirth', 'kills'][j % 5];
  if (kind === 'rebirth' && S.best < REBIRTH_STAGE) kind = 'kills';
  if (kind === 'draws') return { t: '장비 3개 더 그리기', k: 'draws', n: 3, rw: { ink: 20 }, hint: 'draw' };
  // 강화는 횟수로 ("무기 +75" 같은 절대 목표는 높은 단계에서 한 시간 넘게 걸리고, 새 무기로 바꾸면 처음부터였다)
  if (kind === 'enhance') return { t: '장비 강화 5회', k: 'enhance', n: 5, rw: { gems: 30 }, hint: 'gear' };
  if (kind === 'best') { const n = S.best + (S.best < 150 ? 5 : 3); return { t: `최고 기록 경신: 스테이지 ${n}`, k: 'best', n, rw: { gems: 40, ink: 10 } }; } // 후반엔 한 판에 3~5스테이지라 +3
  if (kind === 'rebirth') return { t: `환생 ${S.rebirths + 1}회`, k: 'rebirths', n: S.rebirths + 1, rw: { gems: 60, ink: 20 }, hint: 'rebirth' };
  return { t: '몬스터 500마리 처치', k: 'kills', n: 500, rw: { ink: 10 } };
}
function mainQuest(i) {
  if (i < MAIN_Q.length) return MAIN_Q[i];
  if (!S.mq.gen || S.mq.gen.i !== i) S.mq.gen = { i, ...genQuest(i) };
  return S.mq.gen;
}
const DAILY_Q = [
  { id: 'kills', t: '몬스터 300마리 처치', n: 300, rw: { gems: 10 } },
  { id: 'boss', t: '보스 3회 처치', n: 3, rw: { ink: 5 } },
  { id: 'draws', t: '장비 1회 그리기', n: 1, rw: { gems: 10 } },
  { id: 'upg', t: '능력치 30회 성장', n: 30, rw: { gems: 5 } },
  { id: 'skill', t: '스킬 20회 사용', n: 20, rw: { ink: 5 } },
  { id: 'dungeon', t: '던전 2회 도전', n: 2, rw: { gems: 15 } },
];
const DAILY_ALL = { gems: 30, ink: 10 };
const absKey = k => k.startsWith('lv.') || k === 'best' || k === 'rebirths' || k === 'face';
function qVal(k) {
  if (k.startsWith('lv.')) return S.lv[k.slice(3)];
  if (k === 'best') return S.best;
  if (k === 'rebirths') return S.rebirths;
  if (k === 'face') return S.avatar || S.faceSkip ? 1 : 0;
  return S.cnt[k] || 0;
}
function mqProg() {
  const q = mainQuest(S.mq.i);
  const v = absKey(q.k) ? qVal(q.k) : qVal(q.k) - S.mq.base;
  return { q, v: clamp(v, 0, q.n), done: v >= q.n };
}
function dq() {
  const d = new Date().toDateString();
  if (S.dq.day !== d) S.dq = { day: d, prog: {}, claimed: [] };
  return S.dq;
}
function track(k, n = 1) {
  S.cnt[k] = (S.cnt[k] || 0) + n;
  const d = dq();
  d.prog[k] = (d.prog[k] || 0) + n;
}
const rwText = rw => [rw.gems && `보석 ${rw.gems}`, rw.ink && `잉크 ${rw.ink}`].filter(Boolean).join(' · ');
const rwHtml = rw => [rw.gems && `${ic('gem')}${rw.gems}`, rw.ink && `${ic('ink')}${rw.ink}`].filter(Boolean).join(' ');
const ic = name => window.NMArt.icon(name);
function giveReward(rw) { S.gems += rw.gems || 0; S.ink += rw.ink || 0; }
function dailyDone(q) { return (dq().prog[q.id] || 0) >= q.n; }
function questAlert() {
  if (mqProg().done) return true;
  const d = dq();
  return DAILY_Q.some(q => !d.claimed.includes(q.id) && dailyDone(q)) ||
    (!d.claimed.includes('all') && DAILY_Q.every(q => d.claimed.includes(q.id)));
}
function claimMain() {
  const { q, done } = mqProg();
  if (!done) return false;
  giveReward(q.rw);
  S.mq.i++;
  const nq = mainQuest(S.mq.i);
  S.mq.base = absKey(nq.k) ? 0 : qVal(nq.k);
  toast(`📜 퀘스트 완료! ${rwText(q.rw)}`);
  AU.sfx.quest(); vib(20); save();
  return true;
}
function claimDaily(id) {
  const d = dq();
  if (d.claimed.includes(id)) return;
  if (id === 'all') {
    if (!DAILY_Q.every(q => d.claimed.includes(q.id))) return;
    giveReward(DAILY_ALL); toast(`🏆 일일 미션 올클리어! ${rwText(DAILY_ALL)}`);
  } else {
    const q = DAILY_Q.find(x => x.id === id);
    if (!q || !dailyDone(q)) return;
    giveReward(q.rw); toast(`✅ ${q.t} ${rwText(q.rw)}`);
  }
  d.claimed.push(id);
  Snd.coin(); save();
}
function openQuests() {
  const { q, v, done } = mqProg(), d = dq();
  const bar = (v, n) => `<i class="qbar"><b style="width:${Math.min(100, v / n * 100)}%"></b></i>`;
  const row = (t, v, n, rw, key, claimed, ok) => `
    <div class="row qrow"><div class="info"><div class="t">${t}</div>${bar(v, n)}<div class="d">${fmt(Math.min(v, n))} / ${fmt(n)} · 보상 ${rwHtml(rw)}</div></div>
      <button class="buy ${ok && !claimed ? 'cta' : 'no'}" data-a="${key}" ${!ok || claimed ? 'disabled' : ''}>${claimed ? '완료' : ok ? '받기' : '진행 중'}</button></div>`;
  const allOk = DAILY_Q.every(x => d.claimed.includes(x.id));
  openModal(`
    <h2>${ic('quest')}퀘스트</h2>
    <div class="sec-title">메인 퀘스트 <small class="muted">#${S.mq.i + 1}</small></div>
    ${row(q.t, v, q.n, q.rw, 'main', false, done)}
    <div class="sec-title">일일 미션 <small class="muted">매일 자정 초기화</small></div>
    ${DAILY_Q.map(x => row(x.t, d.prog[x.id] || 0, x.n, x.rw, 'd-' + x.id, d.claimed.includes(x.id), dailyDone(x))).join('')}
    ${row('일일 미션 모두 완료 보너스', d.claimed.filter(c => c !== 'all').length, DAILY_Q.length, DAILY_ALL, 'd-all', d.claimed.includes('all'), allOk)}
    <div class="actions"><button data-a="close">닫기</button></div>`,
  Object.assign({ main() { claimMain(); openQuests(); }, close: closeModal },
    Object.fromEntries(['all', ...DAILY_Q.map(x => x.id)].map(id => ['d-' + id, () => { claimDaily(id); openQuests(); }]))));
}
// 튜토리얼: 처음 몇 개 퀘스트 동안 눌러야 할 곳을 손가락으로 가리킨다
function updateFinger() {
  const f = $('#finger');
  const { q, done } = mqProg();
  let target = null;
  if (S.mq.i < 6 && B.mode === 'stage' && !document.querySelector('.modal:not(.hidden)')) {
    if (done) target = $('#q-claim');
    else if (q.hint === 'draw') target = $('#btn-draw');
    else if (q.hint === 'face') target = $('#hero-chip');
    else if (q.hint === 'grow') {
      target = $('#app').classList.contains('panel-closed') || curTab !== 'grow' ? $('#tabs [data-tab=grow]') : $(`.row[data-k="${q.k.slice(3)}"] .buy`);
    }
  }
  if (!target || !target.offsetParent) { f.classList.add('hidden'); return; }
  const r = target.getBoundingClientRect();
  f.classList.remove('hidden');
  f.style.left = (r.left + r.width * 0.55) + 'px'; f.style.top = (r.top + r.height * 0.5) + 'px';
}
let lastQuestKey = '';
function updateQuestBar() {
  const { q, v, done } = mqProg();
  const alert = questAlert();
  const key = `${S.mq.i}|${v}|${done}|${alert}`;
  if (key === lastQuestKey) return;
  lastQuestKey = key;
  $('#q-text').innerHTML = `<b>${esc(q.t)}</b> <span class="muted">${fmt(v)}/${fmt(q.n)}</span>`;
  $('#q-reward').innerHTML = rwHtml(q.rw);
  $('#quest-bar').classList.toggle('ready', done);
  $('#q-dot').classList.toggle('hidden', !alert);
  $('#btn-draw').classList.toggle('pulse', !done && q.hint === 'draw');
  $('#hero-chip').classList.toggle('pulse', !done && q.hint === 'face');
  $$('#tabs button').forEach(b => b.classList.toggle('pulse', !done && q.hint === b.dataset.tab && curTab !== q.hint));
  $$('#upg-list .row').forEach(r => r.classList.toggle('pulse', !done && q.k === 'lv.' + r.dataset.k));
}

// ───────────────────────── 낙서 도감 ─────────────────────────
// 몬스터 6종: 처치 수 50/500/5000마다 해당 능력치 +3%. 챕터 보스 7종(각 장의 10번째 스테이지): 첫 처치 골드 +5%, 3회 처치 공격력 +5%
const CODEX_TIERS = [50, 500, 5000];
const CODEX_STAT = ['atk', 'hp', 'gold', 'atk', 'hp', 'gold'];
const CODEX_STAT_N = { atk: '공격력', hp: '체력', gold: '골드' };
const BOSS_KINDS = 7;
const codexTier = n => CODEX_TIERS.filter(x => n >= x).length;
function codexBonus() {
  const b = { atk: 0, hp: 0, gold: 0 };
  for (let i = 0; i < 6; i++) b[CODEX_STAT[i]] += 0.03 * codexTier(S.codex.m[i] || 0);
  for (let i = 0; i < BOSS_KINDS; i++) { const n = S.codex.b[i] || 0; if (n >= 1) b.gold += 0.05; if (n >= 3) b.atk += 0.05; }
  return b;
}
function codexKill(e) {
  if (e.boss) {
    if (!e.chief || e.bossId === 7) return; // 도감에는 챕터 보스만 (대장·지우개 바람 제외)
    const k = (chapterNo(S.stage) - 1) % BOSS_KINDS, n = (S.codex.b[k] || 0) + 1;
    S.codex.b[k] = n;
    if (n === 1 || n === 3) { dirty(); toast(`📕 도감: ${window.NMArt.BOSS_NAMES[k]} ${n === 1 ? '첫 처치! 골드 +5%' : '3회 처치! 공격력 +5%'}`); }
  } else if (e.type < 6) {
    const n = (S.codex.m[e.type] || 0) + 1;
    S.codex.m[e.type] = n;
    if (CODEX_TIERS.includes(n)) { dirty(); toast(`📕 도감: ${window.NMArt.MON[e.type].n} ${n}마리! ${CODEX_STAT_N[CODEX_STAT[e.type]]} +3%`); }
  }
}

// ───────────────────────── 아이템 / 능력치 ─────────────────────────
const imgCache = new Map();
// 전투용 이미지: 그림 둘레에 흰색+잉크 테두리를 둘러 스티커처럼 보이게 한다 (크기·위치는 원본과 동일)
function itemImg(it) {
  if (!it) return null;
  let e = imgCache.get(it.id);
  if (!e) {
    e = { ready: false, canvas: null };
    const im = new Image();
    im.onload = () => { e.canvas = stickerize(im); e.ready = true; };
    im.src = it.img;
    imgCache.set(it.id, e);
  }
  return e.ready ? e.canvas : null;
}
function stickerize(im, k = 1) {
  const N = im.width || 192, o = document.createElement('canvas');
  o.width = o.height = N;
  const x = o.getContext('2d');
  const sil = (color, r) => {
    const t = document.createElement('canvas'); t.width = t.height = N;
    const tx = t.getContext('2d');
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; tx.drawImage(im, Math.cos(a) * r, Math.sin(a) * r); }
    tx.globalCompositeOperation = 'source-in'; tx.fillStyle = color; tx.fillRect(0, 0, N, N);
    return t;
  };
  x.drawImage(sil('#232a4d', 7 * k), 0, 0);
  x.drawImage(sil('#ffffff', 4.5 * k), 0, 0);
  x.drawImage(im, 0, 0);
  o.raw = im; // 도트 변환은 테두리 없는 원본 그림으로
  return o;
}
// 외형 고정: look[slot]이 있으면 그 그림을 입고, 능력치는 장착(eq) 장비에서 온다
function lookItem(slot) { return getItem(S.look[slot]) || getItem(S.eq[slot]); }
function lookTiers() { return Object.fromEntries(SLOT_KEYS.map(k => { const it = lookItem(k); return [k, it ? plusTier(it.plus) : 0]; })); }
function lookImgs() { return Object.fromEntries(SLOT_KEYS.map(k => [k, itemImg(lookItem(k))])); }
const isLocked = it => Object.values(S.eq).includes(it.id) || Object.values(S.look).includes(it.id);
let avatarCache = null;
function avatarImg() {
  if (!S.avatar) return null;
  if (!avatarCache) { avatarCache = { ready: false, canvas: null }; const im = new Image(); im.onload = () => { avatarCache.canvas = stickerize(im, 0.6); avatarCache.ready = true; }; im.src = S.avatar; }
  return avatarCache.ready ? avatarCache.canvas : null;
}
function updateAvatarChip() {
  const f = $('#hero-chip .hc-face');
  if (S.avatar && !avatarImg()) return setTimeout(updateAvatarChip, 150);
  f.innerHTML = `<img class="px" src="${A.headIcon(avatarImg(), 80, myHair())}" alt="">`;
}
function equipKeepHp(slot, id) {
  const ratio = B.hero.hp / st().maxHp;
  S.eq[slot] = id; dirty();
  B.hero.hp = st().maxHp * clamp(ratio, 0, 1);
}
const getItem = id => S.items.find(i => i.id === id) || null;
// 강화(+0 ~ +99): 주 능력치가 단계마다 4%씩 오른다. 10단계마다 강화 등급이 올라 장비에 이펙트가 붙는다
const PLUS_MAX = 99, PLUS_STEP = 0.04;
const PLUS_TIERS = [
  { min: 10, n: '반짝이는', c: '#bfe3ff' }, { min: 20, n: '푸른 불꽃', c: '#4c8dff' }, { min: 30, n: '초록 바람', c: '#3ccf7a' },
  { min: 40, n: '보라 번개', c: '#9b6bff' }, { min: 50, n: '황금', c: '#ffd23f' }, { min: 60, n: '주황 화염', c: '#ff9f43' },
  { min: 70, n: '붉은 용', c: '#ff5a5f' }, { min: 80, n: '분홍 별', c: '#ff7eb6' }, { min: 90, n: '무지개', c: 'rainbow' }, { min: 99, n: '전설', c: 'rainbow' },
];
const plusTier = n => { let t = 0; PLUS_TIERS.forEach((x, i) => { if ((n || 0) >= x.min) t = i + 1; }); return t; }; // 0 = 이펙트 없음, 1~10
const tierColor = t => (t ? (PLUS_TIERS[t - 1].c === 'rainbow' ? '#ff7eb6' : PLUS_TIERS[t - 1].c) : '');
const plusMul = it => 1 + (it.plus || 0) * PLUS_STEP;
const plusRate = n => (n < 10 ? 1 : Math.max(0.55, 1 - Math.floor(n / 10) * 0.05)); // +0~9 100% → +10대 95% … +90대 55%
const plusFloor = n => Math.floor((n || 0) / 10) * 10; // 안전 단계: 실패해도 이 아래로는 내려가지 않는다
const plusCost = it => Math.round(gk(Math.max(it.lvl, S.maxStage)) * 25 * 1.08 ** (it.plus || 0)); // 지금 도달한 스테이지의 골드 벌이에 맞춰 비싸지고, 단계마다 8%씩 더 든다
const plusTag = it => (it.plus ? `<span class="plus-tag t${plusTier(it.plus)}">+${it.plus}</span>` : '');
// 한 번 강화: 실패하면 1단계 내려간다 (10단계마다 있는 안전 단계 아래로는 안 내려감). 실패할 때마다 다음 성공 확률 +5%p
function enhanceOnce(it) {
  const n = it.plus || 0;
  if (n >= PLUS_MAX) return 'max';
  const c = plusCost(it);
  if (S.gold < c) return 'poor';
  S.gold -= c;
  const ok = Math.random() < Math.min(1, plusRate(n) + (it.pity || 0) * 0.05);
  let down = false;
  if (ok) { it.plus = n + 1; it.pity = 0; } else { it.pity = (it.pity || 0) + 1; if (n > plusFloor(n)) { it.plus = n - 1; down = true; } }
  track('enhance'); dirty();
  return ok ? 'ok' : down ? 'down' : 'fail';
}
const itemMain = it => 1 + it.lvl * SLOTS[it.slot].coef * RAR[it.r].m * it.q * plusMul(it);
function elemBonus(it, m) {
  const rm = RAR[it.r].m;
  switch (it.el) {
    case 0: m.atk *= 1 + 0.1 * rm; break;
    case 1: m.cd += 0.2 * rm; break;
    case 2: m.spd += 0.04 * rm; break;
    case 3: m.gold += 0.1 * rm; break;
    case 4: m.crit += 0.015 * rm; break;
    case 5: m.skill += 0.2 * rm; break;
  }
}
// ───────────────────────── 부가 옵션 · 도면 · 장비 가치 ─────────────────────────
// 완성 때마다 옵션이 굴려진다. 희귀 옵션(화염·흡혈·회피)은 공개 연출이 따로 있다
const OPTS = {
  atkPct: { n: '공격력', lo: 0.03, hi: 0.1, w: 10 },
  hpPct: { n: '체력', lo: 0.03, hi: 0.1, w: 10 },
  crit: { n: '치명타 확률', lo: 0.01, hi: 0.04, w: 8 },
  cd: { n: '치명타 피해', lo: 0.1, hi: 0.4, w: 8 },
  spd: { n: '공격 속도', lo: 0.02, hi: 0.08, w: 7 },
  gold: { n: '골드 획득', lo: 0.05, hi: 0.2, w: 8 },
  boss: { n: '보스 피해', lo: 0.1, hi: 0.4, w: 7 },
  skill: { n: '스킬 피해', lo: 0.1, hi: 0.4, w: 7 },
  fire: { n: '화염 피해', lo: 0.1, hi: 0.3, w: 2, rare: true, tease: '설마 귀한 화염 옵션?!' },
  leech: { n: '흡혈', lo: 0.005, hi: 0.02, w: 2, rare: true, tease: '설마… 흡혈?!' },
  dodge: { n: '회피', lo: 0.02, hi: 0.08, w: 2, rare: true, tease: '회피 옵션이 뜰까?!' },
};
const OPT_COUNT = [1, 2, 2, 3, 4];
// 무기 도면: 가이드 실루엣 + 확정 옵션. '자유'는 실루엣 없이 희귀 옵션 확률 2배
const BLUEPRINTS = {
  free: { n: '자유', noun: '낙서검' },
  sword: { n: '검', noun: '검', opt: 'atkPct' },
  axe: { n: '도끼', noun: '도끼', opt: 'cd' },
  spear: { n: '창', noun: '창', opt: 'spd' },
  hammer: { n: '망치', noun: '망치', opt: 'boss' },
  scythe: { n: '낫', noun: '낫', opt: 'leech' },
  staff: { n: '지팡이', noun: '지팡이', opt: 'skill' },
  ruler: { n: '자', noun: '자', opt: 'crit', perk: 'bp2' },   // 환생 4회 선물: 노트 세계의 문구류 무기
  brush: { n: '붓', noun: '붓', opt: 'gold', perk: 'bp2' },
};
const bpOpen = k => !BLUEPRINTS[k].perk || perkOn(BLUEPRINTS[k].perk);
// 도면 모양: 손잡이(0.2,0.8)에서 오른쪽 위로 뻗는 축 기준 (s: 축 방향 0~1, w: 수직 오프셋)
const BP_SHAPES = (() => {
  const box = (s0, s1, w) => [[s0, -w], [s1, -w], [s1, w], [s0, w]];
  const circle = (sc, r, n = 14) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [sc + Math.cos(a) * r, Math.sin(a) * r]; });
  return {
    sword: [[[0.18, -0.05], [0.86, -0.05], [0.99, 0], [0.86, 0.05], [0.18, 0.05]], box(0.13, 0.18, 0.14), box(-0.02, 0.13, 0.03)],
    axe: [box(-0.02, 0.95, 0.03), [[0.6, -0.03], [0.66, -0.26], [0.92, -0.24], [0.96, -0.03]]],
    spear: [box(-0.02, 0.78, 0.022), [[0.72, -0.09], [1.0, 0], [0.72, 0.09]]],
    hammer: [box(-0.02, 0.72, 0.03), box(0.66, 0.97, 0.2)],
    scythe: [box(-0.02, 0.95, 0.03), [[0.86, -0.03], [0.96, -0.03], [0.9, -0.22], [0.7, -0.36], [0.48, -0.37], [0.72, -0.24]]],
    staff: [box(-0.02, 0.8, 0.025), circle(0.9, 0.1)],
    ruler: [box(-0.02, 0.97, 0.065)],
    brush: [box(-0.02, 0.6, 0.026), [[0.58, -0.05], [0.66, -0.085], [0.82, -0.09], [0.95, -0.04], [1.0, 0], [0.95, 0.04], [0.82, 0.09], [0.66, 0.085], [0.58, 0.05]]],
  };
})();
const BP_O = [0.2, 0.8], BP_U = [Math.SQRT1_2, -Math.SQRT1_2], BP_V = [Math.SQRT1_2, Math.SQRT1_2], BP_L = 0.9;
const bpPt = ([sv, w]) => [BP_O[0] + BP_U[0] * sv * BP_L + BP_V[0] * w, BP_O[1] + BP_U[1] * sv * BP_L + BP_V[1] * w];
const bpPolys = k => (BP_SHAPES[k] || []).map(poly => poly.map(bpPt));
function inPoly(x, y, poly) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
function rollOpt(k, r) {
  const o = OPTS[k], t = Math.random();
  const v = (o.lo + (o.hi - o.lo) * t) * (1 + 0.15 * r);
  return { k, v: +v.toPrecision(3), t: +t.toFixed(2) };
}
const DBG_OPTS = [];
function rollOpts(r, bp) {
  const out = [], used = new Set();
  const bpo = bp && BLUEPRINTS[bp] && BLUEPRINTS[bp].opt;
  if (bpo) { out.push({ ...rollOpt(bpo, r), bp: true }); used.add(bpo); }
  while (DBG_OPTS.length) { const k = DBG_OPTS.shift(); if (!used.has(k)) { out.push(rollOpt(k, r)); used.add(k); } } // 스크린샷 연출용 (debug 전용)
  const rareMul = bp === 'free' ? 2 : 1;
  // 도면 무기는 확정 옵션 1개 + 기본 개수, 자유 그림은 기본 개수 (대신 희귀 옵션 2배)
  while (out.length < OPT_COUNT[r] + (bpo ? 1 : 0)) {
    const pool = Object.entries(OPTS).filter(([k]) => !used.has(k));
    let x = Math.random() * pool.reduce((a, [, o]) => a + o.w * (o.rare ? rareMul : 1), 0);
    for (const [k, o] of pool) { x -= o.w * (o.rare ? rareMul : 1); if (x <= 0) { out.push(rollOpt(k, r)); used.add(k); break; } }
  }
  return out;
}
const optPts = o => Math.round((40 + 160 * o.t) * (OPTS[o.k].rare ? 1.8 : 1) * (1 + 0.3 * (o.v / OPTS[o.k].hi)));
const optText = o => `${OPTS[o.k].n} +${pct(o.v)}`;
// 장비 가치: 능력치·등급·그림 점수·옵션을 한 숫자로 (갤러리 무기 대회 순위 기준)
function itemValue(it) {
  const base = Math.round(it.lvl * 24 * RAR[it.r].m * (0.5 + it.q) * plusMul(it));
  return base + (it.opts || []).reduce((a, o) => a + optPts(o), 0);
}
function bestWeapon() { return S.items.filter(i => i.slot === 'weapon').sort((a, b) => itemValue(b) - itemValue(a))[0] || null; }
function optBonus(it, m) { for (const o of it.opts || []) m[o.k] = (m[o.k] || 0) + o.v; }

function itemLines(it) {
  const rm = RAR[it.r].m, main = itemMain(it), L = [];
  if (it.slot === 'weapon') L.push(`공격력 x${main.toFixed(2)}`);
  else if (it.slot === 'pet') L.push(`펫 공격 ${pct(petMult(it))} / ${PET_RATE}초`);
  else L.push(`체력 x${main.toFixed(2)}`);
  if (it.slot === 'hat') L.push(`치명타 확률 +${pct(0.01 * rm)}`);
  if (it.slot === 'armor') L.push(`체력 재생 +${pct(0.002 * rm)}/초`);
  const el = COLORS[it.el];
  const ev = [`공격력 x${(1 + 0.1 * rm).toFixed(2)}`, `치명타 피해 +${pct(0.2 * rm)}`, `공격 속도 +${pct(0.04 * rm)}`,
    `골드 획득 +${pct(0.1 * rm)}`, `치명타 확률 +${pct(0.015 * rm)}`, `스킬 피해 +${pct(0.2 * rm)}`][it.el];
  L.push(`[${el.el}] ${ev}`);
  for (const o of it.opts || []) L.push(`${OPTS[o.k].rare ? '<span class="otag rare">희귀</span>' : ''}${optText(o)}`);
  L.push(`장비 가치 ${fmt(itemValue(it))}${it.bp && it.bp !== 'free' ? ` · ${BLUEPRINTS[it.bp].n} 도면` : ''}`);
  L.push(`아이템 레벨 ${it.lvl}`);
  if (it.plus) L.push(`강화 +${it.plus}${plusTier(it.plus) ? ` 「${PLUS_TIERS[plusTier(it.plus) - 1].n}」` : ''} · 주 능력치 +${Math.round(it.plus * PLUS_STEP * 100)}%`);
  L.push(`그림 점수 ${Math.round(it.q * 100)}점`);
  return L;
}

// 색 세트: 같은 속성(색) 장비 3개/4개 장착 시 보너스
const SET_B = [
  { d: ['공격력 x1.2', '공격력 x1.5'], f: (m, t) => { m.atk *= [1.2, 1.5][t]; } },
  { d: ['치명타 피해 +50%', '치명타 피해 +120%'], f: (m, t) => { m.cd += [0.5, 1.2][t]; } },
  { d: ['공격 속도 +10%', '공격 속도 +25%'], f: (m, t) => { m.spd += [0.1, 0.25][t]; } },
  { d: ['골드 +30%', '골드 +80%'], f: (m, t) => { m.gold += [0.3, 0.8][t]; } },
  { d: ['치명타 확률 +5%', '치명타 확률 +12%'], f: (m, t) => { m.crit += [0.05, 0.12][t]; } },
  { d: ['스킬 피해 +40%', '스킬 피해 +100%'], f: (m, t) => { m.skill += [0.4, 1][t]; } },
];
function setInfo() {
  const cnt = COLORS.map(() => 0);
  for (const k of SLOT_KEYS) { const it = getItem(S.eq[k]); if (it) cnt[it.el]++; }
  const el = cnt.indexOf(Math.max(...cnt)), n = cnt[el];
  return { cnt, el, n, tier: n >= 4 ? 1 : n >= 3 ? 0 : -1 };
}
let lastSetKey = null;
let ST = null;
const dirty = () => { ST = null; };
function st() {
  if (ST) return ST;
  const L = S.lv, pm = 1 + 0.1 * S.marks;
  const m = { atk: 1, hp: 1, crit: 0, cd: 0, spd: 0, gold: 0, regen: 0, skill: 0, atkPct: 0, hpPct: 0, boss: 0, fire: 0, leech: 0, dodge: 0 };
  for (const slot of SLOT_KEYS) {
    const it = getItem(S.eq[slot]);
    if (!it) continue;
    const rm = RAR[it.r].m, main = itemMain(it);
    if (slot === 'weapon') m.atk *= main; else if (slot !== 'pet') m.hp *= main;
    if (slot === 'hat') m.crit += 0.01 * rm;
    if (slot === 'armor') m.regen += 0.002 * rm;
    elemBonus(it, m); optBonus(it, m);
  }
  m.atk *= 1 + m.atkPct; m.hp *= 1 + m.hpPct;
  const si = setInfo();
  if (si.tier >= 0) SET_B[si.el].f(m, si.tier);
  const setKey = si.tier >= 0 ? si.el + ':' + si.tier : '';
  if (setKey && setKey !== lastSetKey && lastSetKey !== null && lastSetKey !== undefined) setTimeout(() => toast(`🎨 ${COLORS[si.el].name} 세트 ${si.n}개! ${SET_B[si.el].d[si.tier]}`), 0);
  lastSetKey = setKey;
  const cx = codexBonus();
  const maxHp = hpAt(L.hp) * pm * m.hp * (1 + cx.hp) * lvMul();
  ST = {
    atk: atkAt(L.atk) * pm * m.atk * (1 + cx.atk) * lvMul(),
    maxHp,
    regen: maxHp * (0.01 + 0.002 * L.regen + m.regen),
    aps: Math.min(5, (1 + 0.03 * L.spd) * (1 + m.spd)),
    crit: Math.min(1, 0.05 + 0.005 * L.crit + m.crit),
    cd: 1.5 + 0.1 * L.cd + m.cd,
    goldMul: (1 + 0.05 * L.gold) * pm * (1 + m.gold) * (1 + cx.gold),
    skill: 1 + m.skill,
    boss: m.boss, fire: m.fire, leech: m.leech, dodge: Math.min(0.5, m.dodge),
  };
  ST.power = ST.atk * ST.aps * (1 + ST.crit * (ST.cd - 1));
  const pet = getItem(S.eq.pet);
  // 전투력: 초당 피해 ×10 + 최대 체력 (+ 펫 초당 피해 ×10)
  ST.cp = Math.floor(ST.power * 10 + maxHp + (pet ? ST.atk * petMult(pet) / PET_RATE * 10 : 0));
  return ST;
}
const boostOn = () => S.boostUntil > Date.now();
const goldGain = base => base * st().goldMul * (boostOn() ? 2 : 1) * (typeof B !== 'undefined' && B.feverT > 0 ? 2 : 1);

// ───────────────────────── 던전 ─────────────────────────
const DUNGEONS = {
  gold: { n: '황금 저금통', ic: 'piggy', unlock: 5, time: 30, tc: '#fff4c2', desc: '30초 동안 저금통을 두드려 골드를 쏟아내요. 공격력이 높을수록 많이!' },
  ink: { n: '잉크 샘', ic: 'ink', unlock: 5, time: 30, tc: '#e3edff', desc: '30초 동안 잉크 방울을 잡아 잉크를 모아요. (최대 30개)' },
};
const DG_TICKETS = 2, INK_DG_MAX = 30;
// 난이도·보상은 이번 회차 최고 스테이지 기준 (환생 직후에도 공정하게)
const dgLevel = () => Math.max(1, S.maxStage);
function dgState() {
  const d = new Date().toDateString();
  if (S.dg.day !== d) S.dg = { day: d, gold: DG_TICKETS, ink: DG_TICKETS, adGold: false, adInk: false };
  return S.dg;
}
function enterDungeon(type, viaAd) {
  const D0 = DUNGEONS[type], st0 = dgState();
  if (S.best < D0.unlock) return toast(`스테이지 ${D0.unlock}에서 열려요`);
  if (B.mode === 'dungeon' || B.hero.dead > 0) return toast('지금은 입장할 수 없어요');
  if (!viaAd) { if (st0[type] <= 0) return toast('오늘 입장권을 다 썼어요'); st0[type]--; }
  else st0[type === 'gold' ? 'adGold' : 'adInk'] = true;
  B.mode = 'dungeon';
  B.dg = { type, t: D0.time, dmg: 0, kills: 0, hits: 0 };
  B.enemies = []; B.bossOn = false; B.spawnT = 0.4; B.shots = []; B.ally = null;
  heroFull(); track('dungeon'); save();
  stamp(D0.n, '#ff9f43', '30초!');
  AU.sfx.boss();
  $('#app').classList.add('panel-closed');
  updateStageUI(); updateTop();
}
function endDungeon() {
  const g = B.dg; if (!g) return;
  B.mode = 'stage'; B.dg = null;
  B.enemies = []; B.shots = []; B.spawnT = 1.2;
  if (B.hero.dead <= 0) heroFull();
  let html;
  if (g.type === 'gold') {
    const gold = goldGain(gk(dgLevel())) * (g.dmg / mHP(dgLevel())) * 4;
    S.gold += gold;
    html = `<div class="big-num">${ic('gold')}+${fmt(gold)}</div><p class="muted">준 피해 ${fmt(g.dmg)}</p>`;
  } else html = `<div class="big-num">${ic('ink')}+${g.kills}</div><p class="muted">잉크 방울 ${g.kills}개 처치</p>`;
  save(); AU.sfx.clear(); updateStageUI();
  openModal(`<div class="card-reveal"><h2 style="justify-content:center">${ic(DUNGEONS[g.type].ic)}${DUNGEONS[g.type].n} 결과</h2>${html}</div>
    <div class="actions"><button data-a="ok" class="btn-yellow">확인</button></div>`, { ok() { closeModal(); if (curTab === 'dungeon') renderDungeon(); } });
}
function renderDungeon() {
  const st0 = dgState();
  $('#dungeon-list').innerHTML = Object.entries(DUNGEONS).map(([k, d]) => {
    const lock = S.best < d.unlock, left = st0[k], adUsed = st0[k === 'gold' ? 'adGold' : 'adInk'];
    const btn = lock ? `<button class="buy no" disabled>스테이지 ${d.unlock}<small>해금</small></button>`
      : left > 0 ? `<button class="buy cta" data-dg="${k}">입장<small>${left}/${DG_TICKETS}</small></button>`
      : !adUsed ? `<button class="buy" data-dg-ad="${k}">${ic('play')}추가 입장</button>`
      : `<button class="buy no" disabled>내일 또!</button>`;
    return `<div class="row"><div class="ic-tile" style="--c:${lock ? '#e4e7ef' : d.tc}">${ic(lock ? 'lock' : d.ic)}</div>
      <div class="info"><div class="t">${d.n}</div><div class="d">${d.desc}</div></div>${btn}</div>`;
  }).join('') + '<p class="muted" style="margin-left:26px">입장권은 매일 자정에 2장씩 채워져요.</p>';
  $$('[data-dg]').forEach(b => b.addEventListener('click', () => { enterDungeon(b.dataset.dg, false); renderDungeon(); }));
  $$('[data-dg-ad]').forEach(b => b.addEventListener('click', async () => {
    if (await Ads.rewarded(`${DUNGEONS[b.dataset.dgAd].n} 추가 입장`)) { enterDungeon(b.dataset.dgAd, true); renderDungeon(); }
  }));
}

// ───────────────────────── 전투 ─────────────────────────
const A = window.NMArt;
const cv = $('#cv'), ctx = cv.getContext('2d');
let W = 0, H = 0, K = 1, G = 0, HX = 0, DPR = 1;
let goldTarget = { x: 40, y: 20 };
function resize() {
  const r = $('#battle').getBoundingClientRect();
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = r.width; H = r.height;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  K = Math.min(H / 245, W / 270);
  G = H * 0.8; HX = W * 0.25;
  const g = $('#r-gold').getBoundingClientRect();
  goldTarget = { x: g.left - r.left + 16, y: g.top - r.top + g.height / 2 };
}
window.addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(() => resize()).observe($('#battle'));

const B = {
  enemies: [], floaters: [], parts: [], fx: [], coins: [],
  hero: { hp: 1, atkT: 0, swing: 0, swingDur: 0.2, dead: 0, flash: 0, ph: 0 },
  bossOn: false, bossT: 0, bg: 0, walking: false, spawnT: 0.5,
  cd: Object.fromEntries(SKILLS.map(s => [s.id, 0])),
  buff: 0, rush: null, shake: 0, t: 0, hitStop: 0, petT: 0.6, shots: [], mode: 'stage', dg: null, plane: null, planeT: 45, fever: 0, feverT: 0, lastTap: 0,
};
function heroFull() { B.hero.hp = st().maxHp; }
function petPos() { return { x: HX - 46 * K, y: G - 92 * K + Math.sin(B.t * 3) * 6 * K }; }

function monsterType(s) { return Math.floor((s - 1) / 5) % 6; }
function newEnemy(x, s, boss) {
  return {
    x, hp: mHP(s) * (boss ? 10 : 1), max: mHP(s) * (boss ? 10 : 1), atk: mATK(s) * (boss ? 2.5 : 1), boss,
    type: monsterType(s), seed: Math.random() * 1e6 | 0, r: boss ? 36 : 20, hitT: 0, atkT: boss ? 1.2 : rand(0.4, 1),
    lunge: 0, die: 0, kb: 0, moving: true, erased: s > 70, bossId: boss && windBoss(s) ? 7 : undefined,
    chief: boss && chiefStage(s), captain: boss && !chiefStage(s),
  };
}
function spawnGroup() {
  if (B.mode === 'dungeon') {
    const b = dgLevel();
    if (B.dg.type === 'gold') {
      const e = newEnemy(W + 40 * K, b, false);
      Object.assign(e, { type: 6, r: 42, hp: 1e300, max: 1e300, atk: mATK(b) * 0.3, piggy: true, noBar: true });
      B.enemies.push(e);
    } else for (let i = 0; i < 3; i++) {
      const e = newEnemy(W + 30 * K + i * 40 * K, b, false);
      Object.assign(e, { type: 0, hp: mHP(b) * 0.5, max: mHP(b) * 0.5, atk: mATK(b) * 0.4, dg: true });
      B.enemies.push(e);
    }
    return;
  }
  const s = S.stage;
  if (!S.farming && S.kills >= KILLS_PER_STAGE) return spawnBoss();
  const left = S.farming ? 3 : KILLS_PER_STAGE - S.kills;
  const n = Math.min(1 + Math.floor(Math.random() * 3), left);
  for (let i = 0; i < n; i++) {
    const e = newEnemy(W + 30 * K + i * 44 * K, s, false);
    if (s >= 3 && Math.random() < 0.05) Object.assign(e, { elite: true, hp: e.hp * 3, max: e.max * 3 });
    B.enemies.push(e);
  }
}
const windBoss = s => s > 70 && s % 10 === 0; // 스테이지 80, 90 …: 지우개 바람
const chiefStage = s => s % 10 === 0; // 챕터의 마지막 스테이지에만 챕터 보스(또는 지우개 바람)
function bossName(s) { return windBoss(s) ? '지우개 바람' : chiefStage(s) ? A.BOSS_NAMES[(chapterNo(s) - 1) % A.BOSS_NAMES.length] : `${A.MON[monsterType(s)].n} 대장`; }
function spawnBoss() {
  const s = S.stage;
  B.bossOn = true; B.bossT = BOSS_TIME;
  B.enemies.push(newEnemy(W + 50 * K, s, true));
  stamp('BOSS!', '#ff5a5f', bossName(s));
  if (s % 10 === 0 && s <= 70) sayNow(bossName(s), STORY.ch[chapterNo(s) - 1].bossIn);
  else if (windBoss(s)) sayNow('지우개 바람', STORY.windBoss[Math.min(STORY.windBoss.length - 1, Math.floor((s - 80) / 10))]);
  AU.sfx.boss(); vib(40);
  updateStageUI();
}
function challengeBoss() {
  if (B.mode === 'dungeon') return;
  S.farming = false; S.kills = KILLS_PER_STAGE;
  B.enemies = []; B.bossOn = false; B.spawnT = 0.3;
  heroFull(); updateStageUI();
}

function floater(x, y, text, color = '#232a4d', size = 16) {
  B.floaters.push({ x, y, text, color, size, life: 0.85, max: 0.85, vy: -55 * K, vx: rand(-12, 12) * K });
}
function splat(x, y, color, n = 6) {
  for (let i = 0; i < n; i++) B.parts.push({ x, y, vx: rand(-130, 130) * K / 1.6, vy: rand(-200, -40) * K / 1.6, life: rand(0.3, 0.6), color, r: rand(1.5, 4) * K / 1.4 });
}
function fx(o) { B.fx.push({ max: o.life, ...o }); }
function stamp(text, color, sub) {
  B.fx = B.fx.filter(f => f.type !== 'stamp');
  fx({ type: 'stamp', text, color, sub, x: W * 0.55, y: H * 0.4, size: 30, life: 1.3 });
}

function dealDamage(e, mult = 1, skill = false, fromPet = false) {
  const t = st();
  const crit = Math.random() < t.crit;
  let dmg = t.atk * mult * (crit ? t.cd : 1) * (B.buff > 0 ? 1.5 : 1) * (skill ? t.skill : 1) * (e.stun > 0 ? 1.5 : 1) * allyBonus() * (e.boss ? 1 + t.boss : 1);
  const fire = t.fire > 0 ? dmg * t.fire : 0;
  dmg += fire;
  if (t.leech > 0 && B.hero.dead <= 0) B.hero.hp = Math.min(t.maxHp, B.hero.hp + dmg * t.leech);
  if (e.piggy) {
    B.dg.dmg += dmg; B.dg.hits++;
    if (B.dg.hits % 2 === 0) B.coins.push({ x: e.x, y: G - e.r * K * 1.6, vx: rand(-90, 40) * K / 1.6, vy: rand(-240, -150) * K / 1.6, t: 0, delay: 0.3 });
  } else e.hp -= dmg;
  e.hitT = 0.1; e.kb = Math.min(1.4, (e.kb || 0) + (crit ? 1 : 0.55) * (e.boss ? 0.35 : 1));
  const cy = G - (e.r + (e.type === 3 ? 22 : 0)) * K;
  if (!fromPet) fx({ type: 'slash', x: e.x - e.r * K * 0.2, y: cy, crit, life: 0.16 });
  fx({ type: 'burst', x: e.x - e.r * K * 0.5 + rand(-6, 6), y: cy + rand(-10, 10), crit, rot: Math.random() * 3, seed: Math.random() * 99 | 0, life: 0.14 });
  floater(e.x + rand(-10, 10), cy - e.r * K - 6 * K, fmt(dmg) + (crit ? '!' : ''), crit ? '#ff5a3d' : '#ffffff', crit ? 24 : 16);
  if (fire && Math.random() < 0.35) { floater(e.x + rand(4, 18), cy - e.r * K + 10 * K, fmt(fire), '#ff8a3d', 13); splat(e.x, cy, '#ff8a3d', 3); }
  splat(e.x - e.r * K * 0.5, cy, crit ? '#ff5a5f' : A.MON[e.type].c, crit ? 9 : 5);
  if (crit) { B.hitStop = 0.045; B.shake = Math.max(B.shake, 0.12); }
  Snd.hit(crit);
  if (e.hp <= 0 && !e.die) killEnemy(e);
}
function killEnemy(e) {
  e.die = 0.35;
  if (e.dg) {
    if (B.dg && B.dg.kills < INK_DG_MAX) { B.dg.kills++; S.ink++; floater(e.x, G - 80 * K, '+1 잉크', '#4c8dff', 17); }
    fx({ type: 'ring', x: e.x, y: G - e.r * K, r: e.r * 2.4, color: '#4c8dff', life: 0.3 });
    AU.sfx.coin();
    return;
  }
  const g = goldGain(gk(S.stage) * (e.boss ? 8 : e.elite ? 6 : 1));
  S.gold += g; S.stats.kills++; track('kills'); codexKill(e);
  gainExp((1 + S.stage * 1.2) * (e.boss ? 10 : e.elite ? 3 : 1));
  if (e.elite) { floater(e.x, G - 110 * K, '황금 낙서!', '#ffb300', 20); S.gems += 2; }
  const n = e.boss ? 14 : e.elite ? 10 : 4;
  for (let i = 0; i < n; i++) B.coins.push({ x: e.x, y: G - e.r * K, vx: rand(-110, 60) * K / 1.6, vy: rand(-260, -140) * K / 1.6, t: 0, delay: 0.35 + i * 0.03 });
  fx({ type: 'ring', x: e.x, y: G - e.r * K, r: e.r * 2.4, color: A.MON[e.type].c, life: 0.3 });
  if (!e.boss && Math.random() < 0.04) { S.ink++; floater(e.x, G - 95 * K, '+1 잉크', '#4c8dff', 15); }
  Snd.coin();
  if (e.boss) { track('boss'); bossWin(); }
  else if (!S.farming) S.kills++;
  updateStageUI();
}
function gainExp(n) {
  S.exp += n;
  let up = 0;
  while (S.exp >= expNeed(S.hlv)) { S.exp -= expNeed(S.hlv); S.hlv++; up++; }
  if (!up) return;
  dirty(); heroFull();
  floater(Math.max(HX, 70 * K), G - 128 * K, `LEVEL UP! Lv.${S.hlv}`, '#ffb300', 15);
  fx({ type: 'ring', x: HX, y: G - 50 * K, r: 110, color: '#ffd23f', life: 0.5 });
  for (let i = 0; i < 12; i++) B.parts.push({ x: HX + rand(-30, 30) * K, y: G - rand(10, 110) * K, vx: rand(-40, 40) * K, vy: rand(-260, -120) * K, life: rand(0.5, 0.9), color: '#ffd23f', r: rand(2, 4) * K });
  AU.sfx.levelUp(); vib(15);
}
function bossWin() {
  B.bossOn = false;
  const first = S.stage >= S.maxStage;
  if (S.stage % 10 === 0 && S.stage <= 70) sayNow(bossName(S.stage), STORY.ch[chapterNo(S.stage) - 1].bossOut);
  S.stage++;
  S.kills = 0;
  let ink = 2, gems = 0;
  if (S.rebirths && S.stage > S.best && !B.newPageSaid) { B.newPageSaid = true; say('노트맨', '여기부터는 처음 그리는 페이지야! 최고 기록 경신!'); }
  if (first) { S.maxStage = S.stage; S.best = Math.max(S.best, S.stage); ink += 2; gems = S.stage % 10 === 1 ? 30 : 5; }
  S.ink += ink; S.gems += gems;
  if (S.stage % 10 === 1) stamp(`${chapterNo(S.stage)}장`, '#4c8dff', A.theme(chapterNo(S.stage) - 1).n);
  else stamp('CLEAR!', '#3ccf7a', `잉크 +${ink}${gems ? ` · 보석 +${gems}` : ''}`);
  AU.sfx.clear();
  if (S.best === S.stage && SKILLS.some(s => s.unlock === S.stage)) { const sk = SKILLS.find(s => s.unlock === S.stage); toast(`✨ 새 스킬: ${sk.n}!`); renderSkills(); }
  if (S.stage === REBIRTH_STAGE && first) toast('📖 환생이 해금됐어요!');
  vib(30);
  heroFull();
  storyOnStage();
  save();
}
function heroDie() {
  B.hero.dead = 1.6;
  if (B.mode === 'dungeon') { AU.sfx.fail(); endDungeon(); return; }
  if (B.bossOn) { S.farming = true; toast('보스에게 졌어요… 더 강해져서 다시 도전!'); }
  else toast('쓰러졌어요… 스테이지를 다시 시작해요');
  B.bossOn = false; S.kills = 0;
  AU.sfx.fail(); vib([30, 40, 30]);
  updateStageUI();
}

function castSkill(id, manual) {
  const sk = SKILLS.find(s => s.id === id);
  if (S.best < sk.unlock) { if (manual) toast(`스테이지 ${sk.unlock}에서 해금돼요`); return; }
  if (B.cd[id] > 0 || B.hero.dead > 0) return;
  const f0 = frontEnemy();
  // 공격 스킬은 적이 사거리 안에 들어왔을 때만 (멀리 있는 적에게 헛치지 않게)
  const front = f0 && f0.x - HX < 90 * K + Math.max(0, f0.r - 20) * 1.4 * K ? f0 : null;
  if (!front && id !== 'heal') { if (manual) toast('적이 가까이 오면 쓸 수 있어요'); return; }
  const lv = S.skLv[id] || 0;
  if (id === 'rush') { if (!front) return; B.rush = { n: 5, t: 0, mult: skillPow.rush(lv) }; }
  if (id === 'erase') {
    const list = B.enemies.filter(e => !e.die && e.x < W - 20 * K);
    if (!list.length) return;
    B.shake = 0.35;
    fx({ type: 'ring', x: HX + 80 * K, y: G - 40 * K, r: 180, color: '#ff9ec4', life: 0.45 });
    list.forEach(e => { splat(e.x, G - 30 * K, '#ff9ec4', 14); dealDamage(e, skillPow.erase(lv), true); });
  }
  if (id === 'hl') { if (!front) return; B.buff = skillPow.hl(lv); fx({ type: 'ring', x: HX, y: G - 45 * K, r: 90, color: '#fff05a', life: 0.4 }); }
  if (id === 'heal') {
    if (B.hero.hp >= st().maxHp * (manual ? 0.999 : 0.5)) return;
    B.hero.hp = Math.min(st().maxHp, B.hero.hp + st().maxHp * skillPow.heal(lv));
    floater(HX, G - 100 * K, '+' + pct(skillPow.heal(lv)), '#3ccf7a', 20);
    fx({ type: 'ring', x: HX, y: G - 45 * K, r: 80, color: '#3ccf7a', life: 0.4 });
  }
  B.cd[id] = sk.cd;
  track('skill');
  (id === 'erase' ? AU.sfx.erase : id === 'heal' ? AU.sfx.heal : AU.sfx.skill)();
}
// 보스 패턴: 6초마다 1.2초 예고 후 강타(3배 피해). 예고 중 3번 탭하면 2초 스턴 + 받는 피해 1.5배
const BOSS_TELE = 1.2, BOSS_TAPS = 3;
function bossPattern(e, dt) {
  const h = B.hero;
  if (e.stun > 0) { e.stun -= dt; return false; }
  if (e.tele > 0) {
    e.tele -= dt;
    if (e.tele <= 0) {
      const d = e.atk * 3;
      h.hp -= d; h.flash = 0.3; e.lunge = 1.6; B.shake = 0.4;
      floater(HX - 10 * K, G - 110 * K, '-' + fmt(d), '#ff3b45', 22);
      AU.sfx.boss(); vib(60);
      e.patT = 6;
      if (h.hp <= 0) { h.hp = 0; heroDie(); return true; }
    }
    return false;
  }
  e.patT = (e.patT ?? 4) - dt;
  if (e.patT <= 0) {
    e.tele = BOSS_TELE; e.taps = 0;
    floater(e.x, G - (e.r * 2.6 + 30) * K, S.stats.stuns ? '탭!탭!탭!' : '톡톡 탭해서 막기!', '#ff3b45', 17);
    AU.sfx.hurt();
  }
  return false;
}
function bossTap(e) {
  if (!(e.tele > 0)) return;
  e.taps++;
  floater(e.x + rand(-14, 14), G - (e.r * 2.2) * K, '!'.repeat(Math.min(3, e.taps)), '#ffb300', 20);
  if (e.taps >= BOSS_TAPS) {
    e.tele = 0; e.stun = 2; e.patT = 6;
    S.stats.stuns = (S.stats.stuns || 0) + 1; track('stun');
    stamp('스턴!', '#4c8dff', '보스가 2초간 기절 · 받는 피해 x1.5');
    AU.sfx.erase(); vib([20, 20, 40]);
  }
}
function frontEnemy() {
  let f = null;
  for (const e of B.enemies) if (!e.die && (!f || e.x < f.x)) f = e;
  return f;
}

// 이미 그린 페이지 빨리 넘기기: 환생 뒤 최고 기록보다 한참 아래 스테이지는 게임 시간을 2~4배로 돌린다.
// 힘이 수십 배여도 스테이지는 몬스터가 나오는 속도로만 넘어가서, 환생 뒤 시간의 75~80%가 이미 깬 곳 반복이었다.
function replaySpeed() {
  if (!S.rebirths || B.mode !== 'stage' || B.hero.dead > 0 || S.stage >= S.best) return 1; // 새 페이지(최고 기록 이후)는 보통 속도
  const r = S.stage / S.best, top = perkOn('ff4') ? 4 : 3;
  return r < 0.7 ? top : r < 0.9 ? top - 1 : 2; // 최고 기록 바로 앞(사냥하며 힘을 모으는 구간 포함)도 2배
}
// 실제 시간으로 도는 것(종이비행기·동료 방문·자동 성장)은 한 번, 전투는 빨리 넘기기 배수만큼
function update(dt) {
  tickPlane(dt);
  if (B.hero.dead <= 0) tickAlly(dt);
  B.agT = (B.agT || 0) + dt;
  if (B.agT >= 0.5) { B.agT = 0; autoGrow(); }
  const n = replaySpeed();
  if (n > 1 && !(B.ff > 1) && !B.ffSaid) { B.ffSaid = true; say('노트맨', '이미 그린 페이지는 휘리릭 넘길게!'); }
  B.ff = n;
  for (let i = 0; i < n; i++) step(dt);
}
function step(dt) {
  B.t += dt;
  tickFx(dt);
  if (B.hitStop > 0) { B.hitStop -= dt; return; }
  const t = st(), h = B.hero;
  h.flash = Math.max(0, h.flash - dt);
  B.shake = Math.max(0, B.shake - dt);
  for (const k in B.cd) B.cd[k] = Math.max(0, B.cd[k] - dt);
  B.buff = Math.max(0, B.buff - dt);

  if (h.dead > 0) {
    h.dead -= dt;
    B.enemies.forEach(e => { e.x += 160 * K * dt; });
    if (h.dead <= 0) { B.enemies = []; heroFull(); B.spawnT = 0.4; }
    return;
  }
  h.hp = Math.min(t.maxHp, h.hp + t.regen * dt);

  if (!B.enemies.length) { B.spawnT -= dt; if (B.spawnT <= 0) { spawnGroup(); B.spawnT = 0.5; } }

  // 적 이동 / 공격
  const alive = B.enemies.filter(e => !e.die).sort((a, b) => a.x - b.x);
  let slotX = HX + 40 * K;
  B.walking = !alive.length || alive[0].x > HX + 95 * K;
  for (const e of alive) {
    const big = Math.max(0, e.r - 20) * 1.9 * K; // 큰 적은 몸 크기만큼 뒤에 선다 (도트 보스는 가시·날개가 넓다)
    const target = slotX + big;
    slotX = Math.max(slotX, e.x) + 42 * K + big * 2;
    e.kb = Math.max(0, e.kb - dt * 5);
    e.moving = e.x > target + 1;
    if (e.moving) e.x = Math.max(target, e.x - (B.walking ? 180 : 115) * K * dt);
    e.lunge = Math.max(0, e.lunge - dt * 4);
    if (e.boss && !e.moving && bossPattern(e, dt)) return;
    if (!e.moving && e.x < HX + 120 * K && !(e.stun > 0)) {
      e.atkT -= dt;
      if (e.atkT <= 0) {
        e.atkT = e.boss ? 1.2 : 1;
        e.lunge = 1;
        if (t.dodge > 0 && Math.random() < t.dodge) { floater(HX - 10 * K, G - 100 * K, '회피!', '#4c8dff', 15); continue; }
        h.hp -= e.atk; h.flash = 0.15; AU.sfx.hurt();
        floater(HX - 10 * K, G - 100 * K, '-' + fmt(e.atk), '#ff5a5f', 14);
        if (e.boss) B.shake = Math.max(B.shake, 0.15);
        if (h.hp <= 0) { h.hp = 0; heroDie(); return; }
      }
    }
  }
  if (B.walking) { B.bg += 95 * K * dt; h.ph += dt * 11; }

  // 영웅 공격
  const front = alive[0];
  const aps = t.aps * (B.buff > 0 ? 2 : 1) * (B.feverT > 0 ? 1.6 : 1);
  h.swing = Math.max(0, h.swing - dt / h.swingDur);
  if (front && front.x - HX < 78 * K + Math.max(0, front.r - 20) * 1.4 * K) {
    h.atkT -= dt;
    if (h.atkT <= 0) {
      h.atkT = 1 / aps;
      h.swingDur = Math.min(0.22, 0.8 / aps);
      h.swing = 1;
      dealDamage(front);
    }
  } else h.atkT = Math.min(h.atkT, 0.15);

  // 펫: 잉크 구슬 발사
  const pet = getItem(S.eq.pet);
  if (pet && front && front.x < W - 10 * K) {
    B.petT -= dt;
    if (B.petT <= 0) {
      B.petT = PET_RATE / (B.buff > 0 ? 2 : 1);
      const p0 = petPos();
      B.shots.push({ x: p0.x + 20 * K, y: p0.y, sx: p0.x + 20 * K, sy: p0.y, target: front, t: 0, color: COLORS[pet.el].hex, mult: petMult(pet) });
      B.petKick = 1;
    }
  }
  B.petKick = Math.max(0, (B.petKick || 0) - dt * 5);
  B.shots.forEach(sh => {
    sh.t += dt / 0.28;
    const tx = sh.target.x, ty = G - (sh.target.r + (sh.target.type === 3 ? 22 : 0)) * K;
    sh.x = sh.sx + (tx - sh.sx) * sh.t; sh.y = sh.sy + (ty - sh.sy) * sh.t - Math.sin(sh.t * Math.PI) * 30 * K;
    if (sh.t >= 1) { sh.done = true; if (!sh.target.die && B.enemies.includes(sh.target)) dealDamage(sh.target, sh.mult, false, true); }
  });
  B.shots = B.shots.filter(sh => !sh.done);

  if (B.rush) {
    B.rush.t -= dt;
    if (B.rush.t <= 0) {
      const f = frontEnemy();
      if (!f || B.rush.n <= 0) B.rush = null;
      else { dealDamage(f, B.rush.mult || 2.5, true); h.swing = 1; h.swingDur = 0.09; B.rush.n--; B.rush.t = 0.1; }
    }
  }

  for (const sk of SKILLS) if (S.auto[sk.id] && B.cd[sk.id] <= 0 && S.best >= sk.unlock) castSkill(sk.id, false);

  if (B.mode === 'dungeon') { B.dg.t -= dt; if (B.dg.t <= 0) { endDungeon(); return; } }
  if (B.bossOn) {
    B.bossT -= dt;
    if (B.bossT <= 0) {
      B.bossOn = false; S.farming = true; S.kills = 0;
      B.enemies = []; B.spawnT = 0.6;
      stamp('TIME OVER', '#9aa3b5', '사냥하며 강해진 뒤 다시 도전!'); AU.sfx.fail();
      updateStageUI();
    }
  }

  B.enemies.forEach(e => { if (e.die) e.die -= dt; e.hitT = Math.max(0, e.hitT - dt); });
  B.enemies = B.enemies.filter(e => !e.die || e.die > 0);
}
function tickPlane(dt) {
  if (B.plane) {
    const p = B.plane;
    p.x += p.vx * dt; p.t += dt; p.y = p.y0 + Math.sin(p.t * 2.2) * 18 * K;
    if (p.x > W + 60 * K) B.plane = null;
  } else if (B.mode === 'stage' && !document.querySelector('.modal:not(.hidden)')) {
    B.planeT -= dt;
    if (B.planeT <= 0) { B.planeT = rand(75, 140); B.plane = { x: -50 * K, y0: H * rand(0.34, 0.46), y: 0, vx: W / 7, t: 0 }; AU.sfx.quest(); }
  }
}
function catchPlane() {
  B.plane = null; AU.sfx.coin(); vib(20);
  const lv = Math.max(1, S.maxStage);
  const pick = [
    { k: 'gold', v: goldGain(gk(lv)) * 40, t: '골드' },
    { k: 'ink', v: 5, t: '잉크' },
    { k: 'gems', v: 10, t: '보석' },
  ][Math.floor(Math.random() * 3)];
  const give = mul => { S[pick.k] += pick.v * mul; save(); closeModal(); AU.sfx.clear(); toast(`✈️ ${pick.t} +${fmt(pick.v * mul)}`); };
  openModal(`<div class="card-reveal"><h2 style="justify-content:center">${ic('boost')}황금 종이비행기!</h2>
    <div class="big-num">${ic(pick.k === 'gems' ? 'gem' : pick.k)}+${fmt(pick.v)}</div><p class="muted">광고를 보면 3배로 받을 수 있어요</p></div>
    <div class="actions"><button data-a="take">받기</button><button data-a="ad" class="btn-yellow">${ic('play')}3배 받기</button></div>`,
  { take: () => give(1), async ad() { if (await Ads.rewarded('종이비행기 보상 3배')) give(3); } });
}
// 화면 탭: 종이비행기 잡기, 아니면 탭 공격 + 피버 게이지
const FEVER_TIME = 8;
cv.addEventListener('pointerdown', ev => {
  const r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
  if (B.plane && Math.hypot(x - B.plane.x, y - B.plane.y) < 48 * K) return catchPlane();
  if (B.ally && Math.abs(x - B.ally.x) < 45 * K && y > G - 150 * K && y < G) { tapAlly(x, y); return; }
  tapAttack(x, y);
});
function tapAttack(x, y) {
  const now = performance.now();
  if (now - B.lastTap < 70 || B.hero.dead > 0) return;
  B.lastTap = now;
  splat(x, y, '#232a4d', 5);
  fx({ type: 'burst', x, y, crit: false, rot: Math.random() * 3, seed: Math.random() * 99 | 0, life: 0.12 });
  const f = frontEnemy();
  if (f && f.x < W) { if (f.boss) bossTap(f); dealDamage(f, 0.3, false, true); }
  if (B.feverT <= 0) {
    B.fever = Math.min(1, B.fever + 0.035);
    if (B.fever >= 1) startFever();
  }
  track('tap');
}
function startFever() {
  B.fever = 0; B.feverT = FEVER_TIME;
  stamp('FEVER!', '#ff9f43', `${FEVER_TIME}초간 공격 속도 x1.6 · 골드 x2`);
  AU.sfx.skill(); vib([20, 30, 20]);
  track('fever');
}
function tickFx(dt) {
  if (B.feverT > 0) B.feverT = Math.max(0, B.feverT - dt);
  else if (performance.now() - B.lastTap > 1500) B.fever = Math.max(0, B.fever - dt * 0.04);
  B.floaters.forEach(f => { f.life -= dt; f.y += f.vy * dt; f.x += f.vx * dt; f.vy *= 0.92; });
  B.floaters = B.floaters.filter(f => f.life > 0).slice(-40);
  B.parts.forEach(p => { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * K * dt; });
  B.parts = B.parts.filter(p => p.life > 0).slice(-150);
  B.fx.forEach(f => { f.life -= dt; });
  B.fx = B.fx.filter(f => f.life > 0);
  // 코인: 튀어올랐다가 골드 표시로 빨려 들어감
  let arrived = 0;
  B.coins.forEach(c => {
    c.t += dt;
    if (c.t < c.delay) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 700 * K * dt; if (c.y > G) { c.y = G; c.vy *= -0.4; } }
    else {
      const k = Math.min(1, (c.t - c.delay) * 3.2);
      c.x += (goldTarget.x - c.x) * k; c.y += (goldTarget.y - c.y) * k;
      if (Math.hypot(goldTarget.x - c.x, goldTarget.y - c.y) < 10) { c.done = true; arrived++; }
    }
  });
  B.coins = B.coins.filter(c => !c.done).slice(-60);
  if (arrived) bump('#res-gold');
}
function bump(sel) {
  const el = $(sel);
  el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
}

// ───────────────────────── 렌더링 ─────────────────────────
// 도트 화면: 세계·몬스터·노트맨을 같은 픽셀 격자(1칸 = ps)의 작은 화면에 그린 뒤 확대한다. 숫자와 UI는 선명하게 그 위에
let lo = null;
function render() {
  const ps = A.pxSize(K), lw = Math.ceil(W / ps), lh = Math.ceil(H / ps);
  if (!lo) lo = document.createElement('canvas');
  if (lo.width !== lw || lo.height !== lh) { lo.width = lw; lo.height = lh; }
  const c = lo.getContext('2d');
  c.setTransform(1 / ps, 0, 0, 1 / ps, 0, 0);
  if (B.shake > 0) c.translate(Math.round(rand(-5, 5) * B.shake * 6 / ps) * ps, Math.round(rand(-4, 4) * B.shake * 6 / ps) * ps);
  A.drawWorld(c, { W, H, G, K, bg: B.bg, chapterIdx: chapterNo(S.stage) - 1, t: B.t, erased: S.stage > 70 && B.mode !== 'dungeon' ? Math.ceil((S.stage - 70) / 10) : 0 });
  const chIdx = chapterNo(S.stage) - 1;
  B.enemies.slice().sort((a, b) => b.x - a.x).forEach(e => A.drawMonster(c, e, { G, K, t: B.t, heroX: HX, chapter: chIdx }));
  const h = B.hero, s = st();
  drawAlly(c);
  const petIm = itemImg(lookItem('pet'));
  if (petIm) { const p0 = petPos(); A.drawPet(c, petIm, p0.x, p0.y, K, B.t, B.petKick || 0); }
  A.drawHero(c, {
    x: HX, G, K, t: B.t, walking: B.walking && h.dead <= 0, ph: h.ph, swing: h.swing, dead: h.dead, flash: h.flash, buff: B.buff,
    imgs: lookImgs(), face: avatarImg(), tiers: lookTiers(),
    hpFrac: clamp(h.hp / s.maxHp, 0, 1), drawDefaultWeapon: A.drawPencil, setColor: (() => { const si = setInfo(); return si.tier >= 0 ? COLORS[si.el].hex : null; })(),
  });
  B.shots.forEach(sh => { c.fillStyle = sh.color; c.strokeStyle = A.INK; c.lineWidth = 2; c.beginPath(); c.arc(sh.x, sh.y, 5.5 * K, 0, 7); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(sh.x - 2 * K, sh.y - 2 * K, 1.6 * K, 0, 7); c.fill(); });
  B.fx.forEach(f => { if (f.type !== 'stamp') A.drawFx(c, f, K); });
  B.parts.forEach(p => { c.globalAlpha = clamp(p.life * 2.5, 0, 1); c.fillStyle = p.color; c.strokeStyle = A.INK; c.lineWidth = 1; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); c.stroke(); });
  c.globalAlpha = 1;
  B.coins.forEach(co => A.drawCoin(c, co.x, co.y, 6 * K, B.t + co.delay * 7));
  if (B.plane) A.drawPlane(c, B.plane.x, B.plane.y, K, B.t);
  if (S.stage > 70 && B.mode !== 'dungeon') { // 지우개 바람: 하얀 줄이 화면을 가로지르고, 깊이 갈수록 세진다
    const pw = A.pxSize(K), n = Math.min(14, 4 + Math.floor((S.stage - 70) / 2)); c.fillStyle = '#ffffff';
    for (let i = 0; i < n; i++) { const sp = 260 + (i % 4) * 90, y = Math.round(((i * 0.618) % 1) * G / pw) * pw, x = W - ((B.t * sp + i * 173) % (W + 160)), len = (10 + (i % 3) * 8) * pw; c.globalAlpha = 0.35 + (i % 3) * 0.15; c.fillRect(Math.round(x / pw) * pw, y, len, pw); }
    c.globalAlpha = Math.min(0.22, (S.stage - 70) * 0.02); c.fillRect(0, 0, W, H); c.globalAlpha = 1;
  }
  { const m = ctx; m.setTransform(DPR, 0, 0, DPR, 0, 0); m.imageSmoothingEnabled = false; m.drawImage(lo, 0, 0, lw * ps, lh * ps); }
  { const c = ctx;
  B.floaters.forEach(f => A.drawNumber(c, f, K));
  if (B.feverT > 0) { // 피버: 화면 테두리가 주황빛으로 일렁임
    const a = 0.35 + Math.sin(B.t * 10) * 0.12, g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(255,159,67,0)'); g.addColorStop(1, `rgba(255,140,40,${a})`);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  B.fx.forEach(f => { if (f.type === 'stamp') A.drawFx(c, f, K); });
  }
}

// ───────────────────────── UI: 상단 / 스테이지 ─────────────────────────
let cpShown = 0, cpBase = 0;
function updateCP() {
  const cp = st().cp;
  if (!cpShown) cpShown = cpBase = cp;
  cpShown += (cp - cpShown) * 0.3;
  if (Math.abs(cp - cpShown) < 1) cpShown = cp;
  $('#cp-val').textContent = fmt(cpShown);
  if (cp > cpBase * 1.005) {
    const up = $('#cp-up');
    up.textContent = '+' + fmt(cp - cpBase);
    up.classList.remove('show'); void up.offsetWidth; up.classList.add('show');
    $('#cp-pill').classList.remove('bump'); void $('#cp-pill').offsetWidth; $('#cp-pill').classList.add('bump');
  }
  if (cp > cpBase * 1.005 || cp < cpBase) cpBase = cp;
}
function updateTop() {
  const ffOn = B.ff > 1; // 빨리 넘기는 동안 스테이지 진행 막대 자리에 ▶▶×3
  $('#stage-badge').classList.toggle('ff', ffOn);
  if (ffOn) $('#ff-chip').textContent = '×' + B.ff;
  $('#hero-lv').textContent = S.hlv;
  $('#hero-chip').style.setProperty('--p', (S.exp / expNeed(S.hlv) * 100).toFixed(1) + '%');
  updateCP();
  const fv = $('#fever');
  fv.classList.toggle('on', B.feverT > 0);
  $('#fever-fill').style.width = (B.feverT > 0 ? B.feverT / FEVER_TIME : B.fever) * 100 + '%';
  $('#fever-t').textContent = B.feverT > 0 ? `FEVER ${Math.ceil(B.feverT)}` : B.fever > 0 ? 'FEVER' : '톡톡 탭!';
  AU.music.setBoss(B.bossOn || B.mode === 'dungeon');
  $('#r-gold').textContent = fmt(S.gold);
  $('#r-ink').textContent = fmt(S.ink);
  $('#r-gem').textContent = fmt(S.gems);
  const boss = B.bossOn && B.enemies.find(e => e.boss && !e.die);
  $('#boss-hud').classList.toggle('hidden', !boss && B.mode !== 'dungeon');
  if (!boss) $('#boss-hud').classList.remove('warn');
  if (B.mode === 'dungeon') {
    const g = B.dg, gold = g.type === 'gold';
    $('#boss-name').textContent = DUNGEONS[g.type].n;
    $('#boss-time').textContent = Math.ceil(g.t) + '초';
    $('#boss-timer-fill').style.width = (g.t / DUNGEONS[g.type].time * 100) + '%';
    $('#boss-hp-fill').style.width = (gold ? Math.min(100, g.dmg / (mHP(dgLevel()) * 30) * 100) : g.kills / INK_DG_MAX * 100) + '%';
    $('#boss-hp-text').textContent = gold ? `피해 ${fmt(g.dmg)}` : `잉크 ${g.kills} / ${INK_DG_MAX}`;
  } else if (boss) {
    const warn = boss.tele > 0, stunned = boss.stun > 0;
    $('#boss-hud').classList.toggle('warn', warn);
    $('#boss-name').textContent = warn ? `강타! 탭 3번으로 막기 (${boss.taps || 0}/3)` : stunned ? '스턴! 지금이 기회' : bossName(S.stage);
    $('#boss-hp-fill').style.width = clamp(boss.hp / boss.max * 100, 0, 100) + '%';
    $('#boss-hp-text').textContent = fmt(Math.max(0, boss.hp));
    $('#boss-timer-fill').style.width = (B.bossT / BOSS_TIME * 100) + '%';
    $('#boss-time').textContent = Math.ceil(B.bossT) + '초';
  }
  $$('.skill-btn').forEach(b => {
    const sk = SKILLS.find(s => s.id === b.dataset.id);
    b.querySelector('.cd').style.setProperty('--p', (B.cd[sk.id] / sk.cd * 100) + '%');
    b.classList.toggle('ready', B.cd[sk.id] <= 0);
  });
  $('#draw-cost').textContent = S.ink >= drawCost() ? `잉크 ${drawCost()}` : '잉크 부족';
}
function updateStageUI() {
  const ch = chapterNo(S.stage);
  AU.music.setChapter(ch - 1);
  $('#stage-label').textContent = `${ch}-${(S.stage - 1) % 10 + 1}`;
  $('#chapter-name').textContent = A.theme(ch - 1).n;
  const f = S.farming;
  $('#btn-boss').classList.toggle('hidden', !f || B.mode === 'dungeon');
  $('#stage-progress').classList.toggle('hidden', B.bossOn);
  $('#boss-name').textContent = bossName(S.stage);
  $('#stage-fill').style.width = f ? '100%' : (S.kills / KILLS_PER_STAGE * 100) + '%';
  $('#stage-text').textContent = f ? '반복 사냥 중' : `${S.kills} / ${KILLS_PER_STAGE}`;
}

// ───────────────────────── UI: 탭 ─────────────────────────
let curTab = 'grow';
$$('#tabs button').forEach(b => b.addEventListener('click', () => {
  const app = $('#app');
  if (b.dataset.tab === curTab) { app.classList.toggle('panel-closed'); return; }
  app.classList.remove('panel-closed');
  curTab = b.dataset.tab;
  $$('#tabs button').forEach(x => x.classList.toggle('on', x === b));
  $$('.tab').forEach(x => x.classList.toggle('on', x.id === 'tab-' + curTab));
  lastQuestKey = '';
  renderTab();
}));
function renderTab() {
  if (curTab === 'grow') renderUpg();
  if (curTab === 'gear') renderGear();
  if (curTab === 'skill') renderSkillTab();
  if (curTab === 'rebirth') renderRebirth();
  if (curTab === 'shop') renderShop();
  if (curTab === 'dungeon') renderDungeon();
  if (curTab === 'codex') renderCodex();
  if (curTab === 'gallery') renderGallery();
}

// 성장
let buyN = 1;
$$('.buy-mode button[data-n]').forEach(b => b.addEventListener('click', () => {
  buyN = b.dataset.n === 'max' ? 'max' : +b.dataset.n;
  $$('.buy-mode button[data-n]').forEach(x => x.classList.toggle('on', x === b));
  renderUpg();
}));
// 자동 성장 (환생 1회 선물): 0.5초마다 가장 싼 능력치부터 (공격·체력 우선, 한 번에 최대 30단계)
const AUTO_W = { atk: 1, hp: 1.15, spd: 1.6, crit: 1.7, cd: 1.9, regen: 2.6, gold: 3 };
function autoGrow() {
  if (!S.autoGrow || !perkOn('auto') || B.mode !== 'stage') return;
  const t0 = st(), wasMax = B.hero.hp >= t0.maxHp - 1e-9, oldMax = t0.maxHp;
  let n = 0;
  for (; n < 30; n++) {
    let best = null, bc = Infinity;
    for (const u of UPG) { const lv = S.lv[u.k]; if (u.max != null && lv >= u.max) continue; const c = u.cost(lv) * AUTO_W[u.k]; if (c < bc) { bc = c; best = u; } }
    if (!best || best.cost(S.lv[best.k]) > S.gold) break;
    S.gold -= best.cost(S.lv[best.k]); S.lv[best.k]++;
  }
  if (!n) return;
  track('upg', n); dirty();
  const nm = st().maxHp; B.hero.hp = wasMax ? nm : Math.min(nm, B.hero.hp + (nm - oldMax));
  if (curTab === 'grow') refreshUpg();
}
function syncAutoBtn() {
  const b = $('#auto-grow'); if (!b) return;
  b.classList.toggle('hidden', !perkOn('auto'));
  b.classList.toggle('on', !!S.autoGrow);
  b.title = S.autoGrow ? '자동 성장 켜짐 (누르면 끔)' : '자동 성장 꺼짐 (누르면 켬)';
}
$('#auto-grow').addEventListener('click', () => { S.autoGrow = S.autoGrow ? 0 : 1; syncAutoBtn(); save(); toast(S.autoGrow ? '⚙️ 자동 성장 켜짐' : '자동 성장 꺼짐'); });
function buyInfo(u) {
  const lv = S.lv[u.k];
  let n = 0, cost = 0;
  const lim = buyN === 'max' ? 5000 : buyN;
  while (n < lim && (u.max == null || lv + n < u.max)) {
    const c = u.cost(lv + n);
    if (buyN === 'max' && cost + c > S.gold) break;
    cost += c; n++;
  }
  if (buyN === 'max' && n === 0 && (u.max == null || lv < u.max)) { n = 1; cost = u.cost(lv); }
  return { n, cost, ok: n > 0 && cost <= S.gold };
}
function buy(u) {
  const b = buyInfo(u);
  if (!b.ok) return false;
  S.gold -= b.cost; S.lv[u.k] += b.n; track('upg', b.n);
  const wasMax = B.hero.hp >= st().maxHp - 1e-9;
  const oldMax = st().maxHp;
  dirty();
  if (u.k === 'hp') B.hero.hp += st().maxHp - oldMax;
  else if (wasMax) B.hero.hp = st().maxHp;
  AU.sfx.buy();
  if (!B.fx.some(f => f.type === 'ring' && f.up)) fx({ type: 'ring', up: true, x: HX, y: G - 45 * K, r: 70, color: '#3ccf7a', life: 0.35 });
  return true;
}
function renderUpg() {
  syncAutoBtn();
  const list = $('#upg-list');
  if (!list.children.length) {
    list.innerHTML = UPG.map(u => `
      <div class="row" data-k="${u.k}">
        <div class="ic-tile" style="--c:${u.tc}">${ic(u.ic)}</div>
        <div class="info"><div class="t">${u.n} <span class="lv"></span></div><div class="d"></div></div>
        <button class="buy"></button>
      </div>`).join('');
    lastQuestKey = '';
    list.querySelectorAll('.row').forEach(row => {
      const u = UPG.find(x => x.k === row.dataset.k), btn = row.querySelector('.buy');
      let tmr = null, iv = null;
      const stop = () => { clearTimeout(tmr); clearInterval(iv); tmr = iv = null; };
      btn.addEventListener('pointerdown', ev => {
        ev.preventDefault();
        if (!buy(u)) return;
        refreshUpg();
        tmr = setTimeout(() => { iv = setInterval(() => { if (!buy(u)) stop(); refreshUpg(); }, 70); }, 380);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(e => btn.addEventListener(e, stop));
    });
  }
  refreshUpg();
}
function refreshUpg() {
  $$('#upg-list .row').forEach(row => {
    const u = UPG.find(x => x.k === row.dataset.k), lv = S.lv[u.k], b = buyInfo(u);
    const maxed = u.max != null && lv >= u.max;
    row.querySelector('.lv').textContent = `Lv.${lv}${maxed ? ' (MAX)' : ''}`;
    row.querySelector('.d').innerHTML = maxed ? `<b>${u.val(lv)}</b>` : `<b>${u.val(lv)}</b> <span class="nx">→ ${u.val(lv + b.n)}</span>`; // 좁은 화면에서 값 중간(1.2%/초)이 끊기지 않게
    const btn = row.querySelector('.buy');
    btn.innerHTML = maxed ? 'MAX' : `+${b.n} 레벨<small>${ic('gold')}${fmt(b.cost)}</small>`;
    btn.disabled = maxed;
    btn.classList.toggle('no', !b.ok);
  });
}

// 장비
function renderAvatarCard() {
  $('#avatar-card').innerHTML = `<div class="av-face"><img class="px" src="${A.headIcon(avatarImg(), 80, myHair())}" alt=""></div>
    <div class="av-info"><b>내 노트맨</b><small>${S.avatar ? '직접 그린 얼굴' : '아직 기본 얼굴이에요'}</small></div>
    <div class="av-btns"><button class="buy cta" id="av-draw">${ic('draw')}${S.avatar ? '다시 그리기' : '얼굴 그리기'}</button>${perkOn('hair') ? `<button class="buy" id="av-hair">${ic('face')}머리 색</button>` : ''}</div>`;
  $('#av-draw').addEventListener('click', () => openDraw('face'));
  if ($('#av-hair')) $('#av-hair').addEventListener('click', openHair);
}
// 머리 색 고르기 (환생 6회 선물): 8가지를 내 얼굴 그대로 미리 보여 준다
function openHair() {
  const face = avatarImg();
  openModal(`<h2 style="justify-content:center">${ic('face')}머리 색</h2>
    <div class="hair-grid">${HAIRS.map((h, i) => `<button data-a="h${i}" class="hair-opt ${(S.hair || 0) === i ? 'on' : ''}"><img class="px" src="${A.headIcon(face, 64, h.sw)}" alt=""><span>${h.n}</span></button>`).join('')}</div>`,
  Object.fromEntries(HAIRS.map((h, i) => ['h' + i, () => { S.hair = i; save(); closeModal(); updateAvatarChip(); renderAvatarCard(); toast(`💇 머리 색: ${h.n}`); }])));
}
function renderSetCard() {
  const si = setInfo();
  $('#set-card').innerHTML = `<div class="sc-head">${ic('gear')}색 세트 효과 <small>같은 색 장비 3개 / 4개</small></div>
    <div class="sc-row">${COLORS.map((c, i) => `<span class="sc-dot ${si.cnt[i] >= 3 ? 'on' : ''}" style="--c:${c.hex}" title="${c.name}">${si.cnt[i]}</span>`).join('')}</div>
    <div class="sc-desc">${si.tier >= 0 ? `<b style="color:${COLORS[si.el].hex}">${COLORS[si.el].name} ${si.n}세트</b> ${SET_B[si.el].d[si.tier]}${si.tier === 0 ? ` <span class="muted">(4개: ${SET_B[si.el].d[1]})</span>` : ''}`
      : `<span class="muted">${si.n ? `${COLORS[si.el].name} ${si.n}/3 — 3개 모으면 ${SET_B[si.el].d[0]}` : '같은 색으로 장비를 그려 세트를 맞춰보세요'}</span>`}</div>`;
}
function renderGear() {
  renderAvatarCard(); renderSetCard();
  $('#equip-slots').innerHTML = SLOT_KEYS.map(k => {
    const it = getItem(S.eq[k]), lk = getItem(S.look[k]);
    return it
      ? `<div class="slot filled r${it.r}" data-id="${it.id}"><img src="${(lk || it).img}" alt="">${lk ? '<span class="look-tag">외형</span>' : ''}<div class="nm">${plusTag(it)}${esc(it.name)}</div><div class="lb"><span class="rtag">${RAR[it.r].n}</span> Lv.${it.lvl}</div></div>`
      : `<div class="slot" data-draw="${k}"><div class="empty-ic">${ic(SLOTS[k].ic)}</div><div class="nm">${SLOTS[k].n} 없음</div><div class="lb">${ic('draw')}탭해서 그리기</div></div>`;
  }).join('');
  const items = S.items.slice().sort((a, b) => itemValue(b) - itemValue(a));
  $('#inv-count').textContent = `(${S.items.length}/${INV_CAP})`;
  $('#inv-grid').innerHTML = items.length
    ? items.map(it => `<div class="item r${it.r}" data-id="${it.id}"><img src="${it.img}" alt="">${S.eq[it.slot] === it.id ? '<span class="eqd">장착</span>' : S.look[it.slot] === it.id ? '<span class="eqd" style="background:#4c8dff">외형</span>' : ''}<span class="sl">${ic(SLOTS[it.slot].ic)}</span><span class="iv">${fmt(itemValue(it))}</span></div>`).join('')
    : `<div class="empty" style="grid-column:1/-1">아직 그린 장비가 없어요.<br>${ic('draw')} 장비 그리기로 첫 무기를 만들어보세요!</div>`;
  $$('#equip-slots .slot, #inv-grid .item').forEach(el => el.addEventListener('click', () => {
    if (el.dataset.draw) openDraw(el.dataset.draw);
    else showItem(getItem(+el.dataset.id));
  }));
}
function enhanceCost(it) { return gk(it.lvl) * 40; }
// 합성 재료: 같은 부위·같은 등급, 장착 안 한 것 중 약한 순으로 2개
function fuseMats(it) {
  const eqIds = Object.values(S.eq);
  return S.items.filter(x => x.id !== it.id && x.slot === it.slot && x.r === it.r && !eqIds.includes(x.id) && !Object.values(S.look).includes(x.id))
    .sort((a, b) => a.lvl * a.q - b.lvl * b.q).slice(0, 2);
}
function fuse(it) {
  const mats = fuseMats(it);
  if (it.r >= 4 || mats.length < 2) return false;
  const all = [it, ...mats];
  it.r++; it.q = Math.max(...all.map(x => x.q)); it.lvl = Math.max(...all.map(x => x.lvl));
  const ids = mats.map(m => m.id);
  S.items = S.items.filter(x => !ids.includes(x.id)); ids.forEach(id => imgCache.delete(id));
  track('fuse'); dirty(); save();
  return true;
}
function enchantCost(it) { return 20 * (it.r + 1); }
const ENCHANT_P = [0.5, 0.3, 0.15, 0.05];
// 강화 실행 + 연출: 성공 = 번쩍·불꽃·숫자 팝, 등급 상승(10단계마다) = 광선·도장·화면 흔들림, 실패 = 연기
function doEnhance(it, times) {
  const t0 = plusTier(it.plus);
  let last = '', okN = 0, failN = 0, downN = 0;
  const p0 = it.plus || 0;
  for (let i = 0; i < times; i++) {
    last = enhanceOnce(it);
    if (last === 'ok') okN++; else if (last === 'fail' || last === 'down') { failN++; if (last === 'down') downN++; } else break;
    if (plusTier(it.plus) > t0) break;
  }
  if (!okN && !failN) return toast(last === 'poor' ? '골드가 부족해요' : '이미 최고 단계예요');
  save(); showItem(it); if (curTab === 'gear') renderGear();
  const card = $('#item-card'), stage = card && card.querySelector('.reveal-stage'), t1 = plusTier(it.plus), up = t1 > t0;
  if (!stage) return;
  const col = tierColor(t1) || '#ffd23f';
  const won = (it.plus || 0) > p0; // 여러 번 중 결과적으로 올랐는가
  const fxEl = document.createElement('div'); fxEl.className = `enh-fx ${won ? (up ? 'tier' : 'ok') : 'fail'}`; fxEl.style.setProperty('--fc', col);
  const nSpark = won ? (up ? 22 : 8 + t1 * 2) : 5;
  fxEl.innerHTML = `<i class="ring"></i>${up ? '<i class="ring r2"></i><i class="beam"></i>' : ''}` +
    Array.from({ length: nSpark }, (_, k) => { const a = k / nSpark * Math.PI * 2 + Math.random() * 0.4, d = (up ? 90 : 56) + Math.random() * 40; return `<b style="--dx:${Math.round(Math.cos(a) * d)}px;--dy:${Math.round(Math.sin(a) * d)}px;--dl:${(Math.random() * 0.15).toFixed(2)}s"></b>`; }).join('') +
    `<em>${won ? `+${it.plus}` : downN ? `▼ +${it.plus}` : '실패'}</em>${up ? `<strong>${PLUS_TIERS[t1 - 1].n}!</strong>` : ''}`;
  stage.appendChild(fxEl);
  card.classList.add(won ? (up ? 'enh-tier' : 'enh-ok') : 'enh-fail');
  setTimeout(() => { fxEl.remove(); card.classList.remove('enh-tier', 'enh-ok', 'enh-fail'); }, up ? 1500 : 800);
  if (up) { AU.sfx.enhTier(t1); vib([40, 40, 40, 40, 120]); B.shake = 0.5; toast(`✨ 강화 등급 상승! 「${PLUS_TIERS[t1 - 1].n}」 이펙트가 붙었어요`); }
  else if (won) { AU.sfx.enhOk(it.plus); vib(25); if (times > 1) toast(`+${p0} → +${it.plus} (성공 ${okN} · 실패 ${failN})`); }
  else { AU.sfx.enhDown(); vib([20, 30, 20]); toast(times > 1 ? `+${p0} → +${it.plus} (성공 ${okN} · 실패 ${failN})` : downN ? `실패… +${it.plus}(으)로 내려갔어요. 다음 성공 확률 +5%` : '실패… 안전 단계라 내려가지 않았어요. 다음 성공 확률 +5%'); }
}
function showItem(it) {
  if (!it) return;
  const equipped = S.eq[it.slot] === it.id;
  const cap = S.best + 10;
  openModal(`
    <div class="card-reveal cr r${it.r} pt${plusTier(it.plus)}" id="item-card" style="--tc:${tierColor(plusTier(it.plus)) || 'transparent'}">
      <div class="cr-left"><span class="rar-stamp">${RAR[it.r].n} ${SLOTS[it.slot].n}</span>
        <div class="reveal-stage"><div class="rays"></div><img class="big-img" src="${it.img}" alt=""></div></div>
      <div class="cr-right"><h2>${plusTag(it)}${esc(it.name)}</h2>
        <ul class="stats">${itemLines(it).map(l => `<li>${l}</li>`).join('')}</ul></div>
    </div>
    <div class="actions enh-row">
      <button data-a="plus" class="btn-yellow enh-btn" ${(it.plus || 0) >= PLUS_MAX ? 'disabled' : ''}><span>${(it.plus || 0) >= PLUS_MAX ? '강화 MAX +99' : `강화 +${it.plus || 0} → +${(it.plus || 0) + 1}`}<small>${ic('gold')}${fmt(plusCost(it))} · 성공 ${Math.round(Math.min(1, plusRate(it.plus || 0) + (it.pity || 0) * 0.05) * 100)}%${(it.plus || 0) >= 10 ? ((it.plus || 0) > plusFloor(it.plus) ? ' · 실패 시 -1' : ' · 안전 단계') : ''}</small></span></button>
      <button data-a="plus10" ${(it.plus || 0) >= PLUS_MAX ? 'disabled' : ''}><span>10번 연속<small>등급이 오르면 멈춤</small></span></button>
    </div>
    <div class="actions">
      <button data-a="equip">${equipped ? '장착 해제' : '장착하기'}</button>
      <button data-a="look" class="btn-blue">${S.look[it.slot] === it.id ? '외형 해제' : '외형으로 입기'}</button>
      <button data-a="enhance" class="btn-green" ${it.lvl >= cap ? 'disabled' : ''}><span>레벨 업 Lv.${it.lvl + 1}<small>${ic('gold')}${fmt(enhanceCost(it))}</small></span></button>
      <button data-a="enchant" class="btn-purple" ${it.r >= 4 ? 'disabled' : ''}><span>등급 도전 ${it.r < 4 ? Math.round(ENCHANT_P[it.r] * 100) + '%' : ''}<small>${ic('gem')}${enchantCost(it)}</small></span></button>
    </div>
    <div class="actions">
      <button data-a="share">${ic('share')}자랑</button>
      <button data-a="rename">${ic('draw')}이름</button>
      <button data-a="reforge" class="btn-purple"><span>재련<small>${ic('gem')}${reforgeCost(it)}</small></span></button>
      <button data-a="fuse" ${it.r >= 4 || fuseMats(it).length < 2 ? 'disabled style="opacity:.5"' : ''}><span>합성 ${it.r >= 4 ? 'MAX' : `→ ${RAR[it.r + 1].n}`}<small>재료 ${Math.min(2, fuseMats(it).length)}/2</small></span></button>
      <button data-a="recycle">${ic('trash')}분해 +3</button>
      <button data-a="close">닫기</button>
    </div>`, {
    equip() { equipKeepHp(it.slot, equipped ? null : it.id); save(); closeModal(); renderGear(); },
    look() {
      const on = S.look[it.slot] === it.id;
      S.look[it.slot] = on ? null : it.id; save(); track('look');
      toast(on ? '외형 해제: 장착한 장비 모습으로 돌아가요' : `👕 「${it.name}」 모습으로 계속 입어요! 능력치는 장착 장비에서 와요`);
      showItem(it); if (curTab === 'gear') renderGear();
    },
    enhance() {
      const c = enhanceCost(it);
      if (S.gold < c) return toast('골드가 부족해요');
      S.gold -= c; it.lvl++; track('enhance'); dirty(); save(); AU.sfx.levelUp(); showItem(it);
    },
    plus() { doEnhance(it, 1); },
    plus10() { doEnhance(it, 10); },
    enchant() {
      const c = enchantCost(it);
      if (S.gems < c) return toast('보석이 부족해요');
      S.gems -= c; track('enchant');
      if (Math.random() < ENCHANT_P[it.r]) { it.r++; toast(`✨ 성공! ${RAR[it.r].n} 등급이 됐어요!`); AU.sfx.reveal(it.r); }
      else toast('💨 실패… 다음엔 될 거예요!');
      dirty(); save(); showItem(it);
    },
    share() { shareItem(it); },
    rename() {
      const n = prompt('새 이름 (최대 14자)', it.name);
      if (n && n.trim()) { it.name = n.trim().slice(0, 14); save(); showItem(it); }
    },
    reforge() { reforge(it); },
    fuse() {
      const mats = fuseMats(it);
      if (it.r >= 4) return toast('이미 최고 등급이에요');
      if (mats.length < 2) return toast(`같은 부위·같은 등급 장비가 2개 더 필요해요`);
      openModal(`<h2 style="justify-content:center">합성</h2>
        <div class="fuse-row">${[it, ...mats].map((x, k) => `<div class="item r${x.r}"><img src="${x.img}" alt="">${k ? '<span class="eqd" style="background:#ff5a5f">재료</span>' : '<span class="eqd">기준</span>'}</div>`).join('<b>+</b>')}</div>
        <p style="text-align:center">기준 그림이 <b class="c${it.r + 1}">${RAR[it.r + 1].n}</b> 등급이 되고, 재료 2개는 사라져요.<br><span class="muted">가장 높은 레벨·그림 점수를 이어받아요</span></p>
        <div class="actions"><button data-a="go" class="btn-yellow">합성하기</button><button data-a="back">취소</button></div>`, {
        go() { if (fuse(it)) { AU.sfx.reveal(it.r); vib([40, 30, 80]); toast(`✨ ${it.name} → ${RAR[it.r].n}!`); showItem(it); if (curTab === 'gear') renderGear(); } },
        back() { showItem(it); },
      });
    },
    recycle() {
      if (isLocked(it)) return toast('장착 중이거나 외형으로 쓰는 장비는 분해할 수 없어요');
      if (it.r >= 2 && !confirm(`${RAR[it.r].n} 장비를 정말 분해할까요?`)) return;
      S.items = S.items.filter(x => x.id !== it.id); imgCache.delete(it.id);
      S.ink += 3; save(); closeModal(); renderGear();
    },
    close: closeModal,
  });
}

// 스킬
function renderSkills() {
  $('#skills').innerHTML = SKILLS.filter(s => S.best >= s.unlock).map(s =>
    `<button class="skill-btn ${S.auto[s.id] ? 'auto' : ''}" data-id="${s.id}" title="${s.n}">${ic(s.ic)}<span class="cd"></span></button>`).join('');
  $$('.skill-btn').forEach(b => b.addEventListener('click', () => castSkill(b.dataset.id, true)));
}
function renderSkillTab() {
  $('#skill-list').innerHTML = SKILLS.map(s => {
    const un = S.best >= s.unlock;
    const l = S.skLv[s.id] || 0, max = l >= SKILL_MAX, cost = skillCost(s.id, l);
    return `<div class="row"><div class="ic-tile" style="--c:${un ? s.tc : '#e4e7ef'}">${ic(un ? s.ic : 'lock')}</div><div class="info"><div class="t">${s.n} <span class="lv">Lv.${l}</span>
      ${un ? `<button class="chip ${S.auto[s.id] ? 'on' : ''}" data-auto="${s.id}">자동 ${S.auto[s.id] ? 'ON' : 'OFF'}</button>` : ''}</div><div class="d">${skillDesc(s.id, l)} · ${s.cd}초</div></div>
      ${!un ? `<button class="buy no" disabled>${s.unlock}스테이지<small>해금</small></button>`
        : max ? '<button class="buy no" disabled>MAX</button>'
        : `<button class="buy ${S.gold >= cost ? '' : 'no'}" data-sklv="${s.id}">강화<small>${ic('gold')}${fmt(cost)}</small></button>`}</div>`;
  }).join('') + '<p class="muted" style="margin-left:26px">스킬 피해는 보라색(암흑 속성) 장비로 강해져요.</p>';
  $$('[data-auto]').forEach(b => b.addEventListener('click', () => {
    S.auto[b.dataset.auto] = !S.auto[b.dataset.auto]; save(); renderSkillTab(); renderSkills();
  }));
  $$('[data-sklv]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.sklv, l = S.skLv[id] || 0, c = skillCost(id, l);
    if (l >= SKILL_MAX) return;
    if (S.gold < c) return toast('골드가 부족해요');
    S.gold -= c; S.skLv[id] = l + 1; track('skillUp'); AU.sfx.levelUp(); save(); renderSkillTab();
  }));
}

// 도감
const thumbCache = new Map();
function monThumb(type, boss) {
  const key = type + (boss ? 'b' : '');
  if (thumbCache.has(key)) return thumbCache.get(key);
  const o = document.createElement('canvas'); o.width = o.height = 160;
  const x = o.getContext('2d');
  const r = boss ? 30 : 22;
  A.drawMonster(x, { x: 80, r, type, seed: 7 + type, hitT: 0, hp: 1, max: 1, moving: false, lunge: 0, kb: 0, die: 0, boss, bossId: type }, { G: boss ? 150 : 128, K: boss ? 1.45 : 1.6, t: 0.6, heroX: 0 });
  const url = o.toDataURL();
  thumbCache.set(key, url);
  return url;
}
function renderCodex() {
  const cx = codexBonus();
  const mons = A.MON.slice(0, 6).map((m, i) => {
    const n = S.codex.m[i] || 0, tier = codexTier(n), next = CODEX_TIERS[tier];
    return `<div class="cdx ${n ? '' : 'locked'}" data-cdx="m${i}"><img src="${monThumb(i, false)}" alt=""><div class="nm">${n ? m.n : '???'}</div>
      <div class="cd-sub">${fmt(n)}마리${next ? ` / ${fmt(next)}` : ' · 완료'}</div><div class="cd-b">${CODEX_STAT_N[CODEX_STAT[i]]} +${tier * 3}%</div></div>`;
  }).join('');
  const bosses = A.BOSS_NAMES.map((bn, i) => {
    const n = S.codex.b[i] || 0;
    return `<div class="cdx ${n ? '' : 'locked'}" data-cdx="b${i}"><img src="${monThumb(i, true)}" alt=""><div class="nm">${n ? bn : '???'}</div>
      <div class="cd-sub">${i + 1}장 보스 · ${n}회</div><div class="cd-b">${n >= 3 ? '골드+5% 공격+5%' : n ? '골드 +5% · 3회 처치 시 공격 +5%' : '첫 처치 시 골드 +5%'}</div></div>`;
  }).join('');
  $('#codex-box').innerHTML = `
    <div class="stat-chips"><span>공격력 +${pct(cx.atk)}</span><span>체력 +${pct(cx.hp)}</span><span>골드 +${pct(cx.gold)}</span></div>
    <div class="panel-title">몬스터 <small>누르면 이야기</small></div><div class="cdx-grid">${mons}</div>
    <div class="panel-title">챕터 보스 <small>누르면 이야기</small></div><div class="cdx-grid">${bosses}</div>
    <div class="panel-title">무기 도면 <small>도면마다 그려본 최고 가치</small></div><div class="bp-grid">${Object.entries(BLUEPRINTS).filter(([k]) => k !== 'free').map(([k, b]) => { const v = (S.bpBest || {})[k] || 0; return `<div class="bpc ${v ? '' : 'locked'}"><svg viewBox="0 0 1 1">${bpPolys(k).map(pg => `<polygon points="${pg.map(p => p.join(',')).join(' ')}"/>`).join('')}</svg><div class="nm">${b.n}</div><div class="cd-sub">${v ? fmt(v) : bpOpen(k) ? '미제작' : `환생 ${perkN(b.perk)}회 선물`}</div><div class="cd-b">${OPTS[b.opt].n} 확정</div></div>`; }).join('')}</div>`;
  $$('#codex-box [data-cdx]').forEach(el => el.addEventListener('click', () => {
    const boss = el.dataset.cdx[0] === 'b', i = +el.dataset.cdx.slice(1), n = (boss ? S.codex.b[i] : S.codex.m[i]) || 0;
    if (!n) return toast('아직 만나지 못한 낙서예요');
    openModal(`<div class="cdx-detail"><img src="${monThumb(i, boss)}" alt=""><h3>${boss ? A.BOSS_NAMES[i] : A.MON[i].n}</h3>
      <p>${esc(boss ? STORY.boss[i] : STORY.mon[i])}</p><p class="muted">${boss ? `${i + 1}장 보스 · 되찾은 횟수 ${n}` : `되찾은 낙서 ${fmt(n)}마리`}</p>
      <button class="btn btn-yellow big" data-a="ok">닫기</button></div>`, { ok: closeModal });
  }));
}


// ───────────────────────── 이야기 ─────────────────────────
// 수업 시간에 낙서하던 아이의 노트 속에서 노트맨이 깨어난다. 지우개 바람이 노트를 지우고, 노트맨은 아이가 그려 주는 장비로 일곱 권을 되찾는다.
// 전달은 짧게: 화면 아래 한 줄 대사(say), 도감 설명, 환생 화면의 일기장 문장. 건너뛸 필요 없이 저절로 지나간다.
const STORY = {
  prologue: ['…어? 나, 방금 그려졌어?', '하늘에서 연필이 내려와. 누가 나를 그려 주고 있어!'],
  ch: [
    { intro: '숫자들이 넘치고 있어. 누가 계속 더하는 거야?', bossIn: '전부 더해야 끝난다. 너도 더해 주마!', bossOut: '…다 더하지 않아도, 끝낼 수 있었구나.' },
    { intro: '글자들이 다 숨었어. 빨간 줄이 무서운가 봐.', bossIn: '틀렸어, 틀렸어, 전부 틀렸어!', bossOut: '틀려도… 다시 쓰면 되는 거였네.' },
    { intro: '노트가 축축해. 실험이 넘쳤나 봐!', bossIn: '크르르… 이 비커에서 나갈 수가 없어!', bossOut: '비커째로 따라가도 될까? 밖이 궁금했어.' },
    { intro: '알파벳들이 줄 서느라 지쳐 있어.', bossIn: '줄 맞춰! A 다음은 반드시 B다!', bossOut: '가끔은 순서 없이 놀아도 되겠지.' },
    { intro: '오선지가 흔들려. 음표들이 제멋대로 울리고 있어.', bossIn: '끼이익— 내 소리가 그렇게 듣기 싫어?', bossOut: '박자를 찾았어. 같이 치니까 좋다.' },
    { intro: '여긴 많이 지워졌어… 덧칠한 자국만 남았네.', bossIn: '덧칠하고 또 덧칠해도 마음에 안 들어!', bossOut: '이 열쇠 조각… 일기장 거야. 거긴 아무도 못 들어갔어.' },
    { intro: '잠긴 일기장이야. 지우개 바람이 여기서 불어와.', bossIn: '열지 마. 여긴 창피한 것만 있어.', bossOut: '…열렸네. 네가 그린 것들을 보니까, 창피하지 않았어.' },
  ],
  windBoss: ['휘이이— 전부 지워 줄게. 처음부터 없던 것처럼.', '아직도 그리고 있어? 어차피 다 지워질 텐데.', '…왜 자꾸 다시 그리는 거야?'],
  wind: ['일기장이 열리자 지우개 바람이 더 세졌어!', '되찾은 노트가 다시 흐려지고 있어…', '바람을 막을 수가 없어. 하지만 책갈피는 남길 수 있어!'],
  diary: ['나는 그림을 못 그려.', '나는 그림을 못 그려…?', '나는 그림을 잘은 못 그려.', '나는 그림을 아직 못 그려.', '나는 그림을 조금 그려.', '나는 그림을 그려 볼래.', '나는 그림을 그리는 게 좋아.', '나는 그림을 그려. 내 그림이니까.'],
  mon: ['쏟아진 잉크에서 태어난 낙서. 원래는 물방울 연습이었다.', '화가 나서 마구 그은 선. 건드리면 따갑다.', '찢어 버린 페이지의 낙서. 아직 노트 근처를 떠돈다.', '볼펜 똥에 날개를 달아 준 것. 높이 나는 걸 좋아한다.', '지우개 가루를 뭉쳐 만든 친구. 느리지만 단단하다.', '게시판에서 떨어진 압정. 누가 밟을까 봐 늘 걱정이다.', '용돈을 모으던 저금통 낙서. 때릴수록 동전을 흘린다.'],
  boss: ['끝없이 더하는 수학 노트의 왕. 숙제가 끝나지 않을까 봐 계속 더했다.', '빨간 펜을 든 국어 노트의 마왕. 틀린 글자를 미워한 게 아니라 무서워했다.', '비커에서 나오지 못한 과학 노트의 용. 실험이 실패할까 봐 숨어 있었다.', '순서에 집착하는 영어 노트의 왕. 줄이 흐트러지면 자기도 사라질 줄 알았다.', '음악 오선지의 틀린 음. 혼자 다른 소리를 내서 외로웠다.', '미술 스케치북에서 덧칠로 뭉친 물감. 마음에 드는 색을 끝내 못 찾았다.', '비밀 일기장을 잠근 자물쇠. "나는 그림을 못 그려"라는 한 줄을 지키고 있었다.'],
};
const diaryStep = () => Math.min(STORY.diary.length - 1, S.rebirths || 0);
const storySeen = k => !!(S.story && S.story[k]);
function storyMark(k) { if (!S.story) S.story = {}; S.story[k] = 1; }
// 화면 아래 한 줄 대사. 여러 줄이면 차례로 지나간다
const sayQ = []; let sayBusy = false, sayTimer = null;
function say(who, text) { sayQ.push([who, text]); if (!sayBusy) sayNext(); }
// 보스 대사처럼 지금 장면에 붙어야 하는 말: 밀린 대사를 버리고 바로 보여 준다
function sayNow(who, text) { sayQ.length = 0; clearTimeout(sayTimer); sayBusy = false; say(who, text); }
function sayNext() {
  const el = $('#story-line'), n = sayQ.shift();
  if (!n) { sayBusy = false; el.classList.remove('show'); return; }
  sayBusy = true;
  el.innerHTML = `<b>${esc(n[0])}</b><span>${esc(n[1])}</span>`;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); AU.sfx.talk();
  sayTimer = setTimeout(sayNext, Math.max(2600, n[1].length * 95));
}
// 챕터에 들어설 때: 처음이면 소개 대사. 스테이지 70을 넘으면 지우개 바람 이야기
function storyOnStage() {
  const s = S.stage, ch = chapterNo(s) - 1;
  if (s % 10 !== 1) return;
  if (s > 70) { const w = Math.min(STORY.wind.length - 1, Math.floor((s - 71) / 10)), key = 'w' + w + 'r' + (S.rebirths || 0); if (!storySeen(key)) { storyMark(key); say('노트맨', STORY.wind[w]); } return; }
  if (!storySeen('c' + ch)) { storyMark('c' + ch); say('노트맨', STORY.ch[ch].intro); }
}
function showEnding() {
  storyMark('end'); S.gems += 300; save();
  AU.sfx.reveal(4); AU.sfx.clear();
  const me = renderCardFrom(lookImgs(), avatarImg(), myHair()).toDataURL();
  openModal(`<div class="ending"><img class="ending-me" src="${me}" alt=""><h2>일기장의 마지막 줄</h2>
    <p class="diary-old">나는 그림을 못 그려.</p>
    <p class="diary-new">${esc(STORY.diary[STORY.diary.length - 1])}</p>
    <p>지우개 바람이 멎었어요. 노트맨이 들고 싸운 건 전부, 당신이 그린 그림이었어요.</p>
    <p class="muted">그린 장비 ${fmt(S.stats.draws || 0)}개 · 환생 ${S.rebirths}번 · ${rwHtml({ gems: 300 })}</p>
    <button class="btn btn-yellow big" data-a="ok">계속 그리기</button></div>`, { ok: closeModal });
}

// 환생
const marksFor = ms => ms < REBIRTH_STAGE ? 0 : Math.floor(((ms - 60) / 5) ** 1.4);
function renderRebirth() {
  const gain = marksFor(S.maxStage);
  $('#rebirth-box').innerHTML = `
    <div class="panel-title">환생</div>
    <div class="rebirth-card">
      <h3>${ic('rebirth')}새 노트 펼치기</h3>
      <p>스테이지·골드·성장 레벨은 처음으로 돌아가지만<br><b>책갈피</b>를 얻어 영구히 강해져요.</p>
      <p class="muted">그린 장비, 잉크, 보석, 스킬은 그대로 남아요.</p>
      <div class="perk-title">새 노트 선물</div>
      <ul class="perk-list">${REB_PERKS.map(p => `<li class="${S.rebirths >= p.n ? 'got' : ''}"><span class="pk-n">${p.n}회</span>${ic(p.ic)}<span class="pk-t"><b>${p.t}</b><small>${p.d}</small></span>${S.rebirths >= p.n ? '<i>받음</i>' : ''}</li>`).join('')}</ul>
      <div class="diary ${S.best > 70 ? '' : 'locked'}"><small>비밀 일기장 ${S.best > 70 ? `· ${diaryStep() + 1} / ${STORY.diary.length}` : '· 잠김'}</small><p>${S.best > 70 ? esc(STORY.diary[diaryStep()]) : '7장의 자물쇠를 열면 읽을 수 있어요.'}</p>${S.best > 70 && diaryStep() < STORY.diary.length - 1 ? '<i>환생할 때마다 한 줄이 바뀌어요.</i>' : ''}</div>
      <div class="stat-chips"><span>보유 책갈피 ${S.marks}개</span><span>공격·체력·골드 +${S.marks * 10}%</span><span>이번 최고 ${S.maxStage}</span></div>
      <div class="gain">${ic('bookmark')}+${gain}</div>
      <p class="muted">${S.maxStage < REBIRTH_STAGE ? `스테이지 ${REBIRTH_STAGE}에 도달하면 해금돼요.` : '더 높은 스테이지에서 환생할수록 더 많이 받아요.'}</p>
      <button class="btn btn-yellow big" id="do-rebirth" ${gain <= 0 ? 'disabled' : ''} style="${gain <= 0 ? 'opacity:.5' : ''}">환생하기</button>
    </div>`;
  $('#do-rebirth').addEventListener('click', () => {
    if (!confirm(`환생하면 책갈피 ${gain}개를 얻고 스테이지 1부터 다시 시작해요. 진행할까요?`)) return;
    doRebirth();
  });
}
function doRebirth() {
  const gain = marksFor(S.maxStage);
  if (gain <= 0 || B.mode === 'dungeon') return false;
  S.marks += gain; S.rebirths++;
  B.ffSaid = false; B.newPageSaid = false;
  const gifts = REB_PERKS.filter(p => p.n === S.rebirths && p.id !== 'end');
  if (gifts.some(p => p.id === 'auto')) S.autoGrow = 1;
  if (gifts.length) setTimeout(() => showGifts(gifts), 1400);
  S.gold = 0; S.stage = 1; S.kills = 0; S.farming = false; S.maxStage = 1;
  for (const k in S.lv) S.lv[k] = 0;
  S.ink += 20;
  B.enemies = []; B.bossOn = false; dirty(); heroFull(); save();
  AU.sfx.reveal(3); toast(`📖 새 노트! 책갈피 +${gain}`);
  if (S.best > 70) { say('일기장', STORY.diary[diaryStep()]); if (S.rebirths >= STORY.diary.length - 1 && !storySeen('end')) setTimeout(showEnding, 1200); }
  renderSkills(); updateStageUI(); if (curTab === 'rebirth') renderRebirth();
  $('#upg-list').innerHTML = ''; if (curTab === 'grow') renderUpg();
  return true;
}

// 새 노트 선물 창 (환생 1회: 무지개 펜·자동 성장, 2회: 빨리 넘기기 ×4)
function showGifts(gifts) {
  const rb = gifts.some(p => p.id === 'rainbow');
  AU.sfx.reveal(4); vib([30, 40, 60]);
  openModal(`<div class="card-reveal gifts"><h2 style="justify-content:center">${ic('gift')}새 노트 선물!</h2>
    <ul class="perk-list">${gifts.map(p => `<li class="got">${ic(p.ic)}<span class="pk-t"><b>${p.t}</b><small>${p.d}</small></span></li>`).join('')}</ul></div>
    <div class="actions"><button data-a="ok">좋아요</button>${rb ? `<button data-a="draw" class="btn-yellow">${ic('draw')}무지개 펜으로 그리기</button>` : ''}</div>`,
  { ok: closeModal, draw() { closeModal(); D.color = 'rb'; D.tool = 'pen'; openDraw('weapon'); } });
}

// 상점
function renderShop() {
  const now = Date.now(), freeLeft = Math.max(0, S.freeAt - now) / 1000;
  const today = new Date().toDateString();
  $('#shop-list').innerHTML = `
    <div class="row"><div class="ic-tile" style="--c:#ffe0e1">${ic('calendar')}</div><div class="info"><div class="t">출석 보상</div><div class="d">매일 ${rwHtml({ gems: 30, ink: 10 })}</div></div>
      <button class="buy ${S.daily === today ? 'no' : ''}" data-shop="daily" ${S.daily === today ? 'disabled' : ''}>${S.daily === today ? '내일 또!' : '받기'}</button></div>
    <div class="row"><div class="ic-tile" style="--c:#ffe3ef">${ic('gift')}</div><div class="info"><div class="t">무료 잉크</div><div class="d">광고 보고 ${rwHtml({ ink: 10 })} · 10분마다</div></div>
      <button class="buy ${freeLeft ? 'no' : ''}" data-shop="free" ${freeLeft ? 'disabled' : ''}>${freeLeft ? fmtTime(freeLeft) : `${ic('play')}받기`}</button></div>
    <div class="row"><div class="ic-tile" style="--c:#e3edff">${ic('ink')}</div><div class="info"><div class="t">잉크 10개</div><div class="d">장비 1회 그리기</div></div>
      <button class="buy ${S.gems >= 40 ? '' : 'no'}" data-shop="ink">${ic('gem')} 40</button></div>
    <div class="row"><div class="ic-tile" style="--c:#fff4c2">${ic('boost')}</div><div class="info"><div class="t">골드 2배 (30분)</div><div class="d">${boostOn() ? '남은 시간 ' + fmtTime((S.boostUntil - now) / 1000) : '사냥 골드 2배'}</div></div>
      <button class="buy ${S.gems >= 60 ? '' : 'no'}" data-shop="boost">${ic('gem')} 60</button></div>
    <p class="muted" style="margin-left:26px">보석은 보스 첫 처치, 퀘스트, 출석으로 얻어요.</p>`;
  $$('[data-shop]').forEach(b => b.addEventListener('click', async () => {
    const k = b.dataset.shop;
    if (k === 'free') {
      if (S.freeAt > Date.now() || !(await Ads.rewarded('무료 잉크 10'))) return;
      S.freeAt = Date.now() + 600e3; S.ink += 10; toast('🎁 🖋️+10'); Snd.coin(); save(); renderShop(); return;
    }
    if (k === 'daily') { S.daily = today; S.gems += 30; S.ink += 10; toast('📅 출석 완료! 💎+30 🖋️+10'); }
    if (k === 'ink') { if (S.gems < 40) return toast('보석이 부족해요'); S.gems -= 40; S.ink += 10; toast('🖋️+10'); }
    if (k === 'boost') { if (S.gems < 60) return toast('보석이 부족해요'); S.gems -= 60; S.boostUntil = Math.max(Date.now(), S.boostUntil) + 1800e3; toast('⏩ 골드 2배 발동!'); }
    Snd.coin(); save(); renderShop();
  }));
}

// ───────────────────────── 모달 ─────────────────────────
function openModal(html, actions = {}) {
  $('#modal-body').innerHTML = html;
  $('#modal').classList.remove('hidden');
  $$('#modal-body [data-a]').forEach(b => b.addEventListener('click', () => actions[b.dataset.a] && actions[b.dataset.a]()));
}
function closeModal() {
  $('#modal').classList.add('hidden');
  const held = toastHeld; toastHeld = [];
  held.forEach((m, i) => setTimeout(() => toast(m), 250 + i * 350));
}
$('#modal').addEventListener('pointerdown', () => { modalTapAt = performance.now(); }, true);
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });

// ───────────────────────── 오늘의 낙서 주제 ─────────────────────────
// 날짜로 정해지는 그리기 주제. 해당 슬롯을 주제 색 위주로 그리면 등급 보너스, 하루 첫 1회 보석 20
const DAILY_THEMES = [
  { t: '불타는 칼', slot: 'weapon', c: 1 }, { t: '얼음 왕관', slot: 'hat', c: 2 }, { t: '바나나 무기', slot: 'weapon', c: 4 },
  { t: '나뭇잎 갑옷', slot: 'armor', c: 3 }, { t: '마법 지팡이', slot: 'weapon', c: 5 }, { t: '해적 모자', slot: 'hat', c: 0 },
  { t: '용 비늘 갑옷', slot: 'armor', c: 1 }, { t: '번개 창', slot: 'weapon', c: 4 }, { t: '구름 펫', slot: 'pet', c: 2 },
  { t: '공룡 펫', slot: 'pet', c: 3 }, { t: '로봇 갑옷', slot: 'armor', c: 0 }, { t: '우주 헬멧', slot: 'hat', c: 5 },
  { t: '선인장 망치', slot: 'weapon', c: 3 }, { t: '하트 방패 갑옷', slot: 'armor', c: 1 }, { t: '유령 펫', slot: 'pet', c: 5 },
  { t: '바다 삼지창', slot: 'weapon', c: 2 }, { t: '꽃 화관', slot: 'hat', c: 4 }, { t: '먹물 고양이 펫', slot: 'pet', c: 0 },
];
function todayTheme() {
  const d = new Date(), key = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
  let i = Math.floor(hash(key, 77) * DAILY_THEMES.length);
  for (let k = 0; k < DAILY_THEMES.length; k++, i = (i + 1) % DAILY_THEMES.length) {
    const th = DAILY_THEMES[i], u = SLOTS[th.slot].unlock;
    if (!u || S.best >= u) return th;
  }
  return DAILY_THEMES[0];
}
const themeDone = () => S.themeDay === new Date().toDateString();
function renderThemeBanner() {
  const th = todayTheme(), c = COLORS[th.c];
  $('#theme-banner').innerHTML = `<span class="tb-tag">오늘의 주제</span><b>${th.t}</b>
    <span class="tb-sw" style="background:${c.hex}"></span><small>${c.name} 위주로 · ${themeDone() ? '오늘 보너스 받음' : `등급 UP + ${ic('gem')}20`}</small>
    ${D.slot !== th.slot ? `<button class="chip on" id="tb-go">${SLOTS[th.slot].n} 그리기</button>` : ''}`;
  const go = $('#tb-go');
  if (go) go.addEventListener('click', () => { if (D.strokes.length && !confirm('그리던 그림이 지워져요. 바꿀까요?')) return; D.slot = th.slot; D.strokes = []; redrawPad(); drawGuide(); syncTools(); });
}

// ───────────────────────── 드로잉 ─────────────────────────
const PAD = 512;
const pad = $('#pad'), pctx = pad.getContext('2d'), guide = $('#pad-guide'), gctx = guide.getContext('2d');
pad.width = pad.height = guide.width = guide.height = PAD;
// 완성된 획은 base에 굳혀 두고, 그리는 중인 획만 매번 다시 그린다 (채우기가 많아도 부드럽게)
const base = document.createElement('canvas'); base.width = base.height = PAD;
const bctx = base.getContext('2d');
const SIZES = [0.012, 0.022, 0.036, 0.06];
// 그리기 색: 각 색은 6속성 중 하나로 계산된다 (흰색은 속성 없음)
const PALETTE = [
  { hex: '#232a4d', el: 0, n: '검정' }, { hex: '#8a5a3c', el: 0, n: '갈색' },
  { hex: '#ff4b4b', el: 1, n: '빨강' }, { hex: '#ff8a3d', el: 1, n: '주황' },
  { hex: '#3b82f6', el: 2, n: '파랑' }, { hex: '#5cc8ff', el: 2, n: '하늘' },
  { hex: '#22b566', el: 3, n: '초록' }, { hex: '#a3d94a', el: 3, n: '연두' },
  { hex: '#ffb800', el: 4, n: '노랑' }, { hex: '#ffd2b0', el: 4, n: '살구' },
  { hex: '#8b5cf6', el: 5, n: '보라' }, { hex: '#ff7eb6', el: 5, n: '분홍' },
  { hex: '#ffffff', el: -1, n: '흰색' },
];
// 얼굴은 아이템이 아니라 노트맨 외형 (능력치 없음, 기기에만 저장)
const FACE = { n: '얼굴', ic: 'face', hint: '노트맨 얼굴에 눈·코·입을 그려요. 안경, 수염, 머리색도 OK! 머리 모양은 그대로 남아요. (실제 사람을 알아볼 수 있는 그림은 피해주세요)' };
const slotDef = k => k === 'face' ? FACE : SLOTS[k];
const D = { slot: 'weapon', bp: 'sword', color: 4, size: 2, tool: 'pen', mirror: false, strokes: [], redo: [], cur: null, onClose: null };

$('#palette').innerHTML = PALETTE.map((c, i) => `<button data-c="${i}" style="background:${c.hex}" title="${c.n}${c.el >= 0 ? ' · ' + COLORS[c.el].el : ''}"></button>`).join('') +
  `<button data-c="rb" class="rb hidden" title="무지개 펜 (환생 선물)"></button><button data-c="-1" title="지우개" style="background:#fff">${ic('eraser')}</button>`;
// 무지개 펜: 한 획을 그어 가는 동안 빨주노초파남보 팔레트 색으로 조각조각 바꿔 그린다 (조각은 보통 획이라 점수·도트 변환이 그대로 동작)
const RB = [2, 3, 8, 7, 6, 5, 4, 10, 11], RB_SEG = 0.075;
// 도장 붓 (환생 3회 선물): 누르는 곳에 모양을 콕. 버튼을 다시 누르면 모양이 바뀐다. 크기는 붓 굵기 버튼을 따른다
const STAMPS = [
  { k: 'star', n: '별', d: 'M0,-1 L0.235,-0.324 L0.951,-0.309 L0.38,0.124 L0.588,0.809 L0,0.4 L-0.588,0.809 L-0.38,0.124 L-0.951,-0.309 L-0.235,-0.324 Z' },
  { k: 'heart', n: '하트', d: 'M0,0.85 C-0.9,0.25 -1,-0.35 -0.55,-0.75 C-0.25,-0.98 0,-0.7 0,-0.45 C0,-0.7 0.25,-0.98 0.55,-0.75 C1,-0.35 0.9,0.25 0,0.85 Z' },
  { k: 'dot', n: '동그라미', d: 'M1,0 A1,1 0 1 1 -1,0 A1,1 0 1 1 1,0 Z' },
  { k: 'spark', n: '반짝이', d: 'M0,-1 Q0.12,-0.12 1,0 Q0.12,0.12 0,1 Q-0.12,0.12 -1,0 Q-0.12,-0.12 0,-1 Z' },
];
const STAMP_R = [0.035, 0.055, 0.08, 0.12], stampP2 = {};
const stampIcon = i => `<svg viewBox="-1.25 -1.25 2.5 2.5" style="width:100%;height:100%"><path d="${STAMPS[i].d}" fill="#232a4d"/></svg>`;
$('#tool-stamp').addEventListener('click', () => {
  if (D.tool !== 'stamp') D.tool = 'stamp'; else D.stamp = ((D.stamp || 0) + 1) % STAMPS.length;
  if (D.color < 0) D.color = 4;
  toast(`도장: ${STAMPS[D.stamp || 0].n}`); syncTools();
});
$('#sizes').innerHTML = SIZES.map((s, i) => `<button data-s="${i}"><i style="width:${4 + i * 5}px;height:${4 + i * 5}px"></i></button>`).join('');
$$('#palette button').forEach(b => b.addEventListener('click', () => { D.color = b.dataset.c === 'rb' ? 'rb' : +b.dataset.c; if (D.color < 0) D.tool = 'pen'; syncTools(); }));
$$('#sizes button').forEach(b => b.addEventListener('click', () => { D.size = +b.dataset.s; syncTools(); }));
$('#bp-pick').innerHTML = Object.entries(BLUEPRINTS).map(([k, b]) => `<button data-bp="${k}">${b.n}</button>`).join('');
$$('#bp-pick button').forEach(b => b.addEventListener('click', () => { D.bp = b.dataset.bp; drawGuide(); syncTools(); updateGauge(); }));
$('#tool-fill').addEventListener('click', () => { D.tool = D.tool === 'fill' ? 'pen' : 'fill'; if (D.tool === 'fill' && D.color < 0) D.color = 0; syncTools(); });
$('#tool-mirror').addEventListener('click', () => { D.mirror = !D.mirror; syncTools(); drawGuide(); });
$$('.slot-pick button').forEach(b => b.addEventListener('click', () => {
  const sl = slotDef(b.dataset.slot);
  if (sl.unlock && S.best < sl.unlock) return toast(`${sl.n}은(는) 스테이지 ${sl.unlock}에서 해금돼요`);
  if (D.strokes.length && D.slot !== b.dataset.slot && !confirm('그리던 그림이 지워져요. 바꿀까요?')) return;
  setSlot(b.dataset.slot);
}));
function setSlot(k) { D.slot = k; D.strokes = []; D.redo = []; D.mirror = false; rebuildBase(); drawGuide(); syncTools(); }
function syncTools() {
  const rbOn = perkOn('rainbow');
  if (D.color === 'rb' && !rbOn) D.color = 4;
  $('#palette .rb').classList.toggle('hidden', !rbOn); $('#palette').classList.toggle('has-rb', rbOn);
  $$('#palette button').forEach(b => b.classList.toggle('on', b.dataset.c === 'rb' ? D.color === 'rb' : +b.dataset.c === D.color));
  $$('#sizes button').forEach(b => b.classList.toggle('on', +b.dataset.s === D.size));
  $('#tool-fill').classList.toggle('on', D.tool === 'fill');
  if (D.tool === 'stamp' && !perkOn('stamp')) D.tool = 'pen';
  const stB = $('#tool-stamp'); stB.classList.toggle('hidden', !perkOn('stamp')); stB.classList.toggle('on', D.tool === 'stamp'); stB.innerHTML = stampIcon(D.stamp || 0);
  if (!bpOpen(D.bp)) D.bp = 'sword';
  $$('#bp-pick button').forEach(b => b.classList.toggle('hidden', !bpOpen(b.dataset.bp)));
  $('#tool-mirror').classList.toggle('on', D.mirror);
  $('#pad-undo').disabled = !D.strokes.length; $('#pad-redo').disabled = !D.redo.length;
  $$('.slot-pick button').forEach(b => { b.classList.toggle('on', b.dataset.slot === D.slot); const u = slotDef(b.dataset.slot).unlock; b.classList.toggle('locked', !!u && S.best < u); });
  $('#draw-hint').textContent = D.slot === 'weapon' && D.bp !== 'free' ? `${BLUEPRINTS[D.bp].n} 도면: 점선 모양을 따라 그리면 일치도 보너스 + ${OPTS[BLUEPRINTS[D.bp].opt].n} 확정 옵션!` : D.slot === 'weapon' ? '자유 그리기: 도면 없이 마음대로! 희귀 옵션 확률 2배' : slotDef(D.slot).hint;
  $('#bp-pick').classList.toggle('hidden', D.slot !== 'weapon');
  $$('#bp-pick button').forEach(b => b.classList.toggle('on', b.dataset.bp === D.bp));
  const face = D.slot === 'face';
  $('#theme-banner').classList.toggle('hidden', face);
  if (!face) renderThemeBanner();
  $('#pad-cost').innerHTML = face ? '(무료)' : `${ic('ink')}${drawCost()} <span style="opacity:.6">/ ${S.ink}</span>`;
  $('#draw-skip').classList.toggle('hidden', !(face && !S.avatar)); // 얼굴은 선택: 기본 얼굴로 두어도 퀘스트가 막히지 않는다
}

function drawGuide() {
  const c = gctx, P = PAD;
  c.clearRect(0, 0, P, P);
  c.strokeStyle = 'rgba(201,216,239,.9)'; c.lineWidth = 1.5;
  for (let y = P / 16; y < P; y += P / 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(P, y); c.stroke(); }
  if (D.trace && D.trace.slot !== D.slot) D.trace = null;
  if (D.mirror) { c.setLineDash([6, 10]); c.strokeStyle = 'rgba(155,107,255,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(P / 2, 0); c.lineTo(P / 2, P); c.stroke(); c.setLineDash([]); }
  c.strokeStyle = 'rgba(31,42,68,.18)'; c.lineWidth = 8; c.lineCap = 'round'; c.setLineDash([]);
  const L = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1 * P, y1 * P); c.lineTo(x2 * P, y2 * P); c.stroke(); };
  const O = (x, y, r) => { c.beginPath(); c.arc(x * P, y * P, r * P, 0, 7); c.stroke(); };
  if (D.slot === 'weapon' && D.bp !== 'free') {
    c.save();
    for (const poly of bpPolys(D.bp)) {
      c.beginPath(); poly.forEach(([x, y], i) => i ? c.lineTo(x * P, y * P) : c.moveTo(x * P, y * P)); c.closePath();
      c.fillStyle = 'rgba(155,107,255,.10)'; c.fill();
      c.setLineDash([12, 10]); c.lineWidth = 4; c.strokeStyle = 'rgba(155,107,255,.55)'; c.stroke(); c.setLineDash([]);
    }
    c.restore();
    c.strokeStyle = 'rgba(31,42,68,.18)'; c.lineWidth = 8;
  }
  if (D.slot === 'weapon') {
    L(-0.1, 1.05, 0.2, 0.8);
    c.fillStyle = 'rgba(214,69,61,.75)'; c.beginPath(); c.arc(0.2 * P, 0.8 * P, 12, 0, 7); c.fill();
    if (D.bp === 'free') { c.setLineDash([10, 12]); c.lineWidth = 3; c.strokeStyle = 'rgba(214,69,61,.4)'; L(0.2, 0.8, 0.8, 0.2); c.setLineDash([]); }
  } else if (D.slot === 'hat') { // 모자: 흐린 노트맨 머리 위에 그린다 (전투 화면과 1:1)
    const px = P / A.N_HAT; A.heroGhost(c, 0.5 * P, 0.75 * P - A.HERO_HY / A.PXU * px, px, 0.22, false, myHair());
    c.setLineDash([10, 12]); c.lineWidth = 3; c.strokeStyle = 'rgba(214,69,61,.4)';
    c.strokeRect(0.15 * P, 0.2 * P, 0.7 * P, 0.42 * P); c.setLineDash([]);
  } else if (D.slot === 'pet') {
    c.setLineDash([14, 14]); c.lineWidth = 4; c.strokeStyle = 'rgba(155,107,255,.45)'; O(0.5, 0.55, 0.34); c.setLineDash([]);
    c.fillStyle = 'rgba(155,107,255,.25)'; c.font = '40px Jua, sans-serif'; c.textAlign = 'center'; c.fillText('펫', 0.5 * P, 0.57 * P);
    c.fillStyle = 'rgba(214,69,61,.4)'; c.beginPath(); c.moveTo(0.86 * P, 0.55 * P); c.lineTo(0.8 * P, 0.5 * P); c.lineTo(0.8 * P, 0.6 * P); c.fill();
  } else if (D.slot === 'face') { // 얼굴: 머리 전체를 대신한다
    const px = P / A.N_FACE; A.heroGhost(c, 0.5 * P, 0.5 * P - A.HERO_HY / A.PXU * px, px, 0.3, true, myHair());
    c.setLineDash([16, 14]); c.lineWidth = 5; c.strokeStyle = 'rgba(31,42,68,.3)'; O(0.5, 0.5, 0.34); c.setLineDash([]);
  } else { // 갑옷: 흐린 노트맨 몸 위에 그린다. 입으면 기본 옷은 사라지고 이 그림이 옷이 된다
    const px = P / A.N_ARMOR; A.heroGhost(c, 0.5 * P, 0.2 * P - A.BODY.neck / A.PXU * px, px, 0.22, false, myHair());
    c.setLineDash([10, 12]); c.lineWidth = 3; c.strokeStyle = 'rgba(214,69,61,.4)';
    c.strokeRect(0.19 * P, 0.2 * P, 0.62 * P, 0.56 * P); c.setLineDash([]);
  }
  if (D.trace) { c.save(); c.setLineDash([]); c.globalAlpha = 0.28; c.drawImage(D.trace.cv, 0, 0, P, P); c.restore(); }
}
const colorOf = s => s.c < 0 ? '#000' : PALETTE[s.c].hex;
function linePath(c, s, pts) {
  c.globalCompositeOperation = s.c < 0 ? 'destination-out' : 'source-over';
  c.strokeStyle = c.fillStyle = colorOf(s);
  c.lineWidth = s.w * PAD; c.lineCap = 'round'; c.lineJoin = 'round';
  const p = pts;
  if (p.length === 1) { c.beginPath(); c.arc(p[0][0] * PAD, p[0][1] * PAD, s.w * PAD / 2, 0, 7); c.fill(); return; }
  c.beginPath(); c.moveTo(p[0][0] * PAD, p[0][1] * PAD);
  for (let i = 1; i < p.length - 1; i++) {
    const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2;
    c.quadraticCurveTo(p[i][0] * PAD, p[i][1] * PAD, mx * PAD, my * PAD);
  }
  const l = p[p.length - 1]; c.lineTo(l[0] * PAD, l[1] * PAD); c.stroke();
}
function stampPath(c, s, nx) {
  const p = stampP2[s.sh] || (stampP2[s.sh] = new Path2D(STAMPS.find(t => t.k === s.sh).d));
  c.save(); c.globalCompositeOperation = s.c < 0 ? 'destination-out' : 'source-over'; c.fillStyle = colorOf(s);
  c.translate(nx * PAD, s.y * PAD); c.scale(s.r * PAD, s.r * PAD); c.fill(p); c.restore();
}
function strokePath(c, s) {
  if (s.k === 'fill') { floodFill(c, s.x, s.y, colorOf(s)); if (s.m) floodFill(c, 1 - s.x, s.y, colorOf(s)); }
  else if (s.k === 'stamp') { stampPath(c, s, s.x); if (s.m) stampPath(c, s, 1 - s.x); }
  else { linePath(c, s, s.pts); if (s.m) linePath(c, s, s.pts.map(([x, y]) => [1 - x, y])); }
  c.globalCompositeOperation = 'source-over';
}
// 채우기: 누른 곳과 같은 색 영역(허용 오차 포함)을 칠하고, 선 가장자리 1px까지 덮어 빈틈을 없앤다
function floodFill(c, nx, ny, hex) {
  const W0 = PAD, x0 = Math.floor(nx * W0), y0 = Math.floor(ny * W0);
  if (x0 < 0 || y0 < 0 || x0 >= W0 || y0 >= W0) return;
  const img = c.getImageData(0, 0, W0, W0), d = img.data;
  const at = (x, y) => (y * W0 + x) * 4;
  const t = at(x0, y0), tr = d[t], tg = d[t + 1], tb = d[t + 2], ta = d[t + 3];
  const fr = parseInt(hex.slice(1, 3), 16), fg = parseInt(hex.slice(3, 5), 16), fb = parseInt(hex.slice(5, 7), 16);
  if (ta > 200 && Math.abs(tr - fr) + Math.abs(tg - fg) + Math.abs(tb - fb) < 30) return;
  const same = i => ta < 40 ? d[i + 3] < 110 : Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) + Math.abs(d[i + 3] - ta) < 90;
  const mask = new Uint8Array(W0 * W0), stack = [[x0, y0]];
  while (stack.length) {
    const [sx, sy] = stack.pop();
    let x = sx;
    while (x > 0 && !mask[sy * W0 + x - 1] && same(at(x - 1, sy))) x--;
    let up = false, dn = false;
    for (; x < W0 && !mask[sy * W0 + x] && same(at(x, sy)); x++) {
      mask[sy * W0 + x] = 1;
      if (sy > 0) { const u = !mask[(sy - 1) * W0 + x] && same(at(x, sy - 1)); if (u && !up) stack.push([x, sy - 1]); up = u; }
      if (sy < W0 - 1) { const v = !mask[(sy + 1) * W0 + x] && same(at(x, sy + 1)); if (v && !dn) stack.push([x, sy + 1]); dn = v; }
    }
  }
  for (let y = 0; y < W0; y++) for (let x = 0; x < W0; x++) {
    const k = y * W0 + x;
    const edge = !mask[k] && ((x > 0 && mask[k - 1] === 1) || (x < W0 - 1 && mask[k + 1] === 1) || (y > 0 && mask[k - W0] === 1) || (y < W0 - 1 && mask[k + W0] === 1));
    if (mask[k] === 1 || edge) { const i = k * 4; d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = 255; }
  }
  c.putImageData(img, 0, 0);
}
function rebuildBase() {
  bctx.clearRect(0, 0, PAD, PAD);
  D.strokes.forEach(s => { if (s !== D.cur) strokePath(bctx, s); });
  redrawPad();
  if (typeof updateGauge === 'function') updateGauge();
}
function redrawPad() {
  pad.__v = (pad.__v || 0) + 1; // 미리보기의 도트 변환을 새로 하게
  pctx.clearRect(0, 0, PAD, PAD);
  pctx.drawImage(base, 0, 0);
  if (D.cur) strokePath(pctx, D.cur);
}
function padPos(e) {
  const r = pad.getBoundingClientRect();
  return [clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)];
}
pad.addEventListener('pointerdown', e => {
  e.preventDefault();
  const [x, y] = padPos(e);
  D.redo = [];
  if (D.tool === 'stamp') {
    const s = { k: 'stamp', sh: STAMPS[D.stamp || 0].k, c: D.color === 'rb' ? RB[(D.rbI = (D.rbI || 0) + 1) % RB.length] : D.color, x, y, r: STAMP_R[D.size], m: D.mirror };
    D.strokes.push(s); strokePath(bctx, s); redrawPad(); syncTools(); updateGauge();
    return;
  }
  if (D.tool === 'fill' && (D.color >= 0 || D.color === 'rb')) {
    const s = { k: 'fill', c: D.color === 'rb' ? RB[(D.rbI = (D.rbI || 0) + 1) % RB.length] : D.color, x, y, m: D.mirror };
    D.strokes.push(s); strokePath(bctx, s); redrawPad(); syncTools(); updateGauge();
    return;
  }
  pad.setPointerCapture(e.pointerId);
  const rb = D.color === 'rb';
  D.cur = { k: 'line', c: rb ? RB[(D.rbI = (D.rbI || 0) + 1) % RB.length] : D.color, w: SIZES[D.size], pts: [[x, y]], m: D.mirror, g: rb ? (D.rbG = (D.rbG || 0) + 1) : 0 };
  D.rbLen = 0;
  D.strokes.push(D.cur);
  redrawPad();
});
pad.addEventListener('pointermove', e => {
  if (!D.cur) return;
  const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of events) {
    const p = padPos(ev), l = D.cur.pts[D.cur.pts.length - 1];
    const dd = Math.hypot(p[0] - l[0], p[1] - l[1]);
    if (dd > 0.003) {
      D.cur.pts.push(p);
      if (D.cur.g && (D.rbLen += dd) > RB_SEG) { // 무지개: 다음 색 조각으로 이어 그리기
        strokePath(bctx, D.cur);
        D.cur = { ...D.cur, c: RB[(D.rbI = (D.rbI || 0) + 1) % RB.length], pts: [p] };
        D.strokes.push(D.cur); D.rbLen = 0;
      }
    }
  }
  redrawPad();
});
['pointerup', 'pointercancel'].forEach(t => pad.addEventListener(t, () => {
  if (!D.cur) return;
  const s = D.cur; D.cur = null;
  strokePath(bctx, s); redrawPad(); syncTools(); updateGauge();
}));
$('#pad-undo').addEventListener('click', () => { if (!D.strokes.length) return; const g = D.strokes[D.strokes.length - 1].g; do D.redo.push(D.strokes.pop()); while (g && D.strokes.length && D.strokes[D.strokes.length - 1].g === g); rebuildBase(); syncTools(); });
$('#pad-redo').addEventListener('click', () => { if (!D.redo.length) return; const g = D.redo[D.redo.length - 1].g; do D.strokes.push(D.redo.pop()); while (g && D.redo.length && D.redo[D.redo.length - 1].g === g); rebuildBase(); syncTools(); });
$('#pad-clear').addEventListener('click', () => { if (D.strokes.length && confirm('모두 지울까요?')) { D.strokes = []; D.redo = []; rebuildBase(); syncTools(); } });
function closeDraw() {
  $('#draw-modal').classList.add('hidden'); D.trace = null;
  const cb = D.onClose; D.onClose = null;
  if (cb) cb();
}
$('#draw-close').addEventListener('click', closeDraw);
$('#draw-skip').addEventListener('click', () => { if (D.slot === 'face' && !S.faceSkip) { S.faceSkip = 1; save(); toast('기본 얼굴로 갈게요. 나중에 레벨 표시를 누르면 언제든 그릴 수 있어요'); } closeDraw(); });
$('#btn-draw').addEventListener('click', () => openDraw());
$('#hero-chip').addEventListener('click', () => openDraw('face'));

function openDraw(slot, onClose) {
  if (slot && slotDef(slot).unlock && S.best < slotDef(slot).unlock) return toast(`${slotDef(slot).n}은(는) 스테이지 ${slotDef(slot).unlock}에서 해금돼요`);
  if (!slot && D.slot === 'face') slot = 'weapon'; // 장비 그리기 버튼은 얼굴이 아닌 장비부터
  if (slot && slot !== D.slot) { D.slot = slot; D.strokes = []; D.redo = []; D.mirror = false; }
  D.onClose = onClose || null;
  $('#draw-modal').classList.remove('hidden');
  rebuildBase(); drawGuide(); syncTools();
  $('#draw-ex').classList.toggle('new', !S.exSeen);
  // 처음 장비를 그리는 사람에게는 예시를 먼저 보여 준다 (자동 테스트·촬영용 ?debug 에서는 버튼으로만)
  if (!S.exSeen && S.stats.draws >= 1 && !onClose && (D.slot === 'weapon' || D.slot === 'armor') && !/[?&]debug\b/.test(location.search)) openExamples(D.slot);
}


// ───────────────────────── 그리기 예시: "이렇게 그리면 이렇게 돼요" ─────────────────────────
// 무기 10개 · 방어구 10개를 획 데이터로 가지고 있다가, 실제 그리기 판과 같은 방법으로 그려서 노트맨에게 입혀 보여 준다.
// 획: ['L', 색, 굵기, 점들, 좌우대칭?] / ['F', 색, x, y, 좌우대칭?]   색 = PALETTE 번호
const exAt = (sv, w) => [+(0.2 + 0.6364 * sv + 0.7071 * w).toFixed(3), +(0.8 - 0.6364 * sv + 0.7071 * w).toFixed(3)]; // 무기 축: 손잡이 → 오른쪽 위
const exBody = c => [['L', c, 2, [[0.5, 0.22], [0.22, 0.22], [0.2, 0.5], [0.24, 0.74], [0.5, 0.74]], 1], ['F', c, 0.5, 0.5]];
const EXAMPLES = {
  weapon: [
    { n: '검', d: [['L', 1, 2, [exAt(0, 0), exAt(0.6, 0)]], ['L', 4, 2, [exAt(0.18, -0.05), exAt(0.86, -0.05), exAt(0.99, 0), exAt(0.86, 0.05), exAt(0.18, 0.05), exAt(0.18, -0.05)]], ['L', 5, 3, [exAt(0.3, 0), exAt(0.85, 0)]], ['L', 8, 3, [exAt(0.13, -0.13), exAt(0.13, 0.13)]]] },
    { n: '도끼', d: [['L', 1, 3, [exAt(0, 0), exAt(0.95, 0)]], ['L', 0, 1, [exAt(0.6, 0), exAt(0.56, -0.3), exAt(0.9, -0.36), exAt(0.98, 0), exAt(0.6, 0)]], ['F', 2, ...exAt(0.78, -0.16)], ['L', 12, 1, [exAt(0.66, -0.26), exAt(0.84, -0.3)]]] },
    { n: '창', d: [['L', 1, 2, [exAt(0, 0), exAt(0.86, 0)]], ['L', 0, 1, [exAt(0.82, -0.09), exAt(1.06, 0), exAt(0.82, 0.09), exAt(0.82, -0.09)]], ['F', 5, ...exAt(0.9, 0)], ['L', 2, 2, [exAt(0.76, -0.07), exAt(0.76, 0.07)]]] },
    { n: '망치', d: [['L', 1, 3, [exAt(0, 0), exAt(0.72, 0)]], ['L', 0, 1, [exAt(0.66, -0.24), exAt(0.96, -0.24), exAt(0.96, 0.24), exAt(0.66, 0.24), exAt(0.66, -0.24)]], ['F', 3, ...exAt(0.8, 0)], ['L', 8, 1, [exAt(0.72, -0.16), exAt(0.72, 0.16)]]] },
    { n: '낫', d: [['L', 1, 2, [exAt(0, 0), exAt(0.92, 0)]], ['L', 10, 3, [exAt(0.9, 0), exAt(0.98, -0.2), exAt(0.84, -0.42), exAt(0.6, -0.5)]], ['L', 12, 0, [exAt(0.92, -0.16), exAt(0.82, -0.36)]]] },
    { n: '마법 지팡이', d: [['L', 1, 2, [exAt(0, 0), exAt(0.78, 0)]], ['L', 0, 1, [exAt(0.72, 0), exAt(0.84, -0.14), exAt(0.98, -0.02), exAt(0.86, 0.14), exAt(0.72, 0)]], ['F', 10, ...exAt(0.85, 0)], ['L', 8, 1, [exAt(0.83, -0.03), exAt(0.87, 0.02)]], ['L', 8, 1, [exAt(1.04, -0.14), exAt(1.05, -0.13)]], ['L', 8, 1, [exAt(1.06, 0.1), exAt(1.07, 0.11)]]] },
    { n: '바나나', d: [['L', 8, 3, [exAt(0.06, 0), exAt(0.3, 0.1), exAt(0.6, 0.12), exAt(0.86, 0.02), exAt(0.98, -0.14)]], ['L', 1, 1, [exAt(0.0, -0.01), exAt(0.06, 0)]], ['L', 1, 1, [exAt(0.97, -0.13), exAt(1.01, -0.19)]]] },
    { n: '물고기', d: [['L', 0, 1, [exAt(0.2, 0), exAt(0.4, -0.16), exAt(0.74, -0.18), exAt(0.98, 0), exAt(0.74, 0.18), exAt(0.4, 0.16), exAt(0.2, 0)]], ['F', 5, ...exAt(0.6, 0)], ['L', 0, 1, [exAt(0.2, 0), exAt(0.02, -0.16), exAt(0.06, 0.16), exAt(0.2, 0)]], ['F', 4, ...exAt(0.1, 0)], ['L', 0, 2, [exAt(0.82, -0.05), exAt(0.83, -0.04)]], ['L', 4, 1, [exAt(0.52, -0.1), exAt(0.52, 0.1)]]] },
    { n: '왕연필', d: [['L', 0, 1, [exAt(0.1, -0.08), exAt(0.76, -0.08), exAt(0.76, 0.08), exAt(0.1, 0.08), exAt(0.1, -0.08)]], ['F', 8, ...exAt(0.4, 0)], ['L', 9, 3, [exAt(0.8, 0), exAt(0.9, 0)]], ['L', 0, 2, [exAt(0.95, 0), exAt(1.0, 0)]], ['L', 11, 3, [exAt(0.03, -0.05), exAt(0.03, 0.05)]], ['L', 3, 0, [exAt(0.2, -0.03), exAt(0.7, -0.03)]]] },
    { n: '번개', d: [['L', 8, 3, [exAt(0, 0), exAt(0.36, -0.08), exAt(0.3, 0.1), exAt(0.66, 0.0), exAt(0.6, 0.16), exAt(1.0, -0.02)]], ['L', 3, 0, [exAt(0.1, 0.0), exAt(0.34, -0.04)]]] },
  ],
  armor: [
    { n: '기사 갑옷', d: [...exBody(4), ['L', 8, 3, [[0.5, 0.3], [0.5, 0.66]]], ['L', 8, 3, [[0.36, 0.44], [0.64, 0.44]]]] },
    { n: '별 티셔츠', d: [...exBody(2), ['L', 8, 2, [[0.5, 0.34], [0.55, 0.46], [0.66, 0.46], [0.57, 0.53], [0.6, 0.64], [0.5, 0.57], [0.4, 0.64], [0.43, 0.53], [0.34, 0.46], [0.45, 0.46], [0.5, 0.34]]], ['F', 8, 0.5, 0.5]] },
    { n: '줄무늬 티', d: [...exBody(6), ['L', 8, 2, [[0.24, 0.34], [0.76, 0.34]]], ['L', 8, 2, [[0.23, 0.48], [0.77, 0.48]]], ['L', 8, 2, [[0.25, 0.62], [0.75, 0.62]]]] },
    { n: '해적 조끼', d: [...exBody(1), ['L', 2, 3, [[0.5, 0.24], [0.5, 0.72]]], ['L', 8, 2, [[0.38, 0.36], [0.39, 0.37]], 1], ['L', 8, 2, [[0.38, 0.54], [0.39, 0.55]], 1]] },
    { n: '턱시도', d: [...exBody(0), ['L', 12, 3, [[0.5, 0.26], [0.42, 0.26], [0.5, 0.56]], 1], ['F', 12, 0.5, 0.34], ['L', 2, 3, [[0.44, 0.3], [0.56, 0.3]]]] },
    { n: '축구 유니폼', d: [...exBody(8), ['L', 0, 2, [[0.4, 0.36], [0.6, 0.36], [0.48, 0.64]]], ['L', 2, 2, [[0.24, 0.24], [0.5, 0.24]], 1]] },
    { n: '뿔 갑옷', d: [...exBody(10), ['L', 0, 3, [[0.26, 0.26], [0.08, 0.1]], 1], ['L', 8, 2, [[0.5, 0.36], [0.6, 0.48], [0.5, 0.6], [0.4, 0.48], [0.5, 0.36]]], ['F', 8, 0.5, 0.48]] },
    { n: '하트 스웨터', d: [...exBody(11), ['L', 2, 3, [[0.5, 0.62], [0.36, 0.46], [0.38, 0.36], [0.46, 0.36], [0.5, 0.42]], 1], ['F', 2, 0.5, 0.5]] },
    { n: '로봇 몸통', d: [...exBody(5), ['L', 0, 1, [[0.5, 0.3], [0.32, 0.3], [0.32, 0.5], [0.5, 0.5]], 1], ['F', 12, 0.5, 0.4], ['L', 2, 2, [[0.4, 0.4], [0.41, 0.41]]], ['L', 6, 2, [[0.6, 0.4], [0.61, 0.41]]], ['L', 0, 1, [[0.34, 0.6], [0.66, 0.6]]], ['L', 0, 1, [[0.34, 0.66], [0.66, 0.66]]]] },
    { n: '나뭇잎 옷', d: [['L', 6, 2, [[0.5, 0.22], [0.22, 0.22], [0.2, 0.5], [0.22, 0.66], [0.3, 0.76], [0.36, 0.66], [0.43, 0.76], [0.5, 0.66]], 1], ['F', 6, 0.5, 0.45], ['L', 7, 2, [[0.36, 0.34], [0.37, 0.35]], 1], ['L', 7, 2, [[0.44, 0.5], [0.45, 0.51]], 1], ['L', 1, 2, [[0.24, 0.24], [0.5, 0.24]], 1]] },
  ],
};
// 멋진 무기 10종: 공들여 그리면 이런 것도 된다 (닫힌 윤곽선 → 채우기 → 무늬 순서)
const exP = (c, w, pts) => ['L', c, w, [...pts.map(p => exAt(...p)), exAt(...pts[0])]];
const exL = (c, w, ...pts) => ['L', c, w, pts.map(p => exAt(...p))];
const exF = (c, sv, w) => ['F', c, ...exAt(sv, w)];
const exStar = (sv, r) => Array.from({ length: 10 }, (_, k) => { const a = k / 10 * Math.PI * 2, rr = k % 2 ? r * 0.45 : r; return [sv + Math.cos(a) * rr / 0.9, Math.sin(a) * rr]; });
EXAMPLES.cool = [
  { n: '화염검', d: [exL(1, 2, [0, 0], [0.2, 0]), exL(8, 3, [0.2, -0.14], [0.2, 0.14]), exP(2, 1, [[0.24, -0.07], [0.5, -0.13], [0.62, -0.06], [0.78, -0.14], [0.86, -0.05], [1.05, 0], [0.86, 0.06], [0.74, 0.13], [0.6, 0.06], [0.46, 0.13], [0.24, 0.07]]), exF(3, 0.5, 0), exL(8, 2, [0.3, 0], [0.9, 0])] },
  { n: '얼음 대검', d: [exL(0, 2, [0, 0], [0.18, 0]), exL(4, 3, [0.2, -0.17], [0.2, 0.17]), exP(4, 1, [[0.24, -0.12], [0.9, -0.12], [1.06, 0], [0.9, 0.12], [0.24, 0.12]]), exF(5, 0.6, 0), exL(12, 1, [0.32, -0.05], [0.84, -0.05]), exL(12, 2, [0.2, 0], [0.21, 0])] },
  { n: '용의 창', d: [exL(10, 2, [0, 0], [0.8, 0]), exP(0, 1, [[0.78, -0.07], [1.08, 0], [0.78, 0.07]]), exF(8, 0.88, 0), exL(2, 2, [0.78, -0.07], [0.64, -0.22]), exL(2, 2, [0.78, 0.07], [0.64, 0.22]), exL(8, 2, [0.3, -0.04], [0.3, 0.04]), exL(8, 2, [0.5, -0.04], [0.5, 0.04])] },
  { n: '쌍날 도끼', d: [exL(1, 3, [0, 0], [1.0, 0]), exP(0, 1, [[0.6, -0.05], [0.54, -0.32], [0.9, -0.36], [0.96, -0.05]]), exF(5, 0.75, -0.2), exP(0, 1, [[0.6, 0.05], [0.54, 0.32], [0.9, 0.36], [0.96, 0.05]]), exF(5, 0.75, 0.2), exL(12, 1, [0.62, -0.27], [0.86, -0.3]), exL(12, 1, [0.62, 0.27], [0.86, 0.3]), exL(8, 2, [1.0, 0], [1.07, 0])] },
  { n: '번개 망치', d: [exL(1, 3, [0, 0], [0.66, 0]), exP(0, 1, [[0.62, -0.26], [0.98, -0.26], [0.98, 0.26], [0.62, 0.26]]), exF(4, 0.8, 0), exL(8, 2, [0.92, -0.16], [0.76, -0.02], [0.86, 0.02], [0.7, 0.16]), exL(8, 1, [1.05, -0.2], [1.1, -0.3]), exL(8, 1, [1.05, 0.2], [1.1, 0.3]), exL(8, 1, [1.08, 0], [1.14, 0])] },
  { n: '사신의 낫', d: [exL(0, 2, [0, 0], [0.95, 0]), exP(0, 1, [[0.9, 0.02], [1.0, -0.14], [0.92, -0.36], [0.66, -0.52], [0.46, -0.5], [0.72, -0.36], [0.82, -0.18], [0.82, 0.02]]), exF(10, 0.9, -0.16), exL(11, 1, [0.95, -0.15], [0.86, -0.38]), exL(2, 2, [0.86, 0.0], [0.87, 0.0])] },
  { n: '별의 지팡이', d: [exL(1, 2, [0, 0], [0.72, 0]), exL(5, 2, [0.66, -0.05], [0.66, 0.05]), exP(8, 2, exStar(0.9, 0.17)), exF(8, 0.9, 0), exL(5, 1, [1.1, -0.2], [1.11, -0.2]), exL(11, 1, [0.72, -0.2], [0.73, -0.2]), exL(5, 1, [0.74, 0.22], [0.75, 0.22]), exL(11, 1, [1.12, 0.16], [1.13, 0.16])] },
  { n: '무지개 검', d: [exL(0, 2, [0, 0], [0.18, 0]), exL(0, 3, [0.2, -0.14], [0.2, 0.14]), exL(2, 2, [0.25, -0.06], [0.92, -0.06]), exL(8, 2, [0.25, -0.02], [0.96, -0.02]), exL(6, 2, [0.25, 0.02], [0.96, 0.02]), exL(4, 2, [0.25, 0.06], [0.92, 0.06]), exL(10, 3, [0.96, 0], [1.03, 0])] },
  { n: '독 톱날검', d: [exL(1, 2, [0, 0], [0.2, 0]), exL(0, 3, [0.2, -0.13], [0.2, 0.13]), exP(0, 1, [[0.24, -0.06], [0.34, -0.15], [0.42, -0.06], [0.52, -0.15], [0.6, -0.06], [0.7, -0.15], [0.78, -0.06], [0.88, -0.13], [1.03, 0.02], [0.9, 0.07], [0.24, 0.07]]), exF(7, 0.6, 0), exL(6, 2, [0.5, 0.1], [0.5, 0.19]), exL(6, 2, [0.72, 0.1], [0.72, 0.16]), exL(6, 1, [0.3, 0.0], [0.86, 0.0])] },
  { n: '왕의 검', d: [exL(2, 2, [0.02, 0], [0.2, 0]), exL(8, 3, [0, 0], [0.01, 0]), exL(8, 3, [0.22, -0.2], [0.22, 0.2]), exP(1, 1, [[0.27, -0.08], [0.88, -0.08], [1.05, 0], [0.88, 0.08], [0.27, 0.08]]), exF(8, 0.6, 0), exL(12, 1, [0.32, 0], [0.9, 0]), exL(2, 3, [0.22, 0], [0.23, 0]), exL(2, 2, [0.22, -0.21], [0.22, -0.2]), exL(2, 2, [0.22, 0.2], [0.22, 0.21])] },
];
const exRaw = (c, w, pts, m) => ['L', c, w, pts, m ? 1 : 0];
EXAMPLES.hat = [ // 머리 위(판의 위쪽 절반)에 그린다. 좌우대칭으로 반만 그린 것은 끝의 1
  { n: '마법사 모자', d: [exRaw(0, 2, [[0.5, 0.2], [0.3, 0.6], [0.5, 0.6]], 1), ['F', 10, 0.5, 0.48], exRaw(10, 3, [[0.16, 0.61], [0.5, 0.61]], 1), exRaw(8, 2, [[0.5, 0.38], [0.5, 0.5]]), exRaw(8, 2, [[0.44, 0.44], [0.56, 0.44]])] },
  { n: '왕관', d: [exRaw(1, 1, [[0.5, 0.36], [0.4, 0.46], [0.27, 0.28], [0.25, 0.6], [0.5, 0.6]], 1), ['F', 8, 0.5, 0.52], exRaw(2, 2, [[0.5, 0.5], [0.51, 0.5]]), exRaw(4, 2, [[0.34, 0.52], [0.35, 0.52]], 1)] },
  { n: '야구 모자', d: [exRaw(0, 1, [[0.5, 0.3], [0.32, 0.36], [0.26, 0.58], [0.5, 0.58]], 1), ['F', 2, 0.5, 0.45], exRaw(2, 3, [[0.7, 0.58], [0.92, 0.6]]), exRaw(12, 2, [[0.46, 0.44], [0.54, 0.44]])] },
  { n: '요리사 모자', d: [exRaw(0, 1, [[0.5, 0.2], [0.34, 0.2], [0.24, 0.3], [0.3, 0.42], [0.32, 0.6], [0.5, 0.6]], 1), ['F', 12, 0.5, 0.4], exRaw(0, 1, [[0.32, 0.5], [0.5, 0.5]], 1)] },
  { n: '토끼 귀', d: [exRaw(11, 3, [[0.41, 0.56], [0.36, 0.2]], 1), exRaw(12, 1, [[0.41, 0.5], [0.37, 0.26]], 1), exRaw(11, 3, [[0.3, 0.6], [0.5, 0.6]], 1)] },
];
EXAMPLES.pet = [ // 판 가운데 동그라미 안에 그린다. 노트맨 옆에 떠서 따라다닌다
  { n: '고양이', d: [exRaw(0, 2, [[0.5, 0.3], [0.3, 0.36], [0.22, 0.55], [0.3, 0.74], [0.5, 0.8]], 1), exRaw(0, 2, [[0.3, 0.38], [0.3, 0.22], [0.42, 0.32]], 1), ['F', 3, 0.5, 0.55], exRaw(0, 3, [[0.41, 0.52], [0.42, 0.53]], 1), exRaw(0, 1, [[0.46, 0.63], [0.5, 0.66]], 1)] },
  { n: '유령', d: [exRaw(0, 1, [[0.5, 0.26], [0.3, 0.32], [0.26, 0.56], [0.26, 0.8], [0.34, 0.72], [0.42, 0.8], [0.5, 0.72]], 1), ['F', 12, 0.5, 0.5], exRaw(0, 3, [[0.42, 0.48], [0.42, 0.5]], 1), exRaw(11, 2, [[0.34, 0.58], [0.36, 0.58]], 1)] },
  { n: '꼬마 용', d: [exRaw(0, 1, [[0.5, 0.3], [0.32, 0.34], [0.24, 0.52], [0.3, 0.72], [0.5, 0.78]], 1), ['F', 6, 0.5, 0.55], exRaw(0, 1, [[0.34, 0.36], [0.26, 0.2], [0.42, 0.3]], 1), exRaw(8, 2, [[0.44, 0.62], [0.5, 0.7]], 1), exRaw(0, 3, [[0.42, 0.5], [0.42, 0.51]], 1), exRaw(2, 2, [[0.76, 0.56], [0.9, 0.5]])] },
  { n: '병아리', d: [exRaw(1, 1, [[0.5, 0.32], [0.32, 0.38], [0.26, 0.56], [0.34, 0.74], [0.5, 0.78]], 1), ['F', 8, 0.5, 0.55], exRaw(3, 3, [[0.72, 0.56], [0.8, 0.58]]), exRaw(0, 3, [[0.58, 0.48], [0.58, 0.49]]), exRaw(3, 2, [[0.44, 0.8], [0.44, 0.86]], 1)] },
  { n: '별똥별', d: [exRaw(8, 2, [[0.56, 0.3], [0.62, 0.46], [0.78, 0.48], [0.66, 0.58], [0.7, 0.74], [0.56, 0.64], [0.42, 0.74], [0.46, 0.58], [0.34, 0.48], [0.5, 0.46], [0.56, 0.3]]), ['F', 8, 0.56, 0.54], exRaw(5, 2, [[0.34, 0.4], [0.16, 0.3]]), exRaw(5, 2, [[0.3, 0.56], [0.12, 0.54]]), exRaw(0, 2, [[0.52, 0.52], [0.52, 0.53]]), exRaw(0, 2, [[0.62, 0.52], [0.62, 0.53]])] },
];
const exSlot = set => (set === 'armor' ? 'armor' : set === 'hat' ? 'hat' : set === 'pet' ? 'pet' : 'weapon'); // 예시 묶음 → 입히는 자리
const exCache = new Map();
function exampleCanvas(slot, i) { // 그리기 판과 같은 방법으로 그린 192px 그림
  const key = slot + i; let o = exCache.get(key); if (o) return o;
  const big = document.createElement('canvas'); big.width = big.height = PAD; const bx = big.getContext('2d', { willReadFrequently: true });
  for (const op of EXAMPLES[slot][i].d) strokePath(bx, op[0] === 'F' ? { k: 'fill', c: op[1], x: op[2], y: op[3], m: !!op[4] } : { k: 'line', c: op[1], w: SIZES[op[2]], pts: op[3], m: !!op[4] });
  o = document.createElement('canvas'); o.width = o.height = 192; o.getContext('2d').drawImage(big, 0, 0, 192, 192);
  exCache.set(key, o); return o;
}
function exampleCard(set, i) { // 입은 모습: 지금 내 노트맨(얼굴 포함)에게 이 그림만 입힌다
  const slot = exSlot(set), w = slot === 'weapon' || slot === 'pet' ? 140 : 112, h = slot === 'hat' ? 170 : 140, dpr = 2, cv = document.createElement('canvas'); cv.width = w * dpr; cv.height = h * dpr;
  const c = cv.getContext('2d'); c.scale(dpr, dpr);
  if (slot === 'pet') A.drawPet(c, exampleCanvas(set, i), 30, h - 8 - 92 * 1.6 + 60, 1.6, 1, 0);
  A.drawHero(c, { x: slot === 'weapon' ? 40 : slot === 'pet' ? 92 : 46, G: h - 8, K: 1.6, t: 1, walking: false, ph: 0, swing: 0, dead: 0, flash: 0, buff: 0, hpFrac: 1, imgs: slot === 'pet' ? {} : { [slot]: exampleCanvas(set, i) }, face: avatarImg(), hair: myHair() });
  return cv.toDataURL();
}
const EX_NOTE = {
  weapon: '빨간 점(손잡이)에서 시작해 오른쪽 위로 그리면 손에 쥐어요. 검이 아니어도 돼요!',
  cool: '윤곽선을 닫고 → 채우기 → 무늬 순서로 그리면 멋진 무기가 돼요.',
  armor: '몸통 위에 그리면 그 그림이 옷이 돼요. 소매와 바지는 그림 색을 따라가요.',
  hat: '흐린 머리 위에 그리면 그대로 머리에 얹혀요.',
  pet: '동그라미 안에 친구를 그리면 옆에 떠서 따라다니며 같이 싸워요.',
};
function openExamples(set) {
  if (!EXAMPLES[set]) set = 'weapon';
  const slot = exSlot(set);
  if (!S.exSeen) { S.exSeen = 1; save(); }
  $('#draw-ex').classList.remove('new');
  const cards = EXAMPLES[set].map((e, i) => `<button class="ex-card" data-a="ex${i}"><span class="ex-pair"><img class="ex-src" src="${exampleCanvas(set, i).toDataURL()}" alt=""><i>→</i><img class="ex-out ${slot}" src="${exampleCard(set, i)}" alt=""></span><b>${e.n}</b></button>`).join('');
  const acts = { tw: () => openExamples('weapon'), tc: () => openExamples('cool'), ta: () => openExamples('armor'), th: () => openExamples('hat'), tp: () => openExamples('pet'), ok: closeModal };
  EXAMPLES[set].forEach((e, i) => { acts['ex' + i] = () => { // 따라 그리기: 이 그림을 판에 흐리게 깔아 준다
    if (slotDef(slot).unlock && S.best < slotDef(slot).unlock) return toast(`${slotDef(slot).n}은(는) 스테이지 ${slotDef(slot).unlock}에서 해금돼요`);
    if (D.slot !== slot) { D.slot = slot; D.strokes = []; D.redo = []; D.mirror = false; }
    if (slot === 'weapon') D.bp = 'free';
    D.trace = { slot, cv: exampleCanvas(set, i) };
    closeModal(); if ($('#draw-modal').classList.contains('hidden')) $('#draw-modal').classList.remove('hidden'); rebuildBase(); drawGuide(); syncTools(); toast(`${e.n} 예시를 흐리게 깔았어요. 따라 그려도, 마음대로 그려도 돼요`);
  }; });
  openModal(`<h3 class="ex-title">이렇게 그리면 이렇게 돼요</h3>
    <div class="gal-tabs ex-tabs"><button data-a="tw" class="${set === 'weapon' ? 'on' : ''}">${ic('weapon')}무기 10</button><button data-a="tc" class="${set === 'cool' ? 'on' : ''}">${ic('skill')}멋진 무기 10</button><button data-a="ta" class="${set === 'armor' ? 'on' : ''}">${ic('armor')}방어구 10</button><button data-a="th" class="${set === 'hat' ? 'on' : ''}">${ic('hat')}모자 5</button><button data-a="tp" class="${set === 'pet' ? 'on' : ''}">${ic('pet')}펫 5</button></div>
    <p class="muted ex-note">${EX_NOTE[set]} 그림은 자동으로 도트가 돼요.</p>
    <div class="ex-grid">${cards}</div>
    <p class="muted ex-note">그림을 누르면 그리기 판에 흐리게 깔아 줘요.</p>
    <button class="btn btn-yellow big" data-a="ok">내 마음대로 그릴래요</button>`, acts);
}
$('#draw-ex').addEventListener('click', () => openExamples(EXAMPLES[D.slot] ? D.slot : 'weapon'));

// 그리는 동안 오른쪽 미리보기: 지금 그림을 입은 내 노트맨
const pv = $('#draw-preview'), pvx = pv.getContext('2d');
function renderPreview(t) {
  const r = pv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  if (!r.width) return;
  const pw = Math.round(r.width * dpr), ph = Math.round(r.height * dpr);
  if (pv.width !== pw || pv.height !== ph) { pv.width = pw; pv.height = ph; }
  const w = r.width, h = r.height;
  pvx.setTransform(dpr, 0, 0, dpr, 0, 0);
  pvx.fillStyle = '#fdf8ec'; pvx.fillRect(0, 0, w, h);
  pvx.strokeStyle = '#d7e2f5'; pvx.lineWidth = 1;
  for (let y = 18; y < h; y += 18) { pvx.beginPath(); pvx.moveTo(0, y); pvx.lineTo(w, y); pvx.stroke(); }
  const g = h * 0.9, k = h / 150, hx = w * (D.slot === 'pet' ? 0.62 : 0.5);
  pvx.strokeStyle = A.INK; pvx.lineWidth = 2; pvx.beginPath(); pvx.moveTo(0, g + 1); pvx.lineTo(w, g + 1); pvx.stroke();
  const imgs = lookImgs();
  if (SLOT_KEYS.includes(D.slot)) imgs[D.slot] = pad;
  const face = D.slot === 'face' ? pad : avatarImg();
  if (imgs.pet) A.drawPet(pvx, imgs.pet, hx - 46 * k, g - 92 * k, k, t, 0);
  A.drawHero(pvx, { x: hx, G: g, K: k, t, walking: false, ph: 0, swing: 0, dead: 0, flash: 0, buff: 0, imgs, face, hpFrac: 1, drawDefaultWeapon: A.drawPencil, hair: myHair() });
}

function analyze(noise = true) {
  const data = pctx.getImageData(0, 0, PAD, PAD).data;
  let painted = 0, total = 0, minD = 9, inZone = 0, bpIn = 0, bpCells = 0, bpHit = 0;
  const polys = D.slot === 'weapon' && D.bp !== 'free' ? bpPolys(D.bp) : null;
  const step = 4;
  for (let y = 0; y < PAD; y += step) for (let x = 0; x < PAD; x += step) {
    total++;
    const nx = x / PAD, ny = y / PAD, on = data[(y * PAD + x) * 4 + 3] >= 40;
    if (polys) { const ins = polys.some(pg => inPoly(nx, ny, pg)); if (ins) { bpCells++; if (on) bpHit++; } if (on && ins) bpIn++; }
    if (!on) continue;
    painted++;
    if (D.slot === 'weapon') minD = Math.min(minD, Math.hypot(nx - 0.2, ny - 0.8));
    else if (D.slot === 'hat') { if (ny < 0.64 && nx > 0.12 && nx < 0.88) inZone++; }
    else if (D.slot === 'pet') { if (Math.hypot(nx - 0.5, ny - 0.55) < 0.4) inZone++; }
    else if (nx > 0.22 && nx < 0.78 && ny > 0.14 && ny < 0.82) inZone++;
  }
  const cov = painted / total;
  const cover = cov < 0.05 ? cov / 0.05 : cov <= 0.3 ? 1 : clamp(1 - (cov - 0.3) / 0.5, 0.4, 1);
  const inkStrokes = D.strokes.filter(s => s.c >= 0);
  const colorSet = new Set(inkStrokes.map(s => s.c));
  const color = [0, 0.3, 0.7, 1][Math.min(3, colorSet.size)];
  let len = 0; const colW = COLORS.map(() => 0);
  for (const s of inkStrokes) {
    let l = 0;
    if (s.k === 'fill') l = 0.6; // 채우기는 넓게 칠한 만큼 색 비중에 반영
    else if (s.k === 'stamp') l = s.r * 5; // 도장: 크기만큼
    else for (let i = 1; i < s.pts.length; i++) l += Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]);
    if (s.k !== 'fill' && s.k !== 'stamp') len += l * (s.m ? 2 : 1);
    const el = PALETTE[s.c].el;
    if (el >= 0) colW[el] += (l + 0.01) * (s.w || 0.05) * (s.m ? 2 : 1);
  }
  const detail = clamp(len / 6, 0, 1) * 0.6 + clamp(inkStrokes.length / 10, 0, 1) * 0.4;
  const place = D.slot === 'weapon' ? clamp(1 - (minD - 0.07) / 0.3, 0, 1) : clamp(painted ? inZone / painted * 1.2 : 0, 0, 1);
  // 도면 일치도: 실루엣 안에 그린 비율(정밀도)과 실루엣을 채운 비율(재현율)의 조화평균
  const prec = painted ? bpIn / painted : 0, rec = bpCells ? Math.min(1, bpHit / bpCells * 1.6) : 0;
  const match = polys ? (prec + rec ? 2 * prec * rec / (prec + rec) : 0) : 0;
  let q = 0.3 + 0.7 * (0.35 * cover + 0.15 * color + 0.3 * detail + 0.2 * place) + (noise ? rand(-0.04, 0.04) : 0);
  if (polys) q += 0.12 * Math.max(0, match - 0.4) / 0.6;
  q = clamp(q, 0.3, 1);
  // 속성: 가장 많이 쓴 색 (먹 이외 색이 35% 이상이면 그 색 우선)
  const sum = colW.reduce((a, b) => a + b, 0) || 1;
  let el = 0, best = -1;
  colW.forEach((w, i) => { if (i && w > best) { best = w; el = i; } });
  if (best / sum < 0.35) el = 0;
  return { cov, cover, color, detail, place, q, el, match, bp: D.slot === 'weapon' ? D.bp : null };
}
// 그리는 동안: 예상 장비 가치 · 영웅 이상 확률 · 도면 일치도
let lastGaugeV = 0;
const rarCap = q => (q < 0.3 ? 2 : q < 0.5 ? 3 : 4); // 그림 점수가 낮으면 최고 등급이 막힌다: 대충 그린 막대기는 전설이 될 수 없다
function rarityChances(q) {
  const cap = rarCap(q), w = [0.55, 0.28 * (1 + q), 0.12 * (1 + 3 * q * q), 0.04 * (1 + 3 * q * q), 0.01 * (1 + 3 * q * q)].map((x, r) => (r <= cap ? x : 0)), sum = w.reduce((a, b) => a + b, 0);
  return w.map(x => x / sum);
}
function updateGauge() {
  const g = $('#forge-gauge');
  const drew = D.strokes.some(s => s.c >= 0);
  g.classList.toggle('hidden', !drew || D.slot === 'face');
  $('#draw-hint').classList.toggle('hidden', drew && D.slot !== 'face');
  if (!drew || D.slot === 'face') { lastGaugeV = 0; return; }
  const a = analyze(false), ch = rarityChances(a.q);
  const lvl = Math.max(1, S.maxStage), expOpts = OPT_COUNT.reduce((acc, n, r) => acc + ch[r] * n, 0) + (a.bp && a.bp !== 'free' ? 1 : 0);
  const v = Math.round(lvl * 24 * ch.reduce((acc, p, r) => acc + p * RAR[r].m, 0) * (0.5 + a.q) + expOpts * 140);
  $('#fg-val').textContent = fmt(v);
  $('#fg-fill').style.width = Math.round(a.q * 100) + '%';
  $('#fg-sub').innerHTML = `영웅 이상 <b>${Math.round((ch[2] + ch[3] + ch[4]) * 100)}%</b>${rarCap(a.q) < 4 ? ` · 최고 <b>${RAR[rarCap(a.q)].n}</b>` : ''}${a.bp && a.bp !== 'free' ? ` · 일치도 <b>${Math.round(a.match * 100)}%</b>` : ''} · <span style="color:${COLORS[a.el].hex}">${COLORS[a.el].el}</span>`;
  if (v > lastGaugeV && lastGaugeV) { g.classList.remove('up'); void g.offsetWidth; g.classList.add('up'); AU.sfx.buy(); }
  lastGaugeV = v;
}
function rollRarity(q) {
  const w = rarityChances(q);
  let r = Math.random();
  for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; }
  return 0;
}
function exportPad() {
  const o = document.createElement('canvas');
  o.width = o.height = 192;
  o.getContext('2d').drawImage(pad, 0, 0, 192, 192);
  return o.toDataURL('image/png');
}

$('#pad-done').addEventListener('click', () => {
  const a = analyze();
  if (a.cov < 0.004 || !D.strokes.some(s => s.c >= 0)) return toast('조금 더 그려주세요! ✏️');
  if (D.slot === 'face') { // 얼굴: 무료, 외형만 바뀜
    S.avatar = exportPad(); avatarCache = null; track('face'); save();
    D.strokes = []; D.redo = [];
    toast('😊 내 노트맨 완성!'); AU.sfx.clear();
    updateAvatarChip(); closeDraw();
    return;
  }
  if (S.ink < drawCost()) return toast('잉크가 부족해요! 보스를 잡거나 상점에서 받아요');
  if (S.items.length >= INV_CAP) return toast('보관함이 가득 찼어요. 장비를 분해해주세요');
  S.ink -= drawCost();
  const th = todayTheme(), themed = D.slot === th.slot && a.el === th.c;
  if (themed) a.q = Math.min(1, a.q + 0.12);
  // 첫 그림은 최소 희귀 보장 (첫 세션 감동), 주제 그림은 최소 희귀
  let r = S.stats.draws === 0 ? Math.max(1, rollRarity(a.q)) : rollRarity(a.q);
  if (themed) r = Math.max(1, r);
  const bp = D.slot === 'weapon' ? D.bp : undefined;
  const noun = bp && bp !== 'free' ? BLUEPRINTS[bp].noun : SLOTS[D.slot].noun;
  const it = {
    id: S.nextId++, slot: D.slot, r, q: +a.q.toFixed(3), el: a.el, lvl: Math.max(1, S.maxStage),
    name: themed ? th.t.slice(0, 14) : `${COLORS[a.el].adj} ${noun}`, img: exportPad(), t: Date.now(), theme: themed ? th.t : undefined,
    bp, opts: rollOpts(r, bp),
  };
  if (bp && bp !== 'free') { S.bpBest = S.bpBest || {}; S.bpBest[bp] = Math.max(S.bpBest[bp] || 0, itemValue(it)); }
  if (themed && !themeDone()) { S.themeDay = new Date().toDateString(); S.gems += 20; setTimeout(() => toast(`🎨 오늘의 주제 「${th.t}」 완성! 보석 +20`), 1300); }
  S.items.push(it); S.stats.draws++;
  track('draws'); track({ weapon: 'drawWeapon', hat: 'drawHat', armor: 'drawArmor', pet: 'drawPet' }[it.slot]);
  D.onClose = null;
  $('#draw-modal').classList.add('hidden');
  D.strokes = []; D.redo = [];
  save();
  revealItem(it, a);
});

// 옵션 공개 연출: 장비 가치가 차오르며 옵션이 하나씩, 희귀 옵션은 "설마…?" 뜸 들이기
function optRowsHtml(it) {
  return (it.opts || []).map((o, k) => `<li class="opt ${OPTS[o.k].rare ? 'rare' : ''} ${o.bp ? 'bpo' : ''}" data-k="${k}"><span>${o.bp ? '<span class="otag bp">도면</span>' : OPTS[o.k].rare ? '<span class="otag rare">희귀</span>' : ''}${optText(o)}</span><b>${ic('gold')}${optPts(o)}</b></li>`).join('');
}
function playOptReveal(root, it, done) {
  const rows = [...root.querySelectorAll('.opt')], num = root.querySelector('.wv-num'), fill = root.querySelector('.wv-fill'), tease = root.querySelector('.tease');
  const base = itemValue(it) - (it.opts || []).reduce((a, o) => a + optPts(o), 0), total = itemValue(it);
  let shown = base, k = 0, timer = null, skipped = false;
  const setV = v => { num.textContent = fmt(Math.round(v)); fill.style.width = Math.min(100, v / total * 100) + '%'; };
  const countTo = (to, ms, cb) => {
    const from = shown, t0 = performance.now();
    const step = () => { const p = Math.min(1, (performance.now() - t0) / ms); shown = from + (to - from) * p; setV(shown); if (p < 1 && !skipped) requestAnimationFrame(step); else { shown = to; setV(to); cb && cb(); } };
    step();
  };
  const next = () => {
    if (skipped) return;
    if (k >= rows.length) { tease.textContent = ''; done(); return; }
    const row = rows[k], o = it.opts[k], rare = OPTS[o.k].rare;
    const show = () => {
      row.classList.add('in'); tease.textContent = '';
      if (rare) { root.classList.add('flash'); setTimeout(() => root.classList.remove('flash'), 500); AU.sfx.reveal(3); vib([30, 30, 60]); } else AU.sfx.coin();
      k++; countTo(shown + optPts(o), 380, () => { timer = setTimeout(next, 260); });
    };
    if (rare) { tease.textContent = OPTS[o.k].tease; AU.sfx.scribble(); timer = setTimeout(show, 900); }
    else timer = setTimeout(show, 200);
  };
  setV(0);
  countTo(base, 600, () => { timer = setTimeout(next, 250); });
  root.addEventListener('click', function skip(e) { // 탭하면 바로 끝까지
    if (e.target.closest('button,input') || k >= rows.length) return;
    skipped = true; clearTimeout(timer); rows.forEach(r => r.classList.add('in')); shown = total; setV(total); tease.textContent = ''; done();
    root.removeEventListener('click', skip);
  });
}
function revealItem(it, a) {
  openModal(`<div class="analyzing"><span class="pen">${ic('draw')}</span><br>${it.bp && it.bp !== 'free' ? `${BLUEPRINTS[it.bp].n} 도면 일치도 ${Math.round((a.match || 0) * 100)}%…` : '그림 채점 중…'}</div>`);
  AU.sfx.scribble();
  setTimeout(() => {
    const cur = getItem(S.eq[it.slot]);
    const better = !cur || itemValue(it) > itemValue(cur);
    const bars = [['크기', a.cover], ['색감', a.color], ['디테일', a.detail], ['위치', a.place]].concat(it.bp && it.bp !== 'free' ? [['일치도', a.match || 0]] : [])
      .map(([n, v]) => `<span>${n} <b>${Math.round(v * 100)}</b></span>`).join('');
    openModal(`
      <div class="card-reveal cr r${it.r}" id="rv">
        <div class="cr-left"><span class="rar-stamp">${RAR[it.r].n}${it.r >= 3 ? '!!' : '!'}</span>
          <div class="reveal-stage"><div class="rays"></div><img class="big-img" src="${it.img}" alt=""></div></div>
        <div class="cr-right">
        <input class="name-in" id="new-name" maxlength="14" value="${esc(it.name)}">
        <div class="wv-box"><span>${SLOTS[it.slot].n} 가치</span><b class="wv-num">0</b><i class="wv-bar"><b class="wv-fill"></b></i></div>
        <ul class="opt-list">${optRowsHtml(it)}</ul>
        <div class="tease"></div>
        <div class="score-line">그림 점수 ${bars}</div>
        ${cur ? `<p class="muted">지금 장착: ${esc(cur.name)} (가치 ${fmt(itemValue(cur))}) ${better ? '→ <b style="color:#1f9d57">더 좋아요!</b>' : ''}</p>` : ''}
        </div>
      </div>
      <div class="actions">
        <button data-a="equip" class="btn-yellow">장착하기</button>
        <button data-a="keep">보관하기</button>
        <button data-a="share">${ic('share')}자랑하기</button>
      </div>`, {
      equip() { applyName(); equipKeepHp(it.slot, it.id); save(); closeModal(); toast(`${it.name} 장착!`); if (curTab === 'gear') renderGear(); },
      keep() { applyName(); save(); closeModal(); if (curTab === 'gear') renderGear(); },
      share() { applyName(); shareItem(it); },
    });
    function applyName() { const v = $('#new-name') && $('#new-name').value.trim(); if (v) it.name = v.slice(0, 14); }
    AU.sfx.reveal(it.r);
    if (it.r >= 3) vib([60, 40, 120]);
    playOptReveal($('#rv'), it, () => {});
  }, 1100);
}

// 재련: 보석으로 옵션만 다시 굴리고, 새 옵션/기존 옵션 중 고른다 (그림·등급은 그대로)
const reforgeCost = it => 15 * (it.r + 1);
function reforge(it) {
  const c = reforgeCost(it);
  if (S.gems < c) return toast('보석이 부족해요');
  S.gems -= c; track('reforge'); save();
  const cand = { ...it, opts: rollOpts(it.r, it.bp) };
  if (it.opts && it.opts.some(o => o.bp) && !cand.opts.some(o => o.bp)) cand.opts.unshift(it.opts.find(o => o.bp));
  openModal(`
    <h2>${ic('gem')}재련 결과</h2>
    <div class="rf-cols">
      <div><div class="rf-h">기존 <b>${fmt(itemValue(it))}</b></div><ul class="opt-list static">${optRowsHtml(it)}</ul></div>
      <div id="rv"><div class="rf-h">새 옵션 <b class="wv-num">0</b></div><i class="wv-bar"><b class="wv-fill"></b></i><ul class="opt-list">${optRowsHtml(cand)}</ul><div class="tease"></div></div>
    </div>
    <div class="actions"><button data-a="take" class="btn-yellow" disabled>새 옵션으로</button><button data-a="keep" disabled>기존 유지</button></div>`, {
    take() { it.opts = cand.opts; dirty(); save(); toast('✨ 새 옵션 적용!'); showItem(it); if (curTab === 'gear') renderGear(); },
    keep() { showItem(it); },
  });
  playOptReveal($('#rv'), cand, () => $$('#modal-body .actions button').forEach(b => { b.disabled = false; }));
}

// 자랑하기 카드
async function shareItem(it) {
  track('share'); save();
  const N = 1080, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d');
  const loadIm = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  // 위: 장비를 모두 갖춘 노트맨 vs 챕터 보스
  const SH = 700, GG = 600, KK = 3.7, ch = chapterNo(S.stage) - 1;
  x.save(); x.beginPath(); x.rect(0, 0, N, SH); x.clip();
  A.drawWorld(x, { W: N, H: SH, G: GG, K: KK, bg: 400, chapterIdx: ch, t: 1.3 });
  const imgs = {};
  for (const k of SLOT_KEYS) {
    const src = k === it.slot ? it : lookItem(k);
    if (!src) continue;
    const im = await loadIm(src.img);
    if (im) imgs[k] = stickerize(im);
  }
  if (imgs.pet) A.drawPet(x, imgs.pet, 320 - 46 * KK, GG - 92 * KK, KK, 0, 0);
  A.drawMonster(x, { x: 840, r: 34, type: monsterType(S.stage), boss: true, seed: 11, hitT: 0, hp: 1, max: 1, moving: false, lunge: 0, kb: 0, die: 0 }, { G: GG, K: KK * 0.85, t: 1.1, heroX: 320, chapter: ch });
  const faceIm = S.avatar ? await loadIm(S.avatar) : null;
  A.drawHero(x, { x: 320, G: GG, K: KK, t: 1.2, walking: false, ph: 0, swing: 0.55, dead: 0, flash: 0, buff: 0, imgs: { weapon: imgs.weapon || null, hat: imgs.hat || null, armor: imgs.armor || null }, face: faceIm ? stickerize(faceIm, 0.6) : null, hpFrac: 1, drawDefaultWeapon: A.drawPencil, hair: myHair() });
  A.drawFx(x, { type: 'slash', x: 690, y: GG - 150, crit: true, life: 0.12, max: 0.16 }, KK);
  x.restore();
  x.strokeStyle = '#232a4d'; x.lineWidth = 8; x.beginPath(); x.moveTo(0, SH); x.lineTo(N, SH); x.stroke();
  // 제목
  x.textAlign = 'center'; x.lineJoin = 'round';
  x.font = '78px Jua, sans-serif'; x.lineWidth = 16; x.strokeStyle = '#232a4d'; x.strokeText('노트맨 키우기', N / 2, 100);
  x.fillStyle = '#ffd23f'; x.fillText('노트맨 키우기', N / 2, 100);
  // 아래: 아이템 카드
  x.fillStyle = '#fdf8ec'; x.fillRect(0, SH + 4, N, N - SH);
  x.strokeStyle = '#d7e2f5'; x.lineWidth = 3;
  for (let y = SH + 50; y < N; y += 46) { x.beginPath(); x.moveTo(0, y); x.lineTo(N, y); x.stroke(); }
  const rc = ['#9aa3b5', '#4c8dff', '#9b6bff', '#ff9f43', '#ff4f8b'][it.r];
  x.fillStyle = '#fff'; x.strokeStyle = rc; x.lineWidth = 12;
  A.roundRect(x, 50, SH + 34, 260, 260, 28); x.fill(); x.stroke();
  const raw = await loadIm(it.img);
  if (raw) x.drawImage(raw, 60, SH + 44, 240, 240);
  x.textAlign = 'left';
  x.fillStyle = rc; A.roundRect(x, 350, SH + 44, 150, 58, 18); x.fill();
  x.strokeStyle = '#232a4d'; x.lineWidth = 5; x.stroke();
  x.fillStyle = '#fff'; x.font = '40px Jua, sans-serif'; x.fillText(RAR[it.r].n, 378, SH + 88);
  x.fillStyle = '#232a4d'; x.font = '58px Jua, sans-serif'; x.fillText(it.name, 350, SH + 170);
  x.font = '34px Jua, sans-serif'; x.fillStyle = '#6b7394';
  itemLines(it).slice(0, 2).forEach((l, k) => x.fillText(l, 350, SH + 222 + k * 44));
  x.textAlign = 'center'; x.fillStyle = '#232a4d'; x.font = '34px Jua, sans-serif';
  x.fillText(`내가 직접 그린 ${SLOTS[it.slot].n}로 스테이지 ${S.best} 돌파!  #노트맨키우기`, N / 2, N - 28);
  const blob = await new Promise(res => c.toBlob(res, 'image/png'));
  const file = new File([blob], 'noteman.png', { type: 'image/png' });
  const text = `내가 그린 ${RAR[it.r].n} ${SLOTS[it.slot].n} "${it.name}" 어때? #노트맨키우기${it.theme ? ' #오늘의낙서_' + it.theme.replace(/\s/g, '') : ''}`;
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text, title: '노트맨 키우기' }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `noteman-${it.id}.png`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  toast('📥 자랑 카드를 저장했어요!');
}

// ───────────────────────── 노트맨 카드 (갤러리·동료용 이미지) ─────────────────────────
// 투명 배경 320×320에 외형·얼굴·펫을 입은 노트맨 전신을 그린다
function renderCardFrom(imgs, face, hair = null) {
  const N = 320, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d');
  if (imgs.pet) A.drawPet(x, imgs.pet, 150 - 46 * 2, 300 - 92 * 2, 2, 0.4, 0);
  A.drawHero(x, { x: 150, G: 300, K: 2, t: 0.4, walking: false, ph: 0, swing: 0, dead: 0, flash: 0, buff: 0, imgs, face, hpFrac: 1, drawDefaultWeapon: A.drawPencil, hair });
  return c;
}
const myCard = () => renderCardFrom(lookImgs(), avatarImg(), myHair()).toDataURL('image/png');

// 데모 모드용 "예시" 노트맨: 무작위 낙서 장비를 입힌 견본 (실제 유저처럼 보이지 않게 '예시' 표시)
function doodle(fn) { const c = document.createElement('canvas'); c.width = c.height = 192; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round'; fn(x, 192); return stickerize(c); }
function makeExamples() {
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const cols = PALETTE.filter(p => p.el >= 0).map(p => p.hex), th = todayTheme(), day = new Date().toDateString();
  return Array.from({ length: 6 }, (_, i) => {
    const c1 = pick(cols), c2 = pick(cols);
    const imgs = {
      weapon: doodle((x, n) => { x.strokeStyle = c1; x.lineWidth = 12; x.beginPath(); x.moveTo(0.2 * n, 0.8 * n); x.lineTo(rnd(0.6, 0.8) * n, rnd(0.15, 0.3) * n); x.stroke(); x.fillStyle = c2; x.beginPath(); x.arc(rnd(0.65, 0.8) * n, rnd(0.15, 0.3) * n, rnd(18, 34), 0, 7); x.fill(); }),
      hat: Math.random() < 0.8 ? doodle((x, n) => { x.fillStyle = c2; x.beginPath(); x.moveTo(0.2 * n, 0.6 * n); x.lineTo(0.5 * n, rnd(0.12, 0.3) * n); x.lineTo(0.8 * n, 0.6 * n); x.closePath(); x.fill(); x.fillStyle = c1; x.beginPath(); x.arc(0.5 * n, rnd(0.12, 0.3) * n, 12, 0, 7); x.fill(); }) : null,
      armor: Math.random() < 0.6 ? doodle((x, n) => { x.fillStyle = c1; x.fillRect(0.2 * n, 0.2 * n, 0.6 * n, 0.4 * n); x.fillStyle = c2; x.fillRect(0.2 * n, 0.6 * n, 0.6 * n, 0.16 * n); x.fillStyle = '#fff'; x.fillRect(0.47 * n, 0.24 * n, 0.06 * n, 0.3 * n); }) : null,
      pet: Math.random() < 0.5 ? doodle((x, n) => { x.fillStyle = c2; x.beginPath(); x.ellipse(0.5 * n, 0.55 * n, 0.26 * n, 0.22 * n, 0, 0, 7); x.fill(); x.fillStyle = '#232a4d'; [0.42, 0.58].forEach(ex => { x.beginPath(); x.arc(ex * n, 0.52 * n, 7, 0, 7); x.fill(); }); }) : null,
    };
    const face = doodle((x, n) => {
      x.fillStyle = pick(['#ffd2b0', '#ffffff', '#a3d94a', '#5cc8ff']); x.beginPath(); x.arc(0.5 * n, 0.5 * n, 0.32 * n, 0, 7); x.fill();
      x.strokeStyle = '#232a4d'; x.lineWidth = 6; x.stroke();
      x.fillStyle = '#232a4d'; [0.4, 0.6].forEach(ex => { x.beginPath(); x.arc(ex * n, 0.47 * n, 8, 0, 7); x.fill(); });
      x.lineWidth = 6; x.beginPath(); x.arc(0.5 * n, 0.58 * n, 0.12 * n, 0.2, Math.PI - 0.2); x.stroke();
      x.strokeStyle = pick(['#8a5a3c', '#232a4d', '#ff7eb6', '#ffb800']); x.lineWidth = 14;
      x.beginPath(); x.moveTo(0.22 * n, 0.4 * n); x.quadraticCurveTo(0.5 * n, rnd(0.02, 0.15) * n, 0.78 * n, 0.4 * n); x.stroke();
    });
    return {
      id: 'ex' + i, example: true, nick: `예시 노트맨 ${i + 1}`, card: renderCardFrom(imgs, face).toDataURL('image/png'),
      cp: Math.floor(rnd(2e3, 5e6)), stage: Math.floor(rnd(5, 120)), likes: Math.floor(rnd(2, 40)), wv: Math.floor(rnd(800, 9000)),
      theme: i < 2 ? th.t : '', day, createdAt: Date.now() - i * 3600e3,
    };
  });
}

// ───────────────────────── 노트맨 갤러리 ─────────────────────────
const NET = window.NMNet;
const UP_PER_DAY = 3;
let galSort = 'top';
const NICK_BAD = ['씨발', '시발', '병신', '개새', '좆', '느금', 'fuck', 'shit', 'sex'];
function nickProblem(n) {
  if (!n) return '닉네임을 적어주세요';
  if (n.length > 10) return '닉네임은 10자까지예요';
  if (/\d{5,}|@|https?:|www\./i.test(n)) return '전화번호·이메일·주소처럼 보이는 건 쓸 수 없어요';
  if (NICK_BAD.some(w => n.toLowerCase().includes(w))) return '바르고 고운 말을 써주세요';
  return '';
}
async function renderGallery() {
  const box = $('#gallery-box');
  const th = todayTheme(), day = new Date().toDateString();
  box.innerHTML = `
    <div class="gal-top">
      <span class="gal-mode ${NET.mode}">${NET.mode === 'firebase' ? '온라인' : '로컬 데모'}</span>
      <button class="buy cta" id="gal-up">${ic('share')}내 노트맨 올리기</button>
    </div>
    <div class="gal-tabs">${[['top', '인기'], ['new', '최신'], ['contest', `${ic('crown')}무기 대회`], ['theme', `오늘의 주제: ${th.t}`]].map(([k, n]) => `<button data-gs="${k}" class="${galSort === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    ${NET.mode === 'local' ? '<p class="muted gal-note">서버 연결 전이라 이 기기 안에서만 보여요. "예시"는 견본 노트맨이에요.</p>' : ''}
    <div class="gal-grid"><p class="muted">불러오는 중…</p></div>`;
  $('#gal-up').addEventListener('click', openUpload);
  $$('[data-gs]').forEach(b => b.addEventListener('click', () => { galSort = b.dataset.gs; renderGallery(); }));
  let list = [];
  try { list = await NET.list(galSort === 'theme' ? { sort: 'top', theme: th.t, day } : galSort === 'contest' ? { sort: 'wv' } : { sort: galSort }); }
  catch (e) { box.querySelector('.gal-grid').innerHTML = `<p class="muted">불러오지 못했어요 (${esc(e.message || e)})</p>`; return; }
  if (curTab !== 'gallery') return;
  box.querySelector('.gal-grid').innerHTML = list.length ? list.map((p, i) => `
    <div class="gcard ${p.mine ? 'mine' : ''}">
      ${galSort !== 'new' && i < 3 ? `<span class="g-rank r${i}">${i + 1}</span>` : ''}
      ${p.example ? '<span class="g-tag">예시</span>' : p.mine ? '<span class="g-tag mine">내 노트맨</span>' : ''}
      <img src="${esc(p.card)}" alt="" loading="lazy">
      <div class="g-nick">${esc(p.nick)}</div>
      <div class="g-meta">${galSort === 'contest' ? `무기 가치 <b>${fmt(p.wv || 0)}</b>` : `전투력 ${fmt(p.cp)} · ${p.stage}스테이지`}${p.theme ? ' · 오늘의 주제' : ''}</div>
      <div class="g-act">
        <button class="g-like ${p.liked ? 'on' : ''}" data-like="${esc(p.id)}" ${p.mine ? 'disabled' : ''}>${ic('hp')}<b>${p.likes}</b></button>
        ${p.mine ? `<button class="g-more" data-del="${esc(p.id)}">삭제</button>` : `<button class="g-more" data-rep="${esc(p.id)}">신고</button>`}
      </div>
    </div>`).join('') : `<p class="muted">${galSort === 'theme' ? '아직 오늘의 주제 노트맨이 없어요. 첫 번째가 되어보세요!' : galSort === 'contest' ? '아직 출전한 무기가 없어요. 직접 그린 무기로 1등에 도전하세요!' : '아직 올라온 노트맨이 없어요.'}</p>`;
  $$('[data-like]').forEach(b => b.addEventListener('click', async () => {
    try { const r = await NET.toggleLike(b.dataset.like); b.classList.toggle('on', r.liked); b.querySelector('b').textContent = r.likes; if (r.liked) { AU.sfx.coin(); track('like'); } }
    catch (e) { toast('잠시 후 다시 시도해주세요'); }
  }));
  $$('[data-rep]').forEach(b => b.addEventListener('click', async () => {
    if (!confirm('이 그림을 신고할까요? 신고가 쌓이면 숨겨져요.')) return;
    try { await NET.report(b.dataset.rep); toast('신고했어요. 고마워요!'); renderGallery(); } catch (e) { toast('잠시 후 다시 시도해주세요'); }
  }));
  $$('[data-del]').forEach(b => b.addEventListener('click', async () => {
    if (!confirm('내 노트맨을 갤러리에서 지울까요?')) return;
    try { await NET.remove(b.dataset.del); renderGallery(); } catch (e) { toast('잠시 후 다시 시도해주세요'); }
  }));
}
function openUpload() {
  const day = new Date().toDateString();
  if (S.up.day !== day) S.up = { day, n: 0 };
  if (S.up.n >= UP_PER_DAY) return toast(`오늘은 ${UP_PER_DAY}번까지 올릴 수 있어요`);
  const card = myCard(), th = todayTheme();
  const themed = SLOT_KEYS.some(k => { const it = lookItem(k); return it && it.theme === th.t; });
  openModal(`
    <h2>${ic('share')}내 노트맨 올리기</h2>
    <div class="up-row">
      <img class="up-card" src="${card}" alt="">
      <div class="up-form">
        <label>닉네임 <small>(10자까지)</small></label>
        <input class="name-in" id="up-nick" maxlength="10" value="${esc(S.nick || '')}" placeholder="예: 낙서왕">
        <p class="muted up-info">전투력 ${fmt(st().cp)} · 최고 스테이지 ${S.best}${bestWeapon() ? `<br>무기 대회 출전: 「${esc(bestWeapon().name)}」 가치 ${fmt(itemValue(bestWeapon()))}` : ''}${themed ? `<br>오늘의 주제 「${th.t}」 참가!` : ''}</p>
        <p class="up-warn">올리면 ${NET.mode === 'firebase' ? '다른 사람들이 볼 수 있어요' : '갤러리에 보여요'}. 실명·연락처를 쓰거나 실제 사람을 알아볼 수 있는 그림은 올리지 마세요. 부적절한 그림은 신고로 숨겨져요.</p>
      </div>
    </div>
    <div class="actions"><button data-a="go" class="btn-yellow">올리기</button><button data-a="cancel">취소</button></div>`, {
    async go() {
      const nick = ($('#up-nick').value || '').trim(), bad = nickProblem(nick);
      if (bad) return toast(bad);
      const btn = $('#modal [data-a=go]'); btn.disabled = true; btn.textContent = '올리는 중…';
      try {
        await NET.upload({ nick, card, cp: st().cp, stage: S.best, theme: themed ? th.t : '', day, wv: bestWeapon() ? itemValue(bestWeapon()) : 0 });
        S.nick = nick; S.up.n++; track('upload'); save();
        closeModal(); toast('🎉 갤러리에 올렸어요!'); AU.sfx.clear();
        galSort = 'new'; if (curTab === 'gallery') renderGallery();
      } catch (e) { btn.disabled = false; btn.textContent = '올리기'; toast('올리지 못했어요: ' + (e.message || e)); }
    },
    cancel: closeModal,
  });
}

// ───────────────────────── 동료 노트맨 ─────────────────────────
// 다른 사람(데모 모드에선 예시) 노트맨이 가끔 찾아와 30초간 공격력 +20%. 탭하면 좋아요
const ALLY_TIME = 30;
async function summonAlly() {
  let list = [];
  try { list = await NET.randomAllies(1); } catch (e) { return; }
  const p = list[0];
  if (!p || B.ally || B.mode !== 'stage') return;
  const im = new Image(); // 전투 캔버스는 픽셀을 읽지 않으므로 CORS 설정 없이도 서버 이미지를 그릴 수 있다
  im.onload = () => {
    if (B.ally) return;
    B.ally = { p, im, x: -60 * K, t: ALLY_TIME, shotT: 1.2, liked: !!p.liked };
    toast(`🤝 「${p.nick}」의 노트맨이 도우러 왔어요! 공격력 +20%`); AU.sfx.quest(); track('ally');
  };
  im.src = p.card;
}
function tickAlly(dt) {
  if (!B.ally) { B.allyT = (B.allyT ?? 75) - dt; if (B.allyT <= 0 && B.mode === 'stage' && !B.bossOn) { B.allyT = rand(150, 240); summonAlly(); } return; }
  const a = B.ally, home = Math.max(HX - 82 * K, 44 * K);
  a.t -= dt;
  if (a.t > 0) {
    a.x += (home - a.x) * Math.min(1, dt * 3);
    a.shotT -= dt;
    const f = frontEnemy();
    if (a.shotT <= 0 && f && f.x - HX < 90 * K) {
      a.shotT = 1.5;
      B.shots.push({ x: a.x + 30 * K, y: G - 70 * K, sx: a.x + 30 * K, sy: G - 70 * K, target: f, t: 0, color: '#ffd23f', mult: 0.3 });
    }
  } else {
    a.x -= 160 * K * dt;
    if (a.x < -80 * K) { floater(40 * K, G - 120 * K, '고마워!', '#3ccf7a', 16); B.ally = null; }
  }
}
function allyBonus() { return B.ally && B.ally.t > 0 ? 1.2 : 1; }
function drawAlly(c) {
  const a = B.ally; if (!a) return;
  const S0 = 125 * K, bob = Math.sin(B.t * 3) * 2 * K;
  c.save(); c.globalAlpha = 0.95;
  c.drawImage(a.im, a.x - S0 * 0.47, G - S0 * 0.94 + bob, S0, S0);
  // 이름표는 발밑에 (위쪽은 HUD에 가려서)
  c.font = `${Math.round(Math.min(13, 7 * K))}px Jua, sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round';
  const label = (a.p.example ? '예시 · ' : '') + a.p.nick + (!a.liked && !a.p.example && !a.p.mine ? ' · 탭해서 좋아요' : '');
  const lw = c.measureText(label).width + 14, ly = G - S0 * 0.86 + bob, lx = Math.max(lw / 2 + 4, a.x);
  c.fillStyle = 'rgba(255,255,255,.92)'; c.strokeStyle = '#232a4d'; c.lineWidth = 2;
  A.roundRect(c, lx - lw / 2, ly - 10, lw, 20, 9); c.fill(); c.stroke();
  c.fillStyle = '#232a4d'; c.textBaseline = 'middle'; c.fillText(label, lx, ly + 1);
  c.restore();
}
async function tapAlly(x, y) {
  const a = B.ally;
  if (!a || Math.abs(x - a.x) > 45 * K || y < G - 150 * K || y > G) return false;
  if (a.liked || a.p.example || a.p.mine) { floater(a.x, G - 150 * K, a.p.example ? '예시 노트맨이에요' : '좋아요!', '#ff5a8a', 15); return true; }
  a.liked = true;
  for (let i = 0; i < 8; i++) B.parts.push({ x: a.x, y: G - 100 * K, vx: rand(-60, 60) * K, vy: rand(-220, -100) * K, life: 0.7, color: '#ff5a8a', r: rand(2, 4) * K });
  floater(a.x, G - 150 * K, '좋아요!', '#ff5a8a', 18);
  try { await NET.toggleLike(a.p.id); track('like'); } catch (e) { /* 무시 */ }
  return true;
}

// ───────────────────────── 설정 ─────────────────────────
$('#btn-settings').addEventListener('click', () => {
  const t = st();
  openModal(`
    <h2>${ic('settings')}설정</h2>
    <ul class="stats">
      <li>공격력 ${fmt(t.atk)}</li><li>체력 ${fmt(t.maxHp)}</li>
      <li>공격 속도 ${t.aps.toFixed(2)}</li><li>치명타 ${pct(t.crit)} / ${pct(t.cd)}</li>
      <li>골드 배율 x${t.goldMul.toFixed(2)}</li><li>스킬 피해 x${t.skill.toFixed(2)}</li>
      <li>처치 ${fmt(S.stats.kills)}</li><li>그린 장비 ${S.stats.draws}</li>
    </ul>
    <div class="actions">
      <button data-a="sound">${ic('sound')}효과음 ${S.sound ? 'ON' : 'OFF'}</button>
      <button data-a="bgm">${ic('sound')}배경음 ${S.bgm ? 'ON' : 'OFF'}</button>
      <button data-a="vib">${ic('vib')}진동 ${S.vibrate ? 'ON' : 'OFF'}</button>
      <button data-a="help">${ic('quest')}게임 방법</button>
    </div>
    <div class="actions">
      <button data-a="exp">저장 코드 복사</button>
      <button data-a="imp">저장 코드 불러오기</button>
    </div>
    <div class="actions">
      <button data-a="reset" style="color:var(--red)">처음부터 다시</button>
      <button data-a="close">닫기</button>
    </div>
    <p class="muted" style="text-align:center"><a href="privacy.html" target="_blank" rel="noopener">개인정보처리방침</a> · v${VERSION}</p>`, {
    sound() { S.sound = !S.sound; AU.setSfx(S.sound); save(); $('#btn-settings').click(); },
    bgm() { S.bgm = !S.bgm; AU.setBgm(S.bgm); save(); $('#btn-settings').click(); },
    vib() { S.vibrate = !S.vibrate; save(); $('#btn-settings').click(); },
    help: showHelp,
    async exp() {
      const code = btoa(unescape(encodeURIComponent(JSON.stringify(S))));
      try { await navigator.clipboard.writeText(code); toast('📋 복사했어요! 안전한 곳에 붙여넣어 보관하세요'); }
      catch (e) { prompt('아래 코드를 복사하세요', code); }
    },
    imp() {
      const code = prompt('저장 코드를 붙여넣으세요');
      if (!code) return;
      try {
        const d = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
        if (typeof d !== 'object' || d.v !== 1) throw 0;
        noSave = true; localStorage.setItem(SAVE_KEY, JSON.stringify(d)); location.reload();
      } catch (e) { toast('올바르지 않은 코드예요'); }
    },
    reset() {
      if (!confirm('정말 모든 진행을 지우고 처음부터 시작할까요?')) return;
      noSave = true; localStorage.removeItem(SAVE_KEY); location.reload();
    },
    close: closeModal,
  });
});
function showHelp() {
  const step = (icn, t, d) => `<div class="row"><div class="ic-tile" style="--c:#fff4c2">${ic(icn)}</div><div class="info"><div class="t">${t}</div><div class="d">${d}</div></div></div>`;
  openModal(`
    <h2 style="justify-content:center">노트맨 키우기</h2>
    <p class="muted" style="text-align:center;margin-top:-4px">내가 그린 무기로 싸우는 방치형 RPG</p>
    <div class="help-steps">
    ${step('draw', '1. 장비를 직접 그려요', '그린 그림이 그대로 무기·모자·갑옷이 돼요. 여러 색으로 크고 자세히 그릴수록 높은 등급!')}
    ${step('grow', '2. 알아서 싸워요', '노트맨은 자동으로 사냥해요. 골드로 성장시키고 보스를 잡으세요.')}
    ${step('quest', '3. 퀘스트를 따라가요', '반짝이는 곳을 누르면 돼요. 꺼져 있어도 최대 8시간 골드가 쌓여요.')}
    </div>
    <p class="muted" style="font-size:14px">가장 많이 쓴 색이 속성이 돼요 — 검정: 공격 · 빨강: 치명 피해 · 파랑: 공속 · 초록: 골드 · 노랑: 치명 확률 · 보라: 스킬</p>
    <div class="actions"><button data-a="close" class="btn-yellow big">시작하기!</button></div>`, { close: closeModal });
}

// ───────────────────────── 오프라인 보상 ─────────────────────────
function offlineReward(sec) {
  if (sec < 60) return;
  sec = Math.min(sec, OFFLINE_MAX);
  const t = st(), s = S.stage;
  const killTime = mHP(s) / t.power + 1.0;
  const gold = goldGain(gk(s)) / killTime * sec * 0.6;
  const ink = Math.min(30, Math.floor(sec / 900));
  openModal(`
    <div class="card-reveal">
      <h2 style="justify-content:center">${ic('moon')}쉬는 동안…</h2>
      <p>노트맨이 <b>${fmtTime(sec)}</b> 동안 혼자 사냥했어요!</p>
      <div class="big-num">${ic('gold')}${fmt(gold)}</div>
      ${ink ? `<div class="big-num" style="font-size:24px">${ic('ink')}+${ink}</div>` : ''}
    </div>
    <div class="actions">
      <button data-a="take">받기</button>
      <button data-a="ad" class="btn-yellow">${ic('play')}광고 보고 2배</button>
    </div>`, {
    take() { grant(1); },
    async ad() { if (await Ads.rewarded('오프라인 보상 2배')) grant(2); },
  });
  let got = false;
  function grant(mul) {
    if (got) return;
    got = true;
    S.gold += gold * mul; S.ink += ink; save(); closeModal();
    mul > 1 ? AU.sfx.clear() : Snd.coin();
  }
}

// ───────────────────────── 메인 루프 ─────────────────────────
$('#btn-boss').addEventListener('click', challengeBoss);
$('#quest-bar').addEventListener('click', e => {
  if (e.target.closest('#q-claim') && claimMain()) { lastQuestKey = ''; return; }
  openQuests();
});
let last = performance.now(), uiT = 0, saveT = 0, tabT = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  update(dt);
  render();
  if (!$('#draw-modal').classList.contains('hidden')) renderPreview(B.t);
  uiT += dt; saveT += dt; tabT += dt;
  if (uiT > 0.1) { uiT = 0; updateTop(); updateQuestBar(); updateFinger(); }
  if (tabT > 0.4) { tabT = 0; if (curTab === 'grow') refreshUpg(); if (curTab === 'shop' && (S.freeAt > Date.now() || boostOn()) && Math.floor(B.t) % 2 === 0) renderShop(); }
  if (saveT > 5) { saveT = 0; save(); }
  requestAnimationFrame(loop);
}
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); save(); }
  else if (hiddenAt) { offlineReward((Date.now() - hiddenAt) / 1000); hiddenAt = 0; last = performance.now(); }
});
window.addEventListener('pagehide', save);

// 테스트·QA용 (주소에 ?debug 를 붙였을 때만)
if (/[?&]debug\b/.test(location.search)) window.__nm = {
  get S() { return S; }, B, st, analyze, D, lookImgs, avatarImg, bossName, replaySpeed, mainQuest, track, autoGrow, perkOn, REB_PERKS, RB, showGifts, openDraw, drawCost, STAMPS, HAIRS, myHair, openHair, BLUEPRINTS, rarityChances, STORY, say, showEnding, bossWin, enhanceOnce, doEnhance, plusTier, PLUS_TIERS, tapAttack, summonAlly, renderGallery, bossTap, fuse, fuseMats, enterDungeon, doRebirth, todayTheme, gainExp, expNeed, update, UPG, buy, buyInfo, claimMain, challengeBoss, itemMain, SLOTS,
  setBuyN(n) { buyN = n; },
  forceOpts(...ks) { DBG_OPTS.push(...ks); },
  // 밸런스 봇용: 그림 없이 장비 생성 (그림 점수 q)
  makeItem(slot, q) {
    const r = S.stats.draws === 0 ? Math.max(1, rollRarity(q)) : rollRarity(q), bp = slot === 'weapon' ? 'sword' : undefined;
    const it = { id: S.nextId++, slot, r, q, el: Math.floor(Math.random() * 6), lvl: Math.max(1, S.maxStage), name: 'bot', img: '', t: Date.now(), bp, opts: rollOpts(r, bp) };
    S.items.push(it); S.stats.draws++; track('draws'); track({ weapon: 'drawWeapon', hat: 'drawHat', armor: 'drawArmor', pet: 'drawPet' }[slot]);
    return it;
  },
  equip(it) { equipKeepHp(it.slot, it.id); },
};

// 타이틀 화면: 뒤에서 전투가 돌아가는 채로 로고 → 터치하면 시작 (오디오 잠금 해제 겸)
function showTitle(next) {
  const t = $('#title');
  t.querySelector('.logo').innerHTML = [...'노트맨 키우기'].map((ch, i) => ch === ' ' ? '<i class="sp"></i>' : `<span style="--i:${i}">${ch}</span>`).join('');
  t.querySelector('.ver').textContent = 'v' + VERSION;
  t.classList.remove('hidden');
  const go = () => {
    t.removeEventListener('pointerdown', go);
    t.classList.add('out');
    AU.sfx.quest(); if (S.bgm) AU.music.start();
    setTimeout(() => { t.classList.add('hidden'); t.classList.remove('out'); next(); }, 380);
  };
  t.addEventListener('pointerdown', go);
}
window.NM_HERO_SCALE = 0.8; // 도트 1칸 = 화면 3px (세로 390 기준)
function init() {
  $('#stage-slot').appendChild($('#stage-badge')); // 스테이지 정보는 상단 줄에 (영웅 위 공간을 비운다)
  NET.ready().then(() => { if (NET.mode === 'local') setTimeout(() => NET.setExamples(makeExamples()), 600); if (NET.error) console.warn(NET.error); });
  AU.setSfx(S.sound); AU.setBgm(S.bgm, false);
  $$('[data-icon]').forEach(el => { el.innerHTML = window.NMArt.ICONS[el.dataset.icon] || ''; });
  resize();
  heroFull();
  updateAvatarChip();
  renderSkills(); updateStageUI(); renderTab(); updateTop();
  const away = (Date.now() - S.lastSeen) / 1000;
  showTitle(() => {
    const after = () => { if (!S.tutorial) { S.tutorial = 1; S.avatarAsked = 1; save(); } else offlineReward(away);
      if (!storySeen('pro')) { storyMark('pro'); storyMark('c0'); STORY.prologue.forEach(l => say('노트맨', l)); say('노트맨', STORY.ch[0].intro); save(); } };
    after();
  });
  requestAnimationFrame(loop);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(init, init); else init();
})();
