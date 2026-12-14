export const siteOrigin = 'https://kashif-rezwi.github.io';

// Production uses the domain root. The companion preview uses /portfolio-preview.
export const basePath = (process.env.PREVIEW_BASE ?? '')
  .trim()
  .replace(/^\/+|\/+$/g, '')
  .replace(/^(.+)$/, '/$1');
export const base = `${basePath}/`;
export const isPreview = process.env.PUBLIC_PREVIEW === '1' || Boolean(basePath);

export function withBase(path: string): string {
  return `${base}${path.replace(/^\/+/, '')}`;
}

// Replace the PDF in Drive without changing this file ID (DL-103).
const RESUME_FILE_ID = '13lXkje4gkeewEEel2amsvXtRmjPLmUEG';
export const resumeViewUrl = `https://drive.google.com/file/d/${RESUME_FILE_ID}/view`;
export const resumeDownloadUrl = `https://drive.google.com/uc?export=download&id=${RESUME_FILE_ID}`;
