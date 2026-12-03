// Iconos de trazo (24×24) e ilustraciones SVG usadas como miniaturas y "cámaras" simuladas.
const ICONS = {
  chat: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
  wa: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  video: '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>',
  mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
  smartphone: '<rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',
  clip: '<path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  checkc: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
  right: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
  escalate: '<polyline points="15 14 20 9 15 4"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  cloud: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
  wifi: '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
  rules: '<line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  play: '<polygon points="5 3 19 12 5 21 5 3"/>',
  refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  cright: '<polyline points="9 18 15 12 9 6"/>',
  cleft: '<polyline points="15 18 9 12 15 6"/>',
  cdown: '<polyline points="6 9 12 15 18 9"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
  mic: '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>',
  target: '<circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  note: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
  home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
  split: '<path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7m0-18H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7m0-18v18"/>',
  solvia: '<rect x="5.8" y="1.6" width="9" height="12" rx="4.5" stroke="#7047eb" stroke-width="2.2"/><rect x="9.2" y="9.3" width="9" height="12" rx="4.5" stroke="#70e3c0" stroke-width="2.2"/><path d="M11 13.54A4.5 4.5 0 0 1 7.59 12.69" stroke="#7047eb" stroke-width="2.2" stroke-linecap="butt"/>',
  headphones: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  thumb: '<path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>',
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
};

function ICON(name, size) {
  const s = size || 16;
  return '<svg class="ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
}

const ART_OPEN = '<svg class="art" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">';
const ART = {
  shot: ART_OPEN +
    '<rect width="160" height="100" fill="#E9EDF3"/><rect width="160" height="12" fill="#1F2A44"/>' +
    '<circle cx="7" cy="6" r="2" fill="#F97066"/><circle cx="14" cy="6" r="2" fill="#FDB022"/><circle cx="21" cy="6" r="2" fill="#32D583"/>' +
    '<rect x="10" y="20" width="50" height="5" rx="2" fill="#C4CCD8"/><rect x="10" y="30" width="80" height="4" rx="2" fill="#D5DBE5"/>' +
    '<rect x="34" y="36" width="92" height="50" rx="5" fill="#fff" stroke="#D0D5DD"/>' +
    '<circle cx="50" cy="54" r="8" fill="#FEE4E2"/><path d="M46.5 50.5l7 7M53.5 50.5l-7 7" stroke="#D92D20" stroke-width="2" stroke-linecap="round"/>' +
    '<rect x="64" y="48" width="50" height="5" rx="2" fill="#344054"/><rect x="64" y="57" width="40" height="4" rx="2" fill="#98A2B3"/>' +
    '<rect x="92" y="70" width="26" height="9" rx="3" fill="#1F2A44"/></svg>',
  photo: ART_OPEN +
    '<rect width="160" height="100" fill="#D9D2C5"/><rect y="62" width="160" height="38" fill="#B9AE9C"/>' +
    '<rect x="46" y="22" width="3" height="24" rx="1.5" fill="#20242C"/><rect x="111" y="22" width="3" height="24" rx="1.5" fill="#20242C"/>' +
    '<rect x="34" y="44" width="92" height="26" rx="5" fill="#20242C"/>' +
    '<circle cx="50" cy="57" r="2.4" fill="#32D583"/><circle cx="60" cy="57" r="2.4" fill="#32D583"/><circle cx="70" cy="57" r="2.4" fill="#F04438"/><circle cx="80" cy="57" r="2.4" fill="#475467"/>' +
    '<rect x="96" y="54" width="20" height="6" rx="2" fill="#3A404C"/></svg>',
  log: ART_OPEN +
    '<rect width="160" height="100" fill="#0F1728"/>' +
    '<rect x="10" y="12" width="64" height="4" rx="2" fill="#5B6B8A"/><rect x="80" y="12" width="40" height="4" rx="2" fill="#3C4A66"/>' +
    '<rect x="10" y="24" width="50" height="4" rx="2" fill="#5B6B8A"/><rect x="66" y="24" width="70" height="4" rx="2" fill="#3C4A66"/>' +
    '<rect x="6" y="33" width="148" height="10" rx="2" fill="#4A1D1F"/><rect x="10" y="36" width="58" height="4" rx="2" fill="#F97066"/><rect x="74" y="36" width="62" height="4" rx="2" fill="#B4544D"/>' +
    '<rect x="10" y="48" width="44" height="4" rx="2" fill="#5B6B8A"/><rect x="60" y="48" width="56" height="4" rx="2" fill="#3C4A66"/>' +
    '<rect x="10" y="60" width="70" height="4" rx="2" fill="#5B6B8A"/><rect x="86" y="60" width="34" height="4" rx="2" fill="#3C4A66"/>' +
    '<rect x="10" y="72" width="38" height="4" rx="2" fill="#5B6B8A"/><rect x="54" y="72" width="76" height="4" rx="2" fill="#3C4A66"/>' +
    '<rect x="10" y="84" width="56" height="4" rx="2" fill="#5B6B8A"/></svg>',
  chart: ART_OPEN +
    '<rect width="160" height="100" fill="#fff"/>' +
    '<g stroke="#EAECF0"><line x1="8" y1="20" x2="152" y2="20"/><line x1="8" y1="40" x2="152" y2="40"/><line x1="8" y1="60" x2="152" y2="60"/><line x1="8" y1="80" x2="152" y2="80"/></g>' +
    '<line x1="8" y1="34" x2="152" y2="34" stroke="#F79009" stroke-dasharray="4 3"/>' +
    '<polyline points="8,78 24,74 40,76 56,70 72,42 88,22 104,26 120,18 136,24 152,20" fill="none" stroke="#F04438" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<rect x="10" y="8" width="44" height="5" rx="2" fill="#344054"/></svg>',
  // Lo que "ve" la cámara del cliente durante la asistencia remota.
  scene: ART_OPEN +
    '<rect width="160" height="100" fill="#3B4252"/><rect y="70" width="160" height="30" fill="#6B5B4B"/>' +
    '<rect x="8" y="56" width="22" height="14" rx="2" fill="#20242C"/><circle cx="13" cy="63" r="1.4" fill="#32D583"/><circle cx="18" cy="63" r="1.4" fill="#F04438" class="blink"/>' +
    '<rect x="40" y="18" width="84" height="54" rx="4" fill="#111723"/><rect x="44" y="22" width="76" height="46" rx="2" fill="#E9EDF3"/><rect x="44" y="22" width="76" height="7" fill="#1F2A44"/>' +
    '<rect x="58" y="36" width="48" height="24" rx="3" fill="#fff" stroke="#D0D5DD"/>' +
    '<circle cx="67" cy="46" r="4.5" fill="#FEE4E2"/><path d="M65 44l4 4M69 44l-4 4" stroke="#D92D20" stroke-width="1.4" stroke-linecap="round"/>' +
    '<rect x="75" y="43" width="26" height="3" rx="1.5" fill="#344054"/><rect x="75" y="49" width="20" height="2.5" rx="1.2" fill="#98A2B3"/>' +
    '<path d="M30 72h104l8 10H22z" fill="#2A3140"/></svg>',
  // Webcam del técnico.
  tech: ART_OPEN +
    '<rect width="160" height="100" fill="#22304D"/><rect x="104" y="12" width="42" height="30" rx="3" fill="#2E3F63"/><rect x="12" y="18" width="30" height="40" rx="3" fill="#2A3A5C"/>' +
    '<path d="M46 100c0-22 14-34 34-34s34 12 34 34z" fill="#3A66D8"/>' +
    '<circle cx="80" cy="46" r="16" fill="#F2C9A5"/>' +
    '<path d="M64 44c0-13 8-19 16-19s16 6 16 19c-4-9-10-11-16-11s-12 2-16 11z" fill="#3B2A20"/>' +
    '<path d="M63 44a17 17 0 0 1 34 0" fill="none" stroke="#141B2B" stroke-width="3.5"/>' +
    '<rect x="59" y="41" width="7" height="12" rx="3.5" fill="#141B2B"/><rect x="94" y="41" width="7" height="12" rx="3.5" fill="#141B2B"/>' +
    '<path d="M62 52q2 11 13 11" fill="none" stroke="#141B2B" stroke-width="2" stroke-linecap="round"/></svg>',
};
ART.frame = ART.scene;
ART.img = ART_OPEN + '<rect width="160" height="100" fill="#EEF1F6"/><circle cx="52" cy="38" r="10" fill="#C4CCD8"/><path d="M0 100l48-42 30 24 26-20 56 38z" fill="#C4CCD8"/></svg>';
ART.doc = ART_OPEN + '<rect width="160" height="100" fill="#F2F4F7"/><rect x="52" y="14" width="56" height="72" rx="5" fill="#fff" stroke="#D0D5DD"/><rect x="62" y="30" width="36" height="4" rx="2" fill="#98A2B3"/><rect x="62" y="42" width="30" height="4" rx="2" fill="#D0D5DD"/><rect x="62" y="54" width="34" height="4" rx="2" fill="#D0D5DD"/><rect x="62" y="66" width="22" height="4" rx="2" fill="#D0D5DD"/></svg>';
