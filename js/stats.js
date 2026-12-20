// Statistiques : fonctions pures calculées à partir des parties enregistrées.
import { BONUS_DEFS } from './data.js';
import { computeTotals, ranking } from './scoring.js';

const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);

/** Statistiques d'une partie, par joueur. */
export function gameStats(game) {
  const { totals, perRound, history } = computeTotals(game);
  const rank = ranking(game);
  const per = {};
  for (const pid of game.playerIds) {
    per[pid] = {
      pid, total: totals[pid], rank: rank.find((r) => r.pid === pid).rank,
      rounds: 0, betsOk: 0, zeroTotal: 0, zeroOk: 0, gapSum: 0, betSum: 0,
      positiveRounds: 0, bestRound: -Infinity, bonusPoints: 0,
      bonusCounts: {}, bonusPointsById: {}, byCards: {},
    };
  }
  game.rounds.forEach((round, i) => {
    const sc = perRound[i];
    if (!sc) return;
    for (const pid of game.playerIds) {
      const s = sc[pid], p = per[pid];
      p.rounds++;
      if (s.success) p.betsOk++;
      if (s.bet === 0) { p.zeroTotal++; if (s.success) p.zeroOk++; }
      p.gapSum += s.gap;
      p.betSum += s.bet;
      if (s.total > 0) p.positiveRounds++;
      p.bestRound = Math.max(p.bestRound, s.total);
      p.bonusPoints += s.bonus;
      for (const [id, n] of Object.entries(s.bonusInfo.counts)) {
        p.bonusCounts[id] = (p.bonusCounts[id] || 0) + n;
        const def = BONUS_DEFS.find((b) => b.id === id);
        p.bonusPointsById[id] = (p.bonusPointsById[id] || 0) + n * def.points;
      }
      const c = (p.byCards[round.cards] ||= { n: 0, ok: 0, betSum: 0 });
      c.n++; if (s.success) c.ok++; c.betSum += s.bet;
    }
  });
  for (const p of Object.values(per)) if (p.bestRound === -Infinity) p.bestRound = 0;
  const top = Math.max(...Object.values(totals));
  const winners = game.playerIds.filter((pid) => totals[pid] === top);
  return { per, winners, totals, history, rank, perRound };
}

/** Trophées de fin de partie. */
export function gameTrophies(game) {
  const gs = gameStats(game);
  const list = Object.values(gs.per);
  if (!list.length || !list[0].rounds) return [];
  const best = (key, better = (a, b) => a > b) => {
    let win = null;
    for (const p of list) {
      const v = key(p);
      if (win === null || better(v, win.v)) win = { p, v };
    }
    return win;
  };
  const out = [];
  const winner = gs.rank[0];
  out.push({ id: 'roi', icon: 'crown', title: 'Roi Pirate', pid: winner.pid, text: '' });
  const rate = best((p) => p.betsOk / p.rounds);
  out.push({ id: 'flambeur', icon: 'target', title: 'Flambeur', pid: rate.p.pid,
    text: `Meilleur taux de paris réussis · ${Math.round(rate.v * 100)}%` });
  const zero = best((p) => p.zeroOk);
  if (zero.v > 0) out.push({ id: 'zero', icon: 'ban', title: 'Maître du Zéro', pid: zero.p.pid,
    text: `Plus de paris à 0 réussis · ${zero.v}` });
  const loot = best((p) => p.bestRound);
  out.push({ id: 'butin', icon: 'gem', title: 'Plus gros butin', pid: loot.p.pid,
    text: `Meilleure manche en points · ${loot.v}` });
  const reg = best((p) => p.positiveRounds);
  out.push({ id: 'regulier', icon: 'anchor', title: 'Le plus régulier', pid: reg.p.pid,
    text: `Plus de manches positives · ${reg.v}` });
  const risk = best((p) => p.betSum / p.rounds);
  out.push({ id: 'risque', icon: 'flame', title: 'Preneur de risques', pid: risk.p.pid,
    text: `Pari moyen le plus élevé · ${risk.v.toFixed(1)}` });
  return out;
}

/** Filtre d'un jeu de parties terminées. */
export function filterGames(games, f = {}) {
  return games.filter((g) => {
    if (g.status !== 'finished') return false;
    if (f.crewId && g.crewId !== f.crewId) return false;
    if (f.format && g.format !== f.format) return false;
    if (f.system && g.rules.system !== f.system) return false;
    return true;
  });
}

/** Statistiques globales + par joueur. */
export function aggregate(games) {
  const players = {};
  const months = {};
  let best = null;
  let bonusGameSum = [];
  let betsAll = 0, betsOkAll = 0;
  const scores = [];
  for (const g of games) {
    const gs = gameStats(g);
    const d = new Date(g.endedAt || g.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months[key] = (months[key] || 0) + 1;
    let gameBonus = 0;
    for (const pid of g.playerIds) {
      const p = gs.per[pid];
      const a = (players[pid] ||= {
        pid, games: 0, wins: 0, scores: [], betsTotal: 0, betsOk: 0, zeroTotal: 0, zeroOk: 0,
        gapSum: 0, rounds: 0, bonusPoints: [], bonusCounts: {}, bonusPointsById: {}, byCards: {}, best: -Infinity,
      });
      a.games++;
      if (gs.winners.includes(pid)) a.wins++;
      a.scores.push(p.total);
      a.best = Math.max(a.best, p.total);
      a.betsTotal += p.rounds; a.betsOk += p.betsOk;
      a.zeroTotal += p.zeroTotal; a.zeroOk += p.zeroOk;
      a.gapSum += p.gapSum; a.rounds += p.rounds;
      a.bonusPoints.push(p.bonusPoints);
      gameBonus += p.bonusPoints;
      for (const [id, n] of Object.entries(p.bonusCounts)) a.bonusCounts[id] = (a.bonusCounts[id] || 0) + n;
      for (const [id, n] of Object.entries(p.bonusPointsById)) a.bonusPointsById[id] = (a.bonusPointsById[id] || 0) + n;
      for (const [c, v] of Object.entries(p.byCards)) {
        const x = (a.byCards[c] ||= { n: 0, ok: 0, betSum: 0 });
        x.n += v.n; x.ok += v.ok; x.betSum += v.betSum;
      }
      scores.push(p.total);
      betsAll += p.rounds; betsOkAll += p.betsOk;
      if (!best || p.total > best.value) best = { value: p.total, pid, date: g.endedAt || g.createdAt };
    }
    bonusGameSum.push(gameBonus);
  }
  const first = games.reduce((m, g) => Math.min(m, g.createdAt), Infinity);
  return {
    games: games.length,
    players,
    months,
    best,
    firstDate: Number.isFinite(first) ? first : null,
    successRate: betsAll ? betsOkAll / betsAll : 0,
    avgScore: avg(scores),
    bonusPerGame: avg(bonusGameSum),
    playerGames: scores.length,
    totalWins: Object.values(players).reduce((s, p) => s + p.wins, 0),
  };
}

/** Résumé prêt à afficher pour un joueur agrégé. */
export function playerSummary(a) {
  return {
    ...a,
    winRate: a.games ? a.wins / a.games : 0,
    avgScore: avg(a.scores),
    successRate: a.betsTotal ? a.betsOk / a.betsTotal : 0,
    zeroRate: a.zeroTotal ? a.zeroOk / a.zeroTotal : null,
    gapAvg: a.rounds ? a.gapSum / a.rounds : 0,
    bonusAvg: avg(a.bonusPoints),
    bonusTotal: a.bonusPoints.reduce((s, x) => s + x, 0),
    best: a.best === -Infinity ? 0 : a.best,
  };
}

/** Classement des joueurs par victoires (puis score moyen). */
export function leaderboard(agg) {
  const list = Object.values(agg.players).map(playerSummary);
  list.sort((a, b) => b.wins - a.wins || b.winRate - a.winRate || b.avgScore - a.avgScore);
  return list;
}

/** Nombre de parties par mois sur les n derniers mois. */
export function monthSeries(months, n = 8, now = new Date()) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    out.push({ key, label: d.toLocaleDateString('fr-FR', { month: 'short' }), n: months[key] || 0 });
  }
  return out;
}
