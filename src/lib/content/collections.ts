import 'server-only';
import { cache } from 'react';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import matter from 'gray-matter';
import { z } from 'zod';
import { testimonialsSchema, workSchema } from './schemas';

function readCollection<Data>(name: string, schema: z.ZodType<Data>) {
  const directory = join(process.cwd(), 'src', 'content', name);
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((file) => file.isFile() && file.name.endsWith('.md') && !file.name.startsWith('.'))
    .map((file) => {
      const path = join(file.parentPath, file.name);
      const id = relative(directory, path).slice(0, -3).split(sep).join('/');
      const { data, content } = matter(readFileSync(path, 'utf8'));
      const result = schema.safeParse(data);
      if (!result.success) {
        throw new Error(`Invalid frontmatter in ${name}/${id}.md: ${z.prettifyError(result.error)}`);
      }
      return { id, data: result.data, content };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}

export const getWork = cache(() => readCollection('work', workSchema));
export const getTestimonials = cache(() => readCollection('testimonials', testimonialsSchema));

export const getPublishedWork = cache(() =>
  getWork()
    .filter(({ data }) => !data.draft)
    .sort((a, b) => a.data.order - b.data.order),
);
