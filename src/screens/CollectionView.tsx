import { CheckSquare, Crown, Lock, MagnifyingGlass, Play, SealCheck, Sparkle, Square } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import type { Word } from '../types';
import { useStore, wordsOf } from '../store/useStore';
import { navigate } from '../lib/router';
import { useT } from '../lib/i18n';
import { usePaid } from '../lib/premium';
import { PageHeader, StateBadge, GermanWord, Empty } from '../components/ui';
import { buildLevels, isLevelUnlocked, levelNeedsPremium, STAGES, checkMastery, LEVEL_SIZE } from '../engine/levels';
import { memoryState } from '../engine/srs';
import { fullMeaning } from '../engine/questions';
import { ladderPlay } from '../play/configs';

export function CollectionView({ collectionId }: { collectionId: string }) {
  const t = useT();
  const collection = useStore((s) => s.collections.find((c) => c.id === collectionId));
  const words = useStore((s) => wordsOf(s.words, collectionId));
  const progress = useStore((s) => s.progress);
  const levelProgress = useStore((s) => s.levels);
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const startPlay = useStore((s) => s.startPlay);
  const [tab, setTab] = useState<'levels' | 'words'>('levels');
  const [selecting, setSelecting] = useState(false);
  const paid = usePaid();
  const order = useStore((s) => s.settings.levelOrder);

  const levels = useMemo(() => buildLevels(collectionId, words ?? []), [collectionId, words]);
  if (!collection) {
    return (
      <div>
        <PageHeader title="—" back={() => navigate('/library')} />
        <Empty>Collection not found.</Empty>
      </div>
    );
  }

  const selected = new Set(settings.selectedLevels);
  const toggleSelected = (key: string) => {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    updateSettings({ selectedLevels: [...next] });
  };
  const practiceSelected = () => {
    const ws = levels.filter((l) => selected.has(l.key) && !levelNeedsPremium(l.index, paid)).flatMap((l) => l.words);
    if (!ws.length) return;
    const pick = [...ws].sort((a, b) => (progress[a.id]?.strength ?? 0) - (progress[b.id]?.strength ?? 0)).slice(0, settings.reviewSize);
    startPlay(ladderPlay(`${collection.name}: ${t('practiceSelected')}`, pick, `/c/${encodeURIComponent(collectionId)}`));
    navigate('/play');
  };

  return (
    <div>
      <PageHeader
        title={collection.name}
        back={() => navigate('/library')}
        subtitle={collection.description}
      />
      <p className="mb-3 text-[15px] text-pencil">
        {t('levelsPassedOf', { n: levels.filter((l) => levelProgress[l.key]?.bossPassed).length, total: levels.length })} · {t('wordsLearnedOf', { n: (words ?? []).filter((w) => progress[w.id]?.encounters).length, total: words?.length ?? 0 })}
      </p>
      <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-3">
        {(['levels', 'words'] as const).map((k) => (
          <button key={k} onClick={() => setTab(k)} className={`relative whitespace-nowrap px-1 py-1.5 text-[15px] font-semibold ${tab === k ? 'text-ink after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[3px] after:rounded-full after:bg-blue' : 'text-pencil hover:text-ink'}`}>
            {k === 'levels' ? `${levels.length} ${t('levels')}` : `${words?.length ?? 0} ${t('words')}`}
          </button>
        ))}
        {tab === 'levels' && (
          <div className="ml-auto flex gap-2">
            {selecting && selected.size > 0 && (
              <button className="btn-primary whitespace-nowrap !px-3 !py-1.5 text-sm" onClick={practiceSelected}>
                <Play size={16} weight="fill" /> {t('practiceSelected')} ({[...selected].filter((k) => k.startsWith(`${collectionId}:`)).length})
              </button>
            )}
            <button className="btn-ghost whitespace-nowrap !px-3 !py-1.5 text-sm" onClick={() => setSelecting((s) => !s)}>
              {selecting ? <CheckSquare size={18} weight="fill" /> : <Square size={18} weight="bold" />} {t('practiceSelected')}
            </button>
          </div>
        )}
      </div>

      {tab === 'levels' ? (
        levels.length === 0 ? (
          <Empty>{t('importHelp')}</Empty>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {levels.map((l) => {
              const lp = levelProgress[l.key];
              const unlocked = isLevelUnlocked(levels, l.index, levelProgress, paid, order);
              const premium = levelNeedsPremium(l.index, paid);
              const mastered = lp?.mastered || (lp?.bossPassed && checkMastery(l, lp, progress).mastered);
              const states = l.words.map((w) => memoryState(progress[w.id]));
              const strong = states.filter((s) => s === 'strong' || s === 'mastered').length;
              const isSel = selected.has(l.key);
              return (
                <button
                  key={l.key}
                  onClick={() => (selecting ? !premium && toggleSelected(l.key) : navigate(`/c/${encodeURIComponent(collectionId)}/l/${l.index}`))}
                  className={`card relative p-4 text-left transition ${premium ? 'opacity-60 hover:border-pencil' : unlocked || selecting ? 'hover:border-pencil' : 'opacity-50 hover:border-pencil'} ${isSel && selecting ? '!border-blue ring-1 ring-blue' : ''} ${lp?.bossPassed && !premium && !(isSel && selecting) ? (mastered ? '!border-gold/60 bg-gold-soft/40' : '!border-ok/60 bg-ok-soft/50') : ''}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="text-sm font-medium text-pencil">{t('level')}</div>
                    {premium ? (
                      <span className="flex items-center gap-1 text-sm font-semibold text-gold">
                        <Sparkle size={16} weight="fill" aria-hidden /> {t('premium')}
                      </span>
                    ) : selecting ? (
                      <span className={isSel ? 'text-blue' : 'text-pencil'}>{isSel ? <CheckSquare size={20} weight="fill" /> : <Square size={20} weight="bold" />}</span>
                    ) : mastered ? (
                      <span className="flex items-center gap-1 text-sm font-semibold text-gold">
                        <Crown size={18} weight="fill" aria-hidden /> {t('levelMastered')}
                      </span>
                    ) : lp?.bossPassed ? (
                      <span className="flex items-center gap-1 text-sm font-semibold text-ok">
                        <SealCheck size={18} weight="fill" aria-hidden /> {t('levelPassed')}
                      </span>
                    ) : !unlocked ? (
                      <Lock size={18} weight="bold" className="text-pencil" aria-label={t('locked')} />
                    ) : null}
                  </div>
                  <div className="hand text-[34px] font-bold leading-none text-blue">{l.index + 1}</div>
                  <div className="mt-1 break-words text-sm text-pencil">{l.words.slice(0, 3).map((w) => w.lemma).join(', ')}…</div>
                  <div className="mt-3 flex gap-1">
                    {STAGES.map((s) => (
                      <span key={s.id} className={`h-1.5 flex-1 rounded-full ${lp?.stages[s.id]?.done ? (s.id === 'boss' ? 'bg-pen' : 'bg-blue') : 'bg-line'}`} />
                    ))}
                  </div>
                  <div className="mt-2 text-sm text-pencil">
                    {strong}/{l.words.length} {t('state_strong').toLowerCase()}
                  </div>
                </button>
              );
            })}
          </div>
        )
      ) : (
        <WordBrowser words={words ?? []} />
      )}
    </div>
  );
}

/** Searchable word list. `mixed` is for several lists at once: rows then name their list. */
export function WordBrowser({ words, mixed }: { words: Word[]; mixed?: boolean }) {
  const t = useT();
  const progress = useStore((s) => s.progress);
  const lang = useStore((s) => s.settings.meaningLang);
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(100);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    const sorted = mixed ? words : [...words].sort((a, b) => a.order - b.order);
    // Several lists: nothing is shown until the learner types, so the page stays short.
    if (mixed && !s) return [];
    return s ? sorted.filter((w) => w.de.toLowerCase().includes(s) || w.en.toLowerCase().includes(s)) : sorted;
  }, [words, q]);

  return (
    <div>
      <div className="relative mb-4">
        <MagnifyingGlass size={18} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-pencil" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} className="input !pl-10" type="search" />
      </div>
      {(!mixed || q.trim()) && (
        <div className="card divide-y divide-line overflow-hidden">
          {filtered.slice(0, limit).map((w) => (
            <div key={w.id} className="flex items-center gap-3 px-4 py-3">
              <span className={`hand shrink-0 text-lg text-pencil ${mixed ? 'w-16' : 'w-10'}`}>
                {mixed && `${w.collectionId.toUpperCase().slice(0, 2)} `}L{Math.floor(w.order / LEVEL_SIZE) + 1}
              </span>
              <div className="min-w-0 flex-1">
                <GermanWord de={w.de} article={w.article} className="font-semibold" />
                <div className="text-sm text-pencil">{fullMeaning(w, lang)}</div>
              </div>
              <StateBadge state={memoryState(progress[w.id])} />
            </div>
          ))}
          {filtered.length === 0 && (!mixed || q.trim()) && <div className="p-6 text-center text-[15px] text-pencil">{t('noMatches')}</div>}
        </div>
      )}
      {filtered.length > limit && (
        <button className="btn-ghost mt-3 w-full" onClick={() => setLimit((l) => l + 200)}>
          {t('showMore', { n: Math.min(200, filtered.length - limit) })}
        </button>
      )}
    </div>
  );
}
