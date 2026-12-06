import { defineConfig } from 'vite';
import { traducir } from './tools/crazy/traducir.js';
// Versión normal: dist/ (la publica Cloudflare). Versión de portales (CrazyGames…): `npm run build:crazy`
// (tools/crazy/armar.mjs) arma crazy/ con rutas relativas, sin cuenta, nube, Shadow, rankings, analítica ni service worker,
// en inglés (index.html) y en español (es.html).
export default defineConfig(({ mode }) => {
  const crazy = mode.startsWith('crazy');
  return {
    // Antes todo iba en un solo HTML de ~10 MB (las imágenes en base64): la gente se iba mientras cargaba.
    // Ahora el HTML y el código bajan primero (~1 MB) y cada imagen es su propio archivo (con caché larga y sin internet por sw.js).
    build: { chunkSizeWarningLimit: 5000, target: 'es2020', ...(crazy ? { outDir: 'crazy/tmp-' + mode, emptyOutDir: true } : {}) },
    define: { __CRAZY__: JSON.stringify(crazy) },
    ...(crazy ? { base: './', publicDir: false, plugins: [crazyHtml(), ...(mode === 'crazy-en' ? [traducir()] : [])] } : {}),
  };
});
// Portales: nada que cargue de fuera ni etiquetas de la versión en línea.
function crazyHtml() {
  return { name: 'ndl-crazy-html', transformIndexHtml(h) {
    return h.replace(/<script src="https:\/\/[^"]*"[^>]*><\/script>\s*/g, '')
      .replace(/<meta (property="og:|name="twitter:)[^>]*>\s*/g, '').replace(/<link rel="(canonical|manifest|apple-touch-icon|icon)"[^>]*>\s*/g, '')
      .replace(/<title>[^<]*<\/title>/, '<title>Noche de Leyendas</title>');
  } };
}
