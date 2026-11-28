// Buying Premium with the dummy payment server (decision 0022). Only reachable in a
// local test build; elsewhere it says Premium is not on sale yet.
import { useRef, useState, type FormEvent } from 'react';
import { CheckCircle, LockSimple, Sparkle } from '@phosphor-icons/react';
import type { StringKey } from '../i18n/strings';
import { useStore } from '../store/useStore';
import type { LevelOrder } from '../types';
import { useT } from '../lib/i18n';
import { navigate } from '../lib/router';
import { buy, PAY_ENABLED, PLANS, useLicense, type Plan } from '../lib/premium';
import { PageHeader, PremiumNotice } from '../components/ui';

const ERRORS: Record<string, StringKey> = { declined: 'payError_declined', card: 'payError_card', exp: 'payError_exp', cvc: 'payError_cvc', name: 'payError_name', network: 'payError_network' };

export function CheckoutPage() {
  const t = useT();
  const lang = useStore((s) => s.settings.uiLang);
  const license = useLicense();
  const levelOrder = useStore((s) => s.settings.levelOrder);
  const update = useStore((s) => s.updateSettings);
  const [plan, setPlan] = useState<Plan>('year');
  const [form, setForm] = useState({ name: '', card: '', exp: '', cvc: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // `busy` disables the button only after a render; two taps in one frame would otherwise pay twice.
  const sending = useRef(false);
  const price = (p: Plan) => (PLANS[p].cents / 100).toLocaleString(lang, { style: 'currency', currency: 'EUR' });
  const back = () => (window.history.length > 1 ? window.history.back() : navigate('/premium'));

  if (!PAY_ENABLED) {
    return (
      <div className="mx-auto max-w-md">
        <PageHeader title={t('checkoutTitle')} back={back} />
        <PremiumNotice body={t('premiumLevels')} />
      </div>
    );
  }

  if (license) {
    return (
      <div className="mx-auto max-w-md">
        <section className="card p-6 text-center sm:p-8">
          <CheckCircle size={44} weight="fill" className="mx-auto text-ok" aria-hidden />
          <h1 className="mt-3 text-2xl font-semibold">{t('paidTitle')}</h1>
          <p className="mt-2 text-[15px] text-pencil">{t('paidBody')}</p>
          <p className="mt-1 text-[15px] font-medium">{t(license.plan === 'year' ? 'planName_year' : 'planName_month')}</p>
          <p className="text-[15px] font-medium">{t('paidUntil', { date: new Date(license.exp).toLocaleDateString(lang, { dateStyle: 'long' }) })}</p>
          <p className="mt-1 text-sm text-pencil">{t('premiumNoRenew')}</p>
          <div className="mt-6 text-left">
            <h2 className="text-base font-semibold">{t('orderAsk')}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t('orderAsk')}>
              {(['open', 'steps'] as LevelOrder[]).map((o) => (
                <button
                  key={o}
                  type="button"
                  role="radio"
                  aria-checked={levelOrder === o}
                  onClick={() => update({ levelOrder: o })}
                  className={`card p-4 text-left transition-colors ${levelOrder === o ? '!border-blue ring-1 ring-blue' : 'hover:border-pencil/60'}`}
                >
                  <div className="font-semibold">{t(o === 'open' ? 'order_open' : 'order_steps')}</div>
                  <div className="mt-1 text-[15px] text-pencil">{t(o === 'open' ? 'order_openNote' : 'order_stepsNote')}</div>
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm text-pencil">{t('orderLater')}</p>
          </div>
          <button className="btn-primary mt-6 w-full py-3 text-base" onClick={() => navigate('/')}>
            {t('paidStart')}
          </button>
        </section>
      </div>
    );
  }

  const field = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    const code = await buy(plan, form);
    sending.current = false;
    setBusy(false);
    if (code) setError(code);
  };

  return (
    <div className="mx-auto max-w-md">
      <PageHeader title={t('checkoutTitle')} subtitle={t('checkoutTest')} back={back} />

      <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={t('planPremium')}>
        {(Object.keys(PLANS) as Plan[]).map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={plan === p}
            onClick={() => setPlan(p)}
            className={`card p-4 text-left transition-colors ${plan === p ? '!border-blue ring-1 ring-blue' : 'hover:border-pencil/60'}`}
          >
            <div className="flex items-center gap-1.5 font-semibold">
              {p === 'year' && <Sparkle size={16} weight="fill" className="text-gold" aria-hidden />}
              {t(p === 'year' ? 'plan_year' : 'plan_month')}
            </div>
            <div className="mt-1 text-[15px] text-pencil">{t(p === 'year' ? 'planPer_year' : 'planPer_month', { price: price(p) })}</div>
            {p === 'year' && <div className="mt-1 text-sm font-medium text-ok">{t('planYearNote')}</div>}
          </button>
        ))}
      </div>

      <p className="mt-3 text-sm text-pencil">{t('premiumTerms')}</p>

      <form className="card mt-4 space-y-4 p-5" onSubmit={submit} noValidate>
        <div>
          <label className="label" htmlFor="cc-name">{t('cardName')}</label>
          <input id="cc-name" className="input" autoComplete="cc-name" value={form.name} onChange={(e) => field('name', e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="cc-number">{t('cardNumber')}</label>
          <input
            id="cc-number"
            className="input tabular-nums"
            inputMode="numeric"
            autoComplete="cc-number"
            placeholder="4242 4242 4242 4242"
            value={form.card}
            onChange={(e) => field('card', e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 '))}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="cc-exp">{t('cardExp')}</label>
            <input
              id="cc-exp"
              className="input tabular-nums"
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="12/30"
              value={form.exp}
              onChange={(e) => field('exp', e.target.value.replace(/\D/g, '').slice(0, 4).replace(/^(\d{2})(?=\d)/, '$1/'))}
            />
          </div>
          <div>
            <label className="label" htmlFor="cc-cvc">{t('cardCvc')}</label>
            <input id="cc-cvc" className="input tabular-nums" inputMode="numeric" autoComplete="cc-csc" placeholder="123" value={form.cvc} onChange={(e) => field('cvc', e.target.value.replace(/\D/g, '').slice(0, 4))} />
          </div>
        </div>
        {error && (
          <p role="alert" className="rounded-sheet border border-pen/30 bg-pen-soft px-3 py-2 text-[15px] text-pen">
            {t(ERRORS[error] ?? 'payError_other')}
          </p>
        )}
        <button type="submit" className="btn-primary w-full py-3 text-base" disabled={busy}>
          <LockSimple size={18} weight="bold" aria-hidden /> {busy ? t('paying') : t('payButton', { price: price(plan) })}
        </button>
        <p className="text-sm text-pencil">{t('testCardHint')}</p>
      </form>
    </div>
  );
}
