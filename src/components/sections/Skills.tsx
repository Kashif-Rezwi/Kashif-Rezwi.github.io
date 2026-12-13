import styles from './Skills.module.css';
/**
 * R5-6 section partition: Skills (was part of index.astro).
 * Named 'Skills', divided into two distinct sections:
 * 1. Technical Skills (staggered alternating left/right layout per category)
 * 2. Soft Skills (clean chip cluster with semantic SVG icons, no outer card box)
 * Chip styling is consistent with portfolio glass design system.
 * Vertical spacing optimized with distinct separation between technical and soft skills.
 */
import TechIcon from '@/components/icons/TechIcon';
import SectionHeader from '@/components/ui/SectionHeader';

import type { TechGroup, TechItem } from '@/types/skills';

interface Props {
  techStack?: TechGroup[];
  technicalSkills?: TechGroup[];
  softSkills?: TechItem[];
}

export default function Skills(props: Props) {
  const { techStack = [], technicalSkills: techProp, softSkills: softProp } = props;
  // Separate technical skills and soft skills
  const technicalGroups = techProp || techStack.filter((g) => g.category.toLowerCase() !== 'soft skills');

  const softItems =
    softProp || (techStack.find((g) => g.category.toLowerCase() === 'soft skills')?.items ?? []);

  return (
    <section id="skills" className={`section-block ${styles['skills-bg']}`}>
      <div className="container-site">
        <SectionHeader label="Skills" title="What I work with" />

        <div className={styles['skills-wrapper']}>
          {/* 1. Technical Skills Subsection */}
          <div className={styles['skills-subsection']}>
            <h3 className={styles['skills-subsection-title']}>Technical Skills</h3>
            <div className={styles['tech-grid']}>
              {technicalGroups.map((group, i) => (
                <div
                  key={group.category}
                  className={`${styles['tech-group']} reveal delay-${((i % 5) + 1) * 100}`}
                >
                  <h4 className={styles['tech-group-label']}>{group.category}</h4>
                  <ul className={styles['tech-group-items']} role="list">
                    {group.items.map((item) => (
                      <li
                        key={item.name}
                        className={[
                          'tech-item',
                          styles['tech-item'],
                          item.identified && styles['tech-item--identified'],
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        data-icon-plate={item.iconPlate}
                        style={
                          {
                            '--brand':
                              item.color ||
                              (item.identified ? 'var(--color-accent-text)' : 'var(--color-accent)'),
                            '--brand-on-dark':
                              item.colorLight ||
                              item.color ||
                              (item.identified ? 'var(--color-accent-text)' : 'var(--color-accent)'),
                          } as React.CSSProperties
                        }
                      >
                        {item.icon ? (
                          <TechIcon name={item.icon} size={13} />
                        ) : (
                          <svg
                            className={styles['inline-icon']}
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                            focusable="false"
                          >
                            <path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />
                          </svg>
                        )}
                        {item.name}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Soft Skills Subsection (No enclosing card, distinct vertical gap, semantic SVG icons) */}
          {softItems.length > 0 && (
            <div
              className={`${styles['skills-subsection']} ${styles['soft-skills-subsection']} reveal delay-100`}
            >
              <h3 className={styles['skills-subsection-title']}>Soft Skills</h3>
              <ul className={styles['soft-skills-items']} role="list">
                {softItems.map((item) => (
                  <li
                    key={item.name}
                    className={`${styles['tech-item']} tech-item soft-item`}
                    style={
                      {
                        '--brand': item.color || 'var(--color-accent)',
                        '--brand-on-dark': item.colorLight || item.color || 'var(--color-accent)',
                      } as React.CSSProperties
                    }
                  >
                    {/* 1. Ownership: Target / Bullseye icon */}
                    {item.name.toLowerCase().includes('ownership') && (
                      <svg
                        className={styles['inline-icon']}
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="10" />
                        <circle cx="12" cy="12" r="6" />
                        <circle cx="12" cy="12" r="2" />
                      </svg>
                    )}
                    {/* 2. Collaboration: Users Team icon */}
                    {item.name.toLowerCase().includes('collaboration') && (
                      <svg
                        className={styles['inline-icon']}
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                      </svg>
                    )}
                    {/* 3. Communication: Chat Message icon */}
                    {item.name.toLowerCase().includes('communication') && (
                      <svg
                        className={styles['inline-icon']}
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                      </svg>
                    )}
                    {/* 4. Problem-solving: Lightbulb icon */}
                    {item.name.toLowerCase().includes('problem-solving') && (
                      <svg
                        className={styles['inline-icon']}
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
                        <path d="M9 18h6" />
                        <path d="M10 22h4" />
                      </svg>
                    )}
                    {/* 5. Adaptability: Arrows icon */}
                    {item.name.toLowerCase().includes('adaptability') && (
                      <svg
                        className={styles['inline-icon']}
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M20 7h-9a5 5 0 0 0-5 5v1" />
                        <path d="m16 3 4 4-4 4" />
                        <path d="M4 17h9a5 5 0 0 0 5-5v-1" />
                        <path d="m8 21-4-4 4-4" />
                      </svg>
                    )}
                    {/* 6. Prioritization: Ordered list icon */}
                    {item.name.toLowerCase().includes('prioritization') && (
                      <svg
                        className={styles['inline-icon']}
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M10 6h10M10 12h7M10 18h4" />
                        <path d="M4 6h2M4 12h2M4 18h2" />
                      </svg>
                    )}
                    {item.name}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
