// Verifies Turnstile, then forwards the lead to FormSubmit.
// Secret lives in Cloudflare: `npx wrangler secret put TURNSTILE_SECRET`
const ALLOWED = ['https://abcede.dev', 'https://www.abcede.dev', 'https://raiabcede.github.io'];
const FORWARD = 'https://formsubmit.co/ajax/rai@abcede.dev';

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ALLOWED.includes(origin) ? origin : ALLOWED[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Accept',
      'Vary': 'Origin',
    };
    const reply = (status, body) =>
      new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST') return reply(405, { ok: false });
    if (!ALLOWED.includes(origin)) return reply(403, { ok: false, error: 'origin' });

    const data = await req.formData();
    const token = data.get('cf-turnstile-response');
    if (!token) return reply(400, { ok: false, error: 'captcha' });

    const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET,
        response: token,
        remoteip: req.headers.get('CF-Connecting-IP') || '',
      }),
    }).then(r => r.json());
    if (!check.success) return reply(403, { ok: false, error: 'captcha' });

    data.delete('cf-turnstile-response');
    const res = await fetch(FORWARD, {
      method: 'POST',
      headers: { Accept: 'application/json', Origin: origin, Referer: origin + '/', 'User-Agent': 'abcede-lead-form' },
      body: data,
    });
    // FormSubmit answers 200 with success:"false" for things like "needs Activation", so check the body too.
    const text = await res.text();
    let out = {};
    try { out = JSON.parse(text); } catch {}
    const ok = res.ok && String(out.success) === 'true';
    if (!ok) console.log('formsubmit', res.status, text.slice(0, 300));
    return reply(ok ? 200 : 502, ok ? { ok } : { ok, error: 'forward', status: res.status, message: out.message || text.slice(0, 200) });
  },
};
