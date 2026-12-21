// Verifies Turnstile, then emails the lead via Cloudflare Email Sending (send_email binding in wrangler.toml).
// FormSubmit was dropped: it rate-limits (429) Cloudflare Worker IPs.
// Secret lives in Cloudflare: `npx wrangler secret put TURNSTILE_SECRET`
const ALLOWED = ['https://abcede.dev', 'https://rai.abcede.dev', 'https://www.abcede.dev', 'https://raiabcede.github.io'];
const TO = 'rai@abcede.dev';
const FROM = { email: 'leads@abcede.dev', name: 'abcede.dev lead form' };
const FIELDS = ['name', 'email', 'project-type', 'budget', 'message'];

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

    const get = k => String(data.get(k) || '').slice(0, 5000);
    const email = get('email');
    try {
      await env.EMAIL.send({
        to: TO,
        from: FROM,
        // ponytail: plain text only, so visitor input never lands in HTML
        replyTo: /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ? email : undefined,
        subject: (get('_subject') || 'Project Inquiry: ' + get('name')).replace(/[\r\n]+/g, ' ').slice(0, 200),
        text: FIELDS.map(k => `${k}: ${get(k)}`).join('\n\n'),
      });
      return reply(200, { ok: true });
    } catch (e) {
      console.log('email', e.code, e.message);
      return reply(502, { ok: false, error: 'email', code: e.code });
    }
  },
};
