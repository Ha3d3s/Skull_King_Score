// Point d'entrée : routeur, délégation des clics, thème, service worker, synchro.
import { app, setRenderer, go, rerender, applyTheme } from './nav.js';
import { store } from './store.js';
import { cloud } from './cloud.js';
import { overlayOpen, closeTopOverlay, vibrate } from './ui.js';
import { homeView, historyView } from './views/home.js';
import { statsView } from './views/stats.js';
import { wizardView } from './views/wizard.js';
import { gameView } from './views/game.js';
import { resultsView } from './views/results.js';

const routes = { home: homeView, history: historyView, stats: statsView, wizard: wizardView, game: gameView, results: resultsView };
const root = document.getElementById('app');

function render() {
  const route = routes[app.view] || homeView;
  const y = window.scrollY;
  root.classList.toggle('in-game', app.view === 'game');
  root.innerHTML = route.render(app.params);
  window.scrollTo(0, y);
  if (route.mount) route.mount(app.params);
}
setRenderer(render);

root.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el || !root.contains(el)) return;
  const act = el.dataset.act;
  vibrate(8);
  if (act === 'tab') return go(el.dataset.tab, {}, { replace: true });
  if (act === 'open-game') {
    const g = store.get('games', el.dataset.id);
    if (!g) return;
    return go(g.status === 'playing' ? 'game' : 'results', { id: g.id });
  }
  const route = routes[app.view];
  route?.acts?.[act]?.(el.dataset, el, ev);
});

root.addEventListener('input', (ev) => {
  const t = ev.target.closest('[data-input]');
  if (t) routes[app.view]?.acts?.['input']?.(t.dataset, t, ev);
});

// Bouton retour : ferme d'abord les fenêtres ouvertes, sinon revient à l'écran précédent.
window.addEventListener('popstate', (ev) => {
  if (overlayOpen()) {
    closeTopOverlay();
    try { history.pushState({ view: app.view, params: app.params }, ''); } catch (e) { /* ignore */ }
    return;
  }
  const st = ev.state || { view: 'home', params: {} };
  app.view = st.view; app.params = st.params || {};
  render();
});

// Rafraîchit quand des données arrivent du cloud (sans casser une saisie en cours).
let t = null;
store.subscribe((type) => {
  if (type !== 'remote') return;
  clearTimeout(t);
  t = setTimeout(() => { if (!overlayOpen() && !document.activeElement?.matches?.('input,textarea')) rerender(); }, 400);
});

applyTheme();
store.subscribe((type, d) => { if (type === 'settings' && d.key === 'theme') applyTheme(); });
if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

try { history.replaceState({ view: 'home', params: {} }, ''); } catch (e) { /* ignore */ }
render();
cloud.init().catch((e) => console.warn('cloud', e));

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
