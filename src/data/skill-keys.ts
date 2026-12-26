import type { TechGroup } from '@/types/skills';

const core = [
  'react', 'nextdotjs', 'javascript', 'typescript', 'nodedotjs', 'express',
  'mongodb', 'clickhouse', 'python', 'git', 'docker',
] as const;

export type KeyId = (typeof core)[number];

export type DeckKey = {
  id: KeyId;
  letter: string;
  name: string;
  brand: string;
  brandLight: string;
};

export function deckKeys(groups: readonly TechGroup[]): DeckKey[] {
  const badges = groups.flatMap((group) => group.items);
  return core.map((id) => {
    const badge = badges.find((entry) => entry.icon === id);
    if (!badge?.color) throw new Error(`Missing Skills badge or brand color for ${id}`);
    return {
      id,
      // Next.js occupies N on the physical keyboard; Node.js takes O.
      letter: id === 'nodedotjs' ? 'O' : badge.name[0].toUpperCase(),
      name: badge.name,
      brand: badge.colorLight ?? badge.color,
      brandLight: badge.color,
    };
  });
}
