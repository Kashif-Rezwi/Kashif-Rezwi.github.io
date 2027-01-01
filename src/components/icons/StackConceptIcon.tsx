const concepts = new Map([
  ['AbortSignal', 'M8 3h8l5 5v8l-5 5H8l-5-5V8z M9 9l6 6m0-6-6 6'],
  ['Background Jobs', 'M4 5h16M4 10h8M4 15h5m10 0v3h2m2-1a5 5 0 1 1-10 0 5 5 0 0 1 10 0z'],
  ['Canvas 2D', 'M3 4h18v16H3z M7 16l4-5 3 3 3-4m-9-2h.01'],
  ['CI/CD', 'M8 8a4 4 0 0 0 0 8c4 0 4-8 8-8a4 4 0 1 1 0 8c-4 0-4-8-8-8z'],
  ['Day.js', 'M4 6h16v15H4z M8 3v6m8-6v6M4 11h16m-8 4v3'],
  ['E2B Sandboxes', 'M12 3l9 5v9l-9 5-9-5V8z M3 8l9 5 9-5m-9 5v9m-4-11 9-5'],
  ['Lingo.dev', 'M2 5h12M8 3v2m4 0c0 5-4 9-9 11m2-8c1 3 4 6 8 8m1 5 4-10 4 10m-7-3h6'],
  ['Moment.js', 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 6v6l4 2'],
  ['NextAuth.js', 'M12 22c5-2 8-6 8-11V5l-8-3-8 3v6c0 5 3 9 8 11z M12 16v-3m0-4a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'],
  ['Object Storage', 'M4 8l2 13h12l2-13M3 8h18M8 8V6a4 4 0 0 1 8 0v2m-6 6h4'],
  ['pgvector', 'M11 8c5 0 9-1 9-3s-4-3-9-3-9 1-9 3 4 3 9 3z M2 5v13c0 2 4 3 9 3m9-16v4M2 11c0 2 4 3 8 3m3 4 6-5m-4 0h4v4'],
  ['Recharts', 'M3 3v18h18M6 15l4-5 4 3 6-7'],
  ['SSE', 'M3 12h17m-5-5 5 5-5 5M3 6h7M3 18h7'],
  ['tsup', 'M4 7l8-4 8 4-8 4z M4 12l8 4 8-4M4 17l8 4 8-4'],
  ['Webhooks', 'M8 7a2 2 0 1 0-4 0 2 2 0 0 0 4 0zm12 5a2 2 0 1 0-4 0 2 2 0 0 0 4 0zm-10 6a2 2 0 1 0-4 0 2 2 0 0 0 4 0z M8 7c4-2 7 0 8 3m1 4c-1 3-4 5-7 4m-4-2c-2-2-2-5-1-7'],
]);

export default function StackConceptIcon({ name }: { name: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={concepts.get(name) ?? 'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16'} />
    </svg>
  );
}
