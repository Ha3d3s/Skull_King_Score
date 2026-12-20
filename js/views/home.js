// Accueil, historique et menu latéral (thème, équipages, vibrations, synchro Firebase, sauvegarde).
import { store } from '../store.js';
import { cloud } from '../cloud.js';
import { go, rerender, applyTheme } from '../nav.js';
import { ic } from '../icons.js';
import { esc, openOverlay, toast, confirmDialog, fmtNum } from '../ui.js';
import { avatarHTML } from '../avatars.js';
import { aggregate, filterGames } from '../stats.js';
import { getPlayer, tabbar, gameCardHTML, monthLabel, monthKey, emptyState, shortDate } from './shared.js';
import { startWizard, openCrewManager, crewName } from './wizard.js';
import { openStatsFor } from './stats.js';

let installEvent = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; });

const syncLabel = () => ({
  unconfigured: 'Local', signedout: 'Hors connexion', connecting: 'Connexion…', online: 'Synchronisé', error: 'Erreur', off: 'Local',
}[cloud.status] || 'Local');
const syncDot = () => (cloud.status === 'online' ? 'on' : cloud.status === 'error' ? 'err' : cloud.status === 'connecting' ? 'wait' : '');

/* ============================ Accueil ============================ */
function home() {
  const games = store.list('games');
  const playing = games.filter((g) => g.status === 'playing').sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const finished = filterGames(games).sort((a, b) => (b.endedAt || b.createdAt) - (a.endedAt || a.createdAt));
  const agg = aggregate(finished);
  const avgPlayers = finished.length ? finished.reduce((s, g) => s + g.playerIds.length, 0) / finished.length : 0;
  const best = agg.best;
  const bp = best ? getPlayer(best.pid) : null;
  const wins = Object.values(agg.players).sort((a, b) => b.wins - a.wins)[0];
  return `<div class="fade-in">
    <div class="topbar"><button class="icon-btn" data-act="menu" aria-label="Menu">${ic('menu', 22)}</button>
      <button class="chip" data-act="sync"><span class="sync-dot ${syncDot()}"></span>${syncLabel()}</button></div>
    <div class="brand"><div class="caps" style="letter-spacing:.35em;margin-bottom:6px">Journal de bord</div>
      <div class="logo"><img src="icons/icon-512.png" alt="Skull King"></div>
      <h1>Skull King</h1><div class="sub">SCORE</div></div>
    ${playing.map((g) => gameCardHTML(g)).join('')}
    <button class="cta" data-act="new">${`<span><b>Nouvelle partie</b><small>Lève l'ancre !</small></span>`}${ic('arrowR', 30)}</button>
    ${finished.length ? `
      <div class="section"><div class="section-head"><h2 class="serif" style="font-size:1.3rem">Dernières parties</h2><button class="link" data-act="tab" data-tab="history">Tout voir ${ic('arrowR', 16)}</button></div>
        ${finished.slice(0, 3).map((g) => gameCardHTML(g)).join('')}</div>
      <div class="section"><div class="tiles">
        <div class="tile"><div class="caps">${ic('anchor', 15)} Parties</div><div class="big">${finished.length}</div></div>
        <div class="tile"><div class="caps">${ic('trophy', 15)} Meilleur score</div><div class="big gold">${best ? fmtNum(best.value) : '—'}</div>
          ${bp ? `<div class="row" style="margin-top:6px">${avatarHTML(bp.avatar, 26)}<span class="muted" style="font-weight:600">${esc(bp.name)} · ${shortDate(best.date)}</span></div>` : ''}</div>
        <div class="tile"><div class="caps">${ic('crown', 15)} Plus de victoires</div><div class="big">${wins ? wins.wins : 0}</div>
          ${wins ? `<div class="row" style="margin-top:6px">${avatarHTML(getPlayer(wins.pid).avatar, 26)}<span class="muted" style="font-weight:600">${esc(getPlayer(wins.pid).name)}</span></div>` : ''}</div>
        <div class="tile"><div class="caps">${ic('users', 15)} Moy. joueurs/partie</div><div class="big">${avgPlayers.toFixed(1)}</div></div></div></div>`
    : `<div class="section">${emptyState('sailboat', 'Aucune partie terminée', "Lance ta première partie : les victoires, scores et statistiques de l'équipage apparaîtront ici.")}</div>`}
  </div>${tabbar('home')}`;
}

/* ============================ Historique ============================ */
const hist = { crewId: '' };
function history() {
  const all = store.list('games');
  const playing = all.filter((g) => g.status === 'playing');
  const finished = filterGames(all, { crewId: hist.crewId }).sort((a, b) => (b.endedAt || b.createdAt) - (a.endedAt || a.createdAt));
  const crews = store.list('crews');
  let html = '';
  let cur = null; let cnt = 0;
  const groups = [];
  finished.forEach((g) => {
    const k = monthKey(g.endedAt || g.createdAt);
    if (k !== cur) { cur = k; groups.push({ label: monthLabel(g.endedAt || g.createdAt), games: [] }); }
    groups[groups.length - 1].games.push(g); cnt++;
  });
  html = groups.map((gr) => `<div class="month-head"><span class="caps">${esc(gr.label)}</span><span class="muted" style="font-weight:700">${gr.games.length} partie${gr.games.length > 1 ? 's' : ''}</span></div>${gr.games.map((g) => gameCardHTML(g)).join('')}`).join('');
  return `<div class="fade-in"><div class="page-title"><h1 class="serif">Historique</h1><span class="grow"></span>
      <button class="icon-btn ${hist.crewId ? 'on' : ''}" data-act="hfilter" aria-label="Filtrer">${ic('sliders', 20)}</button></div>
    ${playing.length && !hist.crewId ? `<div class="caps" style="margin:4px 4px 8px">En cours</div>${playing.map((g) => gameCardHTML(g)).join('')}` : ''}
    ${html || emptyState('history', 'Rien à signaler', hist.crewId ? 'Aucune partie pour cet équipage.' : 'Les parties terminées apparaîtront ici.')}
    ${crews.length < 0 ? '' : ''}</div>${tabbar('history')}`;
}

/* ============================ Menu latéral ============================ */
function openMenu() {
  const ctl = openOverlay({
    kind: 'drawer',
    render: () => {
      const th = store.settings().theme;
      const crews = store.list('crews').length;
      return `<div class="brand-mini"><img src="icons/icon-192.png" alt=""><div class="grow"><h2>Skull King Score</h2><span class="muted" style="font-weight:600">Journal de bord</span></div>
          <button class="icon-btn small" data-act="close" aria-label="Fermer">${ic('chevL', 20)}</button></div>
        <div class="caps" style="margin:0 4px 8px">Thème</div>
        <div class="seg theme" style="margin-bottom:16px">
          <button class="${th === 'light' ? 'on' : ''}" data-act="theme" data-t="light">${ic('sun', 20)} Clair</button>
          <button class="${th === 'dark' ? 'on' : ''}" data-act="theme" data-t="dark">${ic('moon', 20)} Sombre</button>
          <button class="${th === 'auto' ? 'on' : ''}" data-act="theme" data-t="auto">${ic('auto', 20)} Auto</button></div>
        <div class="menu-card">
          <button class="menu-item" data-act="crews"><span class="mi">${ic('users', 22)}</span><b>Équipages</b><span class="val">${crews ? `${crews} · ` : ''}Gérer ${ic('chevR', 18)}</span></button>
          <button class="menu-item" data-act="vib"><span class="mi">${ic('vibrate', 22)}</span><b class="grow">Vibrations</b><span class="switch ${store.settings().vibration ? 'on' : ''}"></span></button>
          <button class="menu-item" data-act="stats"><span class="mi">${ic('chart', 22)}</span><b class="grow">Stats</b>${ic('chevR', 18)}</button>
        </div>
        <div class="menu-card">
          <button class="menu-item" data-act="sync"><span class="mi">${ic('cloud', 22)}</span><div class="grow"><b>Synchronisation</b><small><span class="sync-badge"><span class="sync-dot ${syncDot()}"></span>${syncLabel()}${cloud.user ? ` · ${esc(cloud.user.email || '')}` : ''}</span></small></div>${ic('chevR', 18)}</button>
          <button class="menu-item" data-act="export"><span class="mi">${ic('download', 22)}</span><div class="grow"><b>Exporter une sauvegarde</b><small>Fichier JSON de toutes tes données</small></div></button>
          <button class="menu-item" data-act="import"><span class="mi">${ic('upload', 22)}</span><div class="grow"><b>Importer une sauvegarde</b></div></button>
          ${installEvent ? `<button class="menu-item" data-act="install"><span class="mi">${ic('download', 22)}</span><b>Installer l'application</b></button>` : ''}
        </div>
        <input type="file" id="importFile" accept="application/json,.json" class="hidden">`;
    },
    onAct: async (act, d, _el, _ev, c) => {
      if (act === 'theme') { store.setSetting('theme', d.t); applyTheme(); c.update(); }
      else if (act === 'vib') { store.setSetting('vibration', !store.settings().vibration); c.update(); }
      else if (act === 'crews') { c.close(); openCrewManager(); }
      else if (act === 'stats') { c.close(); openStatsFor(''); }
      else if (act === 'sync') { c.close(); openSync(); }
      else if (act === 'export') exportData();
      else if (act === 'import') {
        const input = c.el.querySelector('#importFile');
        input.onchange = async () => {
          const file = input.files && input.files[0]; if (!file) return;
          try { const n = store.importAll(JSON.parse(await file.text())); toast(`${n} élément${n > 1 ? 's' : ''} importé${n > 1 ? 's' : ''}.`); c.close(); rerender(); }
          catch (e) { toast('Fichier de sauvegarde invalide.'); }
        };
        input.click();
      } else if (act === 'install' && installEvent) { installEvent.prompt(); installEvent = null; c.close(); }
    },
  });
  return ctl;
}

function exportData() {
  const blob = new Blob([JSON.stringify(store.exportAll(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `skull-king-score-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Sauvegarde téléchargée.');
}

/* ============================ Synchronisation Firebase ============================ */
function parseConfig(text) {
  const out = {};
  for (const k of ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId', 'measurementId']) {
    const m = text.match(new RegExp(`${k}["']?\\s*:\\s*["']([^"']+)["']`));
    if (m) out[k] = m[1];
  }
  return out.apiKey && out.projectId && out.appId ? out : null;
}

export function openSync() {
  let cfgText = '';
  let unsub = null;
  const ctl = openOverlay({
    kind: 'sheet',
    render: () => {
      const s = cloud.status;
      let inner = '';
      if (s === 'unconfigured' || s === 'off') {
        inner = `<p class="help">Synchronise tes équipages et tes parties entre tous tes appareils avec ton propre projet Firebase (gratuit). Tant que ce n'est pas configuré, tout reste enregistré sur cet appareil.</p>
          <p class="help"><b>1.</b> Crée un projet sur console.firebase.google.com · <b>2.</b> Active « Authentication › Google » et « Firestore » · <b>3.</b> Ajoute une appli Web et copie sa configuration ici · <b>4.</b> Colle les règles du fichier <code>firestore.rules</code>. Le détail est dans le README.</p>
          <label class="field"><span class="caps">Configuration Firebase</span><textarea class="input" data-input="cfg" placeholder='const firebaseConfig = { apiKey: "…", authDomain: "…", projectId: "…", appId: "…" }'>${esc(cfgText)}</textarea></label>
          <button class="btn gold block" data-act="savecfg">${ic('check', 20)} Enregistrer la configuration</button>`;
      } else if (s === 'signedout') {
        inner = `<p class="help">Connecte-toi avec Google pour retrouver tes données sur tous tes appareils.</p>
          <button class="btn gold block" data-act="signin">${ic('user', 20)} Se connecter avec Google</button>
          <button class="btn ghost block" style="margin-top:10px" data-act="clearcfg">Modifier la configuration</button>`;
      } else if (s === 'connecting') {
        inner = `<p class="help">Connexion en cours…</p>`;
      } else if (s === 'online') {
        inner = `<div class="card"><div class="row"><span class="sync-dot on"></span><div class="grow"><b>Synchronisation active</b><div class="muted">${esc(cloud.user?.email || '')}</div></div></div></div>
          <p class="help">Chaque modification est envoyée automatiquement. Les changements faits hors-ligne sont envoyés au retour du réseau.</p>
          <button class="btn ghost block" data-act="signout">${ic('logout', 20)} Se déconnecter</button>`;
      } else {
        inner = `<div class="note">${esc(cloud.error || 'Erreur de synchronisation')}</div>
          <button class="btn gold block" data-act="retry">${ic('sync', 20)} Réessayer</button>
          <button class="btn ghost block" style="margin-top:10px" data-act="clearcfg">Modifier la configuration</button>`;
      }
      return `<div class="sheet-title"><div class="sheet-ic">${ic('cloud', 24)}</div><h3 class="serif">Synchronisation</h3><button class="icon-btn small" data-act="close">${ic('close', 18)}</button></div>${inner}`;
    },
    onInput: (name, v) => { if (name === 'cfg') cfgText = v; },
    onAct: async (act, _d, _el, _ev, c) => {
      if (act === 'savecfg') {
        const cfg = parseConfig(cfgText);
        if (!cfg) { toast('Configuration incomplète : apiKey, projectId et appId sont nécessaires.'); return; }
        cloud.saveConfig(cfg); cloud.init(); toast('Configuration enregistrée.');
      } else if (act === 'signin') cloud.signIn();
      else if (act === 'signout') cloud.signOut();
      else if (act === 'retry') cloud.init();
      else if (act === 'clearcfg') { cloud.clearConfig(); await cloud.signOut(); cloud.status = 'unconfigured'; c.update(); }
    },
    onClose: () => { if (unsub) unsub(); rerender(); },
  });
  unsub = cloud.onStatus(() => ctl.update());
  return ctl;
}

/* ============================ Actions ============================ */
const homeActs = {
  menu() { openMenu(); },
  sync() { openSync(); },
  new() { startWizard(); },
};

const historyActs = {
  hfilter() {
    openOverlay({
      kind: 'sheet',
      render: () => `<div class="sheet-title"><div class="sheet-ic">${ic('sliders', 22)}</div><h3 class="serif">Filtrer</h3><button class="icon-btn small" data-act="close">${ic('close', 18)}</button></div>
        <div class="caps">Équipage</div><div class="ptabs"><button class="ptab ${hist.crewId === '' ? 'sel' : ''}" data-act="pick" data-id="" style="padding:10px 16px">Tous</button>
        ${store.list('crews').map((c) => `<button class="ptab ${hist.crewId === c.id ? 'sel' : ''}" data-act="pick" data-id="${c.id}" style="padding:10px 16px">${esc(crewName(c))}</button>`).join('')}</div>`,
      onAct: (a, d, _e, _ev, c) => { if (a === 'pick') { hist.crewId = d.id; c.close(); rerender(); } },
    });
  },
};

export const homeView = { render: home, acts: homeActs };
export const historyView = { render: history, acts: historyActs };
