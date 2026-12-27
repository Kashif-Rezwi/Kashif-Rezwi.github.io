import type { TechIconName } from '@/components/icons/TechIcon';
import type { TechGroup } from '@/types/skills';

export type SpareBucket = 'frontend' | 'backend-data' | 'tooling';

export const SPARE_FILTERS: readonly { id: SpareBucket; label: string }[] = [
  { id: 'frontend', label: 'Frontend' },
  { id: 'backend-data', label: 'Backend & Data' },
  { id: 'tooling', label: 'Tooling' },
];

export interface SpareKeycapData {
  id: string;
  keyLabel: string;
  name: string;
  category: string;
  bucket: SpareBucket;
  icon: TechIconName;
  brand: string;
  brandLight: string;
  usedIn: string;
}

// Complete 26-letter A–Z QWERTY mapping across all tech-logo skills
// (10 Core Stack keys match the 3D Headless MacBook; 16 remaining keys occupy the other letters).
const SKILL_KEY_LABELS: Record<string, string> = {
  // Core Stack (10)
  React: 'R',
  'Next.js': 'N',
  JavaScript: 'J',
  TypeScript: 'T',
  'Node.js': 'O',
  Express: 'E',
  MongoDB: 'M',
  ClickHouse: 'C',
  Git: 'G',
  Docker: 'D',
  // Additional Stack (16)
  Python: 'P',
  HTML: 'H',
  CSS: 'S',
  'Tailwind CSS': 'W',
  Redux: 'X',
  'React Query': 'Q',
  'React Flow': 'F',
  NestJS: 'K',
  PostgreSQL: 'L',
  Prisma: 'I',
  Redis: 'Z',
  BullMQ: 'B',
  RabbitMQ: 'U',
  Vitest: 'V',
  'React Testing Library': 'Y',
  'GitHub Actions': 'A',
};

// Recognizable technology brand logos (excludes generic concept icons and Vercel AI SDK).
const TECH_LOGO_ICONS = new Set<TechIconName>([
  'typescript',
  'javascript',
  'html5',
  'css',
  'react',
  'nextdotjs',
  'tailwindcss',
  'redux',
  'reactquery',
  'react-flow',
  'nodedotjs',
  'express',
  'nestjs',
  'mongodb',
  'postgresql',
  'prisma',
  'redis',
  'clickhouse',
  'bullmq',
  'rabbitmq',
  'vitest',
  'testinglibrary',
  'git',
  'githubactions',
  'docker',
  'python',
]);

const CATEGORY_TO_BUCKET: Record<string, SpareBucket> = {
  'Frontend & UI': 'frontend',
  'Backend & APIs': 'backend-data',
  'Data & Storage': 'backend-data',
  'Async & Messaging': 'backend-data',
  'Testing & Delivery': 'tooling',
};

// Verified provenance mapped strictly from src/data/experience.ts and src/content/work/*.md.
const USAGE_CONTEXT: Record<string, string> = {
  TypeScript: 'Brand Exponents (Swipe One / Swipe Pages), Code Review Agent & LingoAgent (personal)',
  JavaScript: 'Brand Exponents & Nexus Software Solutions (UBMe)',
  HTML: 'Swipe Pages template library & Interactive Lessons (personal)',
  CSS: 'Swipe Pages responsive builder controls & Nanodes (personal)',
  React: 'Brand Exponents (Swipe One / Swipe Pages), UBMe & Server Active Indicator (personal)',
  'Next.js': 'Brand Exponents, Code Review Agent, Perplexity Clone & LingoAgent (personal)',
  'Tailwind CSS': 'Brand Exponents (Swipe One / Swipe Pages) & Better DEV (personal)',
  Redux: 'Brand Exponents & Nexus Software Solutions (UBMe)',
  'React Query': 'Brand Exponents pagination, Perplexity Clone & Better DEV (personal)',
  'React Flow': 'Brand Exponents (Swipe One guided workflow builder)',
  'Node.js': 'Brand Exponents (Swipe One workflow analytics & Swipe Pages APIs)',
  Express: 'Brand Exponents (Swipe One / Swipe Pages backend services)',
  NestJS: 'Code Review Agent, Perplexity Clone, Better DEV & LingoAgent (personal)',
  MongoDB: 'Brand Exponents (Swipe One workflow-template schema & Swipe Pages)',
  PostgreSQL: 'Code Review Agent, Perplexity Clone, Better DEV & LingoAgent (personal)',
  Prisma: 'Code Review Agent, Perplexity Clone & LingoAgent (personal)',
  Redis: 'Brand Exponents & Code Review Agent queues (personal)',
  ClickHouse: 'Brand Exponents (Swipe One workflow analytics database layer)',
  BullMQ: 'Code Review Agent parallel review queues (personal)',
  RabbitMQ: 'Brand Exponents (Swipe One / Swipe Pages)',
  Vitest: 'Server Active Indicator unit tests (personal)',
  'React Testing Library': 'Frontend component and UI verification',
  Git: 'Version control across professional and personal repositories',
  'GitHub Actions': 'Brand Exponents & Server Active Indicator CI (personal)',
  Docker: 'Brand Exponents & Perplexity Clone Compose stack (personal)',
  Python: 'Interactive Lessons verification tooling (personal)',
};

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function spareKeycaps(groups: readonly TechGroup[]): SpareKeycapData[] {
  const result: SpareKeycapData[] = [];
  for (const group of groups) {
    const bucket = CATEGORY_TO_BUCKET[group.category] ?? 'tooling';
    for (const item of group.items) {
      if (!item.icon || !TECH_LOGO_ICONS.has(item.icon)) continue;
      const brandLight = item.color ?? '#58a6ff';
      const brand = item.colorLight ?? item.color ?? '#89b4ff';
      result.push({
        id: slugify(item.name),
        keyLabel: SKILL_KEY_LABELS[item.name] ?? item.name[0].toUpperCase(),
        name: item.name,
        category: group.category,
        bucket,
        icon: item.icon,
        brand,
        brandLight,
        usedIn: USAGE_CONTEXT[item.name] ?? group.category,
      });
    }
  }
  return result;
}
