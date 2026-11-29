/* Firebase 설정 — 비어 있으면 로컬 데모 모드로 동작한다.
 * Firebase 콘솔 → 프로젝트 설정 → 내 앱(웹) → SDK 설정의 firebaseConfig 값을 붙여넣는다.
 * (이 값들은 공개되어도 되는 식별자다. 실제 보호는 firestore.rules / storage.rules 와 App Check 가 한다.)
 * 자세한 순서: FIREBASE.md
 */
window.NOTEMAN_FIREBASE = window.NOTEMAN_FIREBASE || null;
/* 예시:
window.NOTEMAN_FIREBASE = {
  apiKey: '...',
  authDomain: 'noteman-xxxx.firebaseapp.com',
  projectId: 'noteman-xxxx',
  storageBucket: 'noteman-xxxx.firebasestorage.app',
  messagingSenderId: '...',
  appId: '...',
};
*/
