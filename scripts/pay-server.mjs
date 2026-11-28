// Dummy payment server for local testing only (decision 0022). It plays the part a
// real payment provider plus licence server would: it takes a test card, charges
// nothing, and returns a licence signed with a private key the browser never sees.
// Run: npm run pay   (then npm run build && npm run preview)
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';

const PORT = 4180;
const KEY_FILE = '.pay/private.pem';
const DAY = 24 * 60 * 60 * 1000;
// The server owns the price and the length: the browser only names a plan.
const PLANS = { month: { amount: 499, days: 31 }, year: { amount: 3999, days: 365 } };
const CARDS = { '4242424242424242': 'ok', '4000000000000002': 'declined' };

// First run: make the key pair and give the app the public half through .env.local.
if (!fs.existsSync(KEY_FILE)) {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  fs.mkdirSync('.pay', { recursive: true });
  fs.writeFileSync(KEY_FILE, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
  const spki = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
  fs.writeFileSync('.env.local', `VITE_PAY_URL=http://localhost:${PORT}\nVITE_PAY_KEY=${spki}\n`);
  console.log('Made a new key pair. Rebuild the app (npm run build) so it trusts the new key.');
}
const privateKey = crypto.createPrivateKey(fs.readFileSync(KEY_FILE));

const b64url = (buf) => Buffer.from(buf).toString('base64url');
const luhn = (n) => [...n].reverse().reduce((sum, d, i) => sum + (i % 2 ? [0, 2, 4, 6, 8, 1, 3, 5, 7, 9][+d] : +d), 0) % 10 === 0;

function check(body) {
  // Own keys only, so "__proto__" or "toString" is not a plan.
  if (typeof body?.plan !== 'string' || !Object.hasOwn(PLANS, body.plan)) return 'plan';
  if (typeof body.name !== 'string' || !body.name.trim() || body.name.length > 80) return 'name';
  const card = typeof body.card === 'string' ? body.card.replace(/[\s-]/g, '') : '';
  if (!/^\d{16}$/.test(card) || !luhn(card)) return 'card';
  const m = typeof body.exp === 'string' && body.exp.match(/^(\d{2})\s*\/\s*(\d{2})$/);
  if (!m || +m[1] < 1 || +m[1] > 12 || new Date(2000 + +m[2], +m[1]) <= new Date()) return 'exp';
  if (typeof body.cvc !== 'string' || !/^\d{3,4}$/.test(body.cvc)) return 'cvc';
  if (CARDS[card] !== 'ok') return 'declined';
  return null;
}

function send(res, status, data, origin) {
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
  if (origin) Object.assign(headers, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST', Vary: 'Origin' });
  res.writeHead(status, headers).end(data === null ? undefined : JSON.stringify(data));
}

const server = http
  .createServer((req, res) => {
    // Only pages served from this machine may call the server from a browser.
    const origin = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(req.headers.origin ?? '') ? req.headers.origin : null;
    if (req.method === 'OPTIONS') return send(res, 204, null, origin);
    if (req.method === 'GET' && req.url === '/') return send(res, 200, { ok: true, service: 'WortSprint dummy payment' }, origin);
    if (req.method !== 'POST' || req.url !== '/checkout') return send(res, 404, { error: 'not_found' }, origin);
    if (req.headers.origin && !origin) return send(res, 403, { error: 'origin' }, null);
    if ((req.headers['content-type'] ?? '').split(';')[0].trim() !== 'application/json') return send(res, 415, { error: 'type' }, origin);

    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 4096) {
        send(res, 413, { error: 'too_large' }, origin);
        req.destroy();
      }
    });
    req.on('end', () => {
      if (res.writableEnded) return;
      let body;
      try {
        body = JSON.parse(raw);
      } catch {
        return send(res, 400, { error: 'json' }, origin);
      }
      const error = check(body);
      if (error) return send(res, error === 'declined' ? 402 : 400, { error }, origin);
      const plan = PLANS[body.plan];
      const now = Date.now();
      const lic = { v: 1, id: crypto.randomUUID(), plan: body.plan, iat: now, exp: now + plan.days * DAY };
      const payload = b64url(JSON.stringify(lic));
      const sig = crypto.sign('sha256', Buffer.from(payload), { key: privateKey, dsaEncoding: 'ieee-p1363' });
      console.log(`Paid ${(plan.amount / 100).toFixed(2)} EUR (dummy) for ${body.plan}, licence ${lic.id}`);
      send(res, 200, { license: `${payload}.${b64url(sig)}`, receipt: { id: lic.id, plan: body.plan, amount: plan.amount, currency: 'EUR', until: lic.exp } }, origin);
    });
  })
  .listen(PORT, '127.0.0.1', () => console.log(`Dummy payment server on http://localhost:${PORT}`));
// Drop half-sent requests quickly and cap open connections, so stalled sockets cannot pile up.
server.headersTimeout = 5000;
server.requestTimeout = 10000;
server.maxConnections = 50;
