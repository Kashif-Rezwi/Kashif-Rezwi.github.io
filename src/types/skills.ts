import type { TechIconName } from '@/components/icons/TechIcon';

interface TechItem {
  name: string;
  color: string;
  colorLight?: string;
  icon: TechIconName;
}

export interface TechGroup {
  category: string;
  items: TechItem[];
}
