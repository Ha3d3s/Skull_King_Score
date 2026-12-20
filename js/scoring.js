// Moteur de score : fonctions pures, sans accès au DOM ni au stockage.
import { BONUS_DEFS, formatById } from './data.js';

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

export function newRound(cards) {
  return {
    cards,
    phase: 'bets',          // 'bets' → 'tricks' → 'done'
    bets: {},               // pid -> pari annoncé
    betMods: {},            // pid -> -1 | 0 | +1 (Harry le Géant)
    weapon: {},             // pid -> 'saber' | 'cannon' (règle boulet de canon)
    tricks: {},             // pid -> plis remportés
    cancelled: 0,           // plis annulés (Kraken, Baleine blanche)
    bonuses: {},            // pid -> { bonusId: n, adjust: n, penalty: n }
    wager: {},              // pid -> 0 | 10 | 20 (Rascal le Flambeur)
    dealerId: null,
    firstId: null,
  };
}

export function newGameRounds(formatId) {
  return formatById(formatId).rounds.map(newRound);
}

/** Plis réellement jouables dans la manche. */
export const availableTricks = (round) => Math.max(0, round.cards - (round.cancelled || 0));

/** Pari effectif, après Harry le Géant. */
export function effectiveBet(round, pid) {
  const raw = (round.bets[pid] ?? 0) + (round.betMods?.[pid] ?? 0);
  return clamp(raw, 0, round.cards);
}

export const sumBets = (round, pids) => pids.reduce((s, p) => s + effectiveBet(round, p), 0);
export const sumTricks = (round, pids) => pids.reduce((s, p) => s + (round.tricks[p] ?? 0), 0);

/** Points de base d'une manche (hors bonus). */
export function baseScore(rules, cards, bet, tricks, weapon) {
  const diff = Math.abs(bet - tricks);
  if (rules.system === 'rascal') {
    if (rules.cannonball && weapon === 'cannon') return diff === 0 ? 15 * cards : 0;
    const potential = 10 * cards;
    if (diff === 0) return potential;
    if (diff === 1) return potential / 2;
    return 0;
  }
  // Skull King standard
  if (bet === 0) return diff === 0 ? 10 * cards : -10 * cards;
  return diff === 0 ? 20 * bet : -10 * diff;
}

/** Détail du bonus d'un joueur pour une manche. */
export function bonusBreakdown(rules, round, pid, success) {
  const mine = round.bonuses?.[pid] || {};
  const counts = {};
  const countsAll = {};
  let points = 0;
  for (const def of BONUS_DEFS) {
    const n = clamp(mine[def.id] || 0, 0, def.max);
    if (!n) continue;
    countsAll[def.id] = n;
    const eligible = def.needsSuccess ? success : (rules.bonusMode === 'always' ? true : success);
    if (eligible) {
      counts[def.id] = n;
      points += n * def.points;
    }
  }
  const wager = round.wager?.[pid] || 0;
  const wagerPoints = wager ? (success ? wager : -wager) : 0;
  const adjust = Math.max(0, mine.adjust || 0);
  const penalty = Math.max(0, mine.penalty || 0);
  return {
    points: points + wagerPoints + adjust - penalty,
    cardPoints: points, wagerPoints, adjust, penalty,
    counts, countsAll,
  };
}

/** Score complet d'une manche pour tous les joueurs. */
export function scoreRound(rules, round, pids) {
  const out = {};
  for (const pid of pids) {
    const bet = effectiveBet(round, pid);
    const tricks = round.tricks[pid] ?? 0;
    const success = bet === tricks;
    const weapon = round.weapon?.[pid] || 'saber';
    const base = baseScore(rules, round.cards, bet, tricks, weapon);
    const b = bonusBreakdown(rules, round, pid, success);
    out[pid] = {
      bet, tricks, success, weapon, base,
      bonus: b.points, bonusInfo: b,
      total: base + b.points,
      gap: Math.abs(bet - tricks),
    };
  }
  return out;
}

/** Les bonus de cartes comptent-ils pour ce joueur dans la manche ? */
export function bonusEligible(rules, round, pid) {
  if (rules.bonusMode === 'always') return true;
  return effectiveBet(round, pid) === (round.tricks[pid] ?? 0);
}

/** Totaux cumulés et progression (manches validées uniquement). */
export function computeTotals(game) {
  const pids = game.playerIds;
  const totals = Object.fromEntries(pids.map((p) => [p, 0]));
  const history = Object.fromEntries(pids.map((p) => [p, [0]]));
  const lastDelta = Object.fromEntries(pids.map((p) => [p, 0]));
  const perRound = [];
  for (const round of game.rounds) {
    if (round.phase !== 'done') { perRound.push(null); continue; }
    const sc = scoreRound(game.rules, round, pids);
    perRound.push(sc);
    for (const p of pids) {
      totals[p] += sc[p].total;
      history[p].push(totals[p]);
      lastDelta[p] = sc[p].total;
    }
  }
  return { totals, history, lastDelta, perRound };
}

export const doneRounds = (game) => game.rounds.filter((r) => r.phase === 'done').length;

/** Classement trié (égalités : même rang). */
export function ranking(game) {
  const { totals } = computeTotals(game);
  const list = game.playerIds.map((pid, seat) => ({ pid, seat, total: totals[pid] }));
  list.sort((a, b) => b.total - a.total || a.seat - b.seat);
  let rank = 0, prev = null;
  list.forEach((e, i) => {
    if (e.total !== prev) { rank = i + 1; prev = e.total; }
    e.rank = rank;
  });
  return list;
}

/** Donneur et premier joueur pour la manche d'index r. */
export function seatsFor(game, r) {
  const n = game.playerIds.length;
  const rd = game.rounds[r];
  if (rd && rd.phase === 'done' && rd.dealerId) return { dealerId: rd.dealerId, firstId: rd.firstId };
  const d = (((game.startDealer ?? 0) + r) % n + n) % n;
  const f = game.firstFollowsDealer !== false
    ? (d + 1) % n
    : (((game.startFirst ?? 1) + r) % n + n) % n;
  return { dealerId: game.playerIds[d], firstId: game.playerIds[f] };
}

/** Manche en cours (première non terminée), ou -1 si la partie est finie. */
export function currentRoundIndex(game) {
  return game.rounds.findIndex((r) => r.phase !== 'done');
}

/** Libellé du détail d'une règle (pour affichage). */
export function describeBonusMode(mode) {
  return mode === 'always' ? 'Toujours' : 'Si pari réussi';
}
