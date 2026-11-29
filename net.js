/* 노트맨 키우기 — 온라인: 노트맨 갤러리 · 좋아요 · 신고 · 동료 노트맨
 * firebase-config.js 에 설정이 있으면 Firebase(익명 로그인 + Firestore + Storage),
 * 없으면 로컬 데모 모드(내가 올린 것 + "예시" 노트맨, 기기 안에만 저장)로 동작한다.
 * 두 모드 모두 같은 함수를 제공한다:
 *   ready() · upload(post) · list({ sort, theme, day, max }) · toggleLike(id) · report(id) · remove(id) · randomAllies(n)
 */
window.NMNet = (() => {
'use strict';

const LIKED_KEY = 'noteman.liked.v1';
const likedLocal = () => { try { return JSON.parse(localStorage.getItem(LIKED_KEY) || '{}'); } catch (e) { return {}; } };
const saveLiked = m => { try { localStorage.setItem(LIKED_KEY, JSON.stringify(m)); } catch (e) { /* 무시 */ } };

// ───────────────────────── 로컬 데모 ─────────────────────────
function localProvider() {
  const KEY = 'noteman.gallery.v1';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{"posts":[]}'); } catch (e) { return { posts: [] }; } };
  const store = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { throw new Error('저장 공간이 부족해요'); } };
  let examples = [];
  const all = () => [...load().posts, ...examples];
  const decorate = p => ({ ...p, liked: !!likedLocal()[p.id] });
  return {
    mode: 'local', uid: 'local',
    setExamples(list) { examples = list; },
    async upload(p) {
      const d = load();
      const id = 'my' + Date.now();
      d.posts.unshift({ ...p, id, uid: 'local', mine: true, likes: 0, reports: 0, createdAt: Date.now() });
      d.posts = d.posts.slice(0, 12); // 데모 모드는 최근 12개만 보관
      store(d);
      return { id };
    },
    async list({ sort = 'top', theme, day, max = 30 } = {}) {
      let xs = all().filter(p => !p.hidden);
      if (theme) xs = xs.filter(p => p.theme === theme && (p.example || p.day === day));
      xs.sort(sort === 'top' ? (a, b) => b.likes - a.likes : sort === 'wv' ? (a, b) => (b.wv || 0) - (a.wv || 0) : (a, b) => b.createdAt - a.createdAt);
      return xs.slice(0, max).map(decorate);
    },
    async toggleLike(id) {
      const m = likedLocal(), liked = !m[id];
      if (liked) m[id] = 1; else delete m[id];
      saveLiked(m);
      const d = load(), p = d.posts.find(x => x.id === id) || examples.find(x => x.id === id);
      if (p) { p.likes = Math.max(0, p.likes + (liked ? 1 : -1)); if (!p.example) store(d); }
      return { liked, likes: p ? p.likes : 0 };
    },
    async report(id) {
      const d = load(), p = d.posts.find(x => x.id === id) || examples.find(x => x.id === id);
      if (p) { p.hidden = true; if (!p.example) store(d); }
    },
    async remove(id) { const d = load(); d.posts = d.posts.filter(p => p.id !== id); store(d); },
    async randomAllies(n) {
      const xs = all().filter(p => !p.hidden && !p.mine);
      return xs.sort(() => Math.random() - 0.5).slice(0, n);
    },
  };
}

// ───────────────────────── Firebase ─────────────────────────
async function firebaseProvider(cfg) {
  const F = await import('./vendor/firebase.bundle.js');
  const app = F.initializeApp(cfg);
  const auth = F.getAuth(app);
  await F.signInAnonymously(auth);
  const uid = auth.currentUser.uid;
  const db = F.getFirestore(app), stg = F.getStorage(app);
  const col = F.collection(db, 'notemen');
  const decorate = d => { const v = d.data(); return { id: d.id, ...v, createdAt: v.createdAt && v.createdAt.toMillis ? v.createdAt.toMillis() : 0, mine: v.uid === uid, liked: !!likedLocal()[d.id] }; };
  return {
    mode: 'firebase', uid,
    setExamples() { /* 서버 모드에서는 예시를 쓰지 않는다 */ },
    async upload(p) {
      const path = `cards/${uid}/${Date.now()}.png`;
      const r = F.ref(stg, path);
      await F.uploadString(r, p.card, 'data_url', { contentType: 'image/png' });
      const card = await F.getDownloadURL(r);
      const d = await F.addDoc(col, {
        uid, nick: p.nick, card, path, cp: p.cp, stage: p.stage, theme: p.theme || '', day: p.day, wv: Math.floor(p.wv || 0),
        likes: 0, reports: 0, hidden: false, createdAt: F.serverTimestamp(),
      });
      return { id: d.id };
    },
    async list({ sort = 'top', theme, day, max = 30 } = {}) {
      const cs = [F.where('hidden', '==', false)];
      if (theme) cs.push(F.where('theme', '==', theme), F.where('day', '==', day));
      cs.push(F.orderBy(sort === 'top' ? 'likes' : sort === 'wv' ? 'wv' : 'createdAt', 'desc'), F.limit(max));
      const snap = await F.getDocs(F.query(col, ...cs));
      return snap.docs.map(decorate);
    },
    async toggleLike(id) {
      const pref = F.doc(db, 'notemen', id), lref = F.doc(db, 'notemen', id, 'likes', uid);
      const res = await F.runTransaction(db, async tx => {
        const p = await tx.get(pref), l = await tx.get(lref);
        if (!p.exists()) throw new Error('사라진 노트맨이에요');
        const liked = !l.exists(), likes = p.data().likes + (liked ? 1 : -1);
        if (liked) tx.set(lref, { at: F.serverTimestamp() }); else tx.delete(lref);
        tx.update(pref, { likes });
        return { liked, likes };
      });
      const m = likedLocal(); if (res.liked) m[id] = 1; else delete m[id]; saveLiked(m);
      return res;
    },
    async report(id) {
      const pref = F.doc(db, 'notemen', id), rref = F.doc(db, 'notemen', id, 'reports', uid);
      await F.runTransaction(db, async tx => {
        const p = await tx.get(pref), r = await tx.get(rref);
        if (!p.exists() || r.exists()) return;
        const reports = p.data().reports + 1;
        tx.set(rref, { at: F.serverTimestamp() });
        tx.update(pref, { reports, hidden: reports >= 3 });
      });
    },
    async remove(id) {
      const pref = F.doc(db, 'notemen', id), snap = await F.getDoc(pref);
      if (!snap.exists() || snap.data().uid !== uid) return;
      await F.deleteObject(F.ref(stg, snap.data().path)).catch(() => {});
      await F.deleteDoc(pref);
    },
    async randomAllies(n) {
      const xs = (await this.list({ sort: Math.random() < 0.5 ? 'top' : 'new', max: 20 })).filter(p => !p.mine);
      return xs.sort(() => Math.random() - 0.5).slice(0, n);
    },
  };
}

// ───────────────────────── 시작 ─────────────────────────
let provider = localProvider(), error = '';
const cfg = window.NOTEMAN_FIREBASE;
const readyP = (cfg && cfg.apiKey)
  ? Promise.race([firebaseProvider(cfg), new Promise((_, no) => setTimeout(() => no(new Error('서버 연결 시간 초과')), 8000))]).then(p => { provider = p; }).catch(e => { error = String(e && e.message || e); console.warn('Firebase 연결 실패, 로컬 데모 모드로 동작', e); })
  : Promise.resolve();

return {
  ready: () => readyP,
  get mode() { return provider.mode; },
  get error() { return error; },
  setExamples: list => provider.setExamples(list),
  upload: p => provider.upload(p),
  list: o => provider.list(o),
  toggleLike: id => provider.toggleLike(id),
  report: id => provider.report(id),
  remove: id => provider.remove(id),
  randomAllies: n => provider.randomAllies(n),
};
})();
