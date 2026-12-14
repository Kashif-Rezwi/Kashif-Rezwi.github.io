type Experience = {
  title: string;
  company: string;
  badge: string;
  period: string;
  groups: { product?: string; bullets: { label: string; text: string }[] }[];
  tech: string[];
};

export const experience: Experience[] = [
  {
    title: "Full Stack Developer",
    company: "Brand Exponents Creatives Pvt Ltd",
    badge: "Swipe One · Swipe Pages",
    period: "Oct 2023 – Aug 2025",
    groups: [
      {
        product: "Swipe One",
        bullets: [
          {
            label: "Guided workflow creation",
            text: "Built guided workflow creation with use-case templates, sequential click-to-add nodes, and a MongoDB workflow-template schema. A centralized template dashboard gave users a structured starting point instead of blank-canvas setup."
          },
          {
            label: "Workflow analytics",
            text: "Built workflow analytics with Recharts visualizations, a Node.js backend, and a ClickHouse database layer, displaying metrics to the interface for monitoring workflow activity and performance."
          },
          {
            label: "AI workflow configuration",
            text: "Integrated AI workflow configuration in a chat-based assistant, mapping natural-language requests to valid nodes and using profile context to draft email-node content. Users could refine workflows through follow-up input."
          },
          {
            label: "CRM & campaign interfaces",
            text: "Implemented React and TypeScript interfaces for contacts, leads, contact properties, and email/WhatsApp campaign dashboards, supporting customer-record management and campaign outreach."
          },
          {
            label: "Launch & production support",
            text: "Answered product questions, diagnosed customer issues, shipped hotfixes, and supported deployments for the initial release and two AppSumo campaigns. The first campaign onboarded 4,000+ users."
          }
        ]
      },
      {
        product: "Swipe Pages",
        bullets: [
          {
            label: "Shared Template Library",
            text: "Delivered the shared Landing Page/Funnel Template Library across frontend, backend, and REST APIs, with screenshot browsing and iframe device previews. Loaded HTML and builder data from S3-compatible storage on demand to initialize selected templates."
          },
          {
            label: "Reusable integrations",
            text: "Refactored Workflow Builder integrations around shared configuration, property selection, field mapping, and field-name matching while isolating provider-specific behavior. Reused these patterns across SendFox, ActiveCampaign, AWeber, and other connectors, reducing repeated mapping logic."
          },
          {
            label: "Cross-product infinite pagination",
            text: "Built template/media infinite pagination across Swipe Pages and Swipe One with IntersectionObserver and React Query request guards, appending pages without overlapping requests and preserving loaded results during loading and errors."
          },
          {
            label: "Responsive builder controls",
            text: "Contributed typography and named-color controls to the shared Landing Page/Funnel builder, binding breakpoint-specific settings to an isolated iframe canvas so users could adjust styles across device views."
          },
          {
            label: "Swipe Genie",
            text: "Built the original Swipe Genie orchestration that routed business-specific answers to asynchronous builder functions, preserving conversation context and limiting failed executions to three attempts to support guided page generation."
          }
        ]
      }
    ],
    tech: [
      "React",
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
      "Redux",
      "React Query",
      "React Flow",
      "Recharts",
      "Ant Design",
      "Radix UI",
      "Node.js",
      "Express",
      "REST APIs",
      "Background Jobs",
      "Webhooks",
      "MongoDB",
      "ClickHouse",
      "Redis",
      "RabbitMQ",
      "DigitalOcean S3",
      "Vercel AI SDK",
      "LLM Inference Integration",
      "Tool Calling",
      "Docker",
      "GitHub Actions",
      "CI/CD",
      "Sentry"
    ]
  },
  {
    title: "Frontend Developer",
    company: "Nexus Software Solutions",
    badge: "UBMe",
    period: "Jun 2023 – Aug 2023",
    groups: [
      {
        bullets: [
          {
            label: "Calendar & timezone handling",
            text: "Built a reusable calendar wrapper that centralized styling and configuration. Implemented timezone-aware event and booking displays with Day.js and Moment.js, including UTC/local conversion and date changes across regions."
          },
          {
            label: "React interfaces & real-time features",
            text: "Built responsive React interfaces with hooks and Redux for client-facing applications, including UBMe, an event-management platform. Collaborated on WebSocket-based chat that displayed live messages without manual refresh."
          },
          {
            label: "API integration",
            text: "Integrated REST APIs with Axios/Fetch and implemented CRUD interactions for booking and scheduling flows, collaborating with designers and engineers on reusable components and consistent interface behavior."
          }
        ]
      }
    ],
    tech: [
      "React",
      "MUI",
      "Redux",
      "WebSocket",
      "JavaScript",
      "Day.js",
      "Moment.js",
      "Axios"
    ]
  }
];
