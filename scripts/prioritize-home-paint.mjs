// The static homepage can paint before React hydrates its interactive controls.
// Keep the theme script, CSS, image hints and server-rendered content in place.
import { readFile, writeFile } from 'node:fs/promises';

const file = process.env.PREVIEW_BASE?.trim().replaceAll('/', '') ? 'dist/index.html' : 'out/index.html';
const html = await readFile(file, 'utf8');
const end = html.indexOf('</head>');
const chunks = [];
const head = html.slice(0, end)
  .replace(/<script src="[^"]*\/_next\/static\/chunks\/[^"]+\.js" async=""><\/script>/g, tag => {
    chunks.push(tag);
    return '';
  })
  .replace(/<link rel="preload" as="script" fetchPriority="low" href="[^"]*\/_next\/static\/chunks\/[^"]+\.js"\/>/g, '');

if (end < 0 || !chunks.length || head.includes('as="script"')) {
  throw new Error('Unexpected homepage script markup. Review the static export before publishing.');
}

// Template contents stay inert until imported. Keep script tags intact for the payload audit.
function hydrateAfterPaint() {
  const template = document.currentScript.previousElementSibling;
  let observer;
  const start = () => {
    if (!template.isConnected) return;
    observer?.disconnect();
    clearTimeout(timeout);
    document.removeEventListener('visibilitychange', start);
    template.replaceWith(document.importNode(template.content, true));
  };
  const timeout = setTimeout(start, 1500);
  if (document.hidden || !window.PerformanceObserver?.supportedEntryTypes?.includes('paint')) {
    start();
    return;
  }
  document.addEventListener('visibilitychange', start);
  observer = new PerformanceObserver(list => {
    if (list.getEntriesByName('first-contentful-paint').length) start();
  });
  observer.observe({ type: 'paint', buffered: true });
}

const bootstrap = `<template>${chunks.join('')}</template><script>(${hydrateAfterPaint})()</script>`;
await writeFile(file, head + bootstrap + html.slice(end));
