import { brandPaths } from './brand-paths';
import type { ImageItem } from 'nanodes';

// Portfolio technology artwork and sequence; not a Nanodes preset.
export const contactTech: readonly ImageItem[] = [
  // 1. Languages
  {
    name: 'JAVASCRIPT',
    color: '#F7DF1E',
    svg: brandPaths.javascript
  },
  {
    name: 'TYPESCRIPT',
    color: '#3178C6',
    svg: brandPaths.typescript
  },
  {
    name: 'PYTHON',
    color: '#FFD43B',
    svg: brandPaths.python
  },
  // 2. Frontend
  {
    name: 'REACT',
    color: '#61DAFB',
    svg: brandPaths.react
  },
  {
    name: 'NEXT.JS',
    color: '#89b4ff',
    svg: brandPaths.nextdotjs
  },
  {
    name: 'TAILWIND',
    color: '#06B6D4',
    svg: brandPaths.tailwindcss
  },
  {
    name: 'REDUX',
    color: '#764ABC',
    svg: brandPaths.redux
  },
  {
    name: 'REACT QUERY',
    color: '#FF4154',
    svg: brandPaths.reactquery
  },
  // 3. Backend
  {
    name: 'NODE.JS',
    color: '#5FA04E',
    svg: brandPaths.nodedotjs
  },
  {
    name: 'EXPRESS',
    color: '#89b4ff',
    svg: brandPaths.express
  },
  {
    name: 'REST APIS',
    color: '#58a6ff',
    scaleModifier: 0.88, // Scaled down by ~12% for visual balance
    svg: brandPaths.rest
  },
  {
    name: 'NESTJS',
    color: '#E0234E',
    svg: brandPaths.nestjs
  },
  {
    name: 'WEBSOCKET',
    color: '#58a6ff',
    scaleModifier: 0.88, // Scaled down by ~12% for visual balance
    svg: brandPaths.websocket
  },
  {
    name: 'RABBITMQ',
    color: '#FF6600',
    svg: brandPaths.rabbitmq
  },
  // 4. Databases & Infra
  {
    name: 'POSTGRES',
    color: '#4169E1',
    svg: brandPaths.postgresql
  },
  {
    name: 'MONGODB',
    color: '#47A248',
    svg: brandPaths.mongodb
  },
  {
    name: 'CLICKHOUSE',
    color: '#FFCC01',
    svg: brandPaths.clickhouse
  },
  {
    name: 'REDIS',
    color: '#FF4438',
    svg: brandPaths.redis
  },
  {
    name: 'DOCKER',
    color: '#2496ED',
    svg: brandPaths.docker
  },
  {
    name: 'GIT',
    color: '#F03C2E',
    svg: brandPaths.git
  },
  {
    name: 'ACTIONS',
    color: '#2088FF',
    svg: brandPaths.githubactions
  },
  // 5. AI & Tools
  {
    name: 'VERCEL AI',
    color: '#A78BFA',
    svg: brandPaths.vercel
  },
  {
    name: 'PRISMA',
    color: '#5A67D8',
    svg: brandPaths.prisma
  },
  {
    name: 'PGVECTOR',
    color: '#7b61ff',
    svg: 'M4.3 4c0-1.3 3.4-2.4 7.7-2.4s7.7 1.1 7.7 2.4v3.4c-1.1.6-2.6 1-4.2 1.2V6.1l2.8 1.4 2.8-1.4V5.3l-2.6 1.3L12 5.3 6.4 6.6 3.6 5.3v1.4l.8.4v3.3c-1.6-.2-3.1-.7-4.2-1.3.1-1.3 3.5-2.4 7.7-2.4 0-.3-.1-.6-.1-.9Zm4 2.4L4 8.6V8.2l4-.9Zm-2 4c-1.1 0-2 .5-2 1.2v9.2c0 .7.9 1.2 2 1.2s2-.5 2-1.2v-9.2c0-.7-.9-1.2-2-1.2Zm0 2c.3 0 .6.1.6.3v2.6c0 .2-.3.3-.6.3s-.6-.1-.6-.3v-2.6c0-.2.3-.3.6-.3Zm0 4c.3 0 .6.1.6.3v3c0 .2-.3.3-.6.3s-.6-.1-.6-.3v-3c0-.2.3-.3.6-.3Z'
  },
  {
    name: 'BULLMQ',
    color: '#e0234e',
    svg: 'M12 2.5c2.4 0 4.4.5 5.6 1.5 1.2 1 1.8 2.4 1.8 4.1 0 2.5-1.4 4.8-2.9 6.3-.8.8-1.5 1.6-1.1 2.6H16a.9.9 0 0 1 .9.9v1.3a.9.9 0 0 1-.9.9H8a.9.9 0 0 1-.9-.9v-1.3c0-.5.4-.9.9-.9h.6c.4-1-.3-1.8-1.1-2.6C5 13.2 3.6 11 3.6 8.6c0-1.7.6-3.4 1.8-4.4C6.6 3.1 8.2 2.5 12 2.5Zm0 2c-3 0-4.8.9-4.8 1.7 0 .5 1.6 1.8 4.4 2.6.1 0 .2-.4 0-.7 0-1.6.3-2.6 2.4-2.6.9 0 1.7.3 2.4.8-.1-1.8-.8-1.9-4.4-1.9Zm4.8 3.9v1.3c0 .9-.5.7-.5 6.7-1.2-1-1.6-1.5 1.5-5Zm-8 0c-.2.4.3 7.4-.4 8.9-.4.4-.4-6.4-.4-22.9zm3.2 5.2c-1.2.3-1.9 1.1-1.9 2.1 0 1.4 1.4 2.2 2.7 1.8 1.2-.4 1.9-1.2 1.9-2.2 0-1-.7-1.7-2.7-1.7Z'
  }
];
