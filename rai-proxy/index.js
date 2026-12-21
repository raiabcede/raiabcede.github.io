// Serves rai.abcede.dev from the GitHub Pages site: "/" is abcede.dev/rai/, everything else (assets, /chrome-extensions/) passes through.
// ponytail: plain proxy, no caching rules; Cloudflare's default cache on the origin fetch is enough for a static page.
export default {
  fetch(req) {
    const url = new URL(req.url);
    const path = url.pathname === '/' || url.pathname === '/index.html' ? '/rai/' : url.pathname;
    return fetch('https://abcede.dev' + path + url.search, req);
  },
};
