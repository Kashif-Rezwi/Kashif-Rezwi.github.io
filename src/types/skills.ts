import type { TechIconName } from '@/components/icons/TechIcon';

export interface TechItem {
  name: string;
  color?: string;
  colorLight?: string;
  icon?: TechIconName;
  identified?: boolean;
}

export interface TechGroup {
  category: string;
  items: TechItem[];
}

export type SoftSkill = { name: string; icon: 'target' | 'users' | 'message' | 'bulb' | 'arrows' | 'list' };
