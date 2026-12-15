// What is new today: the Tagesquiz (ten words, the same for everyone) and
// the word of the day. Both come from the date, see src/engine/daily.ts.
import { useMemo, useState } from 'react';
import { ShareNetwork, SpeakerHigh } from '@phosphor-icons/react';
import { useStore } from '../store/useStore';
import { useT } from '../lib/i18n';
import { navigate } from '../lib/router';
import { localDay } from '../engine/stats';
import { quizShare, quizWords, wordOfDay } from '../engine/daily';
import { fullMeaning } from '../engine/questions';
import { quizPlay } from '../play/configs';
import { speak } from '../play/speak';
import { GermanWord } from './ui';
import { Cross, Tick } from './marks';

/** Share through the device's share sheet, or copy when there is none. Returns true when the text was copied. */
export async function shareText(text: string): Promise<boolean> {
  try {
    if (navigator.share) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Share sheet dismissed.
  }
  return false;
}

export const appUrl = () => `${location.origin}${location.pathname}`;

/** One box per question: a tick or a cross, in the order asked. */
export function QuizMarks({ marks }: { marks: string }) {
  const t = useT();
  const right = [...marks].filter((c) => c === '1').length;
  return (
    <ol className="flex flex-wrap gap-1" aria-label={t('quizScore', { n: right, total: marks.length })}>
      {[...marks].map((c, i) => (
        <li key={i} className={`grid h-5 w-5 place-items-center rounded-[3px] border ${c === '1' ? 'border-ok/40 bg-ok-soft' : 'border-pen/40 bg-pen-soft'}`} aria-hidden>
          {c === '1' ? <Tick size={16} /> : <Cross size={12} />}
        </li>
      ))}
    </ol>
  );
}

export function QuizCard() {
  const t = useT();
  const words = useStore((s) => s.words);
  const quiz = useStore((s) => s.profile.quiz);
  const lang = useStore((s) => s.settings.uiLang);
  const startPlay = useStore((s) => s.startPlay);
  const [copied, setCopied] = useState(false);
  const today = localDay(Date.now());
  const list = useMemo(() => quizWords(words, today), [words, today]);
  if (!list.length) return null;
  const done = quiz?.day === today ? quiz : null;
  const play = () => {
    startPlay(quizPlay(list, today));
    navigate('/play');
  };

  return (
    <section className="card p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="hand text-[26px] font-bold leading-none text-blue">Tagesquiz</h2>
        <span className="text-sm text-pencil">{new Date().toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
      </div>
      {done ? (
        <>
          <div className="mt-3 flex items-center justify-between gap-3">
            <QuizMarks marks={done.marks} />
            <span className="hand whitespace-nowrap text-2xl font-bold text-ink">
              {[...done.marks].filter((c) => c === '1').length}/{done.marks.length}
            </span>
          </div>
          <p className="mt-2 text-sm text-pencil">{t('quizDone')}</p>
          <div className="mt-3 flex gap-2">
            <button className="btn-ghost flex-1 whitespace-nowrap !px-3" onClick={async () => setCopied(await shareText(quizShare(today, done.marks, appUrl())))}>
              <ShareNetwork size={18} weight="bold" aria-hidden /> {copied ? t('copied') : t('shareResult')}
            </button>
            <button className="btn-ghost whitespace-nowrap !px-3" onClick={play}>
              {t('quizPlayPractice')}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-2 text-[15px] text-pencil">{t('quizIntro', { n: list.length })}</p>
          <button className="btn-ghost mt-3 w-full" onClick={play}>
            {t('quizStart')}
          </button>
        </>
      )}
    </section>
  );
}

export function WordOfDay() {
  const t = useT();
  const words = useStore((s) => s.words);
  const lang = useStore((s) => s.settings.meaningLang);
  const today = localDay(Date.now());
  const w = useMemo(() => wordOfDay(words, today), [words, today]);
  if (!w) return null;
  return (
    <section className="card p-4 sm:p-5">
      <h2 className="text-sm font-semibold text-pencil">Wort des Tages</h2>
      <div className="mt-1 flex items-center gap-1">
        <GermanWord de={w.de} article={w.article} className="min-w-0 text-[24px] font-bold leading-tight tracking-tight" />
        <button onClick={() => speak(w.de)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-pencil hover:bg-ink/5 hover:text-ink" aria-label={t('pronounce')}>
          <SpeakerHigh size={19} weight="bold" />
        </button>
      </div>
      <p className="mt-0.5 text-[15px]">
        {fullMeaning(w, lang)} <span className="hand ml-1 text-lg text-pencil">{t(`pos_${w.pos}`)}</span>
      </p>
    </section>
  );
}
