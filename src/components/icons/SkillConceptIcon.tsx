// Lucide concept icons. See docs/engineering/third-party-notices.md for the ISC notice.
interface Props {
  name: string;
  size?: number;
}

export default function SkillConceptIcon(props: Props) {
  const { name, size = 13 } = props;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {name === 'sse' && (
        <>
          <path d="M16.247 7.761a6 6 0 0 1 0 8.478" />
          <path d="M19.075 4.933a10 10 0 0 1 0 14.134" />
          <path d="M4.925 19.067a10 10 0 0 1 0-14.134" />
          <path d="M7.753 16.239a6 6 0 0 1 0-8.478" />
          <circle cx="12" cy="12" r="2" />
        </>
      )}
      {name === 'webhooks' && (
        <>
          <path d="M18 16.98h-5.99c-1.1 0-1.95.94-2.48 1.9A4 4 0 0 1 2 17c.01-.7.2-1.4.57-2" />
          <path d="m6 17 3.13-5.78c.53-.97.1-2.18-.5-3.1a4 4 0 1 1 6.89-4.06" />
          <path d="m12 6 3.13 5.73C15.66 12.7 16.9 13 18 13a4 4 0 0 1 0 8" />
        </>
      )}
      {name === 'storage' && (
        <>
          <ellipse cx="12" cy="5" rx="9" ry="3" />
          <path d="M3 5V19A9 3 0 0 0 21 19V5" />
          <path d="M3 12A9 3 0 0 0 21 12" />
        </>
      )}
      {name === 'background-jobs' && (
        <>
          <path d="M13 5h8" />
          <path d="M13 12h8" />
          <path d="M13 19h8" />
          <path d="m3 17 2 2 4-4" />
          <rect x="3" y="4" width="6" height="6" rx="1" />
        </>
      )}
      {name === 'llm' && (
        <>
          {/* Bold filled neural inference 4-point star + twin satellite sparks */}
          <path
            d="M10 2.2c.45 4.95 3.15 7.65 8.1 8.1-4.95.45-7.65 3.15-8.1 8.1-.45-4.95-3.15-7.65-8.1-8.1 4.95-.45 7.65-3.15 8.1-8.1Z"
            fill="currentColor"
            stroke="none"
          />
          <path
            d="M19.2 13.6c.22 2.2 1.4 3.38 3.6 3.6-2.2.22-3.38 1.4-3.6 3.6-.22-2.2-1.4-3.38-3.6-3.6 2.2-.22 3.38-1.4 3.6-3.6Z"
            fill="currentColor"
            stroke="none"
          />
          <circle cx="19.2" cy="5.4" r="1.45" fill="currentColor" stroke="none" />
        </>
      )}
      {name === 'ai-agents' && (
        <>
          {/* Multi-agent orchestration constellation: central core + 3 autonomous satellite nodes */}
          <path d="M12 6.8v2.6M7.4 16.5l2.5-1.9M16.6 16.5l-2.5-1.9" strokeWidth="2.1" />
          <circle cx="12" cy="4.2" r="2.35" fill="currentColor" stroke="none" />
          <circle cx="5.2" cy="18.2" r="2.35" fill="currentColor" stroke="none" />
          <circle cx="18.8" cy="18.2" r="2.35" fill="currentColor" stroke="none" />
          <path
            d="M12 8.2 15.8 12 12 15.8 8.2 12Z"
            fill="currentColor"
            stroke="none"
          />
        </>
      )}
      {name === 'rag' && (
        <>
          {/* Layered vector knowledge base + retrieval magnifying lens */}
          <path d="M3.2 7.2 10.5 3.5l7.3 3.7-7.3 3.7Z" fill="currentColor" stroke="none" />
          <path d="m3.5 11.6 7 3.5 2.4-1.2" strokeWidth="2.1" />
          <path d="m3.5 15.6 7 3.5 1.8-.9" strokeWidth="2.1" />
          <circle cx="16.8" cy="16.2" r="3.4" strokeWidth="2.2" />
          <path d="m19.4 18.8 2.4 2.4" strokeWidth="2.3" />
        </>
      )}
      {name === 'tool-calling' && (
        <>
          {/* Function/tool call braces {⚡} */}
          <path d="M7.5 4.5C5.6 4.5 5 5.4 5 7v2.6c0 1.2-.6 2-1.8 2.4 1.2.4 1.8 1.2 1.8 2.4V17c0 1.6.6 2.5 2.5 2.5" strokeWidth="2.1" />
          <path d="M16.5 4.5c1.9 0 2.5.9 2.5 2.5v2.6c0 1.2.6 2 1.8 2.4-1.2.4-1.8 1.2-1.8 2.4V17c0 1.6-.6 2.5-2.5 2.5" strokeWidth="2.1" />
          <path d="M13 6.2 8.7 12.6h3.2L11 17.8l4.3-6.4h-3.2Z" fill="currentColor" stroke="none" />
        </>
      )}
      {name === 'context' && (
        <>
          {/* Stacked sliding context window planes */}
          <path d="M12 3.2 21 7.8 12 12.4 3 7.8Z" fill="currentColor" stroke="none" />
          <path d="m3.4 12.4 8.6 4.4 8.6-4.4" strokeWidth="2.2" />
          <path d="m3.4 16.6 8.6 4.4 8.6-4.4" strokeWidth="2.2" />
        </>
      )}
      {name === 'prompt-eng' && (
        <>
          {/* Developer prompt chevron >_ paired with an AI generation spark */}
          <path d="m3.6 7.4 5.2 4.6-5.2 4.6" strokeWidth="2.35" />
          <path d="M10.4 17.8h5.6" strokeWidth="2.35" />
          <path
            d="M17.8 3.6c.28 2.75 1.75 4.22 4.5 4.5-2.75.28-4.22 1.75-4.5 4.5-.28-2.75-1.75-4.22-4.5-4.5 2.75-.28 4.22-1.75 4.5-4.5Z"
            fill="currentColor"
            stroke="none"
          />
        </>
      )}
    </svg>
  );
}
