import type { SoftSkill, TechGroup } from '@/types/skills';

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
      { name: 'ClickHouse', color: '#FFCC01', icon: 'clickhouse' },
      { name: 'S3-compatible storage', icon: 'storage', identified: true },
    ],
  },
  {
    category: 'Async & Messaging',
    items: [
      { name: 'Background jobs', icon: 'background-jobs', identified: true },
      { name: 'BullMQ', color: '#e0234e', icon: 'bullmq' },
      { name: 'RabbitMQ', color: '#FF6600', icon: 'rabbitmq' },
    ],
  },
  {
    category: 'AI Applications',
    items: [
      { name: 'Vercel AI SDK', color: '#000000', colorLight: '#ffffff', icon: 'vercel' },
      { name: 'LLM Inference', color: '#7C3AED', colorLight: '#C084FC', icon: 'llm', identified: true },
      { name: 'AI Agents', color: '#059669', colorLight: '#34D399', icon: 'ai-agents', identified: true },
      { name: 'RAG', color: '#D97706', colorLight: '#FBBF24', icon: 'rag', identified: true },
      { name: 'Tool Calling', color: '#0284C7', colorLight: '#38BDF8', icon: 'tool-calling', identified: true },
      { name: 'Prompt Engineering', color: '#4F46E5', colorLight: '#818CF8', icon: 'prompt-eng', identified: true },
      { name: 'Context Management', color: '#E11D48', colorLight: '#FB7185', icon: 'context', identified: true },
      { name: 'MCP', color: '#4338CA', colorLight: '#C4B5FD', icon: 'mcp', identified: true },
    ],
  },
  {
    category: 'Testing & Delivery',
    items: [
      { name: 'Vitest', color: '#00FF74', icon: 'vitest', iconPlate: 'dark', identified: true },
      { name: 'Git', color: '#F03C2E', icon: 'git' },
      {
        name: 'React Testing Library',
        color: '#E33332',
        colorLight: '#FFABAA',
        icon: 'testinglibrary',
        identified: true,
      },
      { name: 'GitHub Actions', color: '#2088FF', icon: 'githubactions' },
      { name: 'Docker', color: '#2496ED', icon: 'docker' },
      { name: 'Python', color: '#3776AB', icon: 'python' },
    ],
  },
];

export const softSkills: SoftSkill[] = [
  { name: 'Ownership', icon: 'target' },
  { name: 'Collaboration', icon: 'users' },
  { name: 'Communication', icon: 'message' },
  { name: 'Problem-solving', icon: 'bulb' },
  { name: 'Adaptability', icon: 'arrows' },
  { name: 'Prioritization', icon: 'list' },
];
