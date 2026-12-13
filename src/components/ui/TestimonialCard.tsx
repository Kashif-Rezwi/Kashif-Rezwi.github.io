import styles from './TestimonialCard.module.css';
/**
 * Testimonial card — a verbatim LinkedIn recommendation from a former teammate
 * or senior at a previous employer.
 *
 * Design: the full quote is shown without added line breaks. Key phrases
 * (exact substrings provided in the collection data) are highlighted inline
 * within the quote — no separate bullet list, no altered wording. The author's
 * name links out to their public LinkedIn profile via rel="noopener". Photos
 * are served from public/testimonials/ (committed, base-path aware via withBase).
 */
import Icon from '@/components/icons/Icon';
import { withBase } from '@/lib/paths';

interface Props {
  quote: string;
  highlights: string[];
  author: string;
  role: string;
  company: string;
  relationship: string;
  date: string;
  avatar: string;
  linkedinUrl: string;
}

export default function TestimonialCard(props: Props) {
  const { quote, highlights, author, role, company, relationship, date, avatar, linkedinUrl } = props;
  // Escape HTML so the verbatim quote is never interpreted as markup, then wrap the
  // exact highlight phrases in <mark> so only they are emphasized. Phrases are
  // substrings guaranteed by the collection data, so iteration is lossless.
  function esc(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  const escapedQuote: string = esc(quote);
  const escapedHighlights = highlights.map((h) => esc(h)).sort((a, b) => b.length - a.length);

  let highlighted = escapedQuote;
  for (const phrase of escapedHighlights) {
    // Skip phrases that don't literally appear (defensive; data is source-verified).
    if (phrase && highlighted.includes(phrase)) {
      highlighted = highlighted.replace(
        phrase,
        `<mark class="${styles['testimonial-highlight']}">${phrase}</mark>`,
      );
    }
  }

  const paragraphsHtml = highlighted
    .trim()
    .split(/\n\s*\n/)
    .map((p) => `<p>${p.replace(/\n/g, ' ').trim()}</p>`)
    .join('');

  return (
    <figure className={`${styles['testimonial-card']} glass-card glass-role-surface`}>
      <span className={styles['testimonial-mark']} aria-hidden="true">
        “
      </span>

      <blockquote
        className={styles['testimonial-quote']}
        dangerouslySetInnerHTML={{ __html: paragraphsHtml }}
      ></blockquote>

      <figcaption className={styles['testimonial-attribution']}>
        <a
          href={linkedinUrl}
          className={styles['testimonial-photo-link']}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${author}'s LinkedIn profile`}
        >
          <img
            className={styles['testimonial-photo']}
            src={withBase(avatar)}
            alt=""
            width={48}
            height={48}
            loading="lazy"
          />
        </a>
        <div className={styles['testimonial-byline']}>
          <a
            href={linkedinUrl}
            className={styles['testimonial-name']}
            target="_blank"
            rel="noopener noreferrer"
          >
            {author} <Icon name="linkedin" size={16} class="testimonial-li-icon" />
          </a>
          <p className={styles['testimonial-role']}>
            {role} · {company}
          </p>
          <p className={styles['testimonial-meta']}>
            {relationship} · {date}
          </p>
        </div>
      </figcaption>
    </figure>
  );
}
