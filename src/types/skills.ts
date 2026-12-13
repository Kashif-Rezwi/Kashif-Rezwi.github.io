export interface TechItem {
  name: string;
  color?: string;
  colorLight?: string;
  icon?: string;
  identified?: boolean;
  iconPlate?: 'dark';
}

export interface TechGroup {
  category: string;
  items: TechItem[];
}
