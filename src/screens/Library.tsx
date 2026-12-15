import { CollectionCard } from '../looks/CollectionCard';
import { ChallengeCard } from '../looks/ChallengeCard';
import { CHALLENGES } from '../engine/challenge';
import { useStore } from '../store/useStore';
import { navigate } from '../lib/router';
import { useT } from '../lib/i18n';
import { PageHeader } from '../components/ui';
import { buildLevels } from '../engine/levels';
import { memoryState } from '../engine/srs';
import { useMemo } from 'react';
import { WordBrowser } from './CollectionView';

export function Library() {
  const t = useT();
  const collections = useStore((s) => s.collections);
  const words = useStore((s) => s.words);
  const progress = useStore((s) => s.progress);
  const challenges = useStore((s) => s.challenges);
  const levelProgress = useStore((s) => s.levels);
  const passed = CHALLENGES.filter((_, i) => challenges[i]?.passed).length;
  const all = useMemo(() => Object.values(words).flat(), [words]);

  return (
    <div className="space-y-8">
      <PageHeader title={t('library')} />
      {/* Finds a word in any list; results appear once something is typed. */}
      <WordBrowser words={all} mixed />
      <section className="grid gap-4 sm:grid-cols-2">
        {collections.map((c, i) => {
          const list = words[c.id] ?? [];
          return (
            <CollectionCard
              key={c.id}
              c={c}
              index={i}
              words={list.length}
              levels={buildLevels(c.id, list).length}
              passed={Object.values(levelProgress).filter((l) => l.bossPassed && l.key.startsWith(`${c.id}:`)).length}
              learned={list.filter((w) => progress[w.id]?.encounters).length}
              mastered={list.filter((w) => memoryState(progress[w.id]) === 'mastered').length}
              onOpen={() => navigate(`/c/${encodeURIComponent(c.id)}`)}
            />
          );
        })}
      </section>
      <section>
        <ChallengeCard passed={passed} total={CHALLENGES.length} onOpen={() => navigate('/mutprobe')} />
      </section>

    </div>
  );
}
