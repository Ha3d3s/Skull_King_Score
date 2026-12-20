// Utilitaires d'interface : échappement HTML, fenêtres (feuilles / modales), toasts, confettis, vibrations, graphique.
import { ic } from './icons.js';
import { store } from './store.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmtSigned = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');
export const fmtNum = (n) => (n < 0 ? `−${Math.abs(n)}` : String(n));

export function vibrate(ms = 10) {
  try { if (store.settings().vibration && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ignore */ }
}

/* ---------- Toast ---------- */
export function toast(msg, ms = 2600) {
  let host = document.getElementById('toasts');
  if (!host) { host = document.createElement('div'); host.id = 'toasts'; document.body.appendChild(host); }
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  host.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, ms);
}

/* ---------- Fenêtres superposées ---------- */
const stack = [];
export const overlayOpen = () => stack.length > 0;
export function closeTopOverlay() { const o = stack[stack.length - 1]; if (o) o.close(); }
export function closeAllOverlays() { while (stack.length) stack[stack.length - 1].close(); }

/**
 * kind : 'sheet' (feuille du bas), 'modal' (centrée), 'full' (plein écran)
 * render() -> html ; onAct(act, dataset, el, ev) ; onInput(name, value, el)
 */
export function openOverlay({ kind = 'sheet', render, onAct, onInput, onClose, cls = '' }) {
  const root = document.createElement('div');
  root.className = `overlay ${kind} ${cls}`;
  root.innerHTML = `<div class="scrim" data-ov="close"></div><div class="panel" role="dialog" aria-modal="true"><div class="grab"></div><div class="body"></div></div>`;
  document.body.appendChild(root);
  document.body.classList.add('noscroll');
  const body = root.querySelector('.body');
  const ctl = {
    el: root, body,
    update() {
      const sc = body.scrollTop;
      const focus = document.activeElement && body.contains(document.activeElement) ? document.activeElement : null;
      const fid = focus && focus.dataset ? focus.dataset.input : null;
      const caret = focus && typeof focus.selectionStart === 'number' ? focus.selectionStart : null;
      body.innerHTML = render(ctl);
      body.scrollTop = sc;
      if (fid) { const n = body.querySelector(`[data-input="${fid}"]`); if (n) { n.focus(); if (caret != null) try { n.setSelectionRange(caret, caret); } catch (e) { /* ignore */ } } }
    },
    close(result) {
      const i = stack.indexOf(ctl); if (i < 0) return;
      stack.splice(i, 1);
      root.classList.add('leaving');
      setTimeout(() => root.remove(), 180);
      if (!stack.length) document.body.classList.remove('noscroll');
      if (onClose) onClose(result);
    },
  };
  root.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-ov],[data-act]');
    if (!t || !root.contains(t)) return;
    if (t.dataset.ov === 'close') { ctl.close(); return; }
    if (t.dataset.act === 'close') { ctl.close(); return; }
    if (t.dataset.act && onAct) { vibrate(8); onAct(t.dataset.act, t.dataset, t, ev, ctl); }
  });
  root.addEventListener('input', (ev) => {
    const t = ev.target.closest('[data-input]');
    if (t && onInput) onInput(t.dataset.input, t.value, t, ctl);
  });
  root.addEventListener('change', (ev) => {
    const t = ev.target.closest('[data-change]');
    if (t && onAct) onAct(t.dataset.change, { ...t.dataset, value: t.type === 'checkbox' ? t.checked : t.value }, t, ev, ctl);
  });
  stack.push(ctl);
  ctl.update();
  return ctl;
}

/** Boîte de confirmation. Renvoie une promesse booléenne. */
export function confirmDialog({ title, text = '', confirm = 'Confirmer', cancel = 'Fermer', danger = false, icon = 'info' }) {
  return new Promise((resolve) => {
    let answer = false;
    openOverlay({
      kind: 'modal',
      render: () => `
        <div class="dlg-head"><span class="dlg-ic ${danger ? 'danger' : ''}">${ic(icon, 26)}</span><h3>${esc(title)}</h3>
          <button class="icon-btn small" data-act="close" aria-label="Fermer">${ic('close', 18)}</button></div>
        ${text ? `<p class="dlg-text">${esc(text)}</p>` : ''}
        <div class="dlg-actions">
          <button class="btn ghost" data-act="close">${esc(cancel)}</button>
          <button class="btn ${danger ? 'danger' : 'gold'}" data-act="ok">${esc(confirm)}</button>
        </div>`,
      onAct: (act, _d, _e, _ev, ctl) => { if (act === 'ok') { answer = true; ctl.close(); } },
      onClose: () => resolve(answer),
    });
  });
}

/* ---------- Confettis ---------- */
export function confetti(duration = 3200) {
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  const cv = document.createElement('canvas');
  cv.className = 'confetti';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr;
  const colors = ['#f6d98a', '#e3b95b', '#ff6b6b', '#3ecf8e', '#6aa9ff', '#c58bff', '#ffffff'];
  const parts = Array.from({ length: 150 }, () => ({
    x: Math.random() * W, y: -Math.random() * H * 0.5, r: (4 + Math.random() * 6) * dpr,
    c: colors[(Math.random() * colors.length) | 0], vx: (Math.random() - 0.5) * 3 * dpr, vy: (2 + Math.random() * 4) * dpr,
    a: Math.random() * 6.28, va: (Math.random() - 0.5) * 0.3, shape: Math.random() < 0.5,
  }));
  const t0 = performance.now();
  (function frame(now) {
    const t = now - t0;
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.a += p.va; p.vy += 0.03 * dpr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
      ctx.globalAlpha = Math.max(0, Math.min(1, (duration - t) / 900));
      ctx.fillStyle = p.c;
      if (p.shape) ctx.fillRect(-p.r / 2, -p.r / 3, p.r, p.r * 0.6); else { ctx.beginPath(); ctx.arc(0, 0, p.r / 2.2, 0, 6.28); ctx.fill(); }
      ctx.restore();
    }
    if (t < duration) requestAnimationFrame(frame); else cv.remove();
  })(t0);
}

/* ---------- Graphique en courbes (progression des scores) ---------- */
export function lineChart({ series, labels, width = 640, height = 260 }) {
  // series: [{ name, color, values:[...] }]
  const pad = { l: 40, r: 14, t: 14, b: 26 };
  const all = series.flatMap((s) => s.values);
  let lo = Math.min(0, ...all), hi = Math.max(10, ...all);
  const span = hi - lo || 1;
  const step = niceStep(span / 4);
  lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
  const n = Math.max(...series.map((s) => s.values.length)) - 1 || 1;
  const X = (i) => pad.l + (i / n) * (width - pad.l - pad.r);
  const Y = (v) => pad.t + (1 - (v - lo) / (hi - lo || 1)) * (height - pad.t - pad.b);
  let g = '';
  for (let v = lo; v <= hi + 0.001; v += step) {
    g += `<line x1="${pad.l}" x2="${width - pad.r}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${pad.l - 6}" y="${Y(v) + 4}" class="axis" text-anchor="end">${v}</text>`;
  }
  const every = n > 12 ? 2 : 1;
  for (let i = 0; i <= n; i += every) g += `<text x="${X(i)}" y="${height - 6}" class="axis" text-anchor="middle">${labels ? labels[i] : i}</text>`;
  const lines = series.map((s) => {
    const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
    const dots = s.values.map((v, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="3" fill="${s.color}"/>`).join('');
    return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>${dots}`;
  }).join('');
  const legend = series.map((s) => `<span class="lg"><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('');
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Progression des scores">${g}${lines}</svg><div class="legend">${legend}</div>`;
}
function niceStep(x) {
  const p = Math.pow(10, Math.floor(Math.log10(x || 1)));
  const m = x / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}

export const PLAYER_COLORS = ['#e3b95b', '#6aa9ff', '#3ecf8e', '#ff6b6b', '#c58bff', '#ff9f43', '#4dd0e1', '#f06292'];

/* ---------- Durée ---------- */
export function fmtDuration(ms) {
  const m = Math.max(1, Math.round(ms / 60000));
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
}
