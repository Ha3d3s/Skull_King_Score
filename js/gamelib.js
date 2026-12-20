// Création et mise à jour des parties (côté données).
import { store, uid } from './store.js';
import { newGameRounds } from './scoring.js';

export function createGame({ crew, format, rules, firstFollowsDealer = true, startDealer = 0 }) {
  const n = crew.playerIds.length;
  const g = {
    id: uid(), status: 'playing',
    crewId: crew.id, crewName: crew.name || '',
    playerIds: [...crew.playerIds],
    format, rules: { ...rules },
    firstFollowsDealer, startDealer, startFirst: (startDealer + 1) % n,
    rounds: newGameRounds(format),
    createdAt: Date.now(), endedAt: null,
    activeMs: 0, lastTick: Date.now(), paused: false,
  };
  return store.save('games', g);
}

/** Cumule le temps de jeu actif (ignore les pauses et les absences > 5 min) puis enregistre. */
export function saveGame(game) {
  const now = Date.now();
  if (game.status === 'playing' && !game.paused && game.lastTick) {
    const d = now - game.lastTick;
    if (d > 0 && d < 5 * 60 * 1000) game.activeMs = (game.activeMs || 0) + d;
  }
  game.lastTick = game.paused ? null : now;
  return store.save('games', game);
}

export function crewTitle(crew, players) {
  if (crew.name && crew.name.trim()) return crew.name.trim();
  return players.map((p) => p.name).join(', ');
}
