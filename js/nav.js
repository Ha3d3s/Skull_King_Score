// Navigation minimale + thème. Les écrans sont enregistrés par app.js via setRenderer().
import { store } from './store.js';

export const app = { view: 'home', params: {} };
let renderer = () => {};
export const setRenderer = (fn) => { renderer = fn; };

/** Change d'écran. replace=true : remplace l'entrée d'historique (onglets, fin de partie). */
export function go(view, params = {}, { replace = false } = {}) {
  app.view = view; app.params = params;
  const st = { view, params };
  try { if (replace) history.replaceState(st, ''); else history.pushState(st, ''); } catch (e) { /* ignore */ }
  renderer();
  window.scrollTo(0, 0);
}
export const rerender = () => renderer();

/** Applique le thème : clair / sombre / auto (suit le système). */
export function applyTheme() {
  const t = store.settings().theme || 'auto';
  const sysDark = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
  const dark = t === 'dark' || (t === 'auto' && sysDark);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', dark ? '#060b17' : '#f5efe0');
}
