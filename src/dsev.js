// Analítica anónima de DarkShadow Studios (igual en los 3 juegos): sin cookies, sin correo, sin IP guardada.
// Cuenta cuándo se abre el juego (game_opened) y cuándo empieza de verdad una partida (game_started).
// vid = número al azar de este navegador (no se crea si el navegador pide no ser rastreado); sid = la visita.
// Pruebas: en localhost no manda nada; con ?test=1 (o los modos de prueba del juego) manda marcado como prueba.
// El dueño: abrir el juego una vez con ?yo=1 marca ese navegador para siempre (sus visitas ya no cuentan).
const EV_URL = 'https://darkshadow-studios.com/api/ev';
const Q = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(); } })();
const NET = { tiktok: 'tt', tt: 'tt', youtube: 'yt', yt: 'yt', instagram: 'ig', ig: 'ig', facebook: 'fb', fb: 'fb', reddit: 'rd', rd: 'rd',
  itch: 'itch', discord: 'dc', dc: 'dc', telegram: 'canal', canal: 'canal', grupo: 'grupo', estudio: 'estudio', fm: 'fm', ac: 'ac', otro: 'otro',
  // anuncios pagados y llegadas desde otro juego del estudio («Más juegos», ?campana=cruce)
  fb_ads: 'fb_ads', ig_ads: 'ig_ads', bloquevilla: 'bloquevilla', mutantes: 'mutantes', pinatazo: 'pinatazo', ahino: 'ahino', mecabestias: 'mecabestias', leyendas: 'leyendas' };
const REF = [[/tiktok\./, 'tt'], [/youtube\.|youtu\.be/, 'yt'], [/instagram\./, 'ig'], [/facebook\.|fb\.com|fb\.me/, 'fb'], [/reddit\./, 'rd'],
  [/itch\.(io|zone)/, 'itch'], [/discord\./, 'dc'], [/t\.me|telegram\./, 'canal'], [/darkshadow-studios\.com/, 'estudio']];

function fromReferrer() {
  try { const h = new URL(document.referrer).hostname; if (h && h !== location.hostname) { const m = REF.find(([re]) => re.test(h)); return m ? m[1] : 'otro'; } } catch (e) { /* sin referrer */ }
  return '';
}
/** De dónde llegó: ?src= / ?utm_source= / ?ref= o, si no trae nada, la página anterior. */
// Cualquier ?src= válido se guarda tal cual (yt-perfil → yt_perfil, porque el servidor solo acepta a-z, 0-9 y _).
const RAW = (Q.get('src') || Q.get('utm_source') || Q.get('ref') || '').toLowerCase().replace(/-/g, '_');
export const dsSrc = NET[RAW] || (/^[a-z0-9_]{1,12}$/.test(RAW) ? RAW : '') || fromReferrer() || 'directo';
/** Si el juego se abrió desde la página del estudio (sus botones agregan ?via=estudio). */
/** Campaña o video que trajo la visita (?campana=cruce, ?c=mb-07): va a la columna campana. */
export const dsCamp = (() => { const c = (Q.get('campana') || Q.get('c') || '').toLowerCase(); return /^[a-z0-9-]{1,16}$/.test(c) ? c : undefined; })();
export const dsVia = Q.get('via') === 'estudio' || /^https:\/\/darkshadow-studios\.com\/?(\?|#|$)/.test(document.referrer) ? 'estudio' : undefined;

const LOCAL = /^(localhost|127\.|0\.0\.0\.0|192\.168\.|10\.)/.test(location.hostname) || !location.hostname;
const YO = (() => { try { if (Q.has('yo')) localStorage.setItem('ds_yo', '1'); return localStorage.getItem('ds_yo') === '1'; } catch (e) { return Q.has('yo'); } })();
// ?test=1 se recuerda (localStorage ds_test=1) y desde ahí todo evento sale como prueba; ?test=0 lo quita (29 nov).
const TESTMEM = (() => { try {
  if (Q.get('test') === '0') localStorage.removeItem('ds_test'); else if (Q.has('test')) localStorage.setItem('ds_test', '1');
  return localStorage.getItem('ds_test') === '1';
} catch (e) { return Q.has('test') && Q.get('test') !== '0'; } })();
const TEST = YO || TESTMEM || ['capture', 'nostats', 'god', 'auto', 'dev', 't'].some(k => Q.has(k));
// «Desde la página» cuenta una sola vez por llegada: no al recargar ni al volver atrás, y solo en la primera apertura y la primera partida.
const NAV = (() => { try { return (performance.getEntriesByType('navigation')[0] || {}).type || ''; } catch (e) { return ''; } })();
const VIA = dsVia && NAV !== 'reload' && NAV !== 'back_forward' ? dsVia : undefined;
const viaUsed = {};
const NOTRACK = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');

function vid() {
  if (NOTRACK) return undefined;
  try { let v = localStorage.getItem('ds_vid'); if (!v || !/^[a-z0-9]{8,32}$/.test(v)) { v = rid(); localStorage.setItem('ds_vid', v); } return v; } catch (e) { return undefined; }
}
let memSid = '';
function sid() {
  try {
    const now = Date.now(); let s = sessionStorage.getItem('ds_sid'); const t = Number(sessionStorage.getItem('ds_sid_t') || 0);
    if (!s || now - t > 30 * 60 * 1000) s = rid();                       // visita nueva tras 30 min sin actividad
    sessionStorage.setItem('ds_sid', s); sessionStorage.setItem('ds_sid_t', String(now)); return s;
  } catch (e) { return memSid || (memSid = rid()); }
}
const device = () => (/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (matchMedia('(pointer: coarse)').matches && innerWidth < 1024)) ? 'mobile' : 'desktop';

/** Manda un evento. Nunca lanza error ni frena el juego. */
export function dsTrack(ev, game, url = EV_URL, path) {
  if (__CRAZY__) return; // versión de portales: sin analítica
  if (LOCAL) return;
  try {
    const via = VIA && !viaUsed[ev] ? (viaUsed[ev] = true, VIA) : undefined;
    const body = JSON.stringify({ ev, game, src: dsSrc, via, dev: device(), path: (path || location.pathname).slice(0, 80), vid: vid(), sid: sid(), c: dsCamp, test: TEST || undefined });
    if (!(navigator.sendBeacon && navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }))))
      fetch(url, { method: 'POST', body, keepalive: true, mode: 'no-cors', headers: { 'content-type': 'text/plain' } }).catch(() => {});
  } catch (e) { /* sin red: no pasa nada */ }
}

/** Manda el evento una sola vez por visita (misma sid): game_started al empezar de verdad la primera partida. */
export function dsTrackVisita(ev, game) {
  try { const k = 'ds_once_' + ev, s = sid(); if (sessionStorage.getItem(k) === s) return; sessionStorage.setItem(k, s); } catch (e) { if (dsTrackVisita[ev]) return; dsTrackVisita[ev] = 1; }
  dsTrack(ev, game);
}
