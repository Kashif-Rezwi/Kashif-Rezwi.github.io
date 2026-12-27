import type { TechIconName } from '@/components/icons/TechIcon';

export type SpareBucket = 'frontend' | 'backend-data' | 'genai' | 'tooling';

export const SPARE_FILTERS: readonly { id: SpareBucket; label: string }[] = [
  { id: 'frontend', label: 'Frontend' },
  { id: 'backend-data', label: 'Backend & Data' },
  { id: 'genai', label: 'Gen AI' },
  { id: 'tooling', label: 'Tooling' },
];

export type SkillUsage = { example: string; context: string; project?: string };

export interface SkillEntry {
  id: string;
  keyLabel?: string;
  name: string;
  category: string;
  bucket: SpareBucket;
  icon: TechIconName;
  brand: string;
  brandLight: string;
  usage?: SkillUsage;
}

export type SpareKeycapData = SkillEntry & { keyLabel: string };

/** The kit is the keyed subset of the same directory, not a second serialized catalogue. */
export function spareKeycaps(inventory: readonly SkillEntry[]): SpareKeycapData[] {
  return inventory.filter((entry): entry is SpareKeycapData => entry.keyLabel !== undefined);
}
