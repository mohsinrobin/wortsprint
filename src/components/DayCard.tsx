// The day at a glance: the daily goal as a ring, this week as seven boxes,
// and the streak in one line. Shown on Home and again after a session.
import { Cards } from '@phosphor-icons/react';
import { useStore } from '../store/useStore';
import { useT } from '../lib/i18n';
import { localDay, streakOf, weekOf } from '../engine/stats';
import { Tick } from './marks';

/** German weekday initials, kept German in every language like "Mutprobe". */
export const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export function DayCard() {
  const t = useT();
  const profile = useStore((s) => s.profile);
  const goal = useStore((s) => s.settings.dailyGoal);
  const now = Date.now();
  const today = localDay(now);
  const xp = profile.days[today] ?? 0;
  const done = xp >= goal;
  const streak = streakOf(profile, now);
  const played = profile.practiceDays.includes(today);
  const practised = new Set(profile.practiceDays);
  const frozen = new Set(profile.frozenDays);
  const R = 21;
  const C = 2 * Math.PI * R;

  return (
    <section className="card flex items-center gap-4 px-4 py-3.5 sm:px-5" aria-label={t('dailyGoal')}>
      <span className="relative grid h-[54px] w-[54px] shrink-0 place-items-center" aria-hidden>
        <svg viewBox="0 0 50 50" className="absolute inset-0 -rotate-90">
          <circle cx="25" cy="25" r={R} fill="none" strokeWidth="4" className="stroke-line" />
          <circle cx="25" cy="25" r={R} fill="none" strokeWidth="4" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, xp / goal))} className={`transition-[stroke-dashoffset] duration-700 ease-out ${done ? 'stroke-ok' : 'stroke-blue'}`} />
        </svg>
        {done ? <Tick size={28} /> : <span className="hand text-[22px] font-bold leading-none text-blue">{xp}</span>}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-semibold">{t('dailyGoal')}</h2>
          <span className={`whitespace-nowrap text-sm ${done ? 'font-semibold text-ok' : 'text-pencil'}`}>{done ? t('goalReached') : t('goalOf', { xp, goal })}</span>
        </div>
        <ol className="mt-2 grid max-w-[17rem] grid-cols-7 gap-1.5">
          {weekOf(now).map((day, i) => {
            const isToday = day === today;
            const state = practised.has(day) ? 'done' : frozen.has(day) ? 'joker' : 'open';
            return (
              <li key={day} className="flex flex-col items-center gap-1" aria-label={`${WEEKDAYS[i]}${state === 'done' ? ' ✓' : state === 'joker' ? `, ${t('jokerDay')}` : ''}`}>
                <span className={`text-xs leading-none ${isToday ? 'font-semibold text-ink' : 'text-pencil'}`}>{WEEKDAYS[i]}</span>
                <span className={`relative grid h-5 w-5 place-items-center rounded-[3px] border-[1.5px] ${isToday ? 'border-blue bg-blue-soft' : 'border-pencil/35'}`}>
                  {state === 'done' && (
                    <span className="absolute -left-0.5 -top-2">
                      <Tick size={22} tone="blue" />
                    </span>
                  )}
                  {state === 'joker' && <Cards size={13} weight="fill" className="text-gold" aria-hidden />}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-pencil">
          <span>{streak === 0 ? t('streakStart') : played ? t('streakDay', { n: streak }) : t('streakKeep', { n: streak })}</span>
          {profile.jokers > 0 && (
            <span className="flex items-center gap-1 font-semibold text-gold" title={t('jokerHelp')}>
              <Cards size={15} weight="fill" aria-hidden /> {t('jokerCount', { n: profile.jokers })}
            </span>
          )}
        </p>
      </div>
    </section>
  );
}
