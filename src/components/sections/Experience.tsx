import { Fragment } from 'react';
import { experience } from '@/data/experience';
import SectionHeader from '@/components/ui/SectionHeader';
import styles from './Experience.module.css';
import timeline from './Timeline.module.css';

export default function Experience() {
  return (
    <section id="experience" className={`section-block ${timeline.band}`}>
      <div className="container-site">
        <SectionHeader label="Experience" title="Where I’ve worked" />
        <div className={timeline.list}>
          {experience.map(({ company, title, badge, period, groups, tech }, index) => (
            <article key={company} className={`${timeline.item} reveal${index ? ' delay-100' : ''}`}>
              <div className={timeline.marker} aria-hidden="true" />
              <div className={timeline.content}>
                <div className={timeline.header}>
                  <div className={timeline.heading}>
                    <h3 className={timeline.title}>{title}</h3>
                    <p className={`${timeline.subtitle} ${styles['exp-company']}`}>
                      {company}
                      <span className={styles['exp-badge']}>{badge}</span>
                    </p>
                  </div>
                  <p className={timeline.period}>{period}</p>
                </div>
                {groups.map(({ product, bullets }) => {
                  const list = (
                    <ul className={styles['exp-bullets']}>
                      {bullets.map(({ label, text }) => (
                        <li key={label}>
                          <p className={styles['exp-group-label']}>{label}</p>
                          <p className={styles['exp-group-text']}>{text}</p>
                        </li>
                      ))}
                    </ul>
                  );
                  return product ? (
                    <div key={product} className={styles['exp-product']}>
                      <h4 className={styles['exp-product-title']}>{product}</h4>
                      {list}
                    </div>
                  ) : <Fragment key={company}>{list}</Fragment>;
                })}
                <div className={styles['exp-tech']}>
                  {tech.map((technology) => <span key={technology} className="tech-tag">{technology}</span>)}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
