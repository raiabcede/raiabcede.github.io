// Health log API for /victoria. Every request needs `Authorization: Bearer <VICTORIA_KEY>`.
// GET /entries            -> all entries, newest first
// POST /entries           {type, at, data}
// PUT /entries/:id        {type, at, data}
// DELETE /entries/:id
// POST /entries/bulk     [{type, at, data}, ...]
// DELETE /entries        everything
const ALLOWED = [
  'https://abcede.dev', 'https://www.abcede.dev', 'https://raiabcede.github.io',
  'http://localhost', 'http://raiabcede.github.io.test',
];
const TYPES = ['bp', 'vitals', 'dose', 'med', 'visit', 'appt', 'note', 'contact', 'profile', 'rx'];

async function same(a, b) {
  // constant-time compare via hashing both sides
  const h = s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  const [x, y] = await Promise.all([h(a), h(b)]);
  return crypto.subtle.timingSafeEqual(x, y);
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin':
        ALLOWED.includes(origin) || /^http:\/\/localhost(:\d+)?$/.test(origin) ? origin : ALLOWED[0],
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Vary': 'Origin',
    };
    const reply = (status, body) =>
      new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

    const key = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
    if (!env.VICTORIA_KEY || !key || !(await same(key, env.VICTORIA_KEY))) return reply(401, { ok: false, error: 'key' });

    const [, route, idStr] = new URL(req.url).pathname.split('/');

    // photos: POST /photos (JPEG body) -> {key}; GET /photos/:key -> image
    // ponytail: photos removed from an entry stay in R2; add a cleanup if storage ever matters
    if (route === 'photos') {
      if (req.method === 'POST') {
        if (req.headers.get('Content-Type') !== 'image/jpeg') return reply(415, { ok: false, error: 'jpeg only' });
        const body = await req.arrayBuffer();
        if (!body.byteLength || body.byteLength > 5e6) return reply(413, { ok: false, error: 'size' });
        const key = crypto.randomUUID() + '.jpg';
        await env.PHOTOS.put(key, body, { httpMetadata: { contentType: 'image/jpeg' } });
        return reply(200, { ok: true, key });
      }
      if (req.method === 'GET' && /^[\w-]+\.jpg$/.test(idStr || '')) {
        const obj = await env.PHOTOS.get(idStr);
        if (!obj) return reply(404, { ok: false });
        return new Response(obj.body, { headers: { ...cors, 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=31536000' } });
      }
      return reply(405, { ok: false });
    }
    if (route !== 'entries') return reply(404, { ok: false });
    const id = Number(idStr) || 0;

    if (req.method === 'GET') {
      const { results } = await env.DB.prepare(
        "SELECT id, type, at, data FROM entries WHERE patient = 'victoria' ORDER BY at DESC, id DESC"
      ).all(); // ponytail: returns everything; add paging when it reaches thousands of rows
      return reply(200, { ok: true, entries: results.map(r => ({ ...r, data: JSON.parse(r.data) })) });
    }

    // DELETE /entries (no id) wipes the log; the page asks the user to type DELETE first
    // ponytail: photos in R2 are left behind; add a bucket sweep if storage ever matters
    if (req.method === 'DELETE' && !idStr) {
      const r = await env.DB.prepare("DELETE FROM entries WHERE patient = 'victoria'").run();
      return reply(200, { ok: true, deleted: r.meta.changes });
    }

    if (req.method === 'DELETE' && id) {
      await env.DB.prepare('DELETE FROM entries WHERE id = ?').bind(id).run();
      return reply(200, { ok: true });
    }

    if (req.method === 'POST' || (req.method === 'PUT' && id)) {
      let body;
      try { body = await req.json(); } catch { return reply(400, { ok: false, error: 'json' }); }
      const check = ({ type, at, data } = {}) => {
        if (!TYPES.includes(type) || typeof at !== 'string' || !at || typeof data !== 'object' || !data) return null;
        const json = JSON.stringify(data);
        return json.length > 20000 ? null : [type, at.slice(0, 25), json];
      };

      // POST /entries/bulk  [{type, at, data}, ...]  (debug: random data)
      if (idStr === 'bulk') {
        if (!Array.isArray(body) || !body.length || body.length > 500) return reply(400, { ok: false, error: 'invalid' });
        const rows = body.map(check);
        if (rows.includes(null)) return reply(400, { ok: false, error: 'invalid' });
        const ins = env.DB.prepare('INSERT INTO entries (type, at, data) VALUES (?, ?, ?)');
        await env.DB.batch(rows.map(r => ins.bind(...r)));
        return reply(200, { ok: true, added: rows.length });
      }

      const row = check(body);
      if (!row) return reply(400, { ok: false, error: 'invalid' });
      const r = req.method === 'POST'
        ? await env.DB.prepare('INSERT INTO entries (type, at, data) VALUES (?, ?, ?) RETURNING id').bind(...row).first()
        : await env.DB.prepare('UPDATE entries SET type = ?, at = ?, data = ? WHERE id = ? RETURNING id').bind(...row, id).first();
      return r ? reply(200, { ok: true, id: r.id }) : reply(404, { ok: false });
    }
    return reply(405, { ok: false });
  },
};
