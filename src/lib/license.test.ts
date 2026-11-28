import { describe, expect, it } from 'vitest';
import { generateKeyPairSync, sign } from 'node:crypto';
import { verifyLicense } from './license';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 10, 28);
const pair = () => generateKeyPairSync('ec', { namedCurve: 'P-256' });
const { privateKey, publicKey } = pair();
const pub = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
const b64 = (s: string | Buffer) => Buffer.from(s).toString('base64url');

function token(lic: object, key = privateKey) {
  const payload = b64(JSON.stringify(lic));
  return `${payload}.${b64(sign('sha256', Buffer.from(payload), { key, dsaEncoding: 'ieee-p1363' }))}`;
}
const good = { v: 1, id: 'x', plan: 'year', iat: NOW - DAY, exp: NOW + 30 * DAY };

describe('licence check', () => {
  it('accepts a licence signed by the payment server', async () => {
    expect(await verifyLicense(token(good), pub, NOW)).toMatchObject({ plan: 'year', exp: good.exp });
  });

  it('refuses a licence signed with another key', async () => {
    expect(await verifyLicense(token(good, pair().privateKey), pub, NOW)).toBeNull();
  });

  it('refuses a licence whose payload was changed after signing', async () => {
    const [, sig] = token(good).split('.');
    const longer = b64(JSON.stringify({ ...good, exp: NOW + 9999 * DAY }));
    expect(await verifyLicense(`${longer}.${sig}`, pub, NOW)).toBeNull();
  });

  it('refuses expired, back-dated-clock and malformed licences', async () => {
    expect(await verifyLicense(token(good), pub, good.exp)).toBeNull();
    expect(await verifyLicense(token({ ...good, iat: NOW + DAY }), pub, NOW)).toBeNull();
    expect(await verifyLicense(token({ ...good, plan: 'forever' }), pub, NOW)).toBeNull();
    for (const bad of [undefined, 42, '', 'abc', 'a.b', `${token(good)}.x`, 'paid=true']) expect(await verifyLicense(bad, pub, NOW)).toBeNull();
  });
});
