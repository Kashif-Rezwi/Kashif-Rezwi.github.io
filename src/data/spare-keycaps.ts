import type { TechGroup } from '@/types/skills';
import type { SkillEntry, SkillUsage, SpareBucket } from '@/data/skill-inventory';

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

const CATEGORY_TO_BUCKET: Record<string, SpareBucket> = {
  'Frontend & UI': 'frontend',
  'Backend & APIs': 'backend-data',
  'Data & Storage': 'backend-data',
  'Async & Messaging': 'backend-data',
  'AI Applications': 'genai',
  'Testing & Delivery': 'tooling',
};

// Examples are deliberately scoped to documented project work or employer stack usage.
// Personal-project slugs map to src/content/work/*.md; professional evidence is src/data/experience.ts.
const personal = (example: string, context: string, project: string): SkillUsage => ({ example, context: context + ' · Personal project', project });
const team = (example: string, context: string): SkillUsage => ({ example, context: context + ' · Professional team' });
const review = (example: string) => personal(example, 'Code Review Agent', 'code-review-agent');
const better = (example: string) => personal(example, 'Better DEV', 'better-dev');
const lingo = (example: string) => personal(example, 'LingoAgent', 'lingo-agent');
const perplexity = (example: string) => personal(example, 'Perplexity Clone', 'perplexity');
const indicator = (example: string) => personal(example, 'Server Active Indicator', 'server-active-indicator');
const lessons = (example: string) => personal(example, 'Interactive Lessons', 'interactive-lessons');
const usage: Partial<Record<string, SkillUsage>> = {
  TypeScript: team('CRM and campaign interfaces', 'Swipe One'),
  JavaScript: team('Client-facing application interfaces', 'UBMe'),
  HTML: team('Template library and iframe previews', 'Swipe Pages'),
  CSS: team('Breakpoint-specific builder styles', 'Swipe Pages'),
  React: team('CRM and campaign interfaces', 'Swipe One'),
  'Next.js': lingo('Dashboard for repository translation jobs'),
  'Tailwind CSS': better('AI chat interface styling'),
  Redux: team('Responsive client-facing interfaces', 'UBMe'),
  'React Query': team('Template and media pagination', 'Swipe Pages / Swipe One'),
  'React Flow': team('Guided workflow creation', 'Swipe One'),
  'Node.js': team('Workflow analytics backend', 'Swipe One'),
  Express: team('Backend services', 'Brand Exponents'),
  NestJS: lingo('API for translation jobs'),
  'REST APIs': team('Shared template library integration', 'Swipe Pages'),
  WebSockets: team('Collaborative real-time chat', 'UBMe'),
  SSE: review('Stream and replay review progress'),
  Webhooks: review('Verify and deduplicate payment events'),
  MongoDB: team('Workflow-template schema', 'Swipe One'),
  PostgreSQL: review('Persist review state and payment records'),
  Prisma: perplexity('Database persistence for the cited-answer engine'),
  Redis: review('Replay review events with Redis Streams'),
  ClickHouse: team('Workflow analytics database layer', 'Swipe One'),
  'S3-compatible storage': team('Load HTML and template-builder data', 'Swipe Pages'),
  'Background jobs': review('Run AI reviews outside the request lifecycle'),
  BullMQ: review('Queue background AI reviews'),
  RabbitMQ: team('Backend messaging stack', 'Brand Exponents'),
  'Vercel AI SDK': better('Multimodal AI chat integration'),
  'LLM Inference': perplexity('Integrate model APIs for cited answers'),
  'AI Agents': lingo('Seven-step repository translation pipeline'),
  RAG: review('Retrieve coding standards for AI reviews'),
  'Tool Calling': review('Invoke the server-side ESLint tool'),
  'Prompt Engineering': review('Inject coding standards into review prompts'),
  'Context Management': better('Token-budgeted multimodal context'),
  MCP: lingo('Integrate the Lingo.dev MCP server'),
  Vitest: indicator('Accessibility and component tests'),
  Git: lingo('Clone repositories and commit translations'),
  'GitHub Actions': indicator('Automate checks and npm releases'),
  Docker: perplexity('Run the full stack with Docker Compose'),
  Python: lessons('Repository and lesson verification tooling'),
};

// Stable name IDs keep the original cap placements and shortcuts intact.
export function skillInventory(groups: readonly TechGroup[]): SkillEntry[] {
  return groups.flatMap((group) => group.items.flatMap((item) => {
    if (!item.icon) return [];
    return [{
      id: item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      keyLabel: SKILL_KEY_LABELS[item.name],
      name: item.name,
      category: group.category,
      bucket: CATEGORY_TO_BUCKET[group.category] ?? 'tooling',
      icon: item.icon,
      brand: item.colorLight ?? item.color ?? '#89b4ff',
      brandLight: item.color ?? '#58a6ff',
      usage: usage[item.name],
    }];
  }));
}
