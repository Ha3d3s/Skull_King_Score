// Équipages (création / édition) et assistant de nouvelle partie en 3 étapes.
import { store, uid } from '../store.js';
import { go, rerender } from '../nav.js';
import { ic } from '../icons.js';
import { esc, openOverlay, confirmDialog, toast } from '../ui.js';
import { AVATARS, AVATAR_IDS, AVATAR_LABELS, avatarHTML } from '../avatars.js';
import { FORMATS, formatById, SYSTEMS, BONUS_MODES, defaultRules, MAX_PLAYERS, MIN_PLAYERS } from '../data.js';
import { createGame } from '../gamelib.js';
import { getPlayer } from './shared.js';

const nextAvatar = (used) => AVATAR_IDS.find((a) => !used.includes(a)) || AVATAR_IDS[0];

/* =========================================================
   Éditeur d'équipage
   ========================================================= */
export function openCrewEditor({ crewId = null, onSaved } = {}) {
  const existing = crewId ? store.get('crews', crewId) : null;
  const draft = {
    name: existing ? existing.name || '' : '',
    members: existing
      ? existing.playerIds.map((id) => { const p = getPlayer(id); return { pid: id, name: p.name, avatar: p.avatar }; })
      : [],
  };
  if (!existing) {
    draft.members.push({ pid: null, name: '', avatar: nextAvatar([]) });
    draft.members.push({ pid: null, name: '', avatar: nextAvatar([AVATAR_IDS[0]]) });
  }
  const usedAvatars = () => draft.members.map((m) => m.avatar);

  const ctl = openOverlay({
    kind: 'full',
    render: () => `
      <div class="row" style="margin-bottom:14px">
        <button class="icon-btn" data-act="close" aria-label="Fermer">${ic('close', 22)}</button>
        <h1 class="serif grow" style="font-size:1.7rem;text-align:center">${existing ? "Modifier l'équipage" : 'Nouvel équipage'}</h1>
        <span style="width:46px"></span>
      </div>
      <label class="field"><span class="caps">Nom de l'équipage (facultatif)</span>
        <input class="input" data-input="crewname" maxlength="40" placeholder="Les Boucaniers du samedi" value="${esc(draft.name)}"></label>
      <div class="caps" style="margin:6px 4px 8px">Pirates · ordre autour de la table (${draft.members.length}/${MAX_PLAYERS})</div>
      ${draft.members.map((m, i) => `
        <div class="member">
          <button data-act="pick-avatar" data-i="${i}" aria-label="Choisir l'avatar">${avatarHTML(m.avatar, 50)}</button>
          <input class="input grow" data-input="n${i}" maxlength="20" placeholder="Prénom du pirate" value="${esc(m.name)}" autocomplete="off">
          <div class="mv">
            <button class="icon-btn small" data-act="up" data-i="${i}" ${i === 0 ? 'disabled style="opacity:.3"' : ''} aria-label="Monter">${ic('arrowUp', 16)}</button>
            <button class="icon-btn small" data-act="down" data-i="${i}" ${i === draft.members.length - 1 ? 'disabled style="opacity:.3"' : ''} aria-label="Descendre">${ic('arrowDown', 16)}</button>
            <button class="icon-btn small" data-act="del" data-i="${i}" ${draft.members.length <= MIN_PLAYERS ? 'disabled style="opacity:.3"' : ''} aria-label="Retirer">${ic('trash', 16)}</button>
          </div>
        </div>`).join('')}
      <div class="row" style="margin:12px 0 90px;flex-wrap:wrap">
        <button class="btn ghost sm" data-act="add" ${draft.members.length >= MAX_PLAYERS ? 'disabled' : ''}>${ic('plus', 18)} Nouveau pirate</button>
        <button class="btn ghost sm" data-act="add-existing" ${draft.members.length >= MAX_PLAYERS ? 'disabled' : ''}>${ic('users', 18)} Pirate existant</button>
      </div>
      <div class="nav-bar"><button class="btn gold" data-act="save">${ic('check', 20)} Enregistrer l'équipage</button></div>`,
    onInput: (name, value) => {
      if (name === 'crewname') draft.name = value;
      else if (name[0] === 'n') draft.members[+name.slice(1)].name = value;
    },
    onAct: (act, d, _el, _ev, c) => {
      const i = +d.i;
      if (act === 'add') { draft.members.push({ pid: null, name: '', avatar: nextAvatar(usedAvatars()) }); c.update(); }
      else if (act === 'del') { draft.members.splice(i, 1); c.update(); }
      else if (act === 'up' && i > 0) { [draft.members[i - 1], draft.members[i]] = [draft.members[i], draft.members[i - 1]]; c.update(); }
      else if (act === 'down' && i < draft.members.length - 1) { [draft.members[i + 1], draft.members[i]] = [draft.members[i], draft.members[i + 1]]; c.update(); }
      else if (act === 'pick-avatar') pickAvatar(draft.members[i], usedAvatars(), () => c.update());
      else if (act === 'add-existing') {
        const have = new Set(draft.members.map((m) => m.pid).filter(Boolean));
        const list = store.list('players').filter((p) => !have.has(p.id));
        if (!list.length) { toast('Aucun autre pirate enregistré.'); return; }
        openOverlay({
          kind: 'sheet',
          render: () => `<div class="sheet-title"><h3 class="serif">Pirates existants</h3><button class="icon-btn small" data-act="close">${ic('close', 18)}</button></div>
            ${list.map((p) => `<button class="choice" data-act="use" data-id="${p.id}">${avatarHTML(p.avatar, 46)}<b class="grow">${esc(p.name)}</b>${ic('plus', 20)}</button>`).join('')}`,
          onAct: (a, dd, _e, _ev, sc) => {
            if (a !== 'use') return;
            const p = store.get('players', dd.id);
            if (p && draft.members.length < MAX_PLAYERS) {
              draft.members.push({ pid: p.id, name: p.name, avatar: usedAvatars().includes(p.avatar) ? nextAvatar(usedAvatars()) : p.avatar });
            }
            sc.close(); c.update();
          },
        });
      } else if (act === 'save') {
        const names = draft.members.map((m) => m.name.trim());
        if (names.some((n) => !n)) { toast('Donne un prénom à chaque pirate.'); return; }
        if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) { toast('Deux pirates portent le même nom.'); return; }
        if (names.length < MIN_PLAYERS) { toast('Il faut au moins 2 pirates.'); return; }
        const ids = draft.members.map((m, k) => {
          const base = m.pid ? store.get('players', m.pid) : null;
          if (base) {
            if (base.name !== names[k] || base.avatar !== m.avatar) store.save('players', { ...base, name: names[k], avatar: m.avatar });
            return base.id;
          }
          return store.save('players', { id: uid(), name: names[k], avatar: m.avatar }).id;
        });
        const crew = store.save('crews', { ...(existing || { id: uid() }), name: draft.name.trim(), playerIds: ids });
        c.close();
        if (onSaved) onSaved(crew);
      }
    },
  });
  return ctl;
}

function pickAvatar(member, used, done) {
  openOverlay({
    kind: 'sheet',
    render: () => `<div class="sheet-title"><h3 class="serif">Choisis un avatar</h3><button class="icon-btn small" data-act="close">${ic('close', 18)}</button></div>
      <div class="avatar-grid">${AVATAR_IDS.map((id) => {
        const taken = used.includes(id) && id !== member.avatar;
        return `<button class="${id === member.avatar ? 'sel' : ''} ${taken ? 'taken' : ''}" data-act="av" data-id="${id}" ${taken ? 'disabled' : ''} title="${esc(AVATAR_LABELS[id])}">${avatarHTML(id, 58)}</button>`;
      }).join('')}</div>`,
    onAct: (a, d, _e, _ev, c) => { if (a === 'av') { member.avatar = d.id; c.close(); done(); } },
  });
}

/** Gestion des équipages (depuis le menu). */
export function openCrewManager() {
  const ctl = openOverlay({
    kind: 'sheet',
    render: () => {
      const crews = store.list('crews').sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      return `<div class="sheet-title"><div class="sheet-ic">${ic('users', 24)}</div><h3 class="serif">Équipages</h3><button class="icon-btn small" data-act="close">${ic('close', 18)}</button></div>
        ${crews.length ? crews.map((c) => `
          <div class="crew-card"><div class="stack">${c.playerIds.slice(0, 6).map((id) => avatarHTML(getPlayer(id).avatar, 38)).join('')}</div>
            <div class="grow"><b>${esc(crewName(c))}</b><div class="muted">${c.playerIds.length} pirates</div></div>
            <button class="icon-btn small" data-act="edit" data-id="${c.id}" aria-label="Modifier">${ic('edit', 16)}</button>
            <button class="icon-btn small" data-act="del" data-id="${c.id}" aria-label="Supprimer">${ic('trash', 16)}</button>
          </div>`).join('') : `<p class="help">Aucun équipage pour l'instant. Crée le premier pour suivre vos statistiques.</p>`}
        <button class="btn gold block" style="margin-top:10px" data-act="new">${ic('plus', 20)} Nouvel équipage</button>`;
    },
    onAct: async (a, d, _e, _ev, c) => {
      if (a === 'new') openCrewEditor({ onSaved: () => c.update() });
      else if (a === 'edit') openCrewEditor({ crewId: d.id, onSaved: () => c.update() });
      else if (a === 'del') {
        const ok = await confirmDialog({ title: "Supprimer l'équipage ?", text: "Les parties déjà jouées sont conservées dans l'historique.", confirm: 'Supprimer', danger: true, icon: 'trash' });
        if (ok) { store.remove('crews', d.id); c.update(); }
      }
    },
  });
  return ctl;
}

export const crewName = (c) => (c.name && c.name.trim()) ? c.name.trim() : c.playerIds.map((id) => getPlayer(id).name).join(', ');

/* =========================================================
   Assistant de partie
   ========================================================= */
let wz = null;
const freshWizard = () => ({ step: 1, crewId: null, format: 'classique', rules: defaultRules(), firstFollows: true, startDealerId: null, showDetail: false });

export function startWizard(prefill = {}) {
  wz = { ...freshWizard(), ...prefill };
  go('wizard', {});
}

function selectedCrew() { return wz.crewId ? store.get('crews', wz.crewId) : null; }

function stepHead() {
  const s = (n, label) => `<span class="st ${wz.step >= n ? 'on' : ''} ${wz.step === n ? 'cur' : ''}">${n} · ${label}</span>`;
  return `<div class="wiz-head"><button class="icon-btn" data-act="back" aria-label="Retour">${ic('back', 22)}</button>${s(1, 'Équipage')}${s(2, 'Format')}${s(3, 'Règles')}</div>`;
}

function stepCrew() {
  const crews = store.list('crews').sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const crew = selectedCrew();
  let order = '';
  if (crew) {
    const dealer = wz.startDealerId && crew.playerIds.includes(wz.startDealerId) ? wz.startDealerId : crew.playerIds[0];
    order = `<div class="section"><div class="section-head"><h2 class="serif">Ordre à table</h2><button class="link" data-act="edit-crew">${ic('edit', 16)} Modifier</button></div>
      <p class="help">L'ordre est important : le donneur change à chaque manche, dans le sens de la table. Touche un pirate pour le désigner premier donneur.</p>
      ${crew.playerIds.map((id, i) => { const p = getPlayer(id); return `
        <div class="order-row"><span class="n">${i + 1}</span>
          <button class="row grow" data-act="set-dealer" data-id="${id}" style="text-align:left">${avatarHTML(p.avatar, 42)}<b class="grow">${esc(p.name)}</b>
            ${id === dealer ? `<span class="badge bonus">${ic('cards', 13)} Donne en 1er</span>` : ''}</button>
          <div class="mv"><button class="icon-btn small" data-act="move" data-i="${i}" data-dir="-1" ${i === 0 ? 'disabled style="opacity:.3"' : ''} aria-label="Monter">${ic('arrowUp', 16)}</button>
          <button class="icon-btn small" data-act="move" data-i="${i}" data-dir="1" ${i === crew.playerIds.length - 1 ? 'disabled style="opacity:.3"' : ''} aria-label="Descendre">${ic('arrowDown', 16)}</button></div>
        </div>`; }).join('')}
      <button class="choice" data-act="toggle-first" style="margin-top:12px"><div class="grow"><b>Le premier joueur suit le donneur</b>
        <small>${wz.firstFollows ? 'Le premier à jouer est le joueur placé après le donneur.' : "Désactivé : seul le donneur est affiché à chaque manche."}</small></div>
        <span class="switch ${wz.firstFollows ? 'on' : ''}"></span></button></div>`;
  }
  return `<h1 class="serif big-h">Équipage</h1>
    ${crews.map((c) => `<button class="crew-card ${wz.crewId === c.id ? 'sel' : ''}" data-act="pick-crew" data-id="${c.id}">
      <div class="stack">${c.playerIds.slice(0, 5).map((id) => avatarHTML(getPlayer(id).avatar, 42)).join('')}</div>
      <div class="grow"><b style="font-size:1.15rem">${esc(crewName(c))}</b><div class="muted">${c.playerIds.length} pirates</div></div>
      ${wz.crewId === c.id ? `<span class="radio">${ic('check', 18)}</span>` : ''}</button>`).join('')}
    ${!crews.length ? `<div class="empty">${ic('users', 44)}<b>Constitue ton premier équipage</b><p>De 2 à 8 pirates, avec un prénom et un avatar chacun. Vos statistiques seront suivies par équipage.</p></div>` : ''}
    <button class="btn ghost block" data-act="new-crew">${ic('plus', 20)} Créer un équipage</button>
    ${order}`;
}

function stepFormat() {
  const f = formatById(wz.format);
  const max = Math.max(...f.rounds);
  const total = f.rounds.reduce((s, x) => s + x, 0);
  const labels = f.rounds.length <= 12;
  return `<h1 class="serif big-h">Format de partie</h1>
    <div class="format-preview"><div class="caps gold">Aperçu</div><h2 class="serif" style="font-size:1.8rem">${esc(f.name)}</h2>
      <div class="bars">${f.rounds.map((c) => `<div style="height:${Math.max(6, (c / max) * 100)}%">${labels ? `<span>${c}</span>` : ''}</div>`).join('')}</div>
      <div class="ft"><span>${ic('layers', 16)} ${f.rounds.length} manche${f.rounds.length > 1 ? 's' : ''}</span><span>Σ ${total}</span></div></div>
    ${FORMATS.map((x) => {
      const mx = Math.max(...x.rounds);
      return `<button class="choice ${wz.format === x.id ? 'sel' : ''}" data-act="pick-format" data-id="${x.id}">
        <span class="cic">${ic(x.icon, 24)}</span>
        <div class="grow"><b>${esc(x.name)} <small>· ${x.rounds.length} manche${x.rounds.length > 1 ? 's' : ''}</small></b><small>${esc(x.desc)}</small></div>
        <span class="spark">${x.rounds.map((c) => `<i style="height:${Math.max(8, (c / mx) * 100)}%"></i>`).join('')}</span></button>`;
    }).join('')}`;
}

function stepRules() {
  const r = wz.rules;
  const sys = SYSTEMS[r.system];
  const kv = (rows) => rows.map(([a, b]) => `<div class="kv"><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('');
  const detail = wz.showDetail ? `<div class="rules-detail"><p>${esc(sys.intro)}</p><div style="margin-top:8px">${kv(sys.detail)}</div>
      ${r.system === 'rascal' && r.cannonball ? `<hr><p>${esc(sys.cannonIntro)}</p><div style="margin-top:8px">${kv(sys.cannonDetail)}</div>` : ''}</div>` : '';
  const f = formatById(wz.format);
  return `<h1 class="serif big-h">Règles</h1>
    <div class="caps">Système de score</div><p class="help">Choisis la règle de calcul des points</p>
    ${Object.values(SYSTEMS).map((s) => `<button class="choice ${r.system === s.id ? 'sel' : ''}" data-act="pick-system" data-id="${s.id}">
      <span class="cic">${ic(s.icon, 26)}</span><div class="grow"><b>${esc(s.name)}</b><small>${esc(s.sub)}</small></div>
      <span class="radio">${r.system === s.id ? ic('check', 18) : ''}</span></button>`).join('')}
    ${r.system === 'rascal' ? `<button class="choice" data-act="toggle-cannon"><div class="grow"><b>Boulet de canon</b>
      <small>Règle optionnelle : après avoir parié, chaque joueur choisit son arme à chaque manche</small></div><span class="switch ${r.cannonball ? 'on' : ''}"></span></button>` : ''}
    <button class="more-link" data-act="toggle-detail" style="width:100%">${wz.showDetail ? 'Masquer le détail' : 'Voir le détail'} ${ic(wz.showDetail ? 'chevU' : 'chevD', 18)}</button>
    ${detail}
    <div class="caps" style="margin-top:14px">Attribution des bonus</div><p class="help">Quand les bonus (14, captures, butin…) comptent-ils ?</p>
    ${Object.values(BONUS_MODES).map((m) => `<button class="choice ${r.bonusMode === m.id ? 'sel' : ''}" data-act="pick-bonus" data-id="${m.id}">
      <span class="cic">${ic(m.icon, 24)}</span><div class="grow"><b>${esc(m.name)}</b><small>${esc(m.sub)}</small></div>
      <span class="radio">${r.bonusMode === m.id ? ic('check', 18) : ''}</span></button>`).join('')}
    <p class="help">${ic('info', 14)} Tu pourras attribuer les bonus (14, captures, butin, …) à chaque manche.</p>
    <div class="recap"><div class="hd"><span class="caps gold">Récapitulatif</span>${ic('sailboat', 22)}</div>
      <div class="kv"><span>Format</span><b>${esc(f.name)} · ${f.rounds.length} manche${f.rounds.length > 1 ? 's' : ''}</b></div>
      <div class="kv"><span>Score</span><b>${esc(sys.name)}${r.system === 'rascal' && r.cannonball ? ' · + Boulet de canon' : ''}</b></div>
      <div class="kv"><span>Bonus</span><b>${r.bonusMode === 'always' ? 'Toujours' : 'Si pari réussi'}</b></div></div>`;
}

function render() {
  if (!wz) wz = freshWizard();
  const body = wz.step === 1 ? stepCrew() : wz.step === 2 ? stepFormat() : stepRules();
  const canNext = wz.step !== 1 || !!selectedCrew();
  const nav = wz.step === 3
    ? `<button class="btn ghost" data-act="prev">${ic('back', 20)} Retour</button><button class="btn gold" data-act="start">${ic('anchor', 22)} Démarrer</button>`
    : `<button class="btn ghost" data-act="prev">${ic('back', 20)} Retour</button><button class="btn gold ${canNext ? '' : 'disabled'}" data-act="next">Suivant ${ic('arrowR', 20)}</button>`;
  return `<div class="fade-in">${stepHead()}${body}<div style="height:90px"></div></div><div class="nav-bar">${nav}</div>`;
}

const acts = {
  back() { acts.prev(); },
  prev() { if (wz.step > 1) { wz.step--; rerender(); window.scrollTo(0, 0); } else go('home', {}, { replace: true }); },
  next() { if (wz.step === 1 && !selectedCrew()) { toast('Choisis ou crée un équipage.'); return; } wz.step++; rerender(); window.scrollTo(0, 0); },
  'pick-crew'(d) { wz.crewId = d.id; wz.startDealerId = null; rerender(); },
  'new-crew'() { openCrewEditor({ onSaved: (c) => { wz.crewId = c.id; wz.startDealerId = null; rerender(); } }); },
  'edit-crew'() { openCrewEditor({ crewId: wz.crewId, onSaved: () => rerender() }); },
  move(d) {
    const crew = selectedCrew(); if (!crew) return;
    const i = +d.i, j = i + +d.dir; if (j < 0 || j >= crew.playerIds.length) return;
    const ids = [...crew.playerIds]; [ids[i], ids[j]] = [ids[j], ids[i]];
    store.save('crews', { ...crew, playerIds: ids }); rerender();
  },
  'set-dealer'(d) { wz.startDealerId = d.id; rerender(); },
  'toggle-first'() { wz.firstFollows = !wz.firstFollows; rerender(); },
  'pick-format'(d) { wz.format = d.id; rerender(); },
  'pick-system'(d) { wz.rules = { ...wz.rules, system: d.id, cannonball: d.id === 'rascal' ? wz.rules.cannonball : false }; rerender(); },
  'toggle-cannon'() { wz.rules = { ...wz.rules, cannonball: !wz.rules.cannonball }; rerender(); },
  'toggle-detail'() { wz.showDetail = !wz.showDetail; rerender(); },
  'pick-bonus'(d) { wz.rules = { ...wz.rules, bonusMode: d.id }; rerender(); },
  start() {
    const crew = selectedCrew(); if (!crew) { wz.step = 1; rerender(); return; }
    const di = Math.max(0, crew.playerIds.indexOf(wz.startDealerId || crew.playerIds[0]));
    const g = createGame({ crew, format: wz.format, rules: wz.rules, firstFollowsDealer: wz.firstFollows, startDealer: di });
    wz = null;
    go('game', { id: g.id }, { replace: true });
  },
};

export const wizardView = { render, acts };
