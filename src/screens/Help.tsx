// "How it works": the rules of the game in plain words. Text lives in strings.ts (help_*).
import { STAGES } from '../engine/levels';
import { useT } from '../lib/i18n';
import { PageHeader } from '../components/ui';
import { navigate } from '../lib/router';
import type { StringKey } from '../i18n/strings';

const SECTIONS = ['levels', 'boss', 'review', 'mutprobe', 'daily', 'xp', 'streak', 'klasse', 'grades', 'articles', 'verbs'] as const;

export function HelpPage() {
  const t = useT();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={t('help')} subtitle={t('helpLead')} back={() => (window.history.length > 1 ? window.history.back() : navigate('/'))} />
      <div className="space-y-4 pb-4">
        {SECTIONS.map((s) => (
          <section key={s} className="card p-5">
            <h2 className="text-lg font-semibold">{t(`help_${s}_h` as StringKey)}</h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-pencil">{t(`help_${s}_p` as StringKey)}</p>
            {s === 'levels' && (
              <ol className="mt-3 space-y-1.5 text-[15px]">
                {STAGES.map((st, i) => (
                  <li key={st.id} className="flex gap-3">
                    <span className="hand w-5 shrink-0 text-xl font-bold leading-snug text-blue">{i + 1}</span>
                    <span>
                      <span className="font-semibold">{t(`stage_${st.id}` as StringKey)}</span>
                      <span className="text-pencil">. {t(`stageDesc_${st.id}` as StringKey)}</span>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
