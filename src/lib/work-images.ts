import 'server-only';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { withBase } from './paths';

const image = z.object({ path: z.string(), width: z.number().positive(), height: z.number().positive() });
const variants = z.array(image).nonempty();
const manifestSchema = z.object({ covers: z.record(z.string(), variants), avatars: z.record(z.string(), variants) });

let manifest: z.infer<typeof manifestSchema> | undefined;

function images() {
  manifest ??= manifestSchema.parse(JSON.parse(readFileSync('src/data/generated-images.json', 'utf8')));
  return manifest;
}

function getVariants(entries: Record<string, z.infer<typeof variants>>, filename: string) {
  if (!Object.hasOwn(entries, filename)) throw new Error(`Missing generated image for ${filename}`);
  return entries[filename].map(({ path, ...dimensions }) => ({ src: withBase(path), ...dimensions }));
}

export function workImage(filename: string) {
  return getVariants(images().covers, filename);
}

export function testimonialImage(filename: string) {
  return getVariants(images().avatars, filename);
}
