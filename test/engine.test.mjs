import test from 'node:test';
import assert from 'node:assert/strict';
import { FORMATS, formatById } from '../js/data.js';
import { baseScore, newGameRounds, scoreRound, effectiveBet, availableTricks, computeTotals, ranking, seatsFor } from '../js/scoring.js';
import { gameStats, gameTrophies, aggregate, leaderboard } from '../js/stats.js';

const SK = { system: 'skullking', cannonball: false, bonusMode: 'success' };
const RA = { system: 'rascal', cannonball: false, bonusMode: 'success' };
const RC = { system: 'rascal', cannonball: true, bonusMode: 'success' };

test('formats : nombre de manches et cartes', () => {
  const n = Object.fromEntries(FORMATS.map((f) => [f.id, f.rounds.length]));
  assert.deepEqual(n, { classique: 10, pas_impair: 10, pret_combat: 5, attaque_eclair: 5, tir_barrage: 10, tourbillon: 5, dodo: 1, inverse: 10, aller_retour: 19 });
  assert.deepEqual(formatById('inverse').rounds, [10,9,8,7,6,5,4,3,2,1]);
  assert.deepEqual(formatById('aller_retour').rounds.slice(8, 12), [9, 10, 9, 8]);
  assert.deepEqual(formatById('pas_impair').rounds, [2,2,4,4,6,6,8,8,10,10]);
});

test('Skull King : pari exact / raté / zéro', () => {
  assert.equal(baseScore(SK, 5, 3, 3), 60);
  assert.equal(baseScore(SK, 5, 3, 1), -20);
  assert.equal(baseScore(SK, 5, 1, 4), -30);
  assert.equal(baseScore(SK, 7, 0, 0), 70);
  assert.equal(baseScore(SK, 7, 0, 2), -70);
});

test('Rascal : 100 % / 50 % / 0 %, boulet de canon', () => {
  assert.equal(baseScore(RA, 6, 2, 2), 60);
  assert.equal(baseScore(RA, 6, 2, 3), 30);
  assert.equal(baseScore(RA, 6, 2, 4), 0);
  assert.equal(baseScore(RA, 1, 1, 0), 5);
  assert.equal(baseScore(RC, 6, 2, 2, 'cannon'), 90);
  assert.equal(baseScore(RC, 6, 2, 3, 'cannon'), 0);
  assert.equal(baseScore(RC, 6, 2, 3, 'saber'), 30);
  assert.equal(baseScore(RA, 6, 2, 2, 'cannon'), 60); // règle inactive
});

function mkGame(rules, rounds) {
  return { playerIds: ['a', 'b'], rules, rounds, startDealer: 0, firstFollowsDealer: true };
}

test('Bonus : seulement si le pari est tenu / toujours', () => {
  const r = newGameRounds('classique')[2]; // 3 cartes
  r.phase = 'done';
  r.bets = { a: 2, b: 1 }; r.tricks = { a: 2, b: 1 };
  r.bonuses = { a: { pirate: 1, c14: 2 }, b: { pirate: 1 } };
  let sc = scoreRound(SK, r, ['a', 'b']);
  assert.equal(sc.a.bonus, 30 + 20); assert.equal(sc.a.total, 40 + 50);
  r.tricks = { a: 1, b: 2 }; // les deux ratent
  sc = scoreRound(SK, r, ['a', 'b']);
  assert.equal(sc.a.bonus, 0); assert.equal(sc.a.total, -10);
  sc = scoreRound({ ...SK, bonusMode: 'always' }, r, ['a', 'b']);
  assert.equal(sc.a.bonus, 50); assert.equal(sc.a.total, 40); assert.equal(sc.b.bonus, 30);
});

test('Bonus 8 / 7 : toujours conditionnés au pari réussi', () => {
  const r = newGameRounds('classique')[4];
  r.phase = 'done';
  r.bets = { a: 2, b: 2 }; r.tricks = { a: 2, b: 3 };
  r.bonuses = { a: { c8: 2, c7: 1 }, b: { c8: 1 } };
  const sc = scoreRound({ ...SK, bonusMode: 'always' }, r, ['a', 'b']);
  assert.equal(sc.a.bonus, 10 - 5);
  assert.equal(sc.b.bonus, 0);
});

test('Maximums de bonus respectés, ajustements et mise du Flambeur', () => {
  const r = newGameRounds('classique')[9];
  r.phase = 'done';
  r.bets = { a: 3, b: 3 }; r.tricks = { a: 3, b: 4 };
  r.bonuses = { a: { skullking: 5, adjust: 7, penalty: 2 }, b: { adjust: 1 } };
  r.wager = { a: 20, b: 10 };
  const sc = scoreRound(SK, r, ['a', 'b']);
  assert.equal(sc.a.bonus, 40 + 20 + 7 - 2);       // skull king plafonné à 1
  assert.equal(sc.b.bonus, -10 + 1);                // mise perdue + ajustement
});

test('Harry le Géant, Kraken/Baleine', () => {
  const r = newGameRounds('classique')[3];
  r.bets = { a: 1 }; r.betMods = { a: 1 };
  assert.equal(effectiveBet(r, 'a'), 2);
  r.betMods = { a: -1 }; r.bets = { a: 0 };
  assert.equal(effectiveBet(r, 'a'), 0);
  r.cancelled = 1;
  assert.equal(availableTricks(r), 3);
});

test('Totaux, classement, donneur', () => {
  const rounds = newGameRounds('dodo').concat(newGameRounds('dodo'));
  rounds[0].phase = 'done'; rounds[0].bets = { a: 1, b: 0 }; rounds[0].tricks = { a: 1, b: 0 };
  rounds[1].phase = 'done'; rounds[1].bets = { a: 0, b: 1 }; rounds[1].tricks = { a: 1, b: 0 };
  const g = mkGame(SK, rounds);
  const t = computeTotals(g);
  assert.deepEqual(t.totals, { a: 20 + (-10), b: 10 + (-10) });
  assert.deepEqual(t.history.a, [0, 20, 10]);
  const rk = ranking(g);
  assert.equal(rk[0].pid, 'a'); assert.equal(rk[0].rank, 1); assert.equal(rk[1].rank, 2);
  assert.equal(seatsFor(g, 0).dealerId, 'a'); assert.equal(seatsFor(g, 0).firstId, 'b');
  assert.equal(seatsFor(g, 1).dealerId, 'b'); assert.equal(seatsFor(g, 1).firstId, 'a');
});

test('Stats : partie, trophées, agrégats', () => {
  const rounds = newGameRounds('classique').slice(0, 3);
  const data = [[{a:1,b:0},{a:1,b:0}], [{a:1,b:1},{a:0,b:1}], [{a:3,b:0},{a:3,b:0}]];
  rounds.forEach((r, i) => { r.phase = 'done'; r.bets = data[i][0]; r.tricks = data[i][1]; });
  rounds[2].bonuses = { a: { pirate: 2 } };
  const g = { id: 'g1', status: 'finished', createdAt: 1, endedAt: 2, playerIds: ['a', 'b'], rules: SK, rounds, crewId: 'c', format: 'classique' };
  const gs = gameStats(g);
  assert.equal(gs.per.a.betsOk, 2);
  assert.equal(gs.per.b.zeroOk, 2);
  assert.equal(gs.per.a.bonusPoints, 60);
  assert.deepEqual(gs.winners, ['a']);
  const tr = gameTrophies(g);
  assert.equal(tr[0].pid, 'a');
  const agg = aggregate([g]);
  assert.equal(agg.games, 1);
  assert.equal(leaderboard(agg)[0].pid, 'a');
  assert.equal(agg.best.pid, 'a');
});
