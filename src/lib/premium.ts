// Whether this learner has Premium (level 6+ and Mutprobe 6+). Premium comes from a
// signed licence kept in IndexedDB (src/lib/license.ts). Buying only works in a local
// test build that knows the dummy payment server (decision 0022); the live site has
// no payment, so there everyone is on the free plan.
import { create } from 'zustand';
import { loadLicense, saveLicense } from '../store/db';
import { verifyLicense, type License } from './license';

const KEY: string | undefined = import.meta.env.VITE_PAY_KEY;
const URL_: string | undefined = import.meta.env.VITE_PAY_URL;
export const PAY_ENABLED = !!KEY && !!URL_;

// Shown on the checkout. shortcut: copied from scripts/pay-server.mjs, which charges its own price; move both to one file when payment is real.
export const PLANS = { month: { cents: 499, days: 31 }, year: { cents: 3999, days: 365 } } as const;
export type Plan = keyof typeof PLANS;

const usePremium = create<{ license: License | null }>(() => ({ license: null }));

/** Reads and checks the saved licence. Called once at start, before the first screen. */
export async function loadPremium(): Promise<void> {
  if (!KEY) return;
  const license = await verifyLicense(await loadLicense().catch(() => undefined), KEY, Date.now());
  usePremium.setState({ license });
}

export function useLicense(): License | null {
  const license = usePremium((s) => s.license);
  return license && license.exp > Date.now() ? license : null;
}

export function usePaid(): boolean {
  return useLicense() !== null;
}

export interface Card {
  name: string;
  card: string;
  exp: string;
  cvc: string;
}

/** Sends the card to the payment server. Resolves to an error code, or null when Premium is now active. */
export async function buy(plan: Plan, card: Card): Promise<string | null> {
  if (!KEY || !URL_) return 'disabled';
  let res: Response;
  try {
    res = await fetch(`${URL_}/checkout`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan, ...card }) });
  } catch {
    return 'network';
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return typeof data.error === 'string' ? data.error : 'server';
  // Check the licence like any saved one, so a wrong server key fails here and not on the next start.
  const license = await verifyLicense(data.license, KEY, Date.now());
  if (!license) return 'license';
  await saveLicense(data.license);
  usePremium.setState({ license });
  return null;
}
