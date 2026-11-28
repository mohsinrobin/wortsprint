// First visit: two questions and one button, then straight into Level 1.
// No account and no form; both answers can be changed later.
import { useState } from 'react';
import type { ReactNode } from 'react';
import { useStore } from '../store/useStore';
import { useT } from '../lib/i18n';
import { navigate } from '../lib/router';
import { DAILY_GOALS, DEFAULT_DAILY_GOAL } from '../engine/tuning';

/** Lists a newcomer can start from. Extra comes after B1, so it is not offered here. */
const STARTS = ['a1', 'a2', 'b1'] as const;

export function Welcome({ logo }: { logo: ReactNode }) {
  const t = useT();
  const collections = useStore((s) => s.collections);
  const update = useStore((s) => s.updateSettings);
  const [list, setList] = useState<string>('a1');
  const [goal, setGoal] = useState<number>(DEFAULT_DAILY_GOAL);
  const starts = STARTS.filter((id) => collections.some((c) => c.id === id));

  const start = () => {
    // Someone new to German starts without a countdown; it can be switched on in Settings.
    update({ onboarded: true, startList: list, dailyGoal: goal, noTimer: list === 'a1' });
    navigate('/');
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-8 sm:px-6">
      <div className="animate-pop">
        {logo}
        <h1 className="mt-5 text-[34px] font-semibold leading-[1.05] tracking-tight sm:text-[44px]">{t('welcomeTitle')}</h1>
        <p className="mt-3 text-[17px] leading-relaxed text-pencil">{t('welcomeLead')}</p>

        <div className="card mt-7 divide-y divide-line">
          <div className="p-4 sm:p-5" role="radiogroup" aria-label={t('startWhere')}>
            <h2 className="mb-3 font-semibold">{t('startWhere')}</h2>
            <div className="grid gap-2">
              {starts.map((id) => (
                <Choice key={id} name="start" checked={list === id} onChange={() => setList(id)} mark={id.toUpperCase()} label={t(`start_${id}`)} />
              ))}
            </div>
          </div>
          <div className="p-4 sm:p-5" role="radiogroup" aria-label={t('goalQuestion')}>
            <h2 className="mb-3 font-semibold">{t('goalQuestion')}</h2>
            <div className="grid grid-cols-3 gap-2">
              {DAILY_GOALS.map((g) => (
                <Choice key={g} name="goal" stacked checked={goal === g} onChange={() => setGoal(g)} label={t(`goal_${g}`)} note={t(`goalDesc_${g}`)} />
              ))}
            </div>
          </div>
        </div>

        <button className="btn-primary mt-6 w-full py-3.5 text-base" onClick={start}>
          {t('startLearning')}
        </button>
        <p className="mt-4 text-center text-sm text-pencil">
          {t('welcomeNote')}{' '}
          <button onClick={() => navigate('/privacy')} className="underline underline-offset-2 hover:text-ink">
            {t('privacy')}
          </button>
        </p>
      </div>
    </div>
  );
}

/** A radio button drawn as a tappable card. */
function Choice(p: { name: string; checked: boolean; onChange: () => void; label: string; mark?: string; note?: string; stacked?: boolean }) {
  return (
    <label className={`flex cursor-pointer gap-x-3 rounded-sheet border-2 px-3 py-2.5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue ${p.stacked ? 'flex-col text-center' : 'items-center'} ${p.checked ? 'border-blue bg-blue-soft/60' : 'border-line hover:border-pencil/50'}`}>
      <input type="radio" name={p.name} checked={p.checked} onChange={p.onChange} className="sr-only" />
      {p.mark && <span className={`hand w-9 shrink-0 text-[26px] font-bold leading-none ${p.checked ? 'text-blue' : 'text-pencil'}`}>{p.mark}</span>}
      <span className="font-semibold">{p.label}</span>
      {p.note && <span className="text-sm leading-snug text-pencil">{p.note}</span>}
    </label>
  );
}
