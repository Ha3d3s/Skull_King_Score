// Classement final d'une partie terminée (et consultation d'une partie de l'historique).
import { store } from '../store.js';
import { app, go } from '../nav.js';
import { ic } from '../icons.js';
import { esc, fmtSigned, fmtNum, confetti, confirmDialog, toast, lineChart, PLAYER_COLORS, vibrate, fmtDuration } from '../ui.js';
import { avatarHTML } from '../avatars.js';
import { formatById, SYSTEMS } from '../data.js';
import { gameStats, gameTrophies } from '../stats.js';
import { createGame } from '../gamelib.js';
import { getPlayer } from './shared.js';
import { openStatsFor } from './stats.js';

let fired = null;

function render(params) {
  const g = store.get('games', params.id);
  if (!g) { setTimeout(() => go('home', {}, { replace: true })); return ''; }
  if (g.status !== 'finished') { setTimeout(() => go('game', { id: g.id }, { replace: true })); return ''; }
  const gs = gameStats(g);
  const rk = gs.rank;
  const winners = rk.filter((r) => r.rank === 1);
  const w = getPlayer(winners[0].pid);
  const gap = rk.length > 1 ? rk[0].total - rk[1].total : 0;
  const f = formatById(g.format);
  const colorOf = (pid) => PLAYER_COLORS[g.playerIds.indexOf(pid) % PLAYER_COLORS.length];

  // podium : 2e - 1er - 3e
  const slot = (r, cls, label) => {
    if (!r) return '<div></div>';
    const p = getPlayer(r.pid);
    return `<div class="pl ${cls}">${avatarHTML(p.avatar, cls === 'first' ? 62 : 52, cls === 'first' ? 'crowned' : '')}<b>${esc(p.name)}</b><span class="pp">${fmtNum(r.total)}</span><div class="step">${label}</div></div>`;
  };
  const podium = `<div class="podium">${slot(rk[1], 'second', '2')}${slot(rk[0], 'first', ic('crown', 24))}${slot(rk[2], 'third', '3')}</div>`;

  const trophies = gameTrophies(g).map((t) => {
    const p = getPlayer(t.pid);
    return `<div class="trophy"><span class="tw">${avatarHTML(p.avatar, 34)}</span><div class="ti">${ic(t.icon, 22)}</div>
      <b>${esc(t.title)}</b><small>${esc(p.name)}${t.text ? ` · ${esc(t.text)}` : ''}</small></div>`;
  }).join('');

  const recap = rk.map((r, i) => {
    const p = getPlayer(r.pid); const s = gs.per[r.pid];
    return `<tr class="${i % 2 ? 'alt' : ''}"><td><span class="rank r${r.rank <= 3 ? r.rank : ''}">${r.rank}</span></td><td><div class="row">${avatarHTML(p.avatar, 34)}${esc(p.name)}</div></td>
      <td class="${i === 0 ? 'gold' : ''}">${fmtNum(r.total)}</td><td>${s.rounds ? Math.round((s.betsOk / s.rounds) * 100) : 0}%</td></tr>`;
  }).join('');

  const rounds = g.rounds.length;
  const series = rk.map((r) => ({ name: getPlayer(r.pid).name, color: colorOf(r.pid), values: gs.history[r.pid] }));

  const detail = g.rounds.map((r, i) => ({ r, i, sc: gs.perRound[i] })).filter((x) => x.sc);
  const detailTable = `<details class="fold"><summary>Détail des manches ${ic('chevD', 20)}</summary><div class="in" style="overflow-x:auto"><table class="table">
    <thead><tr><th>#</th><th>Cartes</th>${g.playerIds.map((p) => `<th>${esc(getPlayer(p).name)}</th>`).join('')}</tr></thead><tbody>
    ${detail.map((x, k) => `<tr class="${k % 2 ? 'alt' : ''}"><td>${x.i + 1}</td><td>${x.r.cards}</td>${g.playerIds.map((p) => { const s = x.sc[p];
      return `<td class="${s.success ? 'pos' : s.total < 0 ? 'neg' : ''}">${fmtSigned(s.total)}<div class="muted" style="font-size:.72rem;font-weight:600">${s.bet}→${s.tricks}</div></td>`; }).join('')}</tr>`).join('')}
    </tbody></table></div></details>`;

  return `<div class="fade-in">
    <div class="final-hero">
      <div class="top"><button class="icon-btn" data-act="home" aria-label="Fermer">${ic('close', 22)}</button><button class="icon-btn" data-act="share" aria-label="Partager">${ic('share', 20)}</button></div>
      <div class="cap">${winners.length > 1 ? 'ÉGALITÉ' : 'CLASSEMENT FINAL'}</div>
      ${ic('crown', 56, 'crown')}
      <div class="big-av">${avatarHTML(w.avatar, 108)}</div>
      <div class="caps gold">${winners.length > 1 ? 'Rois pirates' : 'Roi pirate'}</div>
      <div class="muted" style="font-size:.9rem;margin-bottom:4px">${winners.length > 1 ? 'Victoire partagée' : 'Le grand vainqueur de la partie'}</div>
      <h1>${winners.map((x) => esc(getPlayer(x.pid).name)).join(' &amp; ')}</h1>
      <div class="pts">${fmtNum(winners[0].total)} pts${gap > 0 ? ` · +${gap} vs #2` : ''}</div>
      <div class="muted" style="margin-top:6px;font-size:.88rem">${esc(f.name)} · ${esc(SYSTEMS[g.rules.system].name)}${g.rules.cannonball ? ' + boulet' : ''}${g.activeMs > 30000 ? ` · ${fmtDuration(g.activeMs)}` : ''}</div>
    </div>
    ${podium}
    <div class="section"><div class="card-title"><span class="ti">${ic('trophy', 18)}</span>Trophées</div><div class="trophies">${trophies}</div></div>
    <div class="card" style="margin-top:16px"><div class="card-title"><span class="ti">${ic('chart', 18)}</span>Récapitulatif</div>
      <table class="table"><thead><tr><th>#</th><th>Joueur</th><th>Score</th><th>Réussies</th></tr></thead><tbody>${recap}</tbody></table></div>
    <div class="card"><div class="card-title"><span class="ti">${ic('trend', 18)}</span>Progression des scores</div>${lineChart({ series, labels: Array.from({ length: rounds + 1 }, (_, i) => i) })}</div>
    ${detailTable}
    <div class="stack-btns">
      <button class="btn gold" data-act="again">${ic('trophy', 20)} Nouvelle partie (mêmes joueurs)</button>
      <button class="btn ghost" data-act="stats">${ic('chart', 20)} Voir les stats</button>
      <button class="btn ghost" data-act="share">${ic('share', 20)} Partager le résultat</button>
      <button class="btn ghost" data-act="home">Retour à l'accueil</button>
      <button class="btn ghost" data-act="del" style="color:var(--red)">${ic('trash', 18)} Supprimer cette partie</button>
    </div></div>`;
}

function mount(params) {
  if (params.fresh && fired !== params.id) {
    fired = params.id;
    confetti();
    vibrate([40, 60, 40]);
  }
}

function shareText(g) {
  const gs = gameStats(g);
  const f = formatById(g.format);
  const lines = gs.rank.map((r) => `${r.rank === 1 ? '👑' : `${r.rank}.`} ${getPlayer(r.pid).name} — ${fmtNum(r.total)} pts`);
  return `🏴‍☠️ Skull King — ${f.name}\n${lines.join('\n')}`;
}

const acts = {
  home() { go('home', {}, { replace: true }); },
  stats() { const g = store.get('games', app.params.id); openStatsFor(g ? g.crewId : ''); },
  async share() {
    const g = store.get('games', app.params.id); if (!g) return;
    const text = shareText(g);
    try {
      if (navigator.share) { await navigator.share({ title: 'Skull King Score', text }); return; }
      await navigator.clipboard.writeText(text);
      toast('Résultat copié dans le presse-papiers.');
    } catch (e) { if (e && e.name !== 'AbortError') toast('Partage impossible sur cet appareil.'); }
  },
  again() {
    const g = store.get('games', app.params.id); if (!g) return;
    const crew = store.get('crews', g.crewId) || { id: g.crewId, name: g.crewName, playerIds: g.playerIds };
    const n = g.playerIds.length;
    const ng = createGame({ crew: { ...crew, playerIds: g.playerIds }, format: g.format, rules: g.rules, firstFollowsDealer: g.firstFollowsDealer, startDealer: ((g.startDealer || 0) + 1) % n });
    go('game', { id: ng.id }, { replace: true });
  },
  async del() {
    const ok = await confirmDialog({ title: 'Supprimer cette partie ?', text: "Elle disparaîtra de l'historique et des statistiques.", confirm: 'Supprimer', danger: true, icon: 'trash' });
    if (ok) { store.remove('games', app.params.id); go('home', {}, { replace: true }); }
  },
};

export const resultsView = { render, acts, mount };
