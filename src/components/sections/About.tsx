import type { CSSProperties } from 'react';
import { prepareFrames } from 'nanodes';
import styles from './About.module.css';
import ActionButton from '@/components/ui/ActionButton';
import SectionHeader from '@/components/ui/SectionHeader';
import AboutGlyph from './AboutGlyph';
import { withBase, resumeViewUrl, resumeDownloadUrl } from '@/lib/paths';

const columns = 24;
const rows = 2;
const frames = prepareFrames([
  { label: 'Hello', color: 'var(--color-accent-text)', nodes: [{ type: 'text', text: 'HELLO' }] },
  { label: 'World', color: 'light-dark(#6344a5, #c5baff)', nodes: [{ type: 'text', text: 'WORLD' }] },
], { columns, rows, align: 'center' });
const gridStyle = { '--nanodes-columns': columns, '--nanodes-rows': rows } as CSSProperties;

export default function About() {
  return (
    <section id="about" className="section-block">
      <div className={`container-site ${styles.about}`}>
        <div className={styles.bio}>
          <SectionHeader label="About" title="A little about me" />
          <p className={styles.lead}>
            I’m Kashif, a full-stack builder based in Kolkata, India, with 2+ years of
            professional experience building web products.
          </p>

          <div className={styles.story}>
            <p>
              I studied full-stack web development at Masai School in 2022. In 2023,
              I started as a frontend developer at Nexus Software Solutions and joined
              Brand Exponents as a full-stack developer later that year.
            </p>
            <p>
              I spent nearly two years at Brand Exponents, the company behind Swipe Pages and
              Swipe One. On a small team, I worked with product, design and engineering to take
              features from early discussions through frontend and backend implementation.
              That experience shaped me into a product-minded engineer.
            </p>
            <p>
              I bring that same mindset to my own projects, including{' '}
              <a className="link-accent" href={withBase('work/nanodes/')}>Nanodes</a>, which grew
              from the animated lettering on this site into a zero-dependency npm library for
              rendering glyph text and SVG silhouettes anywhere on the web.
            </p>
          </div>

          <div className={styles.actions}>
            <ActionButton
              href={resumeViewUrl}
              label="Download Resume (PDF)"
              variant="primary"
              size="sm"
              arrow="down"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Download Resume (PDF) and open in a new tab"
              data-resume-link=""
              data-resume-download={resumeDownloadUrl}
            />
            <ActionButton
              href="#experience"
              label="View experience"
              variant="outline"
              size="sm"
              arrow="right"
            />
          </div>
        </div>

        <aside className={styles.experiment} aria-label="A personal project">
          <div className={styles.display}>
            <AboutGlyph frames={frames} />
            <div className={styles.fallback} role="img" aria-label={frames[0].label}>
              <pre className="nanodes-text-art" style={gridStyle} aria-hidden="true">{frames[0].ascii}</pre>
            </div>
          </div>
          <h3>From this site to npm</h3>
          <p>
            I built Nanodes to add a playful touch to this portfolio. It powers the block
            lettering under my name, the demo above, and the pixel-style tech stack showcase.
            In the Nanodes playground, you can turn PNGs and JPEGs into glyph art or export
            a design as a banner for your GitHub README.
          </p>
          <a className="link-accent" href={withBase('work/nanodes/')}>Read about Nanodes →</a>
        </aside>
      </div>
    </section>
  );
}
