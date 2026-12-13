import styles from './Testimonials.module.css';
/**
 * R5-6 section partition: Testimonials (was part of index.astro).
 * Markup + scoped styles relocated verbatim from index.astro.
 */
import TestimonialCard from '@/components/ui/TestimonialCard';
import SectionHeader from '@/components/ui/SectionHeader';

import type { Testimonial } from '@/lib/content/schemas';

interface Props {
  testimonials: Array<{ id: string; data: Testimonial }>;
}

export default function Testimonials(props: Props) {
  const { testimonials } = props;

  return (
    <section id="testimonials" className={`section-block ${styles['testimonials-bg']}`}>
      <div className="container-site">
        <SectionHeader
          label="Testimonials"
          title="What teammates say"
          subtitle="Recommendations from seniors at Brand Exponents Creatives Pvt Ltd, published on my LinkedIn profile."
        />

        <div className={styles['testimonial-grid']}>
          {testimonials.map((entry, i) => (
            <div key={entry.id} className={`reveal delay-${(i + 1) * 100}`}>
              <TestimonialCard
                quote={entry.data.quote}
                highlights={entry.data.highlights}
                author={entry.data.author}
                role={entry.data.role}
                company={entry.data.company}
                relationship={entry.data.relationship}
                date={entry.data.date}
                avatar={entry.data.avatar}
                linkedinUrl={entry.data.linkedinUrl}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
