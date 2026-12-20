// Stockage local (localStorage) + points d'accroche pour la synchro Firebase.
// Chaque entité a { id, updatedAt } ; une suppression laisse une « pierre tombale » { deleted: true }
// pour que la synchro puisse propager l'effacement entre appareils.

const KEY = 'sks:v1';
export const KINDS = ['players', 'crews', 'games'];

const blank = () => ({
  players: {}, crews: {}, games: {},
  settings: { theme: 'auto', vibration: true },
});

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && typeof raw === 'object') {
      const s = blank();
      for (const k of KINDS) s[k] = raw[k] || {};
      s.settings = { ...s.settings, ...(raw.settings || {}) };
      return s;
    }
  } catch (e) { /* données corrompues : on repart d'une base vide */ }
  return blank();
}

let state = load();
const subs = new Set();
let cloudPush = null;
let saveTimer = null;

export const uid = () =>
  (globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID()
    : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

function persist(now = false) {
  const run = () => {
    saveTimer = null;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('Stockage plein ou indisponible', e); }
  };
  if (now) { clearTimeout(saveTimer); run(); return; }
  if (!saveTimer) saveTimer = setTimeout(run, 120);
}
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => persist(true));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') persist(true); });
}

function emit(type, detail) { for (const fn of [...subs]) { try { fn(type, detail); } catch (e) { console.error(e); } } }

export const store = {
  subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
  setCloud(push) { cloudPush = push; },

  list(kind) { return Object.values(state[kind]).filter((x) => !x.deleted); },
  get(kind, id) { const x = state[kind][id]; return x && !x.deleted ? x : null; },
  raw(kind) { return state[kind]; },

  /** Crée ou met à jour une entité (objet complet avec id). */
  save(kind, obj) {
    if (!obj.id) obj.id = uid();
    if (!obj.createdAt) obj.createdAt = Date.now();
    obj.updatedAt = Date.now();
    state[kind][obj.id] = obj;
    persist();
    if (cloudPush) cloudPush(kind, obj);
    emit('change', { kind, id: obj.id });
    return obj;
  },

  remove(kind, id) {
    const tomb = { id, deleted: true, updatedAt: Date.now() };
    state[kind][id] = tomb;
    persist();
    if (cloudPush) cloudPush(kind, tomb);
    emit('change', { kind, id });
  },

  /** Fusion d'une entité venue du cloud (la plus récente gagne). */
  mergeRemote(kind, obj) {
    if (!obj || !obj.id) return false;
    const local = state[kind][obj.id];
    if (local && (local.updatedAt || 0) >= (obj.updatedAt || 0)) return false;
    state[kind][obj.id] = obj;
    persist();
    emit('remote', { kind, id: obj.id });
    return true;
  },

  settings() { return state.settings; },
  setSetting(key, value) {
    state.settings[key] = value;
    persist();
    emit('settings', { key, value });
  },

  /** Sauvegarde complète (export manuel). */
  exportAll() {
    const out = { app: 'skull-king-score', version: 1, exportedAt: new Date().toISOString() };
    for (const k of KINDS) out[k] = this.list(k);
    return out;
  },
  importAll(data) {
    if (!data || data.app !== 'skull-king-score') throw new Error('Fichier non reconnu');
    let n = 0;
    for (const k of KINDS) {
      for (const obj of data[k] || []) {
        if (!obj.id) continue;
        const local = state[k][obj.id];
        if (!local || (local.updatedAt || 0) < (obj.updatedAt || 0)) {
          state[k][obj.id] = obj; n++;
          if (cloudPush) cloudPush(k, obj);
        }
      }
    }
    persist(true);
    emit('change', { kind: 'all' });
    return n;
  },
  flush() { persist(true); },
};

// Aide de test / débogage
if (typeof window !== 'undefined') window.__sks = { store };
