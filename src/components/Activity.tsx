// Two small charts for the progress section: practice per day over the last
// weeks, and how many words come up for review in the next seven days.
import { useStore } from '../store/useStore';
import { useT } from '../lib/i18n';
import { localDay, reviewForecast, shiftDay, weekOf } from '../engine/stats';
import { WEEKDAYS } from './DayCard';

const WEEKS = 15;

export function Activity() {
  const t = useT();
  const profile = useStore((s) => s.profile);
  const progress = useStore((s) => s.progress);
  const goal = useStore((s) => s.settings.dailyGoal);
  const now = Date.now();
  const today = localDay(now);
  const practised = new Set(profile.practiceDays);
  const frozen = new Set(profile.frozenDays);
  // Oldest week first; each column is Monday to Sunday.
  const weeks = Array.from({ length: WEEKS }, (_, i) => weekOf(shiftDay(now, -7 * (WEEKS - 1 - i))));
  const tone = (day: string) => {
    if (day > today) return 'border border-dashed border-line';
    if (frozen.has(day)) return 'bg-gold/60';
    if ((profile.days[day] ?? 0) >= goal) return 'bg-blue';
    return practised.has(day) ? 'bg-blue/40' : 'bg-line/70';
  };
  const forecast = reviewForecast(progress, now);
  const max = Math.max(1, ...forecast);
  const todayIdx = (new Date(now).getDay() + 6) % 7;

  return (
    <div className="space-y-6">
      <section>
        <h3 className="mb-2 font-semibold">{t('activity')}</h3>
        <div className="flex max-w-[21rem] gap-[3px]" role="img" aria-label={t('activityLabel', { n: profile.practiceDays.length })}>
          {weeks.map((week) => (
            <div key={week[0]} className="flex flex-1 flex-col gap-[3px]">
              {week.map((day) => (
                <span key={day} className={`aspect-square w-full rounded-[2px] ${tone(day)} ${day === today ? 'ring-1 ring-ink/50 ring-offset-1 ring-offset-sheet' : ''}`} />
              ))}
            </div>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-pencil" aria-hidden>
          <Key cls="bg-blue/40" label={t('keyPractised')} />
          <Key cls="bg-blue" label={t('goalReached')} />
          <Key cls="bg-gold/60" label="Joker" />
        </div>
        <p className="mt-2 text-sm text-pencil">{t('jokerHelp')}</p>
      </section>

      <section>
        <h3 className="mb-2 font-semibold">{t('upcoming')}</h3>
        <ol className="grid h-24 grid-cols-7 items-end gap-2">
          {forecast.map((n, i) => (
            <li key={i} className="flex h-full flex-col items-center justify-end gap-1">
              <span className={`text-xs ${n ? 'font-semibold text-ink' : 'text-pencil'}`}>{n}</span>
              <span className={`w-full rounded-t-[3px] ${i === 0 ? 'bg-blue' : 'bg-blue/40'}`} style={{ height: `${n ? Math.max(6, (n / max) * 100) : 2}%` }} />
              <span className={`text-xs ${i === 0 ? 'font-semibold text-ink' : 'text-pencil'}`}>{WEEKDAYS[(todayIdx + i) % 7]}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function Key({ cls, label }: { cls: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 rounded-[2px] ${cls}`} /> {label}
    </span>
  );
}
