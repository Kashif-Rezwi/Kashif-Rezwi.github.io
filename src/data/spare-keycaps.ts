import type { TechGroup } from '@/types/skills';
import type { SkillEntry, SpareBucket } from '@/data/skill-inventory';

// Complete 35-key mapping: all 26 A–Z QWERTY letters + number-row keys 1–9
// (16 Core Stack matching the 3D Headless MacBook + 19 remaining skills).
const SKILL_KEY_LABELS: Record<string, string> = {
  // Core Stack (16 — matching Headless MacBook mounted skill keycaps)
  React: 'R',
  'Next.js': 'N',
  JavaScript: 'J',
  TypeScript: 'T',
  'Tailwind CSS': 'W',
  Redux: 'X',
  'React Query': 'Q',
  'Node.js': 'O',
  Express: 'E',
  'REST APIs': '8',
  MongoDB: 'M',
  Redis: 'Z',
  ClickHouse: 'C',
  'React Testing Library': 'Y',
  Git: 'G',
  Docker: 'D',
  // Additional Tech Stack (11)
  Python: 'P',
  HTML: 'H',
  CSS: 'S',
  'React Flow': 'F',
  NestJS: 'K',
  PostgreSQL: 'L',
  Prisma: 'I',
  BullMQ: 'B',
  RabbitMQ: 'U',
  Vitest: 'V',
  'GitHub Actions': 'A',
  // Gen AI Stack (7 — number row 1–7)
  'LLM Inference': '1',
  'AI Agents': '2',
  RAG: '3',
  'Tool Calling': '4',
  'Prompt Engineering': '5',
  'Context Management': '6',
  MCP: '7',
  // Additional networking
  WebSockets: '9',
};

const CATEGORY_TO_BUCKET: Record<string, SpareBucket> = {
  'Frontend & UI': 'frontend',
  'Backend & APIs': 'backend-data',
  'Data & Storage': 'backend-data',
  'Async & Messaging': 'backend-data',
  'AI Applications': 'genai',
  'Testing & Delivery': 'tooling',
};

// Stable name IDs keep the original cap placements and shortcuts intact.
export function skillInventory(groups: readonly TechGroup[]): SkillEntry[] {
  return groups.flatMap((group) => group.items.map((item) => ({
    id: item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    keyLabel: SKILL_KEY_LABELS[item.name],
    name: item.name,
    bucket: CATEGORY_TO_BUCKET[group.category] ?? 'tooling',
    icon: item.icon,
    brand: item.colorLight ?? item.color,
    brandLight: item.color,
    note: item.note,
    noteEmphasis: item.noteEmphasis,
  })));
}
