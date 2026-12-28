import type { TechIconName } from '@/components/icons/TechIcon';

export interface SkillNote {
  note: string;
  noteEmphasis: string;
}

interface TechItem extends SkillNote {
  name: string;
  color: string;
  colorLight?: string;
  icon: TechIconName;
}

export interface TechGroup {
  category: string;
  items: TechItem[];
}
