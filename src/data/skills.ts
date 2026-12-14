import type { SoftSkill, TechGroup } from '@/types/skills';

// Skills data (technical skills by category + verified soft skills)
export const technicalSkills: TechGroup[] = [
  {
    category: 'Frontend & UI',
    items: [
      { name: 'TypeScript', color: '#3178C6', icon: 'typescript' },
      { name: 'JavaScript', color: '#F7DF1E', icon: 'javascript' },
      { name: 'HTML', color: '#E34F26', colorLight: '#FFAD91', icon: 'html5', identified: true },
      { name: 'CSS', color: '#663399', colorLight: '#D5ADFF', icon: 'css', identified: true },
      { name: 'React', color: '#61DAFB', icon: 'react' },
      { name: 'Next.js', color: '#000000', colorLight: '#ffffff', icon: 'nextdotjs' },
      { name: 'Tailwind CSS', color: '#06B6D4', icon: 'tailwindcss' },
      { name: 'Redux', color: '#764ABC', icon: 'redux' },
      { name: 'React Query', color: '#FF4154', icon: 'reactquery' },
      { name: 'React Flow', color: '#FF0072', colorLight: '#FF91C2', icon: 'react-flow', identified: true },
    ],
  },
  {
    category: 'Backend & APIs',
    items: [
      { name: 'Node.js', color: '#5FA04E', icon: 'nodedotjs' },
      { name: 'Express', color: '#0A0A0A', colorLight: '#ffffff', icon: 'express' },
      { name: 'NestJS', color: '#E0234E', icon: 'nestjs' },
      { name: 'REST APIs', color: '#58a6ff', icon: 'rest' },
      { name: 'WebSockets', color: '#58a6ff', icon: 'websocket' },
      { name: 'SSE', icon: 'sse', identified: true },
      { name: 'Webhooks', icon: 'webhooks', identified: true },
    ],
  },
  {
    category: 'Data & Storage',
    items: [
      { name: 'MongoDB', color: '#47A248', icon: 'mongodb' },
      { name: 'PostgreSQL', color: '#4169E1', icon: 'postgresql' },
      { name: 'Prisma', color: '#2D3748', colorLight: '#D3D9E0', icon: 'prisma' },
      { name: 'Redis', color: '#FF4438', icon: 'redis' },
      { name: 'ClickHouse (working knowledge)', color: '#FFCC01', icon: 'clickhouse' },
      { name: 'S3-compatible storage', icon: 'storage', identified: true },
    ],
  },
  {
    category: 'Async & Messaging',
    items: [
      { name: 'Background jobs', icon: 'background-jobs', identified: true },
      { name: 'BullMQ', color: '#e0234e', icon: 'bullmq' },
      { name: 'RabbitMQ (working knowledge)', color: '#FF6600', icon: 'rabbitmq' },
    ],
  },
  {
    category: 'AI Applications',
    items: [
      { name: 'Vercel AI SDK', color: '#000000', colorLight: '#ffffff', icon: 'vercel' },
      { name: 'LLM Inference integration', icon: 'llm', identified: true },
      { name: 'Context Management', icon: 'context', identified: true },
      { name: 'Tool calling', icon: 'tool-calling', identified: true },
      { name: 'RAG', icon: 'rag', identified: true },
    ],
  },
  {
    category: 'Testing & Delivery',
    items: [
      { name: 'Vitest', color: '#00FF74', icon: 'vitest', iconPlate: 'dark', identified: true },
      {
        name: 'React Testing Library',
        color: '#E33332',
        colorLight: '#FFABAA',
        icon: 'testinglibrary',
        identified: true,
      },
      { name: 'Git', color: '#F03C2E', icon: 'git' },
      { name: 'GitHub Actions', color: '#2088FF', icon: 'githubactions' },
      { name: 'Docker', color: '#2496ED', icon: 'docker' },
      { name: 'Python (working knowledge)', color: '#3776AB', icon: 'python' },
    ],
  },
];

// Soft skills — owner-selected labels grounded in professional contributions
// and the testimonials on this page (claim safety, AGENTS.md §3).
export const softSkills: SoftSkill[] = [
  { name: 'Ownership', icon: 'target' },
  { name: 'Collaboration', icon: 'users' },
  { name: 'Communication', icon: 'message' },
  { name: 'Problem-solving', icon: 'bulb' },
  { name: 'Adaptability', icon: 'arrows' },
  { name: 'Prioritization', icon: 'list' },
];
