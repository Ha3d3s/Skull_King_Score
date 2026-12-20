// Éléments d'interface partagés entre plusieurs écrans.
import { store } from '../store.js';
import { ic } from '../icons.js';
import { esc, fmtNum, fmtDuration } from '../ui.js';
import { avatarHTML } from '../avatars.js';
import { formatById } from '../data.js';
import { ranking, doneRounds } from '../scoring.js';

export const getPlayer = (id) => store.get('players', id) || { id, name: '?', avatar: 'tetemort' };

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const monthLabel = (ts) => { const d = new Date(ts); return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
export const monthKey = (ts) => { const d = new Date(ts); return d.getFullYear() * 12 + d.getMonth(); };
export const shortDate = (ts) => new Date(ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

export function tabbar(active) {
  const t = (id, icon, label) => `<button class="tab ${active === id ? 'active' : ''}" data-act="tab" data-tab="${id}">${ic(icon, 26)}<span>${label}</span></button>`;
  return `<nav class="tabbar" aria-label="Navigation">${t('home', 'anchor', 'Accueil')}${t('history', 'history', 'Historique')}${t('stats', 'chart', 'Stats')}</nav>`;
}

/** Carte d'une partie (terminée ou en cours). */
export function gameCardHTML(g) {
  const f = formatById(g.format);
  const players = g.playerIds.length;
  if (g.status !== 'finished') {
    const done = doneRounds(g);
    const rk = ranking(g);
    return `<button class="game-card resume" data-act="open-game" data-id="${g.id}">
      <div class="top">
        <div class="date"><b>${done}</b><span>/${g.rounds.length}</span></div>
        <div class="who grow"><div class="caps gold">Partie en cours</div>
          <div class="name ellipsis">${rk[0] && done ? esc(getPlayer(rk[0].pid).name) : esc(f.name)}${done ? ` <span class="pts">${fmtNum(rk[0].total)} pts</span>` : ''}</div></div>
        <div class="meta"><span class="chip">${ic('layers', 15)}${esc(f.name)}</span><span class="chip">${ic('users', 15)}<b>${players}</b></span></div>
      </div>
      <div class="bottom">${rk.map((r) => `<span class="mini">${avatarHTML(getPlayer(r.pid).avatar, 26)}${esc(getPlayer(r.pid).name)} <span>${fmtNum(r.total)}</span></span>`).join('')}
        <span class="link" style="margin-left:auto">Reprendre ${ic('chevR', 18)}</span></div>
    </button>`;
  }
  const rk = ranking(g);
  const w = rk[0];
  const wp = getPlayer(w.pid);
  const d = new Date(g.endedAt || g.createdAt);
  const mon = d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '');
  return `<button class="game-card" data-act="open-game" data-id="${g.id}">
    <div class="top">
      <div class="date"><b>${d.getDate()}</b><span>${esc(mon)}.</span></div>
      ${avatarHTML(wp.avatar, 58, 'crowned')}
      <div class="who grow"><div class="name ellipsis">${esc(wp.name)}</div><div class="pts">${fmtNum(w.total)} pts</div></div>
      <div class="meta"><span class="chip">${ic('layers', 15)}${esc(f.name)}</span>
        <span class="chip">${g.activeMs > 30000 ? `${ic('history', 15)}${fmtDuration(g.activeMs)}` : ''}${ic('users', 15)}<b>${players}</b></span></div>
    </div>
    <div class="bottom">${rk.slice(1).map((r) => `<span class="mini">${avatarHTML(getPlayer(r.pid).avatar, 26)}${esc(getPlayer(r.pid).name)} <span>${fmtNum(r.total)}</span></span>`).join('')}
      <span style="margin-left:auto" class="muted">${ic('chevR', 20)}</span></div>
  </button>`;
}

export function emptyState(icon, title, text) {
  return `<div class="empty">${ic(icon, 44)}<b>${esc(title)}</b><p>${esc(text)}</p></div>`;
}
