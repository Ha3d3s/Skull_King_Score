// Statistiques globales et par joueur, filtrables par équipage / format / règle.
import { store } from '../store.js';
import { go, rerender } from '../nav.js';
import { ic } from '../icons.js';
import { esc, fmtNum, fmtSigned, openOverlay, fmtDuration } from '../ui.js';
import { avatarHTML } from '../avatars.js';
import { FORMATS, SYSTEMS } from '../data.js';
import { filterGames, aggregate, leaderboard, playerSummary, monthSeries } from '../stats.js';
import { getPlayer, tabbar, emptyState, shortDate } from './shared.js';
import { crewName } from './wizard.js';

const st = { tab: 'overview', pid: null, crewId: '', format: '', system: '', chart: 'rate' };

export function openStatsFor(crewId = '') {
  st.crewId = crewId || ''; st.tab = 'overview'; st.pid = null;
  go('stats', {}, { replace: true });
}

const BONUS_CELLS = [
  ['c14', '14 couleur', 'c14'], ['c14b', '14 noire', 'c14b'], ['pirate', 'Pirates', 'swords'], ['sirene', 'Sirènes', 'spiral'],
  ['skullking', 'Skull King', 'skull'], ['butin', 'Butin', 'coins'], ['c8', '8 remportés', 'c8'], ['c7', '7 remportés', 'c7'],
  ['leviathan', 'Léviathans', 'waves'], ['second', 'Second capturé', 'anchor'],
];

function filtersActive() { return !!(st.crewId || st.format || st.system); }

function overview(games, agg, lb) {
  const first = agg.firstDate ? new Date(agg.firstDate).toLocaleDateString('fr-FR', { month: 'long' }).toUpperCase() : '';
  const series = monthSeries(agg.months, 8);
  const mx = Math.max(1, ...series.map((s) => s.n));
  const avgMs = (() => { const v = games.map((g) => g.activeMs || 0).filter((x) => x > 30000); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; })();
  const tile = (icon, big, label, cls = '') => `<div class="stat-tile"><span class="si ${cls}">${ic(icon, 24)}</span><div><b>${big}</b><small>${label}</small></div></div>`;
  const best = agg.best;
  return `<div class="stat-hero"><div><div class="caps gold">Au large depuis ${esc(first)}</div>
      <div class="big">${agg.games}<small>partie${agg.games > 1 ? 's' : ''}</small></div><div class="muted" style="font-weight:600;margin-top:4px">${lb.length} joueur${lb.length > 1 ? 's' : ''}</div></div>
      <div><div class="mbars">${series.map((s, i) => `<i class="${i === series.length - 1 ? 'cur' : ''}" style="height:${Math.max(6, (s.n / mx) * 100)}%" title="${esc(s.label)} : ${s.n}"></i>`).join('')}</div>
        <div class="muted" style="font-size:.78rem;text-align:right;margin-top:4px;font-weight:600">par mois</div></div></div>
    <div class="stats-grid">
      ${tile('target', `${Math.round(agg.successRate * 100)}%`, 'Paris réussis', 'green')}
      ${tile('sigma', Math.round(agg.avgScore), 'Score moyen')}
      ${tile('trophy', best ? best.value : 0, `Meilleur score${best ? ` · ${esc(getPlayer(best.pid).name)}` : ''}`)}
      ${tile('sparkles', Math.round(agg.bonusPerGame), 'Bonus / partie')}
      ${tile('users', (agg.games ? (agg.playerGames || 0) / agg.games : 0).toFixed(1).replace('.0',''), 'Joueurs / partie')}
      ${tile('history', avgMs ? fmtDuration(avgMs) : '—', 'Durée moyenne')}
    </div>
    <div class="card" style="margin-top:14px"><div class="section-head" style="margin-bottom:4px"><h2 class="serif" style="font-size:1.25rem">Classement des pirates</h2><span class="muted" style="font-weight:700">victoires</span></div>
      ${lb.map((p, i) => { const pl = getPlayer(p.pid); return `<button class="rank-row" data-act="goto-player" data-pid="${p.pid}">
        <span class="n">${i + 1}</span>${avatarHTML(pl.avatar, 52, i === 0 && p.wins > 0 ? 'crowned' : '')}
        <div class="grow"><div class="row"><span class="nm grow">${esc(pl.name)}</span><span class="rt">${p.wins} / ${p.games} · ${Math.round(p.winRate * 100)}%</span></div>
          <div class="bar"><i style="width:${Math.round(p.winRate * 100)}%"></i></div></div><span class="muted">${ic('chevR', 20)}</span></button>`; }).join('')}</div>
    <details class="fold"><summary>Graphiques ${ic('chevD', 20)}</summary><div class="in">
      <div class="caps" style="margin-bottom:6px">Score moyen par pirate</div>
      ${(() => { const m = Math.max(1, ...lb.map((p) => Math.abs(p.avgScore))); return lb.map((p) => `<div class="hbar" style="grid-template-columns:70px 1fr 48px"><span>${esc(getPlayer(p.pid).name)}</span><span class="t"><i style="width:${Math.max(2, (Math.max(0, p.avgScore) / m) * 100)}%"></i></span><b>${Math.round(p.avgScore)}</b></div>`).join(''); })()}
      <div class="caps" style="margin:16px 0 6px">Paris réussis par pirate</div>
      ${lb.map((p) => `<div class="hbar" style="grid-template-columns:70px 1fr 48px"><span>${esc(getPlayer(p.pid).name)}</span><span class="t"><i style="width:${Math.round(p.successRate * 100)}%"></i></span><b>${Math.round(p.successRate * 100)}%</b></div>`).join('')}
    </div></details>`;
}

function byPlayer(games, agg, lb) {
  if (!st.pid || !lb.some((p) => p.pid === st.pid)) st.pid = lb[0].pid;
  const sel = lb.find((p) => p.pid === st.pid);
  const rankOf = lb.findIndex((p) => p.pid === st.pid) + 1;
  const pl = getPlayer(sel.pid);
  const strip = lb.map((p, i) => `<button class="pstrip ${p.pid === st.pid ? 'sel' : ''}" data-act="pick-player" data-pid="${p.pid}">
    <span class="rk r${i < 3 ? i + 1 : ''}">${i + 1}</span>${avatarHTML(getPlayer(p.pid).avatar, 58, i === 0 && p.wins > 0 ? 'crowned' : '')}<b>${esc(getPlayer(p.pid).name)}</b><small>${p.wins} v.</small></button>`).join('');
  const cells = BONUS_CELLS.map(([id, label, icon]) => {
    const n = sel.bonusCounts[id] || 0; const pts = sel.bonusPointsById[id] || 0;
    return `<div class="bcell ${n ? 'on' : ''}">${ic(icon, 18)}<span>${label}</span><span class="v">${n}${n ? ` <small>·${fmtSigned(pts)}</small>` : ''}</span></div>`;
  }).join('');
  const cards = Object.keys(sel.byCards).map(Number).sort((a, b) => a - b);
  const rows = cards.map((c) => {
    const x = sel.byCards[c];
    const val = st.chart === 'rate' ? x.ok / x.n : x.betSum / x.n;
    const pct = st.chart === 'rate' ? val * 100 : (val / c) * 100;
    return `<div class="hbar"><span>${c} <small>c.</small></span><span class="t"><i style="width:${Math.min(100, pct)}%"></i></span><b>${st.chart === 'rate' ? `${Math.round(val * 100)}%` : val.toFixed(1)}</b><small>${x.n}×</small></div>`;
  }).join('');
  return `<div class="card"><div class="section-head" style="margin:0"><h2 class="serif" style="font-size:1.25rem">${ic('trophy', 20)} Classement des pirates</h2></div>
      <p class="help" style="margin:2px 0 0">Touchez un pirate pour voir sa fiche</p><div class="podium-strip">${strip}</div></div>
    <div class="pcard"><div class="pcard-head">${avatarHTML(pl.avatar, 76, rankOf === 1 && sel.wins > 0 ? 'crowned' : '')}
        <div><div class="nm">${esc(pl.name)}</div><div class="muted" style="font-weight:600">#${rankOf} · ${sel.games} partie${sel.games > 1 ? 's' : ''} · ${sel.wins} victoire${sel.wins > 1 ? 's' : ''}</div></div>
        <div class="rate"><span class="caps">Taux de victoire</span><b>${Math.round(sel.winRate * 100)}%</b></div></div>
      <div class="in"><div class="mgrid">
        <div class="m hl"><span>Paris réussis</span><b>${Math.round(sel.successRate * 100)}%</b></div><div class="m hl"><span>Meilleur score</span><b>${fmtNum(sel.best)}</b></div><div class="m"><span>Score moyen</span><b>${Math.round(sel.avgScore)}</b></div>
        <div class="m"><span>Bonus / partie</span><b>${Math.round(sel.bonusAvg)}</b></div><div class="m"><span>Écart pari/plis</span><b>${sel.gapAvg.toFixed(1)}</b></div>
        <div class="m"><span>Paris 0 réussis</span><b>${sel.zeroRate === null ? '—' : `${Math.round(sel.zeroRate * 100)}%`}</b></div></div>
      <div class="bonus-box"><div class="hd"><span class="caps">Bonus récoltés</span><b>${fmtNum(sel.bonusTotal)} pts</b></div><div class="bonus-cells">${cells}</div></div>
      <div style="display:flex;justify-content:center;margin:6px 0 10px"><div class="seg"><button class="${st.chart === 'rate' ? 'on' : ''}" data-act="chart" data-m="rate">Taux de réussite</button><button class="${st.chart === 'avg' ? 'on' : ''}" data-act="chart" data-m="avg">Pari moyen</button></div></div>
      ${rows || '<p class="help">Pas encore de manches jouées.</p>'}</div></div>`;
}

function render() {
  const all = store.list('games');
  const games = filterGames(all, { crewId: st.crewId, format: st.format, system: st.system });
  const head = `<div class="page-title"><h1 class="serif">Stats</h1><span class="muted" style="font-weight:700;font-size:1.05rem">${games.length} partie${games.length > 1 ? 's' : ''}</span>
    <span class="grow"></span><button class="icon-btn ${filtersActive() ? 'on' : ''}" data-act="filter" aria-label="Filtrer">${ic('sliders', 20)}</button></div>`;
  let body;
  if (!games.length) {
    body = emptyState('chart', filtersActive() ? 'Aucune partie pour ce filtre' : 'Pas encore de statistiques', filtersActive() ? 'Élargis le filtre pour voir plus de parties.' : 'Termine une partie pour voir apparaître vos statistiques de pirates.');
  } else {
    const agg = aggregate(games);
    const lb = leaderboard(agg);
    body = `<div class="tabs2"><button class="${st.tab === 'overview' ? 'on' : ''}" data-act="stab" data-t="overview">${ic('grid', 20)} Aperçu</button>
      <button class="${st.tab === 'players' ? 'on' : ''}" data-act="stab" data-t="players">${ic('user', 20)} Par joueur</button></div>
      ${st.tab === 'overview' ? overview(games, agg, lb) : byPlayer(games, agg, lb)}`;
  }
  return `<div class="fade-in">${head}${body}</div>${tabbar('stats')}`;
}

function openFilter() {
  openOverlay({
    kind: 'sheet',
    render: () => {
      const crews = store.list('crews');
      const used = new Set(store.list('games').filter((g) => g.status === 'finished').map((g) => g.format));
      const chip = (act, key, val, label, cur) => `<button class="ptab ${cur === val ? 'sel' : ''}" data-act="${act}" data-v="${esc(val)}" style="padding:10px 16px">${esc(label)}</button>`;
      return `<div class="sheet-title"><div class="sheet-ic">${ic('sliders', 22)}</div><h3 class="serif">Filtres</h3><button class="icon-btn small" data-act="close">${ic('close', 18)}</button></div>
        <div class="caps">Équipage</div><div class="ptabs">${chip('fc', 'crew', '', 'Tous', st.crewId)}${crews.map((c) => chip('fc', 'crew', c.id, crewName(c), st.crewId)).join('')}</div>
        <div class="caps">Format</div><div class="ptabs">${chip('ff', 'format', '', 'Tous', st.format)}${FORMATS.filter((f) => used.has(f.id)).map((f) => chip('ff', 'format', f.id, f.name, st.format)).join('')}</div>
        <div class="caps">Règle de score</div><div class="ptabs">${chip('fs', 'system', '', 'Toutes', st.system)}${Object.values(SYSTEMS).map((s) => chip('fs', 'system', s.id, s.name, st.system)).join('')}</div>
        <button class="btn gold block" style="margin-top:8px" data-act="close">${ic('check', 20)} Appliquer</button>`;
    },
    onAct: (act, d, _el, _ev, c) => {
      if (act === 'fc') st.crewId = d.v; else if (act === 'ff') st.format = d.v; else if (act === 'fs') st.system = d.v; else return;
      st.pid = null; c.update(); rerender();
    },
  });
}

const acts = {
  stab(d) { st.tab = d.t; rerender(); },
  'pick-player'(d) { st.pid = d.pid; rerender(); },
  'goto-player'(d) { st.pid = d.pid; st.tab = 'players'; rerender(); window.scrollTo(0, 0); },
  chart(d) { st.chart = d.m; rerender(); },
  filter() { openFilter(); },
};

export const statsView = { render, acts };
