// Synchronisation Firebase (Auth Google + Firestore). Chargée à la demande : sans configuration,
// l'appli reste 100 % locale et ne télécharge rien.
import defaultConfig from './firebase-config.js';
import { store, KINDS } from './store.js';

const SDK = 'https://www.gstatic.com/firebasejs/10.14.1';
const CFG_KEY = 'sks:fbconfig';

let listeners = new Set();
let app = null, auth = null, db = null, fsm = null, authm = null;
let unsubs = [];
let readyPromise = null;

export const cloud = {
  status: 'off',   // off | unconfigured | signedout | connecting | online | error
  user: null,
  error: '',

  config() {
    try {
      const local = JSON.parse(localStorage.getItem(CFG_KEY) || 'null');
      if (local && local.apiKey) return local;
    } catch (e) { /* ignore */ }
    return defaultConfig;
  },
  configured() { const c = this.config(); return !!(c.apiKey && c.projectId && c.appId); },
  saveConfig(cfg) { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); },
  clearConfig() { localStorage.removeItem(CFG_KEY); },

  onStatus(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  async init() {
    if (!this.configured()) { set('unconfigured'); return; }
    set('connecting');
    try {
      await ensureSdk();
      authm.onAuthStateChanged(auth, (user) => {
        cloud.user = user || null;
        if (user) startSync(user); else { stopSync(); set('signedout'); }
      });
      // retour éventuel d'une connexion par redirection
      authm.getRedirectResult(auth).catch((e) => fail(e));
    } catch (e) { fail(e); }
  },

  async signIn() {
    try {
      await ensureSdk();
      const provider = new authm.GoogleAuthProvider();
      try {
        await authm.signInWithPopup(auth, provider);
      } catch (e) {
        if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment'].includes(e.code)) {
          await authm.signInWithRedirect(auth, provider);
        } else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') {
          throw e;
        }
      }
    } catch (e) { fail(e); }
  },

  async signOut() {
    try { if (auth) await authm.signOut(auth); } catch (e) { fail(e); }
  },

  /** Poussée immédiate d'une entité (appelée par le store à chaque modification). */
  push(kind, obj) {
    if (!db || !cloud.user || cloud.status === 'error') return;
    const key = `${kind}/${obj.id}`;
    pending.set(key, [kind, obj]);
    clearTimeout(timers.get(key));
    timers.set(key, setTimeout(() => flushOne(key), 700)); // regroupe les taps rapides
  },
};

const pending = new Map();
const timers = new Map();
function flushOne(key) {
  const it = pending.get(key); pending.delete(key); timers.delete(key);
  if (!it || !db || !cloud.user) return;
  const [kind, obj] = it;
  const ref = fsm.doc(db, 'users', cloud.user.uid, kind, obj.id);
  fsm.setDoc(ref, clean(obj)).catch((e) => console.warn('Synchro : échec écriture', e));
}
addEventListener('pagehide', () => { for (const k of [...pending.keys()]) flushOne(k); });
store.setCloud((k, o) => cloud.push(k, o));

function set(status, error = '') {
  cloud.status = status; cloud.error = error;
  for (const fn of [...listeners]) { try { fn(status); } catch (e) { console.error(e); } }
}
function fail(e) {
  console.error('Firebase', e);
  set('error', humanError(e));
}
function humanError(e) {
  const c = e && e.code;
  if (c === 'auth/unauthorized-domain') return "Domaine non autorisé : ajoute ton domaine GitHub Pages dans Firebase › Authentication › Paramètres › Domaines autorisés.";
  if (c === 'auth/operation-not-allowed') return "La connexion Google n'est pas activée dans Firebase › Authentication › Méthode de connexion.";
  if (c === 'permission-denied') return "Accès refusé par les règles Firestore (voir firestore.rules).";
  if (c === 'auth/network-request-failed') return 'Réseau indisponible.';
  return (e && e.message) || 'Erreur inconnue';
}

const clean = (obj) => JSON.parse(JSON.stringify(obj));

async function ensureSdk() {
  if (app) return;
  if (!readyPromise) {
    readyPromise = (async () => {
      const [a, au, fs] = await Promise.all([
        import(`${SDK}/firebase-app.js`),
        import(`${SDK}/firebase-auth.js`),
        import(`${SDK}/firebase-firestore.js`),
      ]);
      authm = au; fsm = fs;
      app = a.initializeApp(cloud.config());
      auth = au.getAuth(app);
      try {
        db = fs.initializeFirestore(app, {
          localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }),
        });
      } catch (e) {
        db = fs.getFirestore(app); // cache persistant indisponible (navigation privée…)
      }
    })();
  }
  await readyPromise;
}

function stopSync() { unsubs.forEach((u) => u()); unsubs = []; }

function startSync(user) {
  stopSync();
  set('connecting');
  let pending = KINDS.length;
  for (const kind of KINDS) {
    const col = fsm.collection(db, 'users', user.uid, kind);
    let first = true;
    const un = fsm.onSnapshot(col, (snap) => {
      const remote = {};
      snap.docs.forEach((d) => { remote[d.id] = d.data(); });
      snap.docChanges().forEach((ch) => {
        if (ch.type !== 'removed') store.mergeRemote(kind, ch.doc.data());
      });
      if (first) {
        first = false;
        // envoie ce que le cloud ne connaît pas ou connaît en version plus ancienne
        const local = store.raw(kind);
        for (const obj of Object.values(local)) {
          const r = remote[obj.id];
          if (!r || (r.updatedAt || 0) < (obj.updatedAt || 0)) cloud.push(kind, obj);
        }
        if (--pending === 0) set('online');
      }
    }, (e) => fail(e));
    unsubs.push(un);
  }
}
