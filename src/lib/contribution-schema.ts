import { z } from 'zod';

export const contributionsSchema = z.object({
  ok: z.literal(true),
  username: z.string().optional(),
  fetchedAt: z.iso.datetime(),
  totalContributions: z.number().int().nonnegative(),
  weeks: z.array(
    z.object({
      days: z.array(
        z.object({
          date: z.iso.date(),
          count: z.number().int().nonnegative(),
          level: z.enum(['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE']),
          weekday: z.number().int().min(0).max(6),
        }),
      ).min(1).max(7),
    }),
  ).min(1).max(54),
});

export type ContributionLevel = z.infer<typeof contributionsSchema>['weeks'][number]['days'][number]['level'];
