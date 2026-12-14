import { z } from 'zod';

// Work summaries and role labels follow the evidence ledger and claim rules in AGENTS.md.
export const workSchema = z.object({
  title: z.string(),
  roleLabel: z.enum(['Personal project', 'Hackathon project']),
  period: z.string(),
  status: z.string(),
  summary: z.string(),
  repo: z.string().url(),
  demo: z.string().url().optional(),
  tech: z.array(z.string()).min(1),
  order: z.number().int(),
  // File name relative to src/assets/work.
  cover: z.string().optional(),
  coverAscii: z.string().optional(),
  draft: z.boolean().default(false),
});

// Testimonial quotes and highlights preserve the approved LinkedIn wording.
export const testimonialsSchema = z.object({
  author: z.string(),
  role: z.string(),
  company: z.string(),
  relationship: z.string(),
  date: z.iso.date(),
  linkedinUrl: z.string().url(),
  avatar: z.string(),
  quote: z.string(),
  highlights: z.array(z.string().trim().min(1)).min(1),
  order: z.number().int(),
}).refine(({ quote, highlights }) => highlights.every((phrase) => quote.includes(phrase)), {
  path: ['highlights'],
  message: 'Every highlight must be an exact fragment of the quote',
});

export type Work = z.infer<typeof workSchema>;
export type Testimonial = z.infer<typeof testimonialsSchema>;
