import styles from './GitHubContributions.module.css';
/**
 * R3-D / Option B — GitHub contribution calendar, rendered as LOCAL SVG.
 *
 * Data comes from a build-time snapshot (src/data/github-contributions.json,
 * produced by scripts/fetch-github-contributions.mjs via GitHub's GraphQL API
 * with a read-only token). No client-side fetch, no third-party service, no
 * token in the browser. Squares are themed to the site's cornflower accent.
 *
 * Failure-honest: if the snapshot is missing or stale-flagged (`ok:false`),
 * renders a single plain link to the GitHub profile instead of fake data.
 */
import { contributions, type ContributionLevel } from '@/lib/contributions';
import ContributionScroll from './ContributionScroll';

const CELL = 13;
const GAP = 3;
const R = 2.5;
const PITCH = CELL + GAP;
const MONTH_LABEL_H = 18;

const weeks = contributions?.weeks ?? [];
const total = contributions?.totalContributions ?? 0;
const fetchedAt = contributions ? new Date(contributions.fetchedAt) : null;
const refreshedLabel = fetchedAt
  ? fetchedAt.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
  : null;

const levelClass: Record<ContributionLevel, string> = {
  NONE: 'gh-l0',
  FIRST_QUARTILE: 'gh-l1',
  SECOND_QUARTILE: 'gh-l2',
  THIRD_QUARTILE: 'gh-l3',
  FOURTH_QUARTILE: 'gh-l4',
};

// Month labels: when the month of a week's first day differs from the previous
// week's, emit a label at that column.
const monthFmt = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
const monthLabels: { x: number; label: string }[] = [];
let prevMonth = -1;
weeks.forEach((week, wi) => {
  const first = week.days[0];
  if (!first) return;
  const m = new Date(first.date + 'T00:00:00Z').getUTCMonth();
  if (m !== prevMonth) {
    monthLabels.push({ x: wi * PITCH, label: monthFmt.format(new Date(first.date + 'T00:00:00Z')) });
    prevMonth = m;
  }
});

const width = weeks.length * PITCH - GAP;
const height = MONTH_LABEL_H + 7 * PITCH - GAP;
const username = contributions?.username ?? 'Kashif-Rezwi';

export default function GitHubContributions() {
  return (
    <div className={`${styles['gh-contrib']} reveal`}>
      <div className={styles['gh-contrib-card']}>
        <div className={styles['gh-contrib-head']}>
          <p className={styles['gh-contrib-label']}>GitHub activity</p>
          {contributions && refreshedLabel && (
            <p className={styles['gh-contrib-meta']}>
              <strong>{total.toLocaleString('en-US')}</strong> contributions in the last year · Last refreshed{' '}
              {refreshedLabel}
            </p>
          )}
        </div>
        {contributions ? (
          <div>
            <ContributionScroll className={styles['gh-contrib-scroll']}>
              <svg
                className={styles['gh-contrib-svg']}
                viewBox={`0 0 ${width} ${height}`}
                preserveAspectRatio="xMinYMid meet"
                role="img"
                aria-label={`GitHub contribution calendar, ${total} contributions in the last year`}
              >
                {monthLabels.map((m) => (
                  <text key={m.x} className={styles['gh-month']} x={m.x} y={10}>
                    {m.label}
                  </text>
                ))}
                {weeks.flatMap(({ days }, week) =>
                  days.map(({ count, date, level, weekday }) => (
                    <rect
                      key={date}
                      className={styles[levelClass[level]]}
                      x={week * PITCH}
                      y={MONTH_LABEL_H + weekday * PITCH}
                      width={CELL}
                      height={CELL}
                      rx={R}
                    >
                      <title>{`${count} contribution${count === 1 ? '' : 's'} on ${date}`}</title>
                    </rect>
                  )),
                )}
              </svg>
            </ContributionScroll>
            <div className={styles['gh-contrib-foot']}>
              <a
                href={`https://github.com/${username}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${styles['gh-contrib-profile']} link-accent`}
              >
                @{username} on GitHub →
              </a>
              <div className={styles['gh-contrib-legend']} aria-hidden="true">
                <span>Less</span>
                <span className={`${styles['gh-sq']} ${styles['gh-l0']}`} />
                <span className={`${styles['gh-sq']} ${styles['gh-l1']}`} />
                <span className={`${styles['gh-sq']} ${styles['gh-l2']}`} />
                <span className={`${styles['gh-sq']} ${styles['gh-l3']}`} />
                <span className={`${styles['gh-sq']} ${styles['gh-l4']}`} />
                <span>More</span>
              </div>
            </div>
          </div>
        ) : (
          <p className={styles['gh-contrib-fallback']}>
            Contribution data isn&apos;t available right now.{' '}
            <a
              href={`https://github.com/${username}`}
              target="_blank"
              rel="noopener noreferrer"
              className="link-accent"
            >
              View the activity graph on GitHub →
            </a>
          </p>
        )}
      </div>
    </div>
  );
}
