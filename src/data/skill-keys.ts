import type { TechGroup } from '@/types/skills';

const CORE_KEYS = [
  ['react', 'R'],
  ['nextdotjs', 'N'],
  ['javascript', 'J'],
  ['typescript', 'T'],
  ['tailwindcss', 'W'],
  ['reactquery', 'Q'],
  ['redux', 'X'],
  ['nodedotjs', 'O'],
  ['express', 'E'],
  ['rest', '8'],
  ['mongodb', 'M'],
  ['redis', 'Z'],
  ['clickhouse', 'C'],
  ['testinglibrary', 'Y'],
  ['git', 'G'],
  ['docker', 'D'],
] as const;

export type KeyId = (typeof CORE_KEYS)[number][0];

export type DeckKey = {
  id: KeyId;
  letter: string;
  name: string;
  brand: string;
  brandLight: string;
};

export function deckKeys(groups: readonly TechGroup[]): DeckKey[] {
  const badges = groups.flatMap((group) => group.items);
  return CORE_KEYS.map(([id, letter]) => {
    const badge = badges.find((entry) => entry.icon === id);
    if (!badge?.color) throw new Error(`Missing Skills badge or brand color for ${id}`);
    return {
      id,
      letter,
      name: badge.name,
      brand: badge.colorLight ?? badge.color,
      brandLight: badge.color,
    };
  });
}
