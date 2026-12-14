import styles from './Education.module.css';
import timeline from './Timeline.module.css';
import SectionHeader from '@/components/ui/SectionHeader';

const qualifications = [
  {
    institution: 'Bosscoder Academy',
    qualification: 'Advanced AI & ML Engineering Program',
    period: 'Jun 2026 – present',
    description:
      'Curriculum covers Python for AI/ML, mathematics and statistics, machine learning, and deep learning with transformers. Further modules cover GenAI engineering, agentic AI development, MLOps and deployment, and data structures, algorithms, and system design.',
  },
  {
    institution: 'Amity University',
    qualification: 'Bachelor of Computer Applications',
    detail: 'Online · Expected completion 2028',
    period: 'Jul 2025 – present',
    description:
      'Curriculum spans C, Java, and Python programming, data structures, databases, operating systems, networking, and software engineering. It also includes mathematics and statistics, human–computer interaction, Unix shell programming, introductory AI, and a major project.',
  },
  {
    institution: 'Masai School',
    qualification: 'Full Stack Web Development',
    detail: 'Full-time program',
    period: 'Feb 2022 – Nov 2022',
    description:
      'Project-based curriculum in the MERN stack (MongoDB, Express, React, and Node.js), covering JavaScript fundamentals, responsive interfaces, REST APIs, and database integration. Includes data structures, algorithms, debugging, pair programming, and collaborative projects.',
  },
  {
    institution: 'The George Telegraph Training Institute',
    qualification: 'Automobile Engineering',
    detail: 'Vocational Diploma',
    period: 'Apr 2017 – May 2019',
    description:
      'Curriculum covers auto theory, diesel systems, transmission, auto electricity, workshop science and calculation, and workshop technology. It combines engineering drawing, workshop practice, and laboratory work with industrial engineering and the Motor Vehicle Act.',
  },
];

export default function Education() {
  return (
    <section id="education" className={`section-block ${styles['education-bg']}`}>
      <div className="container-site">
        <SectionHeader label="Education" title="Education & training" />

        <ul className={styles['education-list']} role="list">
          {qualifications.map((entry) => (
            <li key={entry.institution} className={`${styles['education-item']} reveal`}>
              <div className={timeline.marker} aria-hidden="true"></div>
              <div className={styles['education-content']}>
                <div className={styles['education-header']}>
                  <div className={styles['education-heading']}>
                    <h3 className={styles['education-title']}>{entry.qualification ?? entry.institution}</h3>
                    {entry.qualification && (
                      <p className={styles['education-institution']}>{entry.institution}</p>
                    )}
                  </div>
                  <p className={timeline.period}>{entry.period}</p>
                </div>
                {entry.detail && <p className={styles['education-detail']}>{entry.detail}</p>}
                <p className={styles['education-description']}>{entry.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
