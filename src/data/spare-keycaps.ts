import type { TechIconName } from '@/components/icons/TechIcon';
import type { TechGroup } from '@/types/skills';

export type SpareBucket = 'frontend' | 'backend-data' | 'genai' | 'tooling';

export const SPARE_FILTERS: readonly { id: SpareBucket; label: string }[] = [
  { id: 'frontend', label: 'Frontend' },
  { id: 'backend-data', label: 'Backend & Data' },
  { id: 'genai', label: 'Gen AI' },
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

// Complete 33-key mapping: all 26 A–Z QWERTY letters (10 Core Stack matching the 3D Headless MacBook
// + 16 remaining tech skills) plus number-row keys 1–7 for verified Gen AI capabilities.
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
  // Additional Tech Stack (16)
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
  // Gen AI Stack (7 — number row 1–7)
  'LLM Inference': '1',
  'AI Agents': '2',
  RAG: '3',
  'Tool Calling': '4',
  'Prompt Engineering': '5',
  'Context Management': '6',
  MCP: '7',
};

const SKILL_DISPLAY_NAMES: Record<string, string> = {
  'Context Management': 'Context Mgmt',
};

// Recognizable technology brand logos + custom backlit Gen AI marks (excludes generic backend/Vercel icons).
const KEYCAP_ICONS = new Set<TechIconName>([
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
  'llm',
  'ai-agents',
  'rag',
  'tool-calling',
  'prompt-eng',
  'context',
  'mcp',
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
  'AI Applications': 'genai',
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
  'LLM Inference': 'Brand Exponents (Swipe One / Swipe Genie), Code Review Agent, Perplexity Clone, Better DEV & LingoAgent (personal)',
  'AI Agents': 'Code Review Agent (multi-agent PR pipeline), LingoAgent (7-step sandboxed agent) & Swipe One AI assistant',
  RAG: 'Code Review Agent (pgvector embeddings over coding standards) & Perplexity Clone (personal)',
  'Tool Calling': 'Brand Exponents, Better DEV (Zod tools & web search), Code Review Agent (ESLint tool) & LingoAgent (personal)',
  'Prompt Engineering': 'Code Review Agent, Perplexity Clone, Better DEV, Swipe One & Interactive Lessons versioned prompt cards',
  'Context Management': 'Better DEV (token budgets & image caps), Perplexity Clone (3-turn window) & Swipe Genie',
  MCP: 'LingoAgent runtime Lingo.dev MCP server integration (personal)',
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
      if (!item.icon || !KEYCAP_ICONS.has(item.icon)) continue;
      const brandLight = item.color ?? '#58a6ff';
      const brand = item.colorLight ?? item.color ?? '#89b4ff';
      const displayName = SKILL_DISPLAY_NAMES[item.name] ?? item.name;
      result.push({
        id: slugify(item.name),
        keyLabel: SKILL_KEY_LABELS[item.name] ?? item.name[0].toUpperCase(),
        name: displayName,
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
