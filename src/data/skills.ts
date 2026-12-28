import type { TechGroup } from '@/types/skills';

// Notes are playful technology-specific microcopy, not claims about project work.
export const technicalSkills: TechGroup[] = [
  {
    category: 'Frontend & UI',
    items: [
      { name: 'TypeScript', color: '#3178C6', icon: 'typescript', note: 'JavaScript, but the compiler gets to say no.', noteEmphasis: 'compiler gets to say no' },
      { name: 'JavaScript', color: '#F7DF1E', icon: 'javascript', note: "2 + '2' → '22'. A little coercion, a lot of chaos.", noteEmphasis: 'a lot of chaos' },
      { name: 'HTML', color: '#E34F26', colorLight: '#FFAD91', icon: 'html5', note: "The web's skeleton, with a few too many divs.", noteEmphasis: 'too many divs' },
      { name: 'CSS', color: '#663399', colorLight: '#D5ADFF', icon: 'css', note: "Specificity: the web's version of a power struggle.", noteEmphasis: 'power struggle' },
      { name: 'React', color: '#61DAFB', icon: 'react', note: 'Hooked on state, allergic to mutation.', noteEmphasis: 'allergic to mutation' },
      { name: 'Next.js', color: '#000000', colorLight: '#ffffff', icon: 'nextdotjs', note: 'Server or client? This route has range.', noteEmphasis: 'This route has range' },
      { name: 'Tailwind CSS', color: '#06B6D4', icon: 'tailwindcss', note: 'Why name classes when you can stack them?', noteEmphasis: 'stack them' },
      { name: 'Redux', color: '#764ABC', icon: 'redux', note: 'One store to rule the global state.', noteEmphasis: 'One store' },
      { name: 'React Query', color: '#FF4154', icon: 'reactquery', note: 'Because server state has trust issues.', noteEmphasis: 'trust issues' },
      { name: 'React Flow', color: '#FF0072', colorLight: '#FF91C2', icon: 'react-flow', note: 'Spaghetti logic, now with neatly connected nodes.', noteEmphasis: 'Spaghetti logic' },
    ],
  },
  {
    category: 'Backend & APIs',
    items: [
      { name: 'Node.js', color: '#5FA04E', icon: 'nodedotjs', note: 'Serving requests without blocking the party.', noteEmphasis: 'blocking the party' },
      { name: 'Express', color: '#0A0A0A', colorLight: '#ffffff', icon: 'express', note: 'Middleware in the express lane.', noteEmphasis: 'express lane' },
      { name: 'NestJS', color: '#E0234E', icon: 'nestjs', note: 'Dependency injection, dressed in decorators.', noteEmphasis: 'dressed in decorators' },
      { name: 'REST APIs', color: '#58a6ff', icon: 'rest', note: 'GET the idea. POST something new.', noteEmphasis: 'POST something new' },
      { name: 'WebSockets', color: '#58a6ff', icon: 'websocket', note: 'Why keep knocking when the socket stays open?', noteEmphasis: 'socket stays open' },
    ],
  },
  {
    category: 'Data & Storage',
    items: [
      { name: 'MongoDB', color: '#47A248', icon: 'mongodb', note: 'Not everything needs a table to sit at.', noteEmphasis: 'table to sit at' },
      { name: 'PostgreSQL', color: '#4169E1', icon: 'postgresql', note: 'The elephant that remembers every commit.', noteEmphasis: 'remembers every commit' },
      { name: 'Prisma', color: '#2D3748', colorLight: '#D3D9E0', icon: 'prisma', note: 'Database queries with a type-checking seatbelt.', noteEmphasis: 'type-checking seatbelt' },
      { name: 'Redis', color: '#FF4438', icon: 'redis', note: 'Cache me if you can.', noteEmphasis: 'Cache me if you can' },
      { name: 'ClickHouse', color: '#FFCC01', icon: 'clickhouse', note: 'Turning millions of rows into a column problem.', noteEmphasis: 'column problem' },
    ],
  },
  {
    category: 'Async & Messaging',
    items: [
      { name: 'BullMQ', color: '#e0234e', icon: 'bullmq', note: 'Herding background jobs, one retry at a time.', noteEmphasis: 'one retry at a time' },
      { name: 'RabbitMQ', color: '#FF6600', icon: 'rabbitmq', note: 'Hopping messages from producers to consumers.', noteEmphasis: 'Hopping messages' },
    ],
  },
  {
    category: 'AI Applications',
    items: [
      { name: 'LLM Inference', color: '#7C3AED', colorLight: '#C084FC', icon: 'llm', note: 'One token closer to the grand finale.', noteEmphasis: 'grand finale' },
      { name: 'AI Agents', color: '#059669', colorLight: '#34D399', icon: 'ai-agents', note: 'A model with a to-do list and a tool belt.', noteEmphasis: 'tool belt' },
      { name: 'RAG', color: '#D97706', colorLight: '#FBBF24', icon: 'rag', note: 'Giving language models an open-book exam.', noteEmphasis: 'open-book exam' },
      { name: 'Tool Calling', color: '#0284C7', colorLight: '#38BDF8', icon: 'tool-calling', note: 'Less talk, more function calls.', noteEmphasis: 'more function calls' },
      { name: 'Prompt Engineering', color: '#4F46E5', colorLight: '#818CF8', icon: 'prompt-eng', note: 'Instructions so precise, even a model gets the hint.', noteEmphasis: 'gets the hint' },
      { name: 'Context Management', color: '#E11D48', colorLight: '#FB7185', icon: 'context', note: 'Packing a suitcase with a token limit.', noteEmphasis: 'token limit' },
      { name: 'MCP', color: '#4338CA', colorLight: '#C4B5FD', icon: 'mcp', note: "A common handshake for AI's many tools.", noteEmphasis: 'common handshake' },
    ],
  },
  {
    category: 'Testing & Delivery',
    items: [
      { name: 'Vitest', color: '#00FF74', icon: 'vitest', note: "Vite's resident bug detective.", noteEmphasis: 'bug detective' },
      { name: 'Git', color: '#F03C2E', icon: 'git', note: 'Time travel, now with merge conflicts.', noteEmphasis: 'merge conflicts' },
      { name: 'React Testing Library', color: '#E33332', colorLight: '#FFABAA', icon: 'testinglibrary', note: "Test the click, not the component's diary.", noteEmphasis: "component's diary" },
      { name: 'GitHub Actions', color: '#2088FF', icon: 'githubactions', note: 'Push code. Let the robots run the checklist.', noteEmphasis: 'robots run the checklist' },
      { name: 'Docker', color: '#2496ED', icon: 'docker', note: 'Works on my machine? Ship the environment.', noteEmphasis: 'Ship the environment' },
      { name: 'Python', color: '#3776AB', icon: 'python', note: 'Indentation is a contract, not a suggestion.', noteEmphasis: 'contract, not a suggestion' },
    ],
  },
];
