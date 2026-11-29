// «Únete a la comunidad» (28 nov 2026): misión de una sola vez con un botón por red del estudio
// (Discord, Telegram, WhatsApp). Cada botón abre su link en pestaña nueva y da su premio la primera vez
// que se toca (por confianza: no se puede comprobar que se unió). Premio chico en flores 🌼; nunca Shadow,
// boletos ni nada que cuente en el Reto semanal o el Cazador (ahí no hay talentos).
// Los links salen de https://darkshadow-studios.com/comunidad.json; solo se muestran las redes con link.
import { save, persist } from './save.js';
import { dsTrack } from './dsev.js';

export const COM_FLORES = 50;
const FALLBACK = { discord: 'https://discord.gg/7pUXuTXvxk', telegram: 'https://t.me/darkshadowstudios', whatsapp: '' };
// WhatsApp (29 nov): la Comunidad está en el número personal de Alejandro, así que queda APAGADA hasta que él
// confirme. Solo sale si comunidad.json la marca con "activo": true; con "activo": false o sin marca, no se muestra.
const WA_RESPALDO = 'https://chat.whatsapp.com/H39GI1YietiFH2fsFYQvMc';
const REDES = [
  { id: 'discord', ico: '💬', name: 'Discord' },
  { id: 'telegram', ico: '✈️', name: 'Telegram' },
  { id: 'whatsapp', ico: '📱', name: 'WhatsApp' },
];
const LANG = (() => { const l = (navigator.language || 'es').slice(0, 2).toLowerCase(); return ['es', 'en', 'pt'].includes(l) ? l : 'es'; })();
const TX = {
  es: { title: '🤝 Únete a la comunidad', sub: (f) => `Entra a nuestras redes: cada una te da <b>+${f} 🌼</b> la primera vez.`, join: (n) => `Unirme a ${n}`, done: 'Listo', got: (n, f) => `¡Gracias por unirte a ${n}! +${f} 🌼`, card: (f) => `<b>Únete a la comunidad</b> · +${f} 🌼 por cada red`, grp: '🤝 Comunidad' },
  en: { title: '🤝 Join the community', sub: (f) => `Join our channels: each one gives you <b>+${f} 🌼</b> the first time.`, join: (n) => `Join ${n}`, done: 'Done', got: (n, f) => `Thanks for joining ${n}! +${f} 🌼`, card: (f) => `<b>Join the community</b> · +${f} 🌼 per channel`, grp: '🤝 Community' },
  pt: { title: '🤝 Entre na comunidade', sub: (f) => `Entre nas nossas redes: cada uma dá <b>+${f} 🌼</b> na primeira vez.`, join: (n) => `Entrar no ${n}`, done: 'Feito', got: (n, f) => `Obrigado por entrar no ${n}! +${f} 🌼`, card: (f) => `<b>Entre na comunidade</b> · +${f} 🌼 por rede`, grp: '🤝 Comunidade' },
}[LANG];
export const comTx = TX;

let links = { ...FALLBACK };
const ok = (u) => typeof u === 'string' && /^https:\/\/[^\s"<>]+$/.test(u);
/** Pide los links al estudio (si no carga o no existe, se queda el Discord de siempre). */
export async function cargarComunidad() {
  try {
    const r = await fetch('https://darkshadow-studios.com/comunidad.json', { cache: 'no-cache' });
    if (!r.ok) return links;
    const j = await r.json(), n = {};
    // Cada red puede venir como texto ("https://…") o como objeto ({ "url": "https://…", "activo": false }).
    // "activo" también puede venir arriba: { "activo": { "whatsapp": false } } o { "whatsapp_activo": false }.
    const activo = (id, v) => {
      if (v && typeof v === 'object' && 'activo' in v) return v.activo === true;
      if (j.activo && typeof j.activo === 'object' && id in j.activo) return j.activo[id] === true;
      if ((id + '_activo') in j) return j[id + '_activo'] === true;
      return id !== 'whatsapp';            // WhatsApp necesita "activo": true; las demás salen si tienen link
    };
    for (const R of REDES) {
      const v = j[R.id], u = typeof v === 'string' ? v : v && (v.url || v.link);
      const url = ok(u) ? u : (R.id === 'whatsapp' ? WA_RESPALDO : FALLBACK[R.id]);   // links de respaldo (29 nov)
      n[R.id] = activo(R.id, v) ? url : '';
    }
    if (!n.discord && !n.telegram && !n.whatsapp) { n.discord = FALLBACK.discord; n.telegram = FALLBACK.telegram; }
    links = n;
  } catch (e) { /* sin archivo o sin red: Discord de siempre */ }
  return links;
}
/** Redes que tienen link, con si ya se cobró. */
export const redes = () => REDES.filter(R => links[R.id]).map(R => ({ ...R, url: links[R.id], hecho: !!(save.comunidad || {})[R.id] }));
export const comunidadPendiente = () => redes().some(r => !r.hecho);

/** Toque en una red: abre el link (pestaña nueva) y da el premio solo la primera vez. Devuelve las flores dadas. */
export function unirse(id) {
  const R = redes().find(r => r.id === id); if (!R) return 0;
  try { window.open(R.url, '_blank', 'noopener'); } catch (e) { /* bloqueado: el <a> también abre */ }
  dsTrack('game_milestone', 'leyendas', undefined, 'comunidad_' + id);   // analítica: toque en la red
  if (R.hecho) return 0;
  save.comunidad = { ...(save.comunidad || {}), [id]: 1 };
  save.flores += COM_FLORES; save.ganadas = (save.ganadas || 0) + COM_FLORES; persist();
  return COM_FLORES;
}

/** Bloque HTML con un botón por red (para el Libro del cazador, pestaña Medallas). */
export function comunidadHTML() {
  const R = redes(); if (!R.length) return '';
  return `<div class="lb-g">${TX.grp}</div><div class="com-box"><div class="com-sub">${TX.sub(COM_FLORES)}</div>` +
    R.map(r => `<a class="com-btn${r.hecho ? ' ok' : ''}" href="${r.url}" target="_blank" rel="noopener" data-red="${r.id}"><span>${r.ico} ${TX.join(r.name)}</span><b>${r.hecho ? '✔ ' + TX.done : '+' + COM_FLORES + ' 🌼'}</b></a>`).join('') + '</div>';
}
