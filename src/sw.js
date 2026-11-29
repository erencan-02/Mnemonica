/**
 * Custom service worker code for @docusaurus/plugin-pwa (its `swCustom` option), run before the plugin's own.
 *
 * With `trailingSlash: false`, a page like /play is built as play.html, but the plugin only looks for
 * /play and /play/index.html in its offline cache. In offline mode, page loads without a file extension
 * are answered from the cached <path>.html (the cache keys carry a revision query, hence ignoreSearch).
 */
export default function swCustom(params) {
  if (!params.offlineMode) return;
  self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);
    const isPage = event.request.mode === 'navigate' && url.origin === self.location.origin;
    if (!isPage || url.pathname.endsWith('/') || /\.[a-z0-9]+$/i.test(url.pathname)) return;
    event.respondWith(
      caches.match(`${url.pathname}.html`, {ignoreSearch: true}).then((cached) => cached ?? fetch(event.request)),
    );
  });
}
