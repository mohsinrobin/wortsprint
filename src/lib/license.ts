// A Premium licence is "payload.signature", both base64url. The payment server signs
// the payload with its private key (ECDSA P-256); the app only holds the public key,
// so it can check a licence but cannot make one (decision 0022).
export interface License {
  v: 1;
  id: string;
  plan: 'month' | 'year';
  iat: number;
  exp: number;
}

const bytes = (b64url: string) => Uint8Array.from(atob(b64url.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** The licence if its signature is valid and it has not run out, else null. */
export async function verifyLicense(token: unknown, publicKey: string, now: number): Promise<License | null> {
  try {
    if (typeof token !== 'string' || token.length > 2048) return null;
    const [payload, sig, extra] = token.split('.');
    if (!payload || !sig || extra !== undefined) return null;
    const key = await crypto.subtle.importKey('spki', bytes(publicKey), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, bytes(sig), new TextEncoder().encode(payload));
    if (!ok) return null;
    const lic = JSON.parse(new TextDecoder().decode(bytes(payload)));
    if (lic?.v !== 1 || (lic.plan !== 'month' && lic.plan !== 'year') || typeof lic.iat !== 'number' || typeof lic.exp !== 'number') return null;
    // A licence issued "in the future" means the device clock was moved; expired ones are refused.
    if (lic.exp <= now || lic.iat > now + 5 * 60 * 1000) return null;
    return lic as License;
  } catch {
    return null;
  }
}
