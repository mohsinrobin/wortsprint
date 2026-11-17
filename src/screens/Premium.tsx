// What Premium is, next to what stays free. Premium is not on sale yet, so
// the page has no price: the one action is a mail to the operator.
import { Check, EnvelopeSimple, Sparkle } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { useStore } from '../store/useStore';
import { useT } from '../lib/i18n';
import { navigate } from '../lib/router';
import { mailto } from '../lib/legal';
import { PageHeader } from '../components/ui';
import { FREE_LEVELS, LEVEL_SIZE } from '../engine/levels';
import { CHALLENGES, FREE_CHALLENGES } from '../engine/challenge';

export function PremiumPage() {
  const t = useT();
  const words = useStore((s) => s.words);
  const lang = useStore((s) => s.settings.uiLang);
  const lists = Object.values(words);
  const n = (x: number) => x.toLocaleString(lang);
  const total = lists.reduce((sum, l) => sum + l.length, 0);
  const levels = lists.reduce((sum, l) => sum + Math.ceil(l.length / LEVEL_SIZE), 0);
  const free = lists.reduce((sum, l) => sum + Math.min(l.length, FREE_LEVELS * LEVEL_SIZE), 0);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={t('premiumPageTitle')} subtitle={t('premiumSoon')} back={() => (window.history.length > 1 ? window.history.back() : navigate('/'))} />
      <p className="mb-6 text-[17px] leading-relaxed">{t('premiumLead')}</p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Plan title={t('planFree')} note={t('planFreeNote')}>
          <Item>{t('free_levels', { n: n(free) })}</Item>
          <Item>{t('free_mutprobe', { n: FREE_CHALLENGES })}</Item>
          <Item>{t('free_daily')}</Item>
          <Item>{t('free_themes')}</Item>
        </Plan>
        <Plan title={t('planPremium')} note={t('premiumSoon')} gold>
          <Item gold>{t('prem_levels', { levels: n(levels), n: n(total) })}</Item>
          <Item gold>{t('prem_mutprobe', { n: CHALLENGES.length })}</Item>
          <Item gold>{t('prem_all')}</Item>
        </Plan>
      </div>

      <div className="card mt-4 p-5 text-center">
        <a className="btn-primary w-full py-3 text-base sm:w-auto sm:px-8" href={mailto(t('premiumMailSubject'), t('premiumMailBody'))}>
          <EnvelopeSimple size={18} weight="bold" aria-hidden /> {t('premiumNotify')}
        </a>
        <p className="mx-auto mt-3 max-w-sm text-sm text-pencil">{t('premiumNotifyHelp')}</p>
      </div>

    </div>
  );
}

function Plan({ title, note, gold, children }: { title: string; note: string; gold?: boolean; children: ReactNode }) {
  return (
    <section className={`card p-5 ${gold ? '!border-gold/50' : ''}`}>
      <h2 className={`flex items-center gap-2 text-xl font-semibold ${gold ? 'text-gold' : ''}`}>
        {gold && <Sparkle size={20} weight="fill" aria-hidden />} {title}
      </h2>
      <p className="mt-0.5 text-sm text-pencil">{note}</p>
      <ul className="mt-4 space-y-2.5 text-[15px]">{children}</ul>
    </section>
  );
}

function Item({ gold, children }: { gold?: boolean; children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <Check size={18} weight="bold" className={`mt-0.5 shrink-0 ${gold ? 'text-gold' : 'text-ok'}`} aria-hidden />
      <span>{children}</span>
    </li>
  );
}
