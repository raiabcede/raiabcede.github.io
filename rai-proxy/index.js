// Serves rai.abcede.dev from the GitHub Pages site: each path is looked up under abcede.dev/rai/ first
// (/ -> /rai/, /portfolio -> /rai/portfolio), then falls back to abcede.dev itself (assets, /chrome-extensions/).
// ponytail: a missing page costs two origin fetches; fine for a personal site.
const ORIGIN = 'https://abcede.dev';

export default {
  async fetch(req) {
    const { pathname, search } = new URL(req.url);
    if (!pathname.startsWith('/assets/')) {
      const res = await fetch(ORIGIN + '/rai' + pathname + search, req);
      if (res.status !== 404) return res;
    }
    return fetch(ORIGIN + pathname + search, req);
  },
};
