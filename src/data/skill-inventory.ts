import type { TechIconName } from '@/components/icons/TechIcon';
import type { SkillNote } from '@/types/skills';

export type SpareBucket = 'frontend' | 'backend-data' | 'genai' | 'tooling';

export const SPARE_FILTERS: readonly { id: SpareBucket; label: string }[] = [
  { id: 'frontend', label: 'Frontend' },
  { id: 'backend-data', label: 'Backend & Data' },
  { id: 'genai', label: 'Gen AI' },
  { id: 'tooling', label: 'Tooling' },
];

export interface SkillEntry extends SkillNote {
  id: string;
  keyLabel?: string;
  name: string;
  bucket: SpareBucket;
  icon: TechIconName;
  brand: string;
  brandLight: string;
}

export type SpareKeycapData = SkillEntry & { keyLabel: string };

/** The kit is the keyed subset of the same directory, not a second serialized catalogue. */
export function spareKeycaps(inventory: readonly SkillEntry[]): SpareKeycapData[] {
  return inventory.filter((entry): entry is SpareKeycapData => entry.keyLabel !== undefined);
}
