import styles from './TestimonialCard.module.css';
import Icon from '@/components/icons/Icon';
import AvatarSkeletonReveal from '@/components/interactive/AvatarSkeletonReveal';
import StaticImage from '@/components/ui/StaticImage';
import { testimonialImage, testimonialScanImage } from '@/lib/work-images';
import type { Testimonial } from '@/lib/content/schemas';

type Props = Omit<Testimonial, 'order'>;

function markHighlights(text: string, highlights: string[]) {
  const ranges: { start: number; end: number }[] = [];
  for (const phrase of [...new Set(highlights)].sort((a, b) => b.length - a.length)) {
    const start = text.indexOf(phrase);
    const end = start + phrase.length;
    if (phrase && start >= 0 && !ranges.some((range) => start < range.end && end > range.start)) {
      ranges.push({ start, end });
    }
  }

  let position = 0;
  const marked = ranges.sort((a, b) => a.start - b.start).map(({ start, end }) => {
    const prefix = text.slice(position, start);
    position = end;
    return (
      <span key={start}>
        {prefix}<mark className={styles['testimonial-highlight']}>{text.slice(start, end)}</mark>
      </span>
    );
  });
  return <>{marked}{text.slice(position)}</>;
}

export default function TestimonialCard(props: Props) {
  const { quote, highlights, author, role, company, relationship, date, avatar, linkedinUrl } = props;
  const paragraphs = quote.trim().split(/\n\s*\n/).map((text) => text.replace(/\n/g, ' ').trim());
  const scanSources = testimonialScanImage(avatar);
  const scanSrc = scanSources?.at(-1)?.src;
  const scanSrcSet = scanSources && scanSources.length > 1
    ? `${scanSources[0].src} 1x, ${scanSources[1].src} 2x`
    : undefined;
  return (
    <figure className={`${styles['testimonial-card']} glass-card glass-role-surface`}>
      <blockquote className={styles['testimonial-quote']}>
        {paragraphs.map((text) => <p key={text}>{markHighlights(text, highlights)}</p>)}
      </blockquote>

      <figcaption className={styles['testimonial-attribution']}>
        <a
          href={linkedinUrl}
          className={styles['testimonial-photo-link']}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${author}'s LinkedIn profile`}
        >
          <AvatarSkeletonReveal
            className={styles['testimonial-photo-frame']}
            scanSrc={scanSrc}
            scanSrcSet={scanSrcSet}
          >
            <StaticImage
              className={styles['testimonial-photo']}
              sources={testimonialImage(avatar)}
              density
              alt=""
              width={48}
              height={48}
              loading="lazy"
            />
          </AvatarSkeletonReveal>
        </a>
        <div className={styles['testimonial-byline']}>
          <a
            href={linkedinUrl}
            tabIndex={-1}
            className={`${styles['testimonial-name']} link-sweep`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {author} <Icon name="linkedin" size={16} />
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
