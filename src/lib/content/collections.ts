import 'server-only';
import { cache } from 'react';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import matter from 'gray-matter';
import { z } from 'zod';
import { workImage, testimonialImage } from '../work-images';
import { testimonialsSchema, workSchema } from './schemas';

function readCollection<Data extends { order: number }>(name: string, schema: z.ZodType<Data>) {
  const directory = join(process.cwd(), 'src', 'content', name);
  const entries = readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((file) => file.isFile() && file.name.endsWith('.md') && !file.name.startsWith('.'))
    .map((file) => {
      const path = join(file.parentPath, file.name);
      const id = relative(directory, path).slice(0, -3).split(sep).join('/');
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
        throw new Error(`Invalid slug in ${name}/${id}.md`);
      }
      const { data, content } = matter(readFileSync(path, 'utf8'));
      const result = schema.safeParse(data);
      if (!result.success) {
        throw new Error(`Invalid frontmatter in ${name}/${id}.md: ${z.prettifyError(result.error)}`);
      }
      return { id, data: result.data, content };
    })
    .sort((a, b) => a.data.order - b.data.order);

  const orders = new Set<number>();
  for (const { data, id } of entries) {
    if (orders.has(data.order)) throw new Error(`Duplicate order ${data.order} in ${name}/${id}.md`);
    orders.add(data.order);
  }
  return entries;
}

const getWork = cache(() => {
  const entries = readCollection('work', workSchema);
  for (const { data } of entries) if (data.cover) workImage(data.cover);
  return entries;
});

export const getTestimonials = cache(() => {
  const entries = readCollection('testimonials', testimonialsSchema);
  for (const { data } of entries) testimonialImage(data.avatar);
  return entries;
});

export const getPublishedWork = cache(() =>
  getWork()
    .filter(({ data }) => !data.draft),
);

export const getPublishedEntry = cache((slug: string) => {
  const entries = getPublishedWork();
  const index = entries.findIndex(({ id }) => id === slug);
  const entry = entries[index];
  return entry ? { entry, prev: entries[index - 1], next: entries[index + 1] } : undefined;
});
