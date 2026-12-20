// Constantes du jeu : formats de partie, bonus, systèmes de score.

const range = (a, b) => {
  const out = [];
  if (a <= b) for (let i = a; i <= b; i++) out.push(i);
  else for (let i = a; i >= b; i--) out.push(i);
  return out;
};

/** Chaque format = liste du nombre de cartes (= de plis) par manche. */
export const FORMATS = [
  { id: 'classique',    name: 'Classique',       icon: 'layers',  desc: '1 → 10 cartes',                rounds: range(1, 10) },
  { id: 'pas_impair',   name: "Pas d'impair",    icon: 'updown',  desc: '2×2 → 2×4 → 2×6 → 2×8 → 2×10', rounds: [2, 2, 4, 4, 6, 6, 8, 8, 10, 10] },
  { id: 'pret_combat',  name: 'Prêt au combat',  icon: 'swords',  desc: '6 → 7 → 8 → 9 → 10',           rounds: range(6, 10) },
  { id: 'attaque_eclair', name: 'Attaque éclair', icon: 'bolt',   desc: '5 × 5 cartes',                 rounds: [5, 5, 5, 5, 5] },
  { id: 'tir_barrage',  name: 'Tir de barrage',  icon: 'bomb',    desc: '10 × 10 cartes',               rounds: Array(10).fill(10) },
  { id: 'tourbillon',   name: 'Tourbillon',      icon: 'wind',    desc: '9 → 7 → 5 → 3 → 1',            rounds: [9, 7, 5, 3, 1] },
  { id: 'dodo',         name: "L'heure du dodo", icon: 'moon',    desc: '1 carte',                      rounds: [1] },
  { id: 'inverse',      name: 'Inversé',         icon: 'rewind',  desc: '10 → 1',                       rounds: range(10, 1) },
  { id: 'aller_retour', name: 'Aller-retour',    icon: 'updown2', desc: '1 → 10 → 1',                   rounds: [...range(1, 10), ...range(9, 1)] },
];

export const formatById = (id) => FORMATS.find((f) => f.id === id) || FORMATS[0];

/**
 * Bonus de fin de manche.
 * points : valeur unitaire, max : nombre maximum par manche,
 * needsSuccess : compte seulement si le pari est tenu, quel que soit le mode choisi.
 */
export const BONUS_GROUPS = [
  { title: 'Cartes 14', items: [
    { id: 'c14',   label: 'Carte 14 de couleur', icon: 'c14',    points: 10, max: 3 },
    { id: 'c14b',  label: 'Carte 14 noire',      icon: 'c14b',   points: 20, max: 1 },
  ] },
  { title: 'Bonus de captures', items: [
    { id: 'pirate',   label: 'Capture de pirate',   icon: 'swords', points: 30, max: 5 },
    { id: 'sirene',   label: 'Capture de sirène',   icon: 'spiral', points: 20, max: 2 },
    { id: 'skullking', label: 'Capture du Skull King', icon: 'skull', points: 40, max: 1 },
  ] },
  { title: 'Autres bonus', items: [
    { id: 'butin', label: 'Butin', icon: 'coins', points: 20, max: 2 },
    // « Rascal le Flambeur » est géré à part (mise ±10 / ±20)
  ] },
  { title: 'Extension', items: [
    { id: 'c8',  label: 'Carte 8 remportée', sub: '+5 si pari réussi',  icon: 'c8', points: 5,  max: 4, needsSuccess: true },
    { id: 'c7',  label: 'Carte 7 remportée', sub: '−5 si pari réussi',  icon: 'c7', points: -5, max: 4, needsSuccess: true },
    { id: 'leviathan', label: 'Léviathan détruit', sub: 'Casier de Davy Jones', icon: 'waves', points: 20, max: 3 },
    { id: 'second', label: 'Capture du Second', icon: 'compass', points: 30, max: 2 },
  ] },
];

export const BONUS_DEFS = BONUS_GROUPS.flatMap((g) => g.items);
export const bonusDef = (id) => BONUS_DEFS.find((b) => b.id === id);

export const WAGER_VALUES = [10, 20];

export const SYSTEMS = {
  skullking: {
    id: 'skullking', name: 'Skull King', sub: 'Règle standard', icon: 'skull',
    detail: [
      ['Pari exact', '20 points par pli annoncé'],
      ['Pari raté', '−10 points par pli d’écart'],
      ['Pari de 0 tenu', '10 points par carte de la manche'],
      ['Pari de 0 manqué', '−10 points par carte de la manche'],
    ],
    intro: 'Avant chaque manche, chaque joueur annonce combien de plis il compte remporter. Le score dépend de la justesse de ce pari.',
  },
  rascal: {
    id: 'rascal', name: 'Rascal', sub: 'Règle avancée', icon: 'bomb',
    detail: [
      ['Pari exact', '100 % du potentiel'],
      ['Erreur de 1 pli', '50 %'],
      ['Erreur de 2 plis ou +', '0 %'],
    ],
    intro: 'Version indulgente. Chaque manche vaut un potentiel de 10 points par carte distribuée ; tu en gardes une part selon la précision de ton pari.',
    cannonIntro: 'Version tout-ou-rien, plus payante mais sans pitié : le pari doit tomber juste au pli près.',
    cannonDetail: [
      ['Pari exact', '15 points par carte distribuée'],
      ['La moindre erreur', '0 point'],
    ],
  },
};

export const BONUS_MODES = {
  success: { id: 'success', name: 'Seulement si le pari est tenu', sub: 'Règle officielle', icon: 'target' },
  always:  { id: 'always',  name: 'Toujours',                      sub: 'Même quand le pari est raté', icon: 'infinity' },
};

export const MAX_PLAYERS = 8;
export const MIN_PLAYERS = 2;

export const defaultRules = () => ({ system: 'skullking', cannonball: false, bonusMode: 'success' });
