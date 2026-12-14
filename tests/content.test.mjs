import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import matter from 'gray-matter';
import { testimonialsSchema, workSchema } from '../src/lib/content/schemas.ts';
import { contributionsSchema } from '../src/lib/contribution-schema.ts';

const example = (file) => readFileSync(new URL(`../src/content/${file}`, import.meta.url), 'utf8');

test('the case-study template parses as an unpublished entry and all current orders are unique', () => {
  const template = workSchema.parse(matter(example('work/TEMPLATE.md.example')).data);
  assert.equal(template.draft, true);
  const files = readdirSync(new URL('../src/content/work/', import.meta.url)).filter((name) => name.endsWith('.md'));
  const entries = files.map((name) => workSchema.parse(matter(example(`work/${name}`)).data));
  assert.equal(new Set(entries.map(({ order }) => order)).size, entries.length);
});

test('testimonial data rejects invalid dates and highlights missing from the quote', () => {
  const entry = testimonialsSchema.parse(matter(example('testimonials/adithya-santhosh.md')).data);
  assert.equal(testimonialsSchema.safeParse({ ...entry, date: '2026-02-30' }).success, false);
  assert.equal(testimonialsSchema.safeParse({ ...entry, highlights: ['absent text'] }).success, false);
});

test('the snapshot validator rejects missing, failed and empty data', () => {
  const snapshot = JSON.parse(readFileSync(new URL('../src/data/github-contributions.json', import.meta.url), 'utf8'));
  assert.equal(contributionsSchema.safeParse(snapshot).success, true);
  for (const invalid of [undefined, { ok: false }, { ...snapshot, weeks: [] }, { ...snapshot, weeks: [{ days: [] }] }]) {
    assert.equal(contributionsSchema.safeParse(invalid).success, false);
  }
});
