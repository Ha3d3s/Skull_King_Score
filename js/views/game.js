// Écran de partie : paris → plis → bonus → validation de la manche.
import { store } from '../store.js';
import { app, go, rerender } from '../nav.js';
import { ic } from '../icons.js';
import { esc, fmtSigned, fmtNum, openOverlay, confirmDialog, toast, vibrate } from '../ui.js';
import { avatarHTML } from '../avatars.js';
import { formatById, BONUS_GROUPS, WAGER_VALUES } from '../data.js';
import {
  computeTotals, scoreRound, effectiveBet, availableTricks, sumBets, sumTricks,
  seatsFor, currentRoundIndex, doneRounds, bonusEligible, ranking,
} from '../scoring.js';
import { saveGame } from '../gamelib.js';
import { gameStats } from '../stats.js';
import { getPlayer } from './shared.js';

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
let betsCtl = null;
let dismissedKey = null;

const getGame = (id) => store.get('games', id);
const roundKey = (g, idx) => `${g.id}:${idx}`;

function badgesFor(g, seats, pid) {
  let h = '';
  if (pid === seats.dealerId) h += `<span class="badge">${ic('cards', 13)} Donneur</span>`;
  if (g.firstFollowsDealer !== false && pid === seats.firstId) h += `<span class="badge start">${ic('play', 11)} Commence</span>`;
  return h;
}

/* =========================================================
   Rendu principal
   ========================================================= */
function render(params) {
  const g = getGame(params.id);
  if (!g) { setTimeout(() => go('home', {}, { replace: true })); return ''; }
  if (g.status === 'finished') { setTimeout(() => go('results', { id: g.id }, { replace: true })); return ''; }
  const idx = currentRoundIndex(g);
  if (idx < 0) { finishGame(g); return ''; }
  const round = g.rounds[idx];
  const pids = g.playerIds;
  const tot = computeTotals(g);
  const seats = seatsFor(g, idx);
  const f = formatById(g.format);
  const sorted = [...pids].sort((a, b) => tot.totals[b] - tot.totals[a] || pids.indexOf(a) - pids.indexOf(b));
  const done = doneRounds(g);

  const segs = g.rounds.map((r, i) => `<i class="${r.phase === 'done' ? 'done' : i === idx ? 'cur' : ''}"></i>`).join('');
  const phaseLabel = round.phase === 'bets' ? `${ic('hand', 16)} Paris` : `${ic('swords', 16)} Plis`;
  const head = `<div class="game-head">
    <div class="bar">
      <button class="icon-btn" data-act="menu" aria-label="Menu">${ic('more', 22)}</button>
      <div class="ttl"><h1 class="serif">Manche ${idx + 1} <small>/ ${g.rounds.length}</small></h1><div class="ph">${phaseLabel} · ${round.cards} carte${round.cards > 1 ? 's' : ''}</div></div>
      <div class="acts"><button class="icon-btn" data-act="undo" aria-label="Annuler">${ic('undo', 20)}</button>
        <button class="icon-btn gold" data-act="podium" aria-label="Classement">${ic('podium', 22)}</button></div>
    </div>
    <div class="segs">${segs}</div>
    <div class="scorebar">${sorted.map((pid, i) => {
      const p = getPlayer(pid);
      const dl = tot.lastDelta[pid];
      return `<div class="score-chip ${i === 0 && done ? 'lead' : ''}">${avatarHTML(p.avatar, 42)}<div><div class="nm">${esc(p.name)}</div>
        <div class="sc">${fmtNum(tot.totals[pid])}${done ? `<span class="dl ${dl > 0 ? 'pos' : dl < 0 ? 'neg' : ''}">${fmtSigned(dl)}</span>` : ''}</div></div></div>`;
    }).join('')}</div></div>`;

  let body = '';
  let bar = '';
  if (round.phase === 'bets') {
    const s = sumBets(round, pids);
    body = `<div class="card" style="margin-top:14px"><div class="row">
        <div class="sheet-ic">${ic('hand', 24)}</div><div class="grow"><b style="font-size:1.25rem">Faites vos paris</b>
        <div class="${s > round.cards ? 'neg' : 'muted'}" style="font-weight:700">Somme des paris <b>${s}/${round.cards}</b></div></div></div></div>
      <div style="margin-top:12px">${pids.map((pid) => {
        const p = getPlayer(pid);
        return `<div class="prow"><span>${avatarHTML(p.avatar, 50)}</span><div class="grow"><div class="nm">${esc(p.name)}</div><div class="sub">${badgesFor(g, seats, pid)}</div></div>
          <div class="pts muted">${effectiveBet(round, pid)}</div></div>`;
      }).join('')}</div>`;
    bar = `<div class="bottom-bar"><button class="btn gold" data-act="open-bets">${ic('hand', 22)} Saisir les paris</button></div>`;
  } else {
    const sc = scoreRound(g.rules, round, pids);
    const avail = availableTricks(round);
    const sum = sumTricks(round, pids);
    const full = sum === avail;
    const left = avail - sum;
    const cancelled = round.cancelled || 0;
    body = `<div class="toolbar">
        <button class="btn gold" data-act="bonus">${ic('sparkles', 22)} Bonus / Malus</button>
        <button class="icon-btn" data-act="kraken" aria-label="Kraken">${ic('kraken', 24)}</button>
        <button class="icon-btn" data-act="whale" aria-label="Baleine blanche">${ic('whale', 24)}</button>
        <button class="icon-btn" data-act="harry" aria-label="Harry le Géant">${ic('giant', 24)}</button></div>
      <div class="counter ${full ? 'full' : sum > avail ? 'over' : ''}"><span><i class="pill"></i>${sum}/${avail}</span>
        ${full ? '' : `<span class="rest">${left > 0 ? `${left} pli${left > 1 ? 's' : ''} restant${left > 1 ? 's' : ''}` : `${-left} en trop`}</span>`}</div>
      ${cancelled ? `<div class="cancel-note">${ic('kraken', 16)} ${cancelled} pli${cancelled > 1 ? 's' : ''} annulé${cancelled > 1 ? 's' : ''}
        <button data-act="uncancel" aria-label="Rétablir un pli">${ic('close', 14)}</button></div>` : ''}
      ${pids.map((pid) => {
        const p = getPlayer(pid);
        const s = sc[pid];
        const mod = round.betMods?.[pid] || 0;
        const t = round.tricks[pid] ?? 0;
        const bonusTxt = s.bonus ? `<span class="badge bonus">${ic('sparkles', 12)} ${fmtSigned(s.bonus)}</span>` : '';
        const cannon = g.rules.cannonball && s.weapon === 'cannon' ? `<span class="badge cannon">${ic('bomb', 12)} Boulet</span>` : '';
        return `<div class="prow ${s.success ? 'ok' : 'bad'}">
          ${avatarHTML(p.avatar, 52)}
          <div class="grow"><div class="nm ellipsis">${esc(p.name)}</div>
            <div class="sub">Pari ${s.bet}${mod ? ` <span class="gold">(${mod > 0 ? '+' : '−'}1)</span>` : ''} ${badgesFor(g, seats, pid)}${cannon}${bonusTxt}</div></div>
          <div class="stepper"><button data-act="dec" data-pid="${pid}" ${t <= 0 ? 'disabled' : ''} aria-label="Moins">${ic('minus', 22)}</button><output>${t}</output>
            <button class="plus" data-act="inc" data-pid="${pid}" ${sum >= avail ? 'disabled' : ''} aria-label="Plus">${ic('plus', 22)}</button></div>
          <div class="pts ${s.total > 0 ? (s.success ? 'pos' : '') : s.total < 0 ? 'neg' : 'muted'}">${fmtSigned(s.total)}</div></div>`;
      }).join('')}`;
    const last = idx === g.rounds.length - 1;
    bar = `<div class="bottom-bar"><button class="btn gold ${full ? '' : 'disabled'}" data-act="validate">${ic('check', 22)} ${last ? 'Terminer la partie' : 'Valider la manche'}</button></div>`;
  }
  return `<div class="fade-in">${head}${body}</div>${bar}`;
}

function mount(params) {
  const g = getGame(params.id);
  if (!g || g.status === 'finished') return;
  // reprise : le temps de jeu repart de maintenant
  if (!mount.seen || mount.seen !== g.id) { mount.seen = g.id; if (!g.paused) { g.lastTick = Date.now(); store.save('games', g); } if (g.paused) openPause(g.id); }
  const idx = currentRoundIndex(g);
  if (idx < 0) return;
  if (g.rounds[idx].phase === 'bets' && !betsCtl && dismissedKey !== roundKey(g, idx) && !g.paused) openBets(g.id);
}

/* =========================================================
   Paris
   ========================================================= */
function openBets(gid) {
  if (betsCtl) return;
  betsCtl = openOverlay({
    kind: 'sheet',
    render: () => {
      const g = getGame(gid);
      const idx = currentRoundIndex(g);
      const r = g.rounds[idx];
      const seats = seatsFor(g, idx);
      const s = sumBets(r, g.playerIds);
      const warn = s > r.cards;
      return `<div class="sheet-title"><div class="sheet-ic">${ic('hand', 26)}</div>
          <div class="grow"><h3 class="serif">Faites vos paris</h3><small class="${warn ? 'warn' : ''}">${warn ? `${s}/${r.cards} Va y avoir de la bagarre !` : `Somme des paris <b>${s}/${r.cards}</b>`}</small></div>
          <span class="yoho">Yo-ho-ho !</span></div>
        ${g.playerIds.map((pid) => {
          const p = getPlayer(pid);
          const v = r.bets[pid] ?? 0;
          const w = r.weapon?.[pid] || 'saber';
          return `<div class="bet-row">${avatarHTML(p.avatar, 52)}
            <div class="grow"><div class="nm">${esc(p.name)}</div><div class="tags">${badgesFor(g, seats, pid)}</div>
              ${g.rules.cannonball ? `<div class="weapon"><button class="${w === 'saber' ? 'on' : ''}" data-act="weapon" data-pid="${pid}" data-w="saber">${ic('swords', 13)} Sabre</button><button class="${w === 'cannon' ? 'on' : ''}" data-act="weapon" data-pid="${pid}" data-w="cannon">${ic('bomb', 13)} Boulet</button></div>` : ''}</div>
            <div class="stepper"><button data-act="bdec" data-pid="${pid}" ${v <= 0 ? 'disabled' : ''} aria-label="Moins">${ic('minus', 22)}</button><output>${v}</output>
              <button class="plus" data-act="binc" data-pid="${pid}" ${v >= r.cards ? 'disabled' : ''} aria-label="Plus">${ic('plus', 22)}</button></div></div>`;
        }).join('')}
        <button class="btn gold block" style="min-height:60px;margin-top:10px" data-act="bvalid">Valider les paris</button>`;
    },
    onAct: (act, d, _el, _ev, c) => {
      const g = getGame(gid); const idx = currentRoundIndex(g); const r = g.rounds[idx];
      if (act === 'binc') r.bets[d.pid] = clamp((r.bets[d.pid] ?? 0) + 1, 0, r.cards);
      else if (act === 'bdec') r.bets[d.pid] = clamp((r.bets[d.pid] ?? 0) - 1, 0, r.cards);
      else if (act === 'weapon') (r.weapon ||= {})[d.pid] = d.w;
      else if (act === 'bvalid') {
        r.phase = 'tricks'; saveGame(g); c.close(); rerender(); return;
      }
      saveGame(g); c.update();
    },
    onClose: () => {
      betsCtl = null;
      const g = getGame(gid); if (!g) return;
      const idx = currentRoundIndex(g);
      if (idx >= 0 && g.rounds[idx].phase === 'bets') { dismissedKey = roundKey(g, idx); rerender(); }
    },
  });
}

/* =========================================================
   Bonus / malus
   ========================================================= */
function openBonus(gid) {
  const g0 = getGame(gid);
  let sel = g0.playerIds[0];
  let more = false;
  openOverlay({
    kind: 'sheet',
    render: () => {
      const g = getGame(gid);
      const idx = currentRoundIndex(g);
      const r = g.rounds[idx];
      const mine = r.bonuses?.[sel] || {};
      const count = (id) => mine[id] || 0;
      const eligible = bonusEligible(g.rules, r, sel);
      const hasCounts = BONUS_GROUPS.some((gr) => gr.items.some((it) => !it.needsSuccess && count(it.id) > 0));
      const tabs = g.playerIds.map((pid) => {
        const p = getPlayer(pid);
        const b = scoreRound(g.rules, r, [pid])[pid].bonus;
        return `<button class="ptab ${pid === sel ? 'sel' : ''}" data-act="who" data-pid="${pid}">${avatarHTML(p.avatar, 34)}${esc(p.name)}${b ? `<span class="dot">${fmtSigned(b)}</span>` : ''}</button>`;
      }).join('');
      const row = (it) => {
        const n = count(it.id);
        const val = n ? n * it.points : it.points;
        return `<div class="brow"><span class="bi ${it.id}">${ic(it.icon, 22)}</span>
          <div class="grow"><div class="bl">${esc(it.label)} ${n > 1 ? `<span class="gold">×${n}</span>` : ''}</div>${it.sub ? `<div class="bs">${esc(it.sub)}</div>` : ''}</div>
          <div class="stepper sm val"><button data-act="b-" data-id="${it.id}" ${n <= 0 ? 'disabled' : ''} aria-label="Moins">${ic('minus', 18)}</button>
            <output class="${val < 0 ? 'neg' : ''}" style="${n ? '' : 'opacity:.55'}">${fmtSigned(val)}</output>
            <button class="plus" data-act="b+" data-id="${it.id}" ${n >= it.max ? 'disabled' : ''} aria-label="Plus">${ic('plus', 18)}</button></div></div>`;
      };
      const wager = r.wager?.[sel] || 0;
      const groups = BONUS_GROUPS.filter((gr) => more || gr.title !== 'Extension').map((gr) => `
        <div class="bgroup"><div class="caps">${esc(gr.title)}</div>${gr.items.map(row).join('')}
          ${gr.title === 'Autres bonus' ? `<div class="brow"><span class="bi">${ic('dice', 22)}</span><div class="grow"><div class="bl">Rascal le Flambeur</div><div class="bs">mise ±10/20</div></div>
            <div class="seg">${WAGER_VALUES.map((w) => `<button class="${wager === w ? 'on' : ''}" data-act="wager" data-w="${w}">±${w}</button>`).join('')}</div></div>` : ''}</div>`).join('');
      const adj = (key, label) => `<div class="brow"><div class="bl grow">${label}</div><div class="stepper sm">
        <button data-act="adj" data-k="${key}" data-d="-5" aria-label="Moins 5" style="font-weight:800;font-size:.85rem">−5</button>
        <button data-act="adj" data-k="${key}" data-d="-1" ${(mine[key] || 0) <= 0 ? 'disabled' : ''} aria-label="Moins">${ic('minus', 18)}</button>
        <output>${mine[key] || 0}</output>
        <button class="plus" data-act="adj" data-k="${key}" data-d="1" aria-label="Plus">${ic('plus', 18)}</button>
        <button data-act="adj" data-k="${key}" data-d="5" aria-label="Plus 5" style="font-weight:800;font-size:.85rem">+5</button></div></div>`;
      return `<div class="sheet-title"><div class="sheet-ic">${ic('sparkles', 24)}</div><h3 class="serif">Bonus / Malus</h3>
          <button class="icon-btn small" data-act="close" aria-label="Fermer">${ic('close', 18)}</button></div>
        <div class="ptabs">${tabs}</div>
        ${g.rules.bonusMode === 'success' && !eligible && hasCounts ? `<div class="note">${ic('info', 14)} Pari raté : les bonus de cartes de ce joueur ne comptent pas (règle « seulement si le pari est tenu »).</div>` : ''}
        ${groups}
        <button class="more-link" style="width:100%" data-act="more">${more ? 'Moins de bonus' : 'Plus de bonus'} ${ic(more ? 'chevU' : 'chevD', 18)}</button>
        ${more ? `<div class="bgroup">${adj('adjust', '± Ajustement +')}${adj('penalty', '± Pénalité −')}</div>` : ''}
        <button class="btn gold block" style="min-height:60px;margin-top:8px" data-act="close">${ic('check', 22)} Terminé</button>`;
    },
    onAct: (act, d, _el, _ev, c) => {
      const g = getGame(gid); const idx = currentRoundIndex(g); const r = g.rounds[idx];
      const mine = ((r.bonuses ||= {})[sel] ||= {});
      if (act === 'who') { sel = d.pid; c.update(); return; }
      if (act === 'more') { more = !more; c.update(); return; }
      if (act === 'b+' || act === 'b-') {
        const def = BONUS_GROUPS.flatMap((x) => x.items).find((x) => x.id === d.id);
        mine[d.id] = clamp((mine[d.id] || 0) + (act === 'b+' ? 1 : -1), 0, def.max);
      } else if (act === 'wager') {
        const w = +d.w; (r.wager ||= {})[sel] = r.wager[sel] === w ? 0 : w;
      } else if (act === 'adj') {
        mine[d.k] = Math.max(0, (mine[d.k] || 0) + +d.d);
      }
      saveGame(g); c.update(); rerender();
    },
  });
}

/* =========================================================
   Kraken / Baleine / Harry
   ========================================================= */
async function cancelTrick(gid, kind) {
  const g = getGame(gid); const r = g.rounds[currentRoundIndex(g)];
  if (availableTricks(r) <= 0) { toast('Aucun pli à annuler.'); return; }
  const whale = kind === 'whale';
  const ok = await confirmDialog({
    title: whale ? 'Baleine blanche' : 'Kraken',
    text: whale ? "Le pli n'est annulé que si la baleine blanche a été jouée avec uniquement des cartes spéciales (aucune carte numérotée)."
      : 'Le Kraken détruit le pli : personne ne le remporte. Un pli en moins pour cette manche.',
    confirm: 'Confirmer — annuler ce pli', icon: whale ? 'whale' : 'kraken',
  });
  if (!ok) return;
  r.cancelled = (r.cancelled || 0) + 1;
  saveGame(g); rerender();
}

function openHarry(gid) {
  const g0 = getGame(gid);
  let sel = g0.playerIds[0];
  let nb = null;
  const rawOf = () => { const g = getGame(gid); const r = g.rounds[currentRoundIndex(g)]; return { g, r, raw: r.bets[sel] ?? 0 }; };
  nb = effectiveBet(rawOf().r, sel);
  openOverlay({
    kind: 'modal',
    render: () => {
      const { g, r, raw } = rawOf();
      const lo = Math.max(0, raw - 1), hi = Math.min(r.cards, raw + 1);
      const cur = effectiveBet(r, sel);
      return `<div class="dlg-head"><span class="dlg-ic">${ic('giant', 28)}</span><div class="grow"><h3 class="serif">Harry le Géant</h3></div>
          <button class="icon-btn small" data-act="close">${ic('close', 18)}</button></div>
        <p class="dlg-text" style="margin-bottom:10px">Modifier le pari d'un joueur de ±1 pour cette manche</p>
        <div class="caps">Joueur</div>
        <div class="ptabs">${g.playerIds.map((pid) => `<button class="ptab ${pid === sel ? 'sel' : ''}" data-act="who" data-pid="${pid}">${avatarHTML(getPlayer(pid).avatar, 34)}${esc(getPlayer(pid).name)}</button>`).join('')}</div>
        <div class="swap"><div class="l"><div class="muted" style="font-weight:600">Pari actuel</div><b>${cur}</b></div>${ic('arrowR', 26)}
          <div class="r"><div class="muted" style="font-weight:600;margin-bottom:6px">Nouveau pari</div>
            <div class="stepper"><button data-act="h-" ${nb <= lo ? 'disabled' : ''}>${ic('minus', 22)}</button><output>${nb}</output><button class="plus" data-act="h+" ${nb >= hi ? 'disabled' : ''}>${ic('plus', 22)}</button></div></div></div>
        <div class="dlg-actions" style="margin-top:20px"><button class="btn ghost" data-act="close">Fermer</button><button class="btn gold" data-act="apply">Appliquer</button></div>`;
    },
    onAct: (act, d, _el, _ev, c) => {
      const { g, r, raw } = rawOf();
      if (act === 'who') { sel = d.pid; nb = effectiveBet(r, sel); c.update(); }
      else if (act === 'h+') { nb = Math.min(r.cards, raw + 1, nb + 1); c.update(); }
      else if (act === 'h-') { nb = Math.max(0, raw - 1, nb - 1); c.update(); }
      else if (act === 'apply') {
        (r.betMods ||= {})[sel] = nb - raw;
        saveGame(g); c.close(); rerender();
        toast(`Pari de ${getPlayer(sel).name} : ${nb}`);
      }
    },
  });
}

/* =========================================================
   Menu, pause, donneur, historique, stats, classement
   ========================================================= */
function openMenu(gid) {
  openOverlay({
    kind: 'sheet',
    render: () => `<div class="sheet-title"><div class="sheet-ic">${ic('anchor', 24)}</div><h3 class="serif">Options</h3><button class="icon-btn small" data-act="close">${ic('close', 18)}</button></div>
      <div class="menu-card">
        <button class="menu-item" data-act="pause"><span class="mi">${ic('pause', 22)}</span><b>Mettre en pause</b></button>
        <button class="menu-item" data-act="dealer"><span class="mi">${ic('cards', 22)}</span><b>Changer de donneur</b></button>
        <button class="menu-item" data-act="hist"><span class="mi">${ic('history', 22)}</span><b>Historique des manches</b></button>
        <button class="menu-item" data-act="gstats"><span class="mi">${ic('chart', 22)}</span><b>Stats de la partie</b></button>
        <button class="menu-item" data-act="home"><span class="mi">${ic('home', 22)}</span><div class="grow"><b>Quitter</b><small>La partie sera à reprendre depuis l'accueil</small></div></button>
        <button class="menu-item" data-act="del"><span class="mi" style="color:var(--red)">${ic('trash', 22)}</span><b style="color:var(--red)">Supprimer la partie</b></button>
      </div>`,
    onAct: async (act, _d, _el, _ev, c) => {
      c.close();
      if (act === 'pause') { const g = getGame(gid); g.paused = true; saveGame(g); openPause(gid); }
      else if (act === 'dealer') openDealer(gid);
      else if (act === 'hist') openHistory(gid);
      else if (act === 'gstats') openGameStats(gid);
      else if (act === 'home') go('home', {}, { replace: true });
      else if (act === 'del') {
        const ok = await confirmDialog({ title: 'Supprimer la partie ?', text: 'Cette partie en cours sera définitivement effacée.', confirm: 'Supprimer', danger: true, icon: 'trash' });
        if (ok) { store.remove('games', gid); go('home', {}, { replace: true }); }
      }
    },
  });
}

function openPause(gid) {
  openOverlay({
    kind: 'modal',
    render: () => `<div class="dlg-head"><span class="dlg-ic">${ic('pause', 26)}</span><h3 class="serif">Partie en pause</h3></div>
      <p class="dlg-text">Le chronomètre est arrêté. Reprenez quand tout le monde est de retour à bord.</p>
      <div class="dlg-actions"><button class="btn ghost" data-act="leave">Quitter</button><button class="btn gold" data-act="resume">${ic('play', 18)} Reprendre</button></div>`,
    onAct: (act, _d, _el, _ev, c) => {
      const g = getGame(gid);
      if (act === 'resume') { g.paused = false; g.lastTick = Date.now(); saveGame(g); c.close(); rerender(); }
      else if (act === 'leave') { c.close(); go('home', {}, { replace: true }); }
    },
    onClose: () => { const g = getGame(gid); if (g && g.paused) { g.paused = false; g.lastTick = Date.now(); store.save('games', g); } },
  });
}

function openDealer(gid) {
  openOverlay({
    kind: 'sheet',
    render: () => {
      const g = getGame(gid); const idx = currentRoundIndex(g); const seats = seatsFor(g, idx);
      return `<div class="sheet-title"><div class="sheet-ic">${ic('cards', 24)}</div><h3 class="serif">Qui donne ?</h3><button class="icon-btn small" data-act="close">${ic('close', 18)}</button></div>
        <p class="help">Désigne le donneur de la manche ${idx + 1}. Les manches suivantes continueront dans le sens de la table.</p>
        ${g.playerIds.map((pid) => `<button class="choice ${pid === seats.dealerId ? 'sel' : ''}" data-act="set" data-pid="${pid}">${avatarHTML(getPlayer(pid).avatar, 46)}<b class="grow">${esc(getPlayer(pid).name)}</b><span class="radio">${pid === seats.dealerId ? ic('check', 18) : ''}</span></button>`).join('')}`;
    },
    onAct: (act, d, _el, _ev, c) => {
      if (act !== 'set') return;
      const g = getGame(gid); const idx = currentRoundIndex(g); const n = g.playerIds.length;
      const di = g.playerIds.indexOf(d.pid);
      g.startDealer = (((di - idx) % n) + n) % n;
      saveGame(g); c.close(); rerender();
    },
  });
}

function openHistory(gid) {
  openOverlay({
    kind: 'sheet',
    render: () => {
      const g = getGame(gid); const tot = computeTotals(g);
      const rows = g.rounds.map((r, i) => ({ r, i, sc: tot.perRound[i] })).filter((x) => x.sc);
      return `<div class="sheet-title"><div class="sheet-ic">${ic('history', 24)}</div><h3 class="serif">Historique</h3><button class="icon-btn small" data-act="close">${ic('close', 18)}</button></div>
        ${rows.length ? `<div style="overflow-x:auto"><table class="table"><thead><tr><th>#</th><th>Cartes</th>${g.playerIds.map((p) => `<th>${esc(getPlayer(p).name)}</th>`).join('')}</tr></thead><tbody>
          ${rows.map((x, k) => `<tr class="${k % 2 ? 'alt' : ''}"><td>${x.i + 1}</td><td>${x.r.cards}</td>${g.playerIds.map((p) => {
            const s = x.sc[p]; return `<td class="${s.success ? 'pos' : s.total < 0 ? 'neg' : ''}">${fmtSigned(s.total)}<div class="muted" style="font-size:.72rem;font-weight:600">${s.bet}→${s.tricks}</div></td>`; }).join('')}</tr>`).join('')}
          <tr><td></td><td><b>Total</b></td>${g.playerIds.map((p) => `<td class="gold">${fmtNum(tot.totals[p])}</td>`).join('')}</tr></tbody></table></div>`
        : '<p class="help">Aucune manche validée pour l\'instant.</p>'}`;
    },
    onAct: () => {},
  });
}

function openGameStats(gid) {
  openOverlay({
    kind: 'sheet',
    render: () => {
      const g = getGame(gid); const gs = gameStats(g);
      return `<div class="sheet-title"><div class="sheet-ic">${ic('chart', 24)}</div><h3 class="serif">Stats de la partie</h3><button class="icon-btn small" data-act="close">${ic('close', 18)}</button></div>
        ${doneRounds(g) === 0 ? '<p class="help">Les statistiques apparaîtront après la première manche.</p>' : gs.rank.map((rk) => {
          const p = gs.per[rk.pid]; const pl = getPlayer(rk.pid);
          return `<div class="card"><div class="row">${avatarHTML(pl.avatar, 44)}<b class="grow" style="font-size:1.15rem">${esc(pl.name)}</b><b class="gold" style="font-size:1.3rem">${fmtNum(p.total)}</b></div>
            <div class="mgrid" style="margin:12px 0 0"><div class="m"><span>Paris réussis</span><b>${Math.round((p.betsOk / p.rounds) * 100)}%</b></div>
              <div class="m"><span>Pari moyen</span><b>${(p.betSum / p.rounds).toFixed(1)}</b></div><div class="m"><span>Bonus</span><b>${fmtSigned(p.bonusPoints)}</b></div></div></div>`;
        }).join('')}`;
    },
    onAct: () => {},
  });
}

function openPodium(gid) {
  openOverlay({
    kind: 'sheet',
    render: () => {
      const g = getGame(gid); const rk = ranking(g); const tot = computeTotals(g);
      return `<div class="sheet-title"><div class="sheet-ic">${ic('podium', 24)}</div><h3 class="serif">Classement</h3><button class="icon-btn small" data-act="close">${ic('close', 18)}</button></div>
        ${rk.map((r) => `<div class="order-row"><span class="rank r${r.rank <= 3 ? r.rank : ''}">${r.rank}</span>${avatarHTML(getPlayer(r.pid).avatar, 44)}<b class="grow" style="font-size:1.15rem">${esc(getPlayer(r.pid).name)}</b>
          ${doneRounds(g) ? `<span class="dl ${tot.lastDelta[r.pid] >= 0 ? 'pos' : 'neg'}" style="font-weight:700">${fmtSigned(tot.lastDelta[r.pid])}</span>` : ''}<b style="font-size:1.4rem;min-width:56px;text-align:right">${fmtNum(r.total)}</b></div>`).join('')}`;
    },
    onAct: () => {},
  });
}

/* =========================================================
   Validation de la manche / fin de partie
   ========================================================= */
function finishGame(g) {
  g.status = 'finished'; g.endedAt = Date.now(); saveGame(g);
  go('results', { id: g.id, fresh: true }, { replace: true });
}

function validateRound(gid) {
  const g = getGame(gid); const idx = currentRoundIndex(g); const r = g.rounds[idx];
  const sum = sumTricks(r, g.playerIds); const avail = availableTricks(r);
  if (sum !== avail) { toast(`Il faut attribuer ${avail} pli${avail > 1 ? 's' : ''} (actuellement ${sum}).`); return; }
  const s = seatsFor(g, idx);
  r.dealerId = s.dealerId; r.firstId = s.firstId;
  r.phase = 'done';
  vibrate(25);
  if (idx === g.rounds.length - 1) { finishGame(g); return; }
  saveGame(g);
  dismissedKey = null;
  rerender();
  window.scrollTo(0, 0);
}

/* =========================================================
   Actions de l'écran
   ========================================================= */
const gid = () => app.params.id;
const acts = {
  menu() { openMenu(gid()); },
  podium() { openPodium(gid()); },
  'open-bets'() { dismissedKey = null; openBets(gid()); },
  inc(d) { const g = getGame(gid()); const r = g.rounds[currentRoundIndex(g)]; if (sumTricks(r, g.playerIds) >= availableTricks(r)) return; r.tricks[d.pid] = (r.tricks[d.pid] ?? 0) + 1; saveGame(g); rerender(); },
  dec(d) { const g = getGame(gid()); const r = g.rounds[currentRoundIndex(g)]; r.tricks[d.pid] = Math.max(0, (r.tricks[d.pid] ?? 0) - 1); saveGame(g); rerender(); },
  bonus() { openBonus(gid()); },
  kraken() { cancelTrick(gid(), 'kraken'); },
  whale() { cancelTrick(gid(), 'whale'); },
  harry() { openHarry(gid()); },
  uncancel() { const g = getGame(gid()); const r = g.rounds[currentRoundIndex(g)]; r.cancelled = Math.max(0, (r.cancelled || 0) - 1); saveGame(g); rerender(); },
  validate() { validateRound(gid()); },
  async undo() {
    const g = getGame(gid()); const idx = currentRoundIndex(g); const r = g.rounds[idx];
    if (r.phase === 'tricks') { r.phase = 'bets'; dismissedKey = null; saveGame(g); rerender(); return; }
    if (idx === 0) { toast('Rien à annuler.'); return; }
    const ok = await confirmDialog({ title: 'Revenir à la manche précédente ?', text: `Tu pourras corriger les plis et les bonus de la manche ${idx}.`, confirm: 'Revenir', icon: 'undo' });
    if (!ok) return;
    g.rounds[idx - 1].phase = 'tricks'; dismissedKey = null; saveGame(g); rerender();
  },
};

export const gameView = { render, acts, mount };
