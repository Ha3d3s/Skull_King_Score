// Avatars pirates originaux (SVG, viewBox 64x64). Le rond crème + anneau doré est géré en CSS.
const S = (inner) => `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;

export const AVATARS = {
  coffre: S(`
    <rect x="11" y="31" width="42" height="22" rx="3" fill="#8a4b1f" stroke="#3b1f0a" stroke-width="2"/>
    <circle cx="22" cy="26" r="3" fill="#f6d15a" stroke="#8a5a00" stroke-width="1"/>
    <circle cx="30" cy="22" r="3" fill="#f6d15a" stroke="#8a5a00" stroke-width="1"/>
    <circle cx="39" cy="25" r="3" fill="#f6d15a" stroke="#8a5a00" stroke-width="1"/>
    <circle cx="45" cy="28" r="2.6" fill="#f6d15a" stroke="#8a5a00" stroke-width="1"/>
    <path d="M11 31c0-11 9-14 21-14s21 3 21 14z" fill="#a8602a" stroke="#3b1f0a" stroke-width="2"/>
    <rect x="11" y="31" width="42" height="5" fill="#e3b341" stroke="#3b1f0a" stroke-width="1.5"/>
    <rect x="27" y="30" width="10" height="13" rx="2" fill="#f1c84b" stroke="#3b1f0a" stroke-width="1.5"/>
    <circle cx="32" cy="36" r="2" fill="#3b1f0a"/>
    <path d="M18 17v36M46 17v36" stroke="#e3b341" stroke-width="3" opacity=".9"/>`),
  sirene: S(`
    <path d="M22 22c-8 9-5 21 2 25l7-8z" fill="#c4361f"/>
    <path d="M42 22c8 9 5 21-2 25l-7-8z" fill="#c4361f"/>
    <circle cx="32" cy="22" r="9.5" fill="#f4c7a1" stroke="#5a2a14" stroke-width="1.5"/>
    <path d="M22 21c0-9 20-9 20 0-5-4-15-4-20 0z" fill="#d9442a"/>
    <circle cx="28.5" cy="23" r="1.4" fill="#2a1a10"/><circle cx="35.5" cy="23" r="1.4" fill="#2a1a10"/>
    <path d="M29 27.5q3 2.2 6 0" stroke="#a23a2a" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    <path d="M26 32h12l-1 8H27z" fill="#f4c7a1"/>
    <path d="M25 31q7 6 14 0v5q-7 5-14 0z" fill="#f08bb0" stroke="#a9446b" stroke-width="1"/>
    <path d="M27 40h10c1 8-2 11-5 14-3-3-6-6-5-14z" fill="#2bb3a0" stroke="#17695e" stroke-width="1.5"/>
    <path d="M32 54l-9 6 4-9zM32 54l9 6-4-9z" fill="#1f8f80"/>
    <path d="M29 44q3 2 6 0M29 48q3 2 6 0" stroke="#17695e" stroke-width="1" fill="none"/>
    <path d="M44 14l1.4 3 3 .4-2.3 2.2.6 3-2.7-1.5-2.7 1.5.6-3-2.3-2.2 3-.4z" fill="#ffd54a" transform="scale(.7) translate(18 0)"/>`),
  drapeau: S(`
    <rect x="13" y="8" width="3.6" height="50" rx="1.6" fill="#8a4b1f"/>
    <circle cx="14.8" cy="8" r="3.2" fill="#e3b341" stroke="#8a5a00"/>
    <path d="M17 12c8-4 14 4 22 0s9 0 9 0v28c-8 4-14-4-22 0s-9 0-9 0z" fill="#1a1d2b" stroke="#000" stroke-width="1.5"/>
    <circle cx="32.5" cy="23" r="6.4" fill="#f2efe6"/>
    <rect x="29.4" y="27" width="6.2" height="4.4" rx="1.2" fill="#f2efe6"/>
    <circle cx="30.3" cy="23" r="1.7" fill="#1a1d2b"/><circle cx="34.7" cy="23" r="1.7" fill="#1a1d2b"/>
    <path d="M23 32l19 6M42 32l-19 6" stroke="#f2efe6" stroke-width="2.6" stroke-linecap="round"/>`),
  tetemort: S(`
    <path d="M14 31c0-15 8-21 18-21s18 6 18 21c0 6-3 8-6 10v9H20v-9c-3-2-6-4-6-10z" fill="#f4f0e4" stroke="#2b2b2b" stroke-width="2"/>
    <path d="M13 29c2-13 10-18 19-18s17 5 19 18c-9-6-29-6-38 0z" fill="#d6332a" stroke="#6d1410" stroke-width="1.5"/>
    <path d="M48 23l10 2-3 7z" fill="#d6332a" stroke="#6d1410" stroke-width="1.2"/>
    <ellipse cx="24.5" cy="36" rx="5" ry="5.6" fill="#1b1b1b"/>
    <path d="M14 30L36 38" stroke="#1b1b1b" stroke-width="2"/>
    <ellipse cx="39.5" cy="36" rx="5" ry="5.6" fill="#1b1b1b"/><circle cx="41" cy="34.2" r="1.5" fill="#fff"/>
    <path d="M32 41l-2.4 5h4.8z" fill="#1b1b1b"/>
    <path d="M23 50v-4M27.5 50v-5M32 50v-4M36.5 50v-5M41 50v-4" stroke="#2b2b2b" stroke-width="1.6"/>`),
  perroquet: S(`
    <path d="M26 50l-8 11 10-4zM32 52l-3 11 7-8z" fill="#43a047"/>
    <path d="M34 52l-1 10 6-8z" fill="#fdd835"/>
    <ellipse cx="29" cy="38" rx="14" ry="17" fill="#e53935" stroke="#8e1b19" stroke-width="1.6"/>
    <path d="M17 33c-5 9-3 18 6 22 3-9 2-17-6-22z" fill="#1e88e5" stroke="#0d47a1" stroke-width="1.4"/>
    <path d="M19 42c-2 5 0 9 4 12" stroke="#ffd54a" stroke-width="2.2" fill="none"/>
    <circle cx="34" cy="20" r="11.5" fill="#e53935" stroke="#8e1b19" stroke-width="1.6"/>
    <circle cx="36" cy="18" r="4.6" fill="#fff"/><circle cx="37" cy="18" r="2.2" fill="#111"/>
    <path d="M40 17c9-1 12 8 4 13-3-2-5-7-4-13z" fill="#ffc83d" stroke="#8a5a00" stroke-width="1.4"/>
    <path d="M29 10c-2-4-1-7 2-8 0 3 1 5 3 7z" fill="#e53935"/>`),
  kraken: S(`
    <g stroke="#7b4bb7" stroke-width="6" fill="none" stroke-linecap="round">
      <path d="M20 40c-4 7 2 10-3 17"/><path d="M27 42c-2 7 3 9 0 16"/>
      <path d="M37 42c2 7-3 9 0 16"/><path d="M44 40c4 7-2 10 3 17"/>
    </g>
    <path d="M13 32c0-15 8-22 19-22s19 7 19 22c0 5-2 8-5 9H18c-3-1-5-4-5-9z" fill="#7b4bb7" stroke="#3b1f63" stroke-width="2"/>
    <path d="M20 18c4-4 9-5 12-5" stroke="#a37be0" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="25" cy="30" r="5.6" fill="#fff"/><circle cx="39" cy="30" r="5.6" fill="#fff"/>
    <circle cx="26" cy="31" r="2.6" fill="#1b1030"/><circle cx="38" cy="31" r="2.6" fill="#1b1030"/>
    <path d="M27 38q5 3 10 0" stroke="#3b1f63" stroke-width="2" fill="none" stroke-linecap="round"/>
    <g fill="#c9a8f2"><circle cx="17" cy="52" r="1.4"/><circle cx="27" cy="52" r="1.4"/><circle cx="37" cy="52" r="1.4"/><circle cx="47" cy="52" r="1.4"/></g>`),
  ancre: S(`
    <g stroke="#1f3a63" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="32" cy="13" r="5.2"/><path d="M32 18.5V54M21 28h22"/>
      <path d="M11 38c2 11 10 16 21 16s19-5 21-16"/><path d="M11 38l-3.5 6M53 38l3.5 6"/>
    </g>
    <path d="M26 26c-6 0-8 6-4 10" stroke="#e3b341" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".9"/>`),
  navire: S(`
    <path d="M6 41h52l-7 13H14z" fill="#8a4b1f" stroke="#3b1f0a" stroke-width="2"/>
    <path d="M12 46h40" stroke="#e3b341" stroke-width="2"/>
    <rect x="30.8" y="7" width="2.6" height="35" fill="#5a3515"/>
    <path d="M34.5 10c12 4 14 14 14 27H34.5z" fill="#f6efd8" stroke="#8a7a50" stroke-width="1.5"/>
    <path d="M29.7 14c-10 4-12 12-12 23h12z" fill="#efe5c4" stroke="#8a7a50" stroke-width="1.5"/>
    <path d="M33.4 7l9 3-9 3z" fill="#d6332a"/>
    <path d="M3 57c4-3 8 3 12 0s8 3 12 0 8 3 12 0 8 3 12 0 8 3 12 0" stroke="#2f8fd0" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  boussole: S(`
    <circle cx="32" cy="32" r="24" fill="#f1c84b" stroke="#7a5200" stroke-width="3"/>
    <circle cx="32" cy="32" r="17.5" fill="#fff6d8" stroke="#7a5200" stroke-width="1.6"/>
    <path d="M32 14l6 18H26z" fill="#d6332a"/><path d="M32 50l6-18H26z" fill="#2b3a5c"/>
    <circle cx="32" cy="32" r="2.6" fill="#7a5200"/>
    <path d="M32 8v5M32 51v5M8 32h5M51 32h5" stroke="#7a5200" stroke-width="2.4" stroke-linecap="round"/>`),
  canon: S(`
    <path d="M9 18l-4-4" stroke="#e3b341" stroke-width="2.4" stroke-linecap="round"/><circle cx="5.5" cy="13.5" r="2.6" fill="#ff8a3d"/>
    <g transform="rotate(-16 30 30)">
      <rect x="8" y="24" width="38" height="15" rx="6.5" fill="#3a3f4b" stroke="#161a22" stroke-width="2"/>
      <rect x="40" y="22" width="9" height="19" rx="3" fill="#2a2e38" stroke="#161a22" stroke-width="1.6"/>
      <rect x="15" y="26" width="3" height="11" fill="#e3b341" opacity=".85"/>
    </g>
    <circle cx="27" cy="46" r="10.5" fill="#8a4b1f" stroke="#3b1f0a" stroke-width="2.6"/>
    <circle cx="27" cy="46" r="3.2" fill="#e3b341" stroke="#3b1f0a"/>
    <path d="M27 36v20M17 46h20M20 39l14 14M34 39L20 53" stroke="#3b1f0a" stroke-width="1.4"/>
    <circle cx="54" cy="50" r="5.4" fill="#222" stroke="#000"/><circle cx="52.4" cy="48.4" r="1.4" fill="#777"/>`),
  tricorne: S(`
    <path d="M5 42c6-5 9-26 27-26s21 21 27 26c-9 7-45 7-54 0z" fill="#23232e" stroke="#0e0e14" stroke-width="2"/>
    <path d="M7 42c10 5 40 5 50 0" stroke="#e3b341" stroke-width="3.2" fill="none"/>
    <circle cx="32" cy="29" r="6.4" fill="#f2efe6"/><rect x="29" y="33" width="6" height="4" rx="1.2" fill="#f2efe6"/>
    <circle cx="29.8" cy="29" r="1.7" fill="#23232e"/><circle cx="34.2" cy="29" r="1.7" fill="#23232e"/>
    <path d="M23 38l18-7M41 38l-18-7" stroke="#f2efe6" stroke-width="2.2" stroke-linecap="round" opacity="0"/>
    <path d="M24 50c4 3 12 3 16 0" stroke="#e3b341" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  crabe: S(`
    <g stroke="#7a1d10" stroke-width="2.6" stroke-linecap="round"><path d="M17 44l-8 6M19 48l-6 8M47 44l8 6M45 48l6 8"/></g>
    <path d="M16 36c-9-1-11-12-5-15 1 5 6 6 9 8z" fill="#e04a35" stroke="#7a1d10" stroke-width="2"/>
    <path d="M48 36c9-1 11-12 5-15-1 5-6 6-9 8z" fill="#e04a35" stroke="#7a1d10" stroke-width="2"/>
    <ellipse cx="32" cy="39" rx="17" ry="12" fill="#e04a35" stroke="#7a1d10" stroke-width="2"/>
    <path d="M26 29v-7M38 29v-7" stroke="#7a1d10" stroke-width="2.2"/>
    <circle cx="26" cy="21" r="4" fill="#fff" stroke="#7a1d10"/><circle cx="38" cy="21" r="4" fill="#fff" stroke="#7a1d10"/>
    <circle cx="26.6" cy="21.4" r="1.8" fill="#111"/><circle cx="37.4" cy="21.4" r="1.8" fill="#111"/>
    <path d="M27 40q5 4 10 0" stroke="#7a1d10" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  rhum: S(`
    <rect x="27.5" y="5" width="9" height="6" rx="1.5" fill="#c58b4a" stroke="#6b3b17" stroke-width="1.3"/>
    <path d="M28 11h8v8c6 4 9 8 9 14v19c0 3-2 5-5 5H24c-3 0-5-2-5-5V33c0-6 3-10 9-14z" fill="#2e7d4f" stroke="#144a2c" stroke-width="2"/>
    <rect x="23" y="35" width="18" height="14" rx="2.2" fill="#f3e6c4" stroke="#8a7a50"/>
    <path d="M28 39l8 6M36 39l-8 6" stroke="#6d1410" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M24 30c0-4 2-6 5-8" stroke="#7fd1a0" stroke-width="2.2" fill="none" stroke-linecap="round"/>`),
  sabres: S(`
    <g id="sw">
      <path d="M32 5l4.2 8v25h-8.4V13z" fill="#d8dee9" stroke="#59627a" stroke-width="1.6"/>
      <path d="M32 7v30" stroke="#fff" stroke-width="1.4" opacity=".7"/>
      <rect x="21" y="38" width="22" height="4.6" rx="2.3" fill="#e3b341" stroke="#8a5a00"/>
      <rect x="29.6" y="42.6" width="4.8" height="10" fill="#6b3b17"/>
      <circle cx="32" cy="55" r="3.4" fill="#e3b341" stroke="#8a5a00"/>
    </g>
    <use href="#sw" transform="rotate(-42 32 32)"/>
    <use href="#sw" transform="rotate(42 32 32)"/>`),
  requin: S(`
    <rect x="0" y="40" width="64" height="24" fill="#2f8fd0"/>
    <path d="M17 44c4-15 15-26 29-28-3 9-3 18 3 28z" fill="#7d8da6" stroke="#445168" stroke-width="2"/>
    <path d="M30 31l8 1" stroke="#445168" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M4 46c4-3 8 3 12 0s8 3 12 0 8 3 12 0 8 3 12 0 8 3 12 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M4 55c4-3 8 3 12 0s8 3 12 0 8 3 12 0 8 3 12 0" stroke="#bfe3f7" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>`),
};

export const AVATAR_IDS = Object.keys(AVATARS);
export const AVATAR_LABELS = {
  coffre: 'Coffre au trésor', sirene: 'Sirène', drapeau: 'Pavillon noir', tetemort: 'Tête de mort',
  perroquet: 'Perroquet', kraken: 'Kraken', ancre: 'Ancre', navire: 'Galion', boussole: 'Boussole',
  canon: 'Canon', tricorne: 'Tricorne', crabe: 'Crabe', rhum: 'Rhum', sabres: 'Sabres', requin: 'Requin',
};

/** Renvoie le HTML d'un avatar rond. */
export function avatarHTML(id, size = 44, extra = '') {
  const svg = AVATARS[id] || AVATARS.tetemort;
  return `<span class="av ${extra}" style="--s:${size}px">${svg}</span>`;
}
