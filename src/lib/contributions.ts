import 'server-only';
import { readFileSync } from 'node:fs';
import { contributionsSchema, type ContributionLevel } from './contribution-schema';

export type { ContributionLevel };

function readContributions() {
  try {
    const file = readFileSync('src/data/github-contributions.json', 'utf8');
    const result = contributionsSchema.safeParse(JSON.parse(file));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export const contributions = readContributions();
